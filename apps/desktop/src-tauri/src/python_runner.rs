use crate::runtime_setup;
use serde::Serialize;
use std::io::{BufRead, BufReader};
use std::path::{Path, PathBuf};
use std::process::{Child, Command, Stdio};
use std::sync::{Arc, Mutex};
use std::thread;
use tauri::{AppHandle, Emitter, Manager};

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct EnvironmentStatus {
    pub python_path: Option<String>,
    pub python_version: Option<String>,
    pub ffmpeg_path: Option<String>,
    pub gpu_name: Option<String>,
    pub studio_engine_ready: bool,
    pub repo_root: Option<String>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PythonTaskEvent {
    pub task_id: String,
    pub stage: String,
    pub message: String,
    pub output_path: Option<String>,
    pub done: bool,
    pub ok: bool,
}

pub fn cancel_child(proc_state: &Arc<Mutex<Option<Child>>>) -> bool {
    if let Ok(mut guard) = proc_state.lock() {
        if let Some(ref mut ch) = *guard {
            let _ = ch.kill();
            *guard = None;
            return true;
        }
    }
    false
}

pub fn find_repo_root() -> Option<PathBuf> {
    let mut dirs: Vec<PathBuf> = Vec::new();
    if let Ok(cwd) = std::env::current_dir() {
        dirs.push(cwd);
    }
    if let Ok(exe) = std::env::current_exe() {
        if let Some(p) = exe.parent() {
            dirs.push(p.to_path_buf());
        }
    }
    for start in dirs {
        let mut cur: Option<&Path> = Some(start.as_path());
        while let Some(d) = cur {
            if d.join("python-engine").join("run.py").is_file() {
                return Some(d.to_path_buf());
            }
            cur = d.parent();
        }
    }
    None
}

pub fn find_engine_root(app: Option<&AppHandle>) -> Option<PathBuf> {
    if let Some(repo) = find_repo_root() {
        return Some(repo);
    }
    if let Some(a) = app {
        if let Ok(res_dir) = a.path().resource_dir() {
            for cand in [res_dir.clone(), res_dir.join("resources"), res_dir.join("_up_").join("resources")] {
                if cand.join("python-engine").join("run.py").is_file()
                    || cand.join("engine").join("studio_cli.py").is_file()
                {
                    return Some(cand);
                }
            }
        }
    }
    if let Ok(exe) = std::env::current_exe() {
        if let Some(p) = exe.parent() {
            for cand in [p.to_path_buf(), p.join("resources")] {
                if cand.join("python-engine").join("run.py").is_file()
                    || cand.join("engine").join("studio_cli.py").is_file()
                {
                    return Some(cand);
                }
            }
        }
    }
    None
}

pub fn find_python_executable(app: Option<&AppHandle>, repo_root: Option<&Path>) -> Option<PathBuf> {
    if let Some(a) = app {
        if let Some(managed) = runtime_setup::managed_python_exe(a) {
            return Some(managed);
        }
    }
    if let Some(root) = repo_root {
        let venv_win = root.join(".venv").join("Scripts").join("python.exe");
        if venv_win.is_file() {
            return Some(venv_win);
        }
    }
    for candidate in ["python.exe", "python3.exe", "python", "python3"] {
        if let Some(p) = runtime_setup::find_exe_in_path(&[candidate]) {
            return Some(p);
        }
    }
    None
}

fn apply_runtime_env(app: &AppHandle, root: &Path, cmd: &mut Command) {
    cmd.env("PYTHONPATH", root);
    cmd.env("LUMINOUS_MODELS_DIR", runtime_setup::app_models_dir(app));

    let extra_ff_dir = runtime_setup::read_custom_ffmpeg_path(app)
        .and_then(|p| p.parent().map(|d| d.to_path_buf()))
        .or_else(|| runtime_setup::managed_ffmpeg_bin_dir(app));
    if let Some(ff_dir) = extra_ff_dir {
        let cur_path = std::env::var_os("PATH").unwrap_or_default();
        let mut paths = vec![ff_dir];
        paths.extend(std::env::split_paths(&cur_path));
        if let Ok(joined) = std::env::join_paths(paths) {
            cmd.env("PATH", joined);
        }
    }
}

fn find_command_version(bin: &Path, arg: &str) -> Option<String> {
    runtime_setup::silent_command(bin)
        .arg(arg)
        .stdout(Stdio::piped())
        .stderr(Stdio::null())
        .output()
        .ok()
        .filter(|o| o.status.success())
        .map(|o| {
            String::from_utf8_lossy(&o.stdout)
                .lines()
                .next()
                .unwrap_or("")
                .trim()
                .to_string()
        })
        .filter(|s| !s.is_empty())
}

pub fn check_environment_fast(app: Option<&AppHandle>) -> EnvironmentStatus {
    let repo_root = find_engine_root(app);
    let py = find_python_executable(app, repo_root.as_deref());
    let ffmpeg_path = app
        .and_then(runtime_setup::read_custom_ffmpeg_path)
        .or_else(|| app.and_then(runtime_setup::managed_ffmpeg_bin_dir).map(|d| d.join("ffmpeg.exe")))
        .or_else(runtime_setup::system_ffmpeg_exe)
        .map(|p| p.to_string_lossy().to_string());
    let studio_engine_ready = repo_root
        .as_ref()
        .map(|r| r.join("engine").join("studio_cli.py").is_file() || r.join("engine").join("luminous_studio").exists())
        .unwrap_or(false);

    EnvironmentStatus {
        python_path: py.map(|p| p.to_string_lossy().to_string()),
        python_version: None,
        ffmpeg_path,
        gpu_name: None,
        studio_engine_ready,
        repo_root: repo_root.map(|r| r.to_string_lossy().to_string()),
    }
}

pub fn check_environment(app: Option<&AppHandle>) -> EnvironmentStatus {
    let repo_root = find_engine_root(app);
    let py = find_python_executable(app, repo_root.as_deref());
    let python_version = py.as_deref().and_then(|p| find_command_version(p, "--version"));
    let ffmpeg_path = app
        .and_then(runtime_setup::read_custom_ffmpeg_path)
        .or_else(|| app.and_then(runtime_setup::managed_ffmpeg_bin_dir).map(|d| d.join("ffmpeg.exe")))
        .or_else(runtime_setup::system_ffmpeg_exe)
        .map(|p| p.to_string_lossy().to_string());
    let gpu_name = if runtime_setup::find_exe_in_path(&["nvidia-smi.exe", "nvidia-smi"]).is_some() {
        runtime_setup::silent_command("nvidia-smi")
            .args(["--query-gpu=name", "--format=csv,noheader"])
            .stdout(Stdio::piped())
            .stderr(Stdio::null())
            .output()
            .ok()
            .filter(|o| o.status.success())
            .and_then(|o| {
                String::from_utf8_lossy(&o.stdout)
                    .lines()
                    .next()
                    .map(|s| s.trim().to_string())
            })
            .filter(|s| !s.is_empty())
    } else {
        None
    };
    let studio_engine_ready = repo_root
        .as_ref()
        .map(|r| r.join("engine").join("studio_cli.py").is_file() || r.join("engine").join("luminous_studio").exists())
        .unwrap_or(false);

    EnvironmentStatus {
        python_path: py.map(|p| p.to_string_lossy().to_string()),
        python_version,
        ffmpeg_path,
        gpu_name,
        studio_engine_ready,
        repo_root: repo_root.map(|r| r.to_string_lossy().to_string()),
    }
}

pub fn run_art_script_video(
    app: AppHandle,
    proc_state: Arc<Mutex<Option<Child>>>,
    script_path: PathBuf,
    output_mp4: PathBuf,
) -> Result<String, String> {
    let repo_root = find_engine_root(Some(&app)).ok_or_else(|| {
        "Could not locate python-engine/run.py in bundled resources or repository folder".to_string()
    })?;
    let runner = repo_root.join("python-engine").join("run.py");
    let python = find_python_executable(Some(&app), Some(&repo_root))
        .ok_or_else(|| "Python runtime not installed yet. Install it via Studio Runtime Setup or PATH.".to_string())?;
    if !script_path.is_file() {
        return Err(format!("Script not found: {}", script_path.display()));
    }
    if let Some(parent) = output_mp4.parent() {
        let _ = std::fs::create_dir_all(parent);
    }

    let task_id = format!(
        "pyart-{}",
        std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .map(|d| d.as_secs())
            .unwrap_or(0)
    );
    let task_ret = task_id.clone();

    thread::spawn(move || {
        let _ = app.emit(
            "desktop://python-task",
            PythonTaskEvent {
                task_id: task_id.clone(),
                stage: "running".into(),
                message: format!("Rendering MP4 loop from {}...", script_path.display()),
                output_path: None,
                done: false,
                ok: true,
            },
        );

        let mut cmd = runtime_setup::silent_command(&python);
        apply_runtime_env(&app, &repo_root, &mut cmd);
        cmd.arg(&runner)
            .arg(&script_path)
            .arg("--video")
            .arg(&output_mp4)
            .stdout(Stdio::piped())
            .stderr(Stdio::piped());

        let child_res = cmd.spawn();
        let mut child = match child_res {
            Ok(c) => c,
            Err(e) => {
                let _ = app.emit(
                    "desktop://python-task",
                    PythonTaskEvent {
                        task_id,
                        stage: "error".into(),
                        message: format!("Failed to start Python: {e}"),
                        output_path: None,
                        done: true,
                        ok: false,
                    },
                );
                return;
            }
        };

        let stdout = child.stdout.take();
        if let Ok(mut g) = proc_state.lock() {
            *g = Some(child);
        }

        if let Some(out) = stdout {
            let reader = BufReader::new(out);
            for line in reader.lines().map_while(Result::ok) {
                let _ = app.emit(
                    "desktop://python-task",
                    PythonTaskEvent {
                        task_id: task_id.clone(),
                        stage: "log".into(),
                        message: line,
                        output_path: None,
                        done: false,
                        ok: true,
                    },
                );
            }
        }

        let status_res = if let Ok(mut g) = proc_state.lock() {
            if let Some(mut ch) = g.take() {
                Some(ch.wait())
            } else {
                None
            }
        } else {
            None
        };

        let (ok, msg) = match status_res {
            Some(Ok(st)) if st.success() && output_mp4.is_file() => (
                true,
                format!("MP4 loop ready: {}", output_mp4.display()),
            ),
            Some(Ok(st)) if st.success() => (
                false,
                "Script finished without producing --video MP4 output. Check that the script supports --video <path>.".into(),
            ),
            Some(Ok(st)) => (
                false,
                format!("Python script exited with status {}", st.code().unwrap_or(-1)),
            ),
            Some(Err(e)) => (false, format!("Wait error: {e}")),
            None => (false, "Cancelled".into()),
        };

        let _ = app.emit(
            "desktop://python-task",
            PythonTaskEvent {
                task_id,
                stage: if ok { "complete".into() } else { "error".into() },
                message: msg,
                output_path: if ok {
                    Some(output_mp4.to_string_lossy().to_string())
                } else {
                    None
                },
                done: true,
                ok,
            },
        );
    });

    Ok(task_ret)
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct StudioProgressEvent {
    pub task_id: String,
    pub stage: String,
    pub percent: f64,
    pub fps: Option<f64>,
    pub eta_sec: Option<f64>,
    pub message: String,
    pub preview_path: Option<String>,
    pub output_path: Option<String>,
    pub done: bool,
    pub ok: bool,
}

#[derive(Debug, Clone)]
pub struct StudioRenderArgs {
    pub input_path: PathBuf,
    pub output_mp4: PathBuf,
    pub preview_jpg: PathBuf,
    pub style: String,
    pub camera: String,
    pub preset: String,
    pub title: String,
    pub loop_video: bool,
}

pub fn run_studio_render(
    app: AppHandle,
    proc_state: Arc<Mutex<Option<Child>>>,
    args: StudioRenderArgs,
) -> Result<String, String> {
    if let Ok(guard) = proc_state.lock() {
        if guard.is_some() {
            return Err("Another Python / Studio render is already running. Cancel it first.".into());
        }
    }

    let repo_root = find_engine_root(Some(&app)).ok_or_else(|| {
        "Could not locate engine/studio_cli.py in bundled resources or repository root".to_string()
    })?;
    let cli_path = ["studio_cli.py", "studio.py"]
        .iter()
        .map(|f| repo_root.join("engine").join(f))
        .find(|p| p.is_file())
        .ok_or_else(|| "Studio CLI (engine/studio_cli.py) not found".to_string())?;
    let python = find_python_executable(Some(&app), Some(&repo_root))
        .ok_or_else(|| "Python runtime not installed yet. Use Studio Runtime Setup first.".to_string())?;

    if !args.input_path.is_file() {
        return Err(format!("Input file not found: {}", args.input_path.display()));
    }
    if let Some(parent) = args.output_mp4.parent() {
        let _ = std::fs::create_dir_all(parent);
    }

    let task_id = format!(
        "studio-{}",
        std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .map(|d| d.as_secs())
            .unwrap_or(0)
    );
    let task_ret = task_id.clone();

    thread::spawn(move || {
        let _ = app.emit(
            "desktop://studio-progress",
            StudioProgressEvent {
                task_id: task_id.clone(),
                stage: "init".into(),
                percent: 0.0,
                fps: None,
                eta_sec: None,
                message: format!("Starting Studio render ({}, {}, {})...", args.preset, args.style, args.camera),
                preview_path: None,
                output_path: None,
                done: false,
                ok: true,
            },
        );

        let mut cmd = runtime_setup::silent_command(&python);
        apply_runtime_env(&app, &repo_root, &mut cmd);
        cmd.current_dir(&repo_root)
            .arg(&cli_path)
            .arg("render")
            .arg("--input")
            .arg(&args.input_path)
            .arg("--output")
            .arg(&args.output_mp4)
            .arg("--style")
            .arg(&args.style)
            .arg("--camera")
            .arg(&args.camera)
            .arg("--preset")
            .arg(&args.preset)
            .arg("--preview-file")
            .arg(&args.preview_jpg)
            .arg("--json-progress")
            .arg("--resume");
        if !args.title.trim().is_empty() {
            cmd.arg("--title").arg(args.title.trim());
        }
        if args.loop_video {
            cmd.arg("--loop");
        }
        cmd.stdout(Stdio::piped()).stderr(Stdio::piped());

        let mut child = match cmd.spawn() {
            Ok(c) => c,
            Err(e) => {
                let _ = app.emit(
                    "desktop://studio-progress",
                    StudioProgressEvent {
                        task_id,
                        stage: "error".into(),
                        percent: 0.0,
                        fps: None,
                        eta_sec: None,
                        message: format!("Failed to start Studio CLI: {e}"),
                        preview_path: None,
                        output_path: None,
                        done: true,
                        ok: false,
                    },
                );
                return;
            }
        };

        let stdout = child.stdout.take();
        let stderr = child.stderr.take();
        if let Ok(mut g) = proc_state.lock() {
            *g = Some(child);
        }

        let err_lines = Arc::new(Mutex::new(Vec::<String>::new()));
        let err_clone = Arc::clone(&err_lines);
        let err_handle = stderr.map(|se| {
            thread::spawn(move || {
                let reader = BufReader::new(se);
                for line in reader.lines().map_while(Result::ok) {
                    if let Ok(mut v) = err_clone.lock() {
                        v.push(line);
                        if v.len() > 24 {
                            v.remove(0);
                        }
                    }
                }
            })
        });

        let mut saw_complete = false;
        if let Some(out) = stdout {
            let reader = BufReader::new(out);
            for line in reader.lines().map_while(Result::ok) {
                if let Ok(val) = serde_json::from_str::<serde_json::Value>(&line) {
                    let kind = val.get("type").and_then(|v| v.as_str()).unwrap_or("log");
                    if kind == "complete" {
                        saw_complete = true;
                    }
                    let ev = StudioProgressEvent {
                        task_id: task_id.clone(),
                        stage: kind.to_string(),
                        percent: val.get("percent").and_then(|v| v.as_f64()).unwrap_or(if saw_complete { 100.0 } else { 0.0 }),
                        fps: val.get("fps").and_then(|v| v.as_f64()),
                        eta_sec: val.get("eta_sec").and_then(|v| v.as_f64()),
                        message: val.get("message").and_then(|v| v.as_str()).unwrap_or(&line).to_string(),
                        preview_path: val.get("preview_path").and_then(|v| v.as_str()).map(|s| s.to_string()),
                        output_path: val.get("output_path").and_then(|v| v.as_str()).map(|s| s.to_string()),
                        done: saw_complete,
                        ok: true,
                    };
                    let _ = app.emit("desktop://studio-progress", ev);
                } else {
                    let _ = app.emit(
                        "desktop://studio-progress",
                        StudioProgressEvent {
                            task_id: task_id.clone(),
                            stage: "log".into(),
                            percent: 0.0,
                            fps: None,
                            eta_sec: None,
                            message: line,
                            preview_path: None,
                            output_path: None,
                            done: false,
                            ok: true,
                        },
                    );
                }
            }
        }

        if let Some(eh) = err_handle {
            let _ = eh.join();
        }

        let status_res = if let Ok(mut g) = proc_state.lock() {
            g.take().map(|mut ch| ch.wait())
        } else {
            None
        };

        if saw_complete {
            return;
        }

        let err_tail = err_lines
            .lock()
            .map(|v| v.join("\n"))
            .unwrap_or_default();

        let (stage, ok, msg, out_p) = match status_res {
            Some(Ok(st)) if st.success() && args.output_mp4.is_file() => (
                "complete",
                true,
                format!("Studio render complete: {}", args.output_mp4.display()),
                Some(args.output_mp4.to_string_lossy().to_string()),
            ),
            Some(Ok(st)) => (
                "error",
                false,
                format!(
                    "Studio exited with status {}{}",
                    st.code().unwrap_or(-1),
                    if err_tail.is_empty() { "".into() } else { format!(":\n{err_tail}") }
                ),
                None,
            ),
            Some(Err(e)) => ("error", false, format!("Studio process wait error: {e}"), None),
            None => ("cancelled", false, "Studio render cancelled cleanly. Chunks preserved for resume.".into(), None),
        };

        let _ = app.emit(
            "desktop://studio-progress",
            StudioProgressEvent {
                task_id,
                stage: stage.into(),
                percent: if ok { 100.0 } else { 0.0 },
                fps: None,
                eta_sec: None,
                message: msg,
                preview_path: None,
                output_path: out_p,
                done: true,
                ok,
            },
        );
    });

    Ok(task_ret)
}

pub fn renders_dir(app: &AppHandle) -> PathBuf {
    app.path()
        .app_data_dir()
        .unwrap_or_else(|_| std::env::temp_dir().join("luminous-studio"))
        .join("renders")
}
