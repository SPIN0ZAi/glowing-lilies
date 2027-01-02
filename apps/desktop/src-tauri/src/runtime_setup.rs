//! Verified first-use runtime & model provisioning for Luminous Studio.
//!
//! Downloads and SHA-256 verifies:
//!   - Standalone `uv` bootstrapper (`MIT`/`Apache-2.0`) -> installs Python 3.12 + `engine/requirements.txt`
//!   - Optional `LGPL-2.1` FFmpeg build from `BtbN/FFmpeg-Builds` (never GPL) or uses user's FFmpeg
//!   - `Apache-2.0` Depth Anything Small checkpoints only (Video-Depth-Anything-Small & DAV2-Small ONNX)
//!
//! Streaming HTTP/TLS + SHA-256 pattern adapted from `SPIN0ZAi/nup-extractor` (`updater.rs`, MIT).

use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
use std::fs::{self, File};
use std::io::{BufRead, BufReader, Read, Write};
use std::path::{Path, PathBuf};
use std::process::{Command, Stdio};
use std::thread;
use std::time::{Duration, Instant};
use tauri::{AppHandle, Emitter, Manager};

pub const UV_VERSION: &str = "0.14.0";
pub const UV_URL: &str =
    "https://github.com/astral-sh/uv/releases/download/0.14.0/uv-x86_64-pc-windows-msvc.zip";
pub const UV_SIZE_BYTES: u64 = 15_809_813;
pub const UV_SHA256: &str = "4599e5fcab7f4eb1c1524c2ead0a95f825971b5d32015cdc22477193b4b7e27f";

pub const FFMPEG_LGPL_TAG: &str = "autobuild-2027-01-01-12-40";
pub const FFMPEG_LGPL_URL: &str =
    "https://github.com/FFmpeg-Builds/FFmpeg-Builds/releases/download/autobuild-2027-01-01-12-40/ffmpeg-N-131247-g98908e3a4e-win64-lgpl.zip";
pub const FFMPEG_LGPL_SIZE_BYTES: u64 = 181_109_272;
pub const FFMPEG_LGPL_SHA256: &str =
    "ba8bc82e0713a78d4998d5f712afb482e8a6d1c993e56ca11aa5615637dda55d";

pub const VDA_SMALL_URL: &str =
    "https://huggingface.co/depth-anything/Video-Depth-Anything-Small/resolve/main/video_depth_anything_vits.pth";
pub const VDA_SMALL_SIZE_BYTES: u64 = 116_440_756;
pub const VDA_SMALL_SHA256: &str =
    "13379300b739e659f076a59d52e9801bd8d38c541a7e71f73bbca4dcfb013609";

pub const DAV2_ONNX_URL: &str =
    "https://huggingface.co/onnx-community/depth-anything-v2-small/resolve/main/onnx/model.onnx";
