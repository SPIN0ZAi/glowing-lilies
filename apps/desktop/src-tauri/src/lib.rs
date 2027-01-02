mod backdrop;
mod media_server;
mod power_monitor;
mod python_runner;
mod runtime_setup;

use serde::{Deserialize, Serialize};
use std::path::PathBuf;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, Mutex};
use std::time::Duration;
use tauri::menu::{MenuBuilder, MenuItemBuilder};
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::{
    AppHandle, Emitter, Listener, Manager, PhysicalPosition, PhysicalSize, RunEvent, WindowEvent,
};
use tauri_plugin_wallpaper::{
    AttachRequest, DetachRequest, WallpaperExt, EVENT_LOST, EVENT_OCCLUSION, EVENT_SHELL_RESTARTED,
};

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct WallpaperConfig {
    pub source_type: String,   // "scene" | "video"
    pub scene_id: String,
    pub name: String,
    pub palette: String,
    pub message: String,
    pub rose_style: String,
    pub lib_slug: String,
    pub video_path: String,
    pub video_url: String,
    pub monitor_mode: String,  // "primary" | "monitor" | "span"
    pub monitor_name: Option<String>,
    pub fps_cap: u32,          // 30 | 60 | 0
    pub quality: f32,          // 0.45..1.50
    pub pause_fullscreen: bool,
    pub pause_battery: bool,
    pub pause_lock: bool,
    pub pause_occlusion: bool,
    pub autostart: bool,
}

