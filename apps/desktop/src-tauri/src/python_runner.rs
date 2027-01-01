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

pub fn find_python_executable(repo_root: Option<&Path>) -> Option<PathBuf> {
    if let Some(root) = repo_root {
        let venv_win = root.join(".venv").join("Scripts").join("python.exe");
        if venv_win.is_file() {
            return Some(venv_win);
        }
    }
    for candidate in ["python", "python3"] {
        if let Ok(out) = Command::new(candidate)
            .arg("-c")
            .arg("import sys; print(sys.executable)")
            .output()
        {
            if out.status.success() {
                let p = String::from_utf8_lossy(&out.stdout).trim().to_string();
                if !p.is_empty() {
                    return Some(PathBuf::from(p));
                }
            }
        }
    }
    None
}

fn find_command_version(bin: &Path, arg: &str) -> Option<String> {
    Command::new(bin)
        .arg(arg)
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

pub fn check_environment() -> EnvironmentStatus {
    let repo_root = find_repo_root();
    let py = find_python_executable(repo_root.as_deref());
    let python_version = py.as_deref().and_then(|p| find_command_version(p, "--version"));
    let ffmpeg_path = Command::new("where")
        .arg("ffmpeg")
        .output()
        .ok()
        .filter(|o| o.status.success())
        .and_then(|o| {
            String::from_utf8_lossy(&o.stdout)
                .lines()
                .next()
                .map(|s| s.trim().to_string())
        });
    let gpu_name = Command::new("nvidia-smi")
        .args(["--query-gpu=name", "--format=csv,noheader"])
        .output()
        .ok()
        .filter(|o| o.status.success())
        .and_then(|o| {
            String::from_utf8_lossy(&o.stdout)
                .lines()
                .next()
                .map(|s| s.trim().to_string())
        });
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
    let repo_root = find_repo_root().ok_or_else(|| {
        "Could not locate python-engine/run.py in repository folder".to_string()
    })?;
    let runner = repo_root.join("python-engine").join("run.py");
    let python = find_python_executable(Some(&repo_root))
        .ok_or_else(|| "Python interpreter not found on system PATH or .venv".to_string())?;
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

        let mut cmd = Command::new(&python);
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

pub fn renders_dir(app: &AppHandle) -> PathBuf {
    app.path()
        .app_data_dir()
        .unwrap_or_else(|_| std::env::temp_dir().join("luminous-studio"))
        .join("renders")
}