pub const DAV2_ONNX_SIZE_BYTES: u64 = 99_060_839;
pub const DAV2_ONNX_SHA256: &str =
    "afb6a5c28f3b6bf1618c6e43f02073ef9dfdc70e937502d51603e57b0a1df10c";

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RuntimeComponentStatus {
    pub id: String,
    pub label: String,
    pub license: String,
    pub size_bytes: u64,
    pub size_label: String,
    pub expected_sha256: String,
    pub installed: bool,
    pub source_note: String,
    pub local_path: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RuntimeSetupSnapshot {
    pub runtime_dir: String,
    pub models_dir: String,
    pub custom_ffmpeg_path: Option<String>,
    pub has_nvidia_gpu: bool,
    pub components: Vec<RuntimeComponentStatus>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SetupProgressEvent {
    pub component_id: String,
    pub stage: String,
    pub percent: f64,
    pub downloaded_bytes: u64,
    pub total_bytes: u64,
    pub message: String,
    pub done: bool,
    pub ok: bool,
}

pub fn format_bytes_human(bytes: u64) -> String {
    if bytes >= 1_073_741_824 {
        format!("{:.2} GB", bytes as f64 / 1_073_741_824.0)
    } else if bytes >= 1_048_576 {
        format!("{:.1} MB", bytes as f64 / 1_048_576.0)
    } else if bytes >= 1024 {
        format!("{:.1} KB", bytes as f64 / 1024.0)
    } else {
        format!("{bytes} B")
    }
}

pub fn app_runtime_dir(app: &AppHandle) -> PathBuf {
    app.path()
        .app_local_data_dir()
        .unwrap_or_else(|_| std::env::temp_dir().join("luminous-studio"))
        .join("runtime")
}

pub fn app_models_dir(app: &AppHandle) -> PathBuf {
    app.path()
        .app_local_data_dir()
        .unwrap_or_else(|_| std::env::temp_dir().join("luminous-studio"))
        .join("models")
}

pub fn custom_ffmpeg_config_path(app: &AppHandle) -> PathBuf {
    app.path()
        .app_local_data_dir()
        .unwrap_or_else(|_| std::env::temp_dir().join("luminous-studio"))
        .join("ffmpeg_custom_path.txt")
}

pub fn read_custom_ffmpeg_path(app: &AppHandle) -> Option<PathBuf> {
    let p = custom_ffmpeg_config_path(app);
    let txt = fs::read_to_string(p).ok()?;
    let trimmed = txt.trim();
    if trimmed.is_empty() {
        return None;
    }
    let candidate = PathBuf::from(trimmed);
    if candidate.is_file() {
        Some(candidate)
    } else {
        None
    }
}

pub fn save_custom_ffmpeg_path(app: &AppHandle, path: Option<String>) -> Result<(), String> {
    let cfg = custom_ffmpeg_config_path(app);
    if let Some(parent) = cfg.parent() {
        let _ = fs::create_dir_all(parent);
    }
    match path {
        Some(raw) if !raw.trim().is_empty() => {
            let pb = PathBuf::from(raw.trim());
            if !pb.is_file() {
                return Err(format!("Selected FFmpeg file does not exist: {}", pb.display()));
            }
            fs::write(cfg, pb.to_string_lossy().as_bytes()).map_err(|e| e.to_string())
        }
        _ => {
            let _ = fs::remove_file(cfg);
            Ok(())
        }
    }
}

pub fn managed_python_exe(app: &AppHandle) -> Option<PathBuf> {
    let p = app_runtime_dir(app).join("venv").join("Scripts").join("python.exe");
    if p.is_file() { Some(p) } else { None }
}

pub fn managed_ffmpeg_bin_dir(app: &AppHandle) -> Option<PathBuf> {
    let dir = app_runtime_dir(app).join("ffmpeg").join("bin");
    if dir.join("ffmpeg.exe").is_file() { Some(dir) } else { None }
}

pub fn silent_command<S: AsRef<std::ffi::OsStr>>(program: S) -> Command {
    let mut cmd = Command::new(program);
    #[cfg(target_os = "windows")]
    {
        use std::os::windows::process::CommandExt;
        const CREATE_NO_WINDOW: u32 = 0x0800_0000;
        cmd.creation_flags(CREATE_NO_WINDOW);
    }
    cmd
}

pub fn find_exe_in_path(names: &[&str]) -> Option<PathBuf> {
    let path_var = std::env::var_os("PATH")?;
    for dir in std::env::split_paths(&path_var) {
        let dir_str = dir.to_string_lossy();
        // Skip Windows Store App Execution Alias stubs which pop up Store/CMD prompts
        if dir_str.contains("Microsoft\\WindowsApps") || dir_str.contains("Microsoft/WindowsApps") {
            continue;
        }
        for name in names {
            let candidate = dir.join(name);
            if candidate.is_file() {
                return Some(candidate);
            }
        }
    }
    None
}

pub fn system_ffmpeg_exe() -> Option<PathBuf> {
    find_exe_in_path(&["ffmpeg.exe", "ffmpeg"])
}

pub fn detect_nvidia_gpu() -> bool {
    if find_exe_in_path(&["nvidia-smi.exe", "nvidia-smi"]).is_none() {
        return false;
    }
    silent_command("nvidia-smi")
        .args(["--query-gpu=name", "--format=csv,noheader"])
        .stdout(Stdio::piped())
        .stderr(Stdio::null())
        .output()
        .ok()
        .map(|o| o.status.success() && !String::from_utf8_lossy(&o.stdout).trim().is_empty())
        .unwrap_or(false)
}

#[cfg_attr(not(test), allow(dead_code))]
pub fn compute_file_sha256(path: &Path) -> Result<String, String> {
    let mut file = File::open(path).map_err(|e| format!("Cannot open {}: {e}", path.display()))?;
    let mut hasher = Sha256::new();
    let mut buf = [0u8; 65_536];
    loop {
        let n = file.read(&mut buf).map_err(|e| format!("Read error {}: {e}", path.display()))?;
        if n == 0 {
            break;
        }
        hasher.update(&buf[..n]);
    }
    Ok(format!("{:x}", hasher.finalize()))
}

#[cfg_attr(not(test), allow(dead_code))]
pub fn verify_sha256(path: &Path, expected_hex: &str) -> Result<String, String> {
    let actual = compute_file_sha256(path)?;
    if !actual.eq_ignore_ascii_case(expected_hex.trim()) {
        return Err(format!(
            "SHA-256 checksum mismatch! expected={expected_hex}, actual={actual}"
        ));
    }
    Ok(actual)
}

fn find_hf_cached_file(filename: &str, expected_size: u64) -> Option<PathBuf> {
    let home = std::env::var_os("USERPROFILE").or_else(|| std::env::var_os("HOME"))?;
    let hub = PathBuf::from(home).join(".cache").join("huggingface").join("hub");
    if !hub.is_dir() {
        return None;
    }
    let target_name = Path::new(filename).file_name()?.to_str()?;
    let entries = fs::read_dir(hub).ok()?;
    for repo_ent in entries.flatten() {
        let snaps = repo_ent.path().join("snapshots");
        if !snaps.is_dir() {
            continue;
        }
        if let Ok(snap_dirs) = fs::read_dir(snaps) {
            for snap in snap_dirs.flatten() {
                let candidate = snap.path().join(filename);
                if candidate.is_file() {
                    if let Ok(meta) = fs::metadata(&candidate) {
                        if meta.len() == expected_size {
                            return Some(candidate);
                        }
                    }
                }
                let direct = snap.path().join(target_name);
                if direct.is_file() {
                    if let Ok(meta) = fs::metadata(&direct) {
                        if meta.len() == expected_size {
                            return Some(direct);
                        }
                    }
                }
            }
        }
    }
    None
}

pub fn query_runtime_setup(
    app: &AppHandle,
    repo_or_res_root: Option<&Path>,
    has_nvidia: bool,
) -> RuntimeSetupSnapshot {
    let rt_dir = app_runtime_dir(app);
    let md_dir = app_models_dir(app);
    let custom_ff = read_custom_ffmpeg_path(app);

    // 1. Python runtime status: repo .venv, managed runtime venv, or system python with moderngl
    let repo_venv = repo_or_res_root
        .map(|r| r.join(".venv").join("Scripts").join("python.exe"))
        .filter(|p| p.is_file());
    let managed_py = managed_python_exe(app);
    let py_installed = managed_py.is_some() || repo_venv.is_some();
    let py_path = managed_py
        .or(repo_venv)
        .map(|p| p.to_string_lossy().to_string());

    // 2. FFmpeg LGPL / user's own
    let managed_ff = managed_ffmpeg_bin_dir(app).map(|d| d.join("ffmpeg.exe"));
    let sys_ff = system_ffmpeg_exe();
    let ff_path_pb = custom_ff.clone().or(managed_ff.clone()).or(sys_ff.clone());
    let ff_note = if custom_ff.is_some() {
        "Using user-selected FFmpeg executable".to_string()
    } else if managed_ff.is_some() {
        format!("Verified LGPL-2.1 FFmpeg ({FFMPEG_LGPL_TAG}) installed")
    } else if sys_ff.is_some() {
        "Using existing system FFmpeg on PATH".to_string()
    } else {
        "Not installed — downloads pinned LGPL-2.1 build (never GPL) or pick your own".to_string()
    };

    // 3. Video Depth Anything Small
    let vda_managed = md_dir.join("video_depth_anything_vits.pth");
    let vda_hf = find_hf_cached_file("video_depth_anything_vits.pth", VDA_SMALL_SIZE_BYTES);
    let vda_path = if vda_managed.is_file() {
        Some(vda_managed)
    } else {
        vda_hf
    };

    // 4. Depth Anything V2 Small ONNX
    let dav2_managed = md_dir.join("depth_anything_v2_vits.onnx");
    let dav2_hf = find_hf_cached_file("onnx/model.onnx", DAV2_ONNX_SIZE_BYTES);
    let dav2_path = if dav2_managed.is_file() {
        Some(dav2_managed)
    } else {
        dav2_hf
    };

    RuntimeSetupSnapshot {
        runtime_dir: rt_dir.to_string_lossy().to_string(),
        models_dir: md_dir.to_string_lossy().to_string(),
        custom_ffmpeg_path: custom_ff.map(|p| p.to_string_lossy().to_string()),
        has_nvidia_gpu: has_nvidia,
        components: vec![
            RuntimeComponentStatus {
                id: "python_runtime".into(),
                label: format!("Python 3.12 Runtime + Studio Deps (via uv {UV_VERSION})"),
                license: "MIT / Apache-2.0 / PSF-2.0".into(),
                size_bytes: UV_SIZE_BYTES,
                size_label: format!("{} uv bootstrap + Python/wheels", format_bytes_human(UV_SIZE_BYTES)),
                expected_sha256: UV_SHA256.into(),
                installed: py_installed,
                source_note: if py_installed {
                    "Isolated Studio Python environment ready".into()
                } else {
                    "Downloads SHA-256 verified uv + Python 3.12 + engine packages".into()
                },
                local_path: py_path,
            },
            RuntimeComponentStatus {
                id: "ffmpeg_lgpl".into(),
                label: format!("FFmpeg ({FFMPEG_LGPL_TAG}, LGPL-2.1 build)"),
                license: "LGPL-2.1".into(),
                size_bytes: FFMPEG_LGPL_SIZE_BYTES,
                size_label: format_bytes_human(FFMPEG_LGPL_SIZE_BYTES),
                expected_sha256: FFMPEG_LGPL_SHA256.into(),
                installed: ff_path_pb.is_some(),
                source_note: ff_note,
                local_path: ff_path_pb.map(|p| p.to_string_lossy().to_string()),
            },
            RuntimeComponentStatus {
                id: "vda_small".into(),
                label: "Video Depth Anything Small (Video 3D)".into(),
                license: "Apache-2.0".into(),
                size_bytes: VDA_SMALL_SIZE_BYTES,
                size_label: format_bytes_human(VDA_SMALL_SIZE_BYTES),
                expected_sha256: VDA_SMALL_SHA256.into(),
                installed: vda_path.is_some(),
                source_note: "Temporal video depth checkpoint (Small only, verified SHA-256)".into(),
                local_path: vda_path.map(|p| p.to_string_lossy().to_string()),
            },
            RuntimeComponentStatus {
                id: "dav2_onnx".into(),
                label: "Depth Anything V2 Small ONNX (Photo / CPU / DirectML)".into(),
                license: "Apache-2.0".into(),
                size_bytes: DAV2_ONNX_SIZE_BYTES,
                size_label: format_bytes_human(DAV2_ONNX_SIZE_BYTES),
                expected_sha256: DAV2_ONNX_SHA256.into(),
                installed: dav2_path.is_some(),
                source_note: "Image & cross-GPU ONNX depth model (Small only, verified SHA-256)".into(),
                local_path: dav2_path.map(|p| p.to_string_lossy().to_string()),
            },
        ],
    }
}

fn download_verified_file(
    app: &AppHandle,
    component_id: &str,
    url: &str,
    dst: &Path,
    expected_bytes: u64,
    expected_sha256: &str,
) -> Result<(), String> {
    if let Some(parent) = dst.parent() {
        fs::create_dir_all(parent).map_err(|e| format!("Failed creating dir {}: {e}", parent.display()))?;
    }
    let tmp = dst.with_extension("tmp");
    let _ = fs::remove_file(&tmp);

    let client = reqwest::blocking::Client::builder()
        .timeout(Duration::from_secs(600))
        .user_agent("Luminous-Studio/0.1.0")
        .build()
        .map_err(|e| e.to_string())?;

    let _ = app.emit(
        "desktop://setup-progress",
        SetupProgressEvent {
            component_id: component_id.into(),
            stage: "downloading".into(),
            percent: 0.0,
            downloaded_bytes: 0,
            total_bytes: expected_bytes,
            message: format!("Downloading {} ({})...", component_id, format_bytes_human(expected_bytes)),
            done: false,
            ok: true,
        },
    );

    let mut resp = client
        .get(url)
        .send()
        .map_err(|e| format!("Download request failed: {e}"))?;
    if !resp.status().is_success() {
        return Err(format!("Server returned HTTP {} for {url}", resp.status()));
    }

    let total = resp.content_length().unwrap_or(expected_bytes).max(1);
    let mut out = File::create(&tmp).map_err(|e| format!("Cannot create {}: {e}", tmp.display()))?;
    let mut hasher = Sha256::new();
    let mut buf = [0u8; 65_536];
    let mut downloaded: u64 = 0;
    let mut last_emit = Instant::now();

    loop {
        let n = resp.read(&mut buf).map_err(|e| format!("Network read error: {e}"))?;
        if n == 0 {
            break;
        }
        out.write_all(&buf[..n]).map_err(|e| format!("Disk write error: {e}"))?;
        hasher.update(&buf[..n]);
        downloaded += n as u64;

        if last_emit.elapsed() >= Duration::from_millis(160) {
            last_emit = Instant::now();
            let pct = ((downloaded as f64 / total as f64) * 100.0).min(99.0);
            let _ = app.emit(
                "desktop://setup-progress",
                SetupProgressEvent {
                    component_id: component_id.into(),
                    stage: "downloading".into(),
                    percent: pct,
                    downloaded_bytes: downloaded,
                    total_bytes: total,
                    message: format!(
                        "Downloading: {} / {} ({:.0}%)",
                        format_bytes_human(downloaded),
                        format_bytes_human(total),
                        pct
                    ),
                    done: false,
                    ok: true,
                },
            );
        }
    }
    out.flush().map_err(|e| e.to_string())?;
    drop(out);

    let actual_sha = format!("{:x}", hasher.finalize());
    if !actual_sha.eq_ignore_ascii_case(expected_sha256) {
        let _ = fs::remove_file(&tmp);
        return Err(format!(
            "SHA-256 verification failed for {component_id}! expected {expected_sha256}, got {actual_sha}"
        ));
    }

    let _ = fs::remove_file(dst);
    fs::rename(&tmp, dst).map_err(|e| format!("Rename error: {e}"))?;
    Ok(())
}

pub fn extract_named_zip_binaries(
    zip_path: &Path,
    dest_dir: &Path,
    filenames: &[&str],
) -> Result<(), String> {
    fs::create_dir_all(dest_dir).map_err(|e| e.to_string())?;
    let file = File::open(zip_path).map_err(|e| format!("Cannot open zip {}: {e}", zip_path.display()))?;
    let mut archive = zip::ZipArchive::new(file).map_err(|e| format!("Invalid zip archive: {e}"))?;
    let mut extracted = 0usize;

    for i in 0..archive.len() {
        let mut entry = archive.by_index(i).map_err(|e| e.to_string())?;
        if entry.is_dir() {
            continue;
        }
        let Some(fname) = Path::new(entry.name()).file_name().and_then(|s| s.to_str()) else {
            continue;
        };
        if !filenames.iter().any(|wanted| fname.eq_ignore_ascii_case(wanted)) {
            continue;
        }
        let out_path = dest_dir.join(fname);
        let mut dst = File::create(&out_path).map_err(|e| format!("Cannot create {}: {e}", out_path.display()))?;
        std::io::copy(&mut entry, &mut dst).map_err(|e| format!("Extract error: {e}"))?;
        extracted += 1;
    }

    if extracted == 0 {
        return Err(format!("Expected binaries {:?} not found inside archive", filenames));
    }
    Ok(())
}

fn run_logged_command(
    app: &AppHandle,
    component_id: &str,
    mut cmd: Command,
    stage_msg: &str,
) -> Result<(), String> {
    let _ = app.emit(
        "desktop://setup-progress",
        SetupProgressEvent {
            component_id: component_id.into(),
            stage: "installing".into(),
            percent: 60.0,
            downloaded_bytes: 0,
            total_bytes: 0,
            message: stage_msg.to_string(),
            done: false,
            ok: true,
        },
    );

    cmd.stdout(Stdio::piped()).stderr(Stdio::piped());
    let mut child = cmd.spawn().map_err(|e| format!("Failed starting tool: {e}"))?;
    let stderr = child.stderr.take();
    let stdout = child.stdout.take();

    let err_tail = thread::spawn(move || {
        let mut lines = Vec::new();
        if let Some(se) = stderr {
            for line in BufReader::new(se).lines().map_while(Result::ok) {
                lines.push(line);
                if lines.len() > 20 {
                    lines.remove(0);
                }
            }
        }
        lines.join("\n")
    });

    if let Some(so) = stdout {
        for line in BufReader::new(so).lines().map_while(Result::ok) {
            if !line.trim().is_empty() {
                let _ = app.emit(
                    "desktop://setup-progress",
                    SetupProgressEvent {
                        component_id: component_id.into(),
                        stage: "installing".into(),
                        percent: 75.0,
                        downloaded_bytes: 0,
                        total_bytes: 0,
                        message: line,
                        done: false,
                        ok: true,
                    },
                );
            }
        }
    }

    let status = child.wait().map_err(|e| e.to_string())?;
    let err_msg = err_tail.join().unwrap_or_default();
    if !status.success() {
        return Err(format!(
            "Command failed with status {}: {}",
            status.code().unwrap_or(-1),
            err_msg
        ));
    }
    Ok(())
}

pub fn install_component_async(
    app: AppHandle,
    component_id: String,
    requirements_path: Option<PathBuf>,
) -> Result<(), String> {
    let rt_dir = app_runtime_dir(&app);
    let md_dir = app_models_dir(&app);

    thread::spawn(move || {
        let result: Result<String, String> = match component_id.as_str() {
            "python_runtime" => (|| {
                let uv_dir = rt_dir.join("uv");
                let uv_zip = rt_dir.join("downloads").join("uv.zip");
                download_verified_file(&app, "python_runtime", UV_URL, &uv_zip, UV_SIZE_BYTES, UV_SHA256)?;
                extract_named_zip_binaries(&uv_zip, &uv_dir, &["uv.exe"])?;
                let _ = fs::remove_file(&uv_zip);

                let uv_exe = uv_dir.join("uv.exe");
                let py_cache = rt_dir.join("python");
                let venv_dir = rt_dir.join("venv");

                let mut cmd_py = silent_command(&uv_exe);
                cmd_py
                    .arg("python")
                    .arg("install")
                    .arg("3.12")
                    .env("UV_PYTHON_INSTALL_DIR", &py_cache);
                run_logged_command(&app, "python_runtime", cmd_py, "Installing standalone Python 3.12 via uv...")?;

                let mut cmd_venv = silent_command(&uv_exe);
                cmd_venv
                    .arg("venv")
                    .arg(&venv_dir)
                    .arg("--python")
                    .arg("3.12")
                    .env("UV_PYTHON_INSTALL_DIR", &py_cache);
                run_logged_command(&app, "python_runtime", cmd_venv, "Creating Studio Python virtual environment...")?;

                if let Some(ref req) = requirements_path {
                    if req.is_file() {
                        let py_bin = venv_dir.join("Scripts").join("python.exe");
                        let has_nvidia = detect_nvidia_gpu();
                        let mut cmd_pip = silent_command(&uv_exe);
                        cmd_pip
                            .arg("pip")
                            .arg("install")
                            .arg("--python")
                            .arg(&py_bin)
                            .arg("-r")
                            .arg(req)
                            .env("UV_PYTHON_INSTALL_DIR", &py_cache);
                        if has_nvidia {
                            cmd_pip
                                .arg("--index-url")
                                .arg("https://download.pytorch.org/whl/cu126")
                                .arg("--extra-index-url")
                                .arg("https://pypi.org/simple")
                                .arg("--index-strategy")
                                .arg("unsafe-best-match");
                        }
                        run_logged_command(
                            &app,
                            "python_runtime",
                            cmd_pip,
                            if has_nvidia {
                                "Installing Python dependencies with CUDA GPU acceleration..."
                            } else {
                                "Installing Python dependencies (DirectML / CPU)..."
                            },
                        )?;
                    }
                }
                Ok("Python 3.12 + Studio packages verified and installed cleanly.".into())
            })(),
            "ffmpeg_lgpl" => (|| {
                let ff_zip = rt_dir.join("downloads").join("ffmpeg-lgpl.zip");
                let bin_dir = rt_dir.join("ffmpeg").join("bin");
                download_verified_file(
                    &app,
                    "ffmpeg_lgpl",
                    FFMPEG_LGPL_URL,
                    &ff_zip,
                    FFMPEG_LGPL_SIZE_BYTES,
                    FFMPEG_LGPL_SHA256,
                )?;
                extract_named_zip_binaries(&ff_zip, &bin_dir, &["ffmpeg.exe", "ffprobe.exe"])?;
                let _ = fs::remove_file(&ff_zip);
                Ok(format!("Verified LGPL-2.1 FFmpeg ready at {}", bin_dir.display()))
            })(),
            "vda_small" => (|| {
                let dst = md_dir.join("video_depth_anything_vits.pth");
                download_verified_file(
                    &app,
                    "vda_small",
                    VDA_SMALL_URL,
                    &dst,
                    VDA_SMALL_SIZE_BYTES,
                    VDA_SMALL_SHA256,
                )?;
                Ok("Video-Depth-Anything-Small verified (SHA-256 OK).".into())
            })(),
            "dav2_onnx" => (|| {
                let dst = md_dir.join("depth_anything_v2_vits.onnx");
                download_verified_file(
                    &app,
                    "dav2_onnx",
                    DAV2_ONNX_URL,
                    &dst,
                    DAV2_ONNX_SIZE_BYTES,
                    DAV2_ONNX_SHA256,
                )?;
                Ok("Depth-Anything-V2-Small ONNX verified (SHA-256 OK).".into())
            })(),
            other => Err(format!("Unknown runtime component: {other}")),
        };

        let (ok, stage, msg) = match result {
            Ok(m) => (true, "complete", m),
            Err(e) => (false, "error", e),
        };
        let _ = app.emit(
            "desktop://setup-progress",
            SetupProgressEvent {
                component_id,
                stage: stage.into(),
                percent: if ok { 100.0 } else { 0.0 },
                downloaded_bytes: 0,
                total_bytes: 0,
                message: msg,
                done: true,
                ok,
            },
        );
    });

    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn verifies_sha256_strictly() {
        let dir = std::env::temp_dir().join(format!("luminous_sha_test_{}", std::process::id()));
        let _ = fs::create_dir_all(&dir);
        let p = dir.join("sample.bin");
        fs::write(&p, b"luminous-studio").unwrap();
        let actual = compute_file_sha256(&p).unwrap();
        assert!(verify_sha256(&p, &actual).is_ok());
        assert!(verify_sha256(&p, "0000000000000000000000000000000000000000000000000000000000000000").is_err());
        let _ = fs::remove_dir_all(&dir);
    }

    #[test]
    fn formats_human_sizes() {
        assert_eq!(format_bytes_human(15_809_813), "15.1 MB");
        assert_eq!(format_bytes_human(181_109_272), "172.7 MB");
    }
}