impl Default for WallpaperConfig {
    fn default() -> Self {
        Self {
            source_type: "scene".into(),
            scene_id: "lilies".into(),
            name: "Sarah".into(),
            palette: "auto".into(),
            message: "".into(),
            rose_style: "stardust".into(),
            lib_slug: "".into(),
            video_path: "".into(),
            video_url: "".into(),
            monitor_mode: "primary".into(),
            monitor_name: None,
            fps_cap: 60,
            quality: 1.0,
            pause_fullscreen: true,
            pause_battery: true,
            pause_lock: true,
            pause_occlusion: true,
            autostart: false,
        }
    }
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct DesktopStateDto {
    pub config: WallpaperConfig,
    pub attached: bool,
    pub manually_paused: bool,
    pub occluded: bool,
    pub power_paused: bool,
    pub appearance: backdrop::SystemAppearanceState,
    pub env: python_runner::EnvironmentStatus,
}

struct SharedState {
    config: Mutex<WallpaperConfig>,
    attached: AtomicBool,
    manually_paused: AtomicBool,
    occluded: AtomicBool,
    power_paused: AtomicBool,
    last_attach_sig: Mutex<Option<String>>,
    env_cache: Arc<Mutex<python_runner::EnvironmentStatus>>,
    env_refreshing: Arc<AtomicBool>,
    active_py: Arc<Mutex<Option<std::process::Child>>>,
    media_server: media_server::MediaServer,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
struct PauseChangedPayload {
    attached: bool,
    manually_paused: bool,
    occluded: bool,
    power_paused: bool,
    effective_paused: bool,
}

fn settings_path(app: &AppHandle) -> PathBuf {
    app.path()
        .app_config_dir()
        .unwrap_or_else(|_| std::env::temp_dir().join("luminous-studio"))
        .join("settings.json")
}

fn load_saved_config(app: &AppHandle) -> WallpaperConfig {
    let p = settings_path(app);
    let mut cfg: WallpaperConfig = std::fs::read_to_string(&p)
        .ok()
        .and_then(|txt| serde_json::from_str(&txt).ok())
        .unwrap_or_default();
    cfg.autostart = power_monitor::is_autostart_enabled();
    cfg
}

fn persist_config(app: &AppHandle, cfg: &WallpaperConfig) {
    let p = settings_path(app);
    if let Some(dir) = p.parent() {
        let _ = std::fs::create_dir_all(dir);
    }
    if let Ok(json) = serde_json::to_string_pretty(cfg) {
        let _ = std::fs::write(p, json);
    }
}

fn effective_paused(st: &SharedState) -> bool {
    let cfg = st.config.lock().map(|c| c.clone()).unwrap_or_default();
    let man = st.manually_paused.load(Ordering::Relaxed);
    let occ = cfg.pause_occlusion && st.occluded.load(Ordering::Relaxed);
    let pwr = st.power_paused.load(Ordering::Relaxed);
    man || occ || pwr
}

fn sync_pause_to_windows(app: &AppHandle, st: &SharedState) {
    let paused = effective_paused(st);
    let _ = app.emit(
        "desktop://pause-changed",
        PauseChangedPayload {
            attached: st.attached.load(Ordering::Relaxed),
            manually_paused: st.manually_paused.load(Ordering::Relaxed),
            occluded: st.occluded.load(Ordering::Relaxed),
            power_paused: st.power_paused.load(Ordering::Relaxed),
            effective_paused: paused,
        },
    );
    if let Some(wp) = app.get_webview_window("wallpaper") {
        let _ = wp.eval(&format!(
            "window.setWallpaperPaused && window.setWallpaperPaused({});",
            if paused { "true" } else { "false" }
        ));
    }
}

fn spawn_env_refresh(app: AppHandle, st: &SharedState) {
    if st
        .env_refreshing
        .compare_exchange(false, true, Ordering::SeqCst, Ordering::SeqCst)
        .is_err()
    {
        return;
    }
    let cache = Arc::clone(&st.env_cache);
    let refreshing = Arc::clone(&st.env_refreshing);
    std::thread::spawn(move || {
        let env = python_runner::check_environment(Some(&app));
        if let Ok(mut guard) = cache.lock() {
            *guard = env.clone();
        }
        refreshing.store(false, Ordering::SeqCst);
        let _ = app.emit("desktop://env-updated", env);
    });
}

fn position_span_window(wp: &tauri::WebviewWindow) {
    if let Ok(monitors) = wp.available_monitors() {
        if let (Some(first), false) = (monitors.first(), monitors.is_empty()) {
            let mut min_x = first.position().x;
            let mut min_y = first.position().y;
            let mut max_x = min_x + first.size().width as i32;
            let mut max_y = min_y + first.size().height as i32;
            for m in &monitors[1..] {
                let px = m.position().x;
                let py = m.position().y;
                min_x = min_x.min(px);
                min_y = min_y.min(py);
                max_x = max_x.max(px + m.size().width as i32);
                max_y = max_y.max(py + m.size().height as i32);
            }
            let _ = wp.set_position(PhysicalPosition::new(min_x, min_y));
            let _ = wp.set_size(PhysicalSize::new(
                (max_x - min_x).max(320) as u32,
                (max_y - min_y).max(240) as u32,
            ));
        }
    }
}

fn attach_wallpaper_window(app: &AppHandle, st: &SharedState) -> Result<(), String> {
    let mut cfg = st.config.lock().map_err(|e| e.to_string())?.clone();
    if cfg.source_type == "video" && !cfg.video_path.is_empty() {
        let pb = PathBuf::from(&cfg.video_path);
        if pb.is_file() {
            cfg.video_url = st.media_server.register_file(&pb)?;
            if let Ok(mut guard) = st.config.lock() {
                guard.video_url = cfg.video_url.clone();
            }
        }
    }

    let wp = match app.get_webview_window("wallpaper") {
        Some(w) => w,
        None => {
            let win_cfg = app
                .config()
                .app
                .windows
                .iter()
                .find(|w| w.label == "wallpaper")
                .cloned()
                .ok_or_else(|| "Missing wallpaper window configuration".to_string())?;
            tauri::WebviewWindowBuilder::from_config(app, &win_cfg)
                .map_err(|e| e.to_string())?
                .build()
                .map_err(|e| e.to_string())?
        }
    };

    let attach_sig = format!(
        "{}|{:?}|{}",
        cfg.monitor_mode,
        cfg.monitor_name.as_deref().unwrap_or(""),
        cfg.pause_occlusion
    );
    let already_attached = st.attached.load(Ordering::Relaxed)
        && app.wallpaper().is_attached("wallpaper")
        && st
            .last_attach_sig
            .lock()
            .ok()
            .and_then(|g| g.clone())
            .as_deref()
            == Some(attach_sig.as_str());

    if !already_attached {
        if cfg.monitor_mode == "span" {
            position_span_window(&wp);
        }
        let _ = wp.show();

        let mut req = AttachRequest::new("wallpaper");
        if cfg.monitor_mode == "monitor" {
            if let Some(ref m) = cfg.monitor_name {
                if !m.is_empty() {
                    req = req.with_monitor(m);
                }
            }
        } else if cfg.monitor_mode == "primary" {
            if let Ok(Some(primary)) = app.primary_monitor() {
                if let Some(name) = primary.name() {
                    req = req.with_monitor(name);
                }
            }
        }

        app.wallpaper()
            .attach(req)
            .map_err(|e| format!("Failed to attach wallpaper: {e}"))?;

        if cfg.pause_occlusion {
            let _ = app.wallpaper().start_occlusion_monitor();
        } else {
            let _ = app.wallpaper().stop_occlusion_monitor();
        }

        if let Ok(mut guard) = st.last_attach_sig.lock() {
            *guard = Some(attach_sig);
        }
    }

    let payload = serde_json::to_string(&cfg).map_err(|e| e.to_string())?;
    let _ = wp.eval(&format!("window.applyWallpaperConfig && window.applyWallpaperConfig({payload});"));
    st.attached.store(true, Ordering::Relaxed);
    sync_pause_to_windows(app, st);
    Ok(())
}

pub fn detach_and_restore_desktop(app: &AppHandle) {
    if let Some(st) = app.try_state::<SharedState>() {
        st.attached.store(false, Ordering::Relaxed);
        if let Ok(mut guard) = st.last_attach_sig.lock() {
            *guard = None;
        }
        let _ = app.wallpaper().stop_occlusion_monitor();
    }
    let _ = app.wallpaper().detach(DetachRequest::new("wallpaper"));
    if let Some(wp) = app.get_webview_window("wallpaper") {
        let _ = wp.hide();
    }
    let _ = app.wallpaper().reset();
}

fn snapshot_desktop_state(app: &AppHandle, st: &SharedState) -> DesktopStateDto {
    let config = st.config.lock().map(|c| c.clone()).unwrap_or_default();
    let attached = app.wallpaper().is_attached("wallpaper")
        || st.attached.load(Ordering::Relaxed);
    let env = st
        .env_cache
        .lock()
        .map(|e| e.clone())
        .unwrap_or_else(|_| python_runner::check_environment_fast(Some(app)));
    DesktopStateDto {
        config,
        attached,
        manually_paused: st.manually_paused.load(Ordering::Relaxed),
        occluded: st.occluded.load(Ordering::Relaxed),
        power_paused: st.power_paused.load(Ordering::Relaxed),
        appearance: backdrop::query_system_appearance(),
        env,
    }
}

#[tauri::command]
fn get_desktop_state(app: AppHandle, st: tauri::State<'_, SharedState>) -> DesktopStateDto {
    snapshot_desktop_state(&app, &st)
}

#[tauri::command]
async fn apply_wallpaper(app: AppHandle, config: WallpaperConfig) -> Result<DesktopStateDto, String> {
    tauri::async_runtime::spawn_blocking(move || {
        let st = app.state::<SharedState>();
        let autostart = config.autostart;
        if power_monitor::is_autostart_enabled() != autostart {
            power_monitor::set_autostart_enabled(autostart)?;
        }
        {
            let mut guard = st.config.lock().map_err(|e| e.to_string())?;
            *guard = config.clone();
        }
        persist_config(&app, &config);
        attach_wallpaper_window(&app, &st)?;
        Ok(snapshot_desktop_state(&app, &st))
    })
    .await
    .map_err(|e| e.to_string())?
}

#[tauri::command]
async fn save_settings(app: AppHandle, config: WallpaperConfig) -> Result<DesktopStateDto, String> {
    tauri::async_runtime::spawn_blocking(move || {
        let st = app.state::<SharedState>();
        if power_monitor::is_autostart_enabled() != config.autostart {
            power_monitor::set_autostart_enabled(config.autostart)?;
        }
        {
            let mut guard = st.config.lock().map_err(|e| e.to_string())?;
            *guard = config.clone();
        }
        persist_config(&app, &config);
        if st.attached.load(Ordering::Relaxed) {
            attach_wallpaper_window(&app, &st)?;
        }
        Ok(snapshot_desktop_state(&app, &st))
    })
    .await
    .map_err(|e| e.to_string())?
}

#[tauri::command]
async fn detach_wallpaper_cmd(app: AppHandle) -> Result<DesktopStateDto, String> {
    tauri::async_runtime::spawn_blocking(move || {
        let st = app.state::<SharedState>();
        detach_and_restore_desktop(&app);
        snapshot_desktop_state(&app, &st)
    })
    .await
    .map_err(|e| e.to_string())
}

#[tauri::command]
fn toggle_pause(
    app: AppHandle,
    st: tauri::State<'_, SharedState>,
    paused: Option<bool>,
) -> bool {
    let next = paused.unwrap_or_else(|| !st.manually_paused.load(Ordering::Relaxed));
    st.manually_paused.store(next, Ordering::Relaxed);
    sync_pause_to_windows(&app, &st);
    next
}

#[tauri::command]
fn register_media_file(
    st: tauri::State<'_, SharedState>,
    path: String,
) -> Result<String, String> {
    st.media_server.register_file(&PathBuf::from(path))
}

#[tauri::command]
fn pick_media_file(st: tauri::State<'_, SharedState>) -> Result<Option<(String, String)>, String> {
    let picked = rfd::FileDialog::new()
        .add_filter("Video / Image", &["mp4", "webm", "mov", "png", "jpg", "jpeg"])
        .pick_file();
    let Some(path) = picked else {
        return Ok(None);
    };
    let url = st.media_server.register_file(&path)?;
    Ok(Some((path.to_string_lossy().to_string(), url)))
}

#[tauri::command]
fn pick_python_script() -> Option<String> {
    rfd::FileDialog::new()
        .add_filter("Python Script", &["py"])
        .pick_file()
        .map(|p| p.to_string_lossy().to_string())
}

#[tauri::command]
fn run_python_script_video(
    app: AppHandle,
    st: tauri::State<'_, SharedState>,
    script_path: String,
) -> Result<String, String> {
    let src = PathBuf::from(&script_path);
    let stem = src
        .file_stem()
        .and_then(|s| s.to_str())
        .unwrap_or("art_loop")
        .replace(|c: char| !c.is_ascii_alphanumeric() && c != '-' && c != '_', "_");
    let out_mp4 = python_runner::renders_dir(&app).join(format!("{stem}_loop.mp4"));
    python_runner::run_art_script_video(app, Arc::clone(&st.active_py), src, out_mp4)
}

#[tauri::command]
fn cancel_python_task(st: tauri::State<'_, SharedState>) -> bool {
    python_runner::cancel_child(&st.active_py)
}

#[tauri::command]
fn run_studio_render(
    app: AppHandle,
    st: tauri::State<'_, SharedState>,
    input_path: String,
    style: String,
    camera: String,
    preset: String,
    title: String,
    loop_video: bool,
) -> Result<String, String> {
    let src = PathBuf::from(&input_path);
    let stem = src
        .file_stem()
        .and_then(|s| s.to_str())
        .unwrap_or("studio_clip")
        .replace(|c: char| !c.is_ascii_alphanumeric() && c != '-' && c != '_', "_");
    let sanitize_tag = |raw: &str| -> String {
        raw.replace(|c: char| !c.is_ascii_alphanumeric() && c != '-' && c != '_', "_")
    };
    let dir = python_runner::renders_dir(&app);
    let out_mp4 = dir.join(format!(
        "{}_{}_{}_{}.mp4",
        stem,
        sanitize_tag(&style),
        sanitize_tag(&camera),
        sanitize_tag(&preset)
    ));
    let preview_jpg = dir.join("studio_live_preview.jpg");
    python_runner::run_studio_render(
        app,
        Arc::clone(&st.active_py),
        python_runner::StudioRenderArgs {
            input_path: src,
            output_mp4: out_mp4,
            preview_jpg,
            style,
            camera,
            preset,
            title,
            loop_video,
        },
    )
}

#[tauri::command]
async fn get_runtime_setup_status(app: AppHandle) -> Result<runtime_setup::RuntimeSetupSnapshot, String> {
    tauri::async_runtime::spawn_blocking(move || {
        let has_nvidia = app
            .try_state::<SharedState>()
            .and_then(|st| st.env_cache.lock().ok().map(|e| e.gpu_name.is_some()))
            .unwrap_or(false);
        let root = python_runner::find_engine_root(Some(&app));
        runtime_setup::query_runtime_setup(&app, root.as_deref(), has_nvidia)
    })
    .await
    .map_err(|e| e.to_string())
}

#[tauri::command]
fn refresh_environment(app: AppHandle, st: tauri::State<'_, SharedState>) {
    spawn_env_refresh(app, &st);
}

#[tauri::command]
fn install_runtime_component(app: AppHandle, component_id: String) -> Result<(), String> {
    let root = python_runner::find_engine_root(Some(&app));
    let req = root.map(|r| r.join("engine").join("requirements.txt"));
    runtime_setup::install_component_async(app, component_id, req)
}

#[tauri::command]
fn pick_custom_ffmpeg(app: AppHandle, st: tauri::State<'_, SharedState>) -> Result<Option<String>, String> {
    let picked = rfd::FileDialog::new()
        .add_filter("FFmpeg Executable", &["exe"])
        .pick_file();
    let Some(path) = picked else {
        return Ok(None);
    };
    let s = path.to_string_lossy().to_string();
    runtime_setup::save_custom_ffmpeg_path(&app, Some(s.clone()))?;
    spawn_env_refresh(app, &st);
    Ok(Some(s))
}

#[tauri::command]
fn clear_custom_ffmpeg(app: AppHandle, st: tauri::State<'_, SharedState>) -> Result<(), String> {
    runtime_setup::save_custom_ffmpeg_path(&app, None)?;
    spawn_env_refresh(app, &st);
    Ok(())
}

#[tauri::command]
fn refresh_backdrop(app: AppHandle) -> backdrop::SystemAppearanceState {
    if let Some(main_win) = app.get_webview_window("main") {
        backdrop::apply_main_backdrop(&main_win);
    }
    backdrop::query_system_appearance()
}

fn cycle_next_scene(app: &AppHandle) {
    const BUILTIN_SCENES: &[&str] = &[
        "lilies",
        "love-rose",
        "grand-bouquet",
        "roses",
        "tulips",
        "sunflowers",
        "sakura",
        "lotus",
        "orchids",
        "daisies",
        "teddy",
        "birthday",
        "marriage",
        "koinox-christmas-tree",
        "koinox-flame-lily",
        "koinox-higanbana",
        "koinox-ice-flower",
        "koinox-koi-pond",
    ];
    if let Some(st) = app.try_state::<SharedState>() {
        if let Ok(mut cfg) = st.config.lock() {
            cfg.source_type = "scene".into();
            let pos = BUILTIN_SCENES.iter().position(|&id| id == cfg.scene_id).unwrap_or(0);
            cfg.scene_id = BUILTIN_SCENES[(pos + 1) % BUILTIN_SCENES.len()].to_string();
        }
        let cfg_clone = st.config.lock().map(|c| c.clone()).unwrap_or_default();
        persist_config(app, &cfg_clone);
        let _ = attach_wallpaper_window(app, &st);
        let _ = app.emit("desktop://config-updated", cfg_clone);
    }
}

fn show_gallery_window(app: &AppHandle) {
    if let Some(win) = app.get_webview_window("main") {
        let _ = win.show();
        let _ = win.unminimize();
        let _ = win.set_focus();
        backdrop::apply_main_backdrop(&win);
    }
}

pub fn run() {
    let media_server = media_server::MediaServer::start().expect("failed to start local media server");
    let start_minimized = std::env::args().any(|a| a == "--minimized");
    let smoke_test = std::env::args().any(|a| a == "--smoke-test");

    let initial_env = python_runner::check_environment_fast(None);
    let app = tauri::Builder::default()
        .plugin(tauri_plugin_wallpaper::init())
        .manage(SharedState {
            config: Mutex::new(WallpaperConfig::default()),
            attached: AtomicBool::new(false),
            manually_paused: AtomicBool::new(false),
            occluded: AtomicBool::new(false),
            power_paused: AtomicBool::new(false),
            last_attach_sig: Mutex::new(None),
            env_cache: Arc::new(Mutex::new(initial_env)),
            env_refreshing: Arc::new(AtomicBool::new(false)),
            active_py: Arc::new(Mutex::new(None)),
            media_server,
        })
        .invoke_handler(tauri::generate_handler![
            get_desktop_state,
            apply_wallpaper,
            save_settings,
            detach_wallpaper_cmd,
            toggle_pause,
            register_media_file,
            pick_media_file,
            pick_python_script,
            run_python_script_video,
            run_studio_render,
            cancel_python_task,
            get_runtime_setup_status,
            refresh_environment,
            install_runtime_component,
            pick_custom_ffmpeg,
            clear_custom_ffmpeg,
            refresh_backdrop,
        ])
        .setup(move |app| {
            let handle = app.handle().clone();
            let saved = load_saved_config(&handle);
            let fast_env = python_runner::check_environment_fast(Some(&handle));
            if let Some(st) = handle.try_state::<SharedState>() {
                if let Ok(mut g) = st.config.lock() {
                    *g = saved.clone();
                }
                if let Ok(mut e) = st.env_cache.lock() {
                    *e = fast_env;
                }
                spawn_env_refresh(handle.clone(), &st);
            }

            if let Some(main_win) = handle.get_webview_window("main") {
                backdrop::apply_main_backdrop(&main_win);
                if start_minimized {
                    let _ = main_win.hide();
                } else {
                    let _ = main_win.show();
                }
            }

            let pause_item = MenuItemBuilder::with_id("tray_pause", "Pause / Resume Wallpaper").build(app)?;
            let next_item = MenuItemBuilder::with_id("tray_next", "Next Scene").build(app)?;
            let open_item = MenuItemBuilder::with_id("tray_open", "Open Gallery").build(app)?;
            let quit_item = MenuItemBuilder::with_id("tray_quit", "Quit").build(app)?;
            let menu = MenuBuilder::new(app)
                .items(&[&pause_item, &next_item, &open_item])
                .separator()
                .item(&quit_item)
                .build()?;

            let mut tray_builder = TrayIconBuilder::with_id("main-tray")
                .menu(&menu)
                .tooltip("Luminous Studio");
            if let Some(icon) = app.default_window_icon() {
                tray_builder = tray_builder.icon(icon.clone());
            }
            tray_builder
                .on_menu_event(|app_h, ev| match ev.id().as_ref() {
                    "tray_pause" => {
                        if let Some(st) = app_h.try_state::<SharedState>() {
                            let next = !st.manually_paused.load(Ordering::Relaxed);
                            st.manually_paused.store(next, Ordering::Relaxed);
                            sync_pause_to_windows(app_h, &st);
                        }
                    }
                    "tray_next" => cycle_next_scene(app_h),
                    "tray_open" => show_gallery_window(app_h),
                    "tray_quit" => {
                        detach_and_restore_desktop(app_h);
                        app_h.exit(0);
                    }
                    _ => {}
                })
                .on_tray_icon_event(|tray, ev| {
                    if let TrayIconEvent::Click {
                        button: MouseButton::Left,
                        button_state: MouseButtonState::Up,
                        ..
                    } = ev
                    {
                        show_gallery_window(tray.app_handle());
                    }
                })
                .build(app)?;

            // Wallpaper occlusion, Explorer shell-restart & lost-window recovery listeners
            let h_occ = handle.clone();
            handle.listen(EVENT_OCCLUSION, move |ev| {
                #[derive(Deserialize)]
                struct Occ { occluded: bool }
                if let Ok(parsed) = serde_json::from_str::<Occ>(ev.payload()) {
                    if let Some(st) = h_occ.try_state::<SharedState>() {
                        let prev = st.occluded.swap(parsed.occluded, Ordering::Relaxed);
                        if prev != parsed.occluded && st.attached.load(Ordering::Relaxed) {
                            sync_pause_to_windows(&h_occ, &st);
                        }
                    }
                }
            });

            let h_shell = handle.clone();
            handle.listen(EVENT_SHELL_RESTARTED, move |_| {
                if let Some(st) = h_shell.try_state::<SharedState>() {
                    if st.attached.load(Ordering::Relaxed) {
                        let _ = attach_wallpaper_window(&h_shell, &st);
                    }
                }
            });

            let h_lost = handle.clone();
            handle.listen(EVENT_LOST, move |_| {
                if let Some(st) = h_lost.try_state::<SharedState>() {
                    if st.attached.load(Ordering::Relaxed) {
                        let _ = attach_wallpaper_window(&h_lost, &st);
                    }
                }
            });

            // Background power/fullscreen/lock pause watcher
            let h_pwr = handle.clone();
            std::thread::spawn(move || loop {
                std::thread::sleep(Duration::from_millis(1400));
                if let Some(st) = h_pwr.try_state::<SharedState>() {
                    if !st.attached.load(Ordering::Relaxed) {
                        continue;
                    }
                    let cfg = st.config.lock().map(|c| c.clone()).unwrap_or_default();
                    let p = power_monitor::query_power_state();
                    let should_pause = (cfg.pause_battery && p.battery_saver)
                        || (cfg.pause_fullscreen && p.fullscreen_app)
                        || (cfg.pause_lock && p.session_locked);
                    let prev = st.power_paused.swap(should_pause, Ordering::Relaxed);
                    if prev != should_pause {
                        sync_pause_to_windows(&h_pwr, &st);
                    }
                }
            });

            if smoke_test {
                let h_smoke = handle.clone();
                std::thread::spawn(move || {
                    std::thread::sleep(Duration::from_secs(2));
                    let caps = h_smoke.wallpaper().capabilities();
                    println!("[smoke] capabilities={caps:?}");
                    if let Some(st) = h_smoke.try_state::<SharedState>() {
                        let attach_res = attach_wallpaper_window(&h_smoke, &st);
                        println!("[smoke] attach={attach_res:?}");
                        std::thread::sleep(Duration::from_millis(2500));
                        let attached_now = h_smoke.wallpaper().is_attached("wallpaper");
                        let vis = h_smoke.wallpaper().visibility();
                        println!("[smoke] is_attached={attached_now} visibility={vis:?}");
                        st.manually_paused.store(true, Ordering::Relaxed);
                        sync_pause_to_windows(&h_smoke, &st);
                        println!("[smoke] paused=true");
                        std::thread::sleep(Duration::from_millis(2500));
                    }
                    detach_and_restore_desktop(&h_smoke);
                    let after_detach = h_smoke.wallpaper().is_attached("wallpaper");
                    println!("[smoke] after_detach_attached={after_detach}");
                    h_smoke.exit(0);
                });
            }

            Ok(())
        })
        .on_window_event(|window, ev| {
            if window.label() == "main" {
                if let WindowEvent::CloseRequested { api, .. } = ev {
                    let app = window.app_handle();
                    if let Some(st) = app.try_state::<SharedState>() {
                        if st.attached.load(Ordering::Relaxed) {
                            api.prevent_close();
                            let _ = window.hide();
                            return;
                        }
                    }
                    detach_and_restore_desktop(app);
                }
            }
        })
        .build(tauri::generate_context!())
        .expect("failed to build Luminous Studio Tauri application");

    app.run(|app_handle, event| {
        if let RunEvent::ExitRequested { .. } | RunEvent::Exit = event {
            detach_and_restore_desktop(app_handle);
        }
    });
}
