#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    let default_hook = std::panic::take_hook();
    std::panic::set_hook(Box::new(move |info| {
        // Best-effort safety message before aborting cleanly
        eprintln!("[luminous-studio] panic occurred: {info}");
        default_hook(info);
    }));
    luminous_studio_lib::run();
}
