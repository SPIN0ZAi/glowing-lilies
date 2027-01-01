#![allow(unsafe_code)]

use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Copy, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PowerState {
    pub battery_saver: bool,
    pub fullscreen_app: bool,
    pub session_locked: bool,
}

#[cfg(target_os = "windows")]
mod imp {
    use std::mem::size_of;
    use windows::Win32::Foundation::{ERROR_SUCCESS, HANDLE, HWND, RECT};
    use windows::Win32::Graphics::Gdi::{
        GetMonitorInfoW, MonitorFromWindow, MONITORINFO, MONITOR_DEFAULTTONEAREST,
    };
    use windows::Win32::System::Power::{GetSystemPowerStatus, SYSTEM_POWER_STATUS};
    use windows::Win32::System::Registry::{
        RegCloseKey, RegDeleteValueW, RegOpenKeyExW, RegQueryValueExW, RegSetValueExW, HKEY,
        HKEY_CURRENT_USER, KEY_READ, KEY_WRITE, REG_SZ, REG_VALUE_TYPE,
    };
    use windows::Win32::System::StationsAndDesktops::{
        CloseDesktop, GetUserObjectInformationW, OpenInputDesktop, DESKTOP_ACCESS_FLAGS,
        DESKTOP_CONTROL_FLAGS, UOI_NAME,
    };
    use windows::Win32::UI::WindowsAndMessaging::{
        GetClassNameW, GetForegroundWindow, GetWindowRect, GetWindowThreadProcessId, IsIconic,
        IsWindowVisible,
    };
    use windows::core::{w, PCWSTR};

    const RUN_KEY: PCWSTR = w!(r"Software\Microsoft\Windows\CurrentVersion\Run");
    const RUN_VAL: PCWSTR = w!("LuminousStudio");

    pub fn is_battery_saver_active() -> bool {
        let mut status = SYSTEM_POWER_STATUS::default();
        if unsafe { GetSystemPowerStatus(&mut status) }.is_ok() {
            return status.SystemStatusFlag == 1;
        }
        false
    }

    pub fn is_session_locked() -> bool {
        let flags = DESKTOP_CONTROL_FLAGS(0);
        // DESKTOP_READOBJECTS = 0x0001
        let Ok(desk) = (unsafe { OpenInputDesktop(flags, false, DESKTOP_ACCESS_FLAGS(0x0001)) }) else {
            return true;
        };
        let mut name_buf = [0u16; 64];
        let mut needed: u32 = 0;
        let ok = unsafe {
            GetUserObjectInformationW(
                HANDLE(desk.0),
                UOI_NAME,
                Some(name_buf.as_mut_ptr() as _),
                (name_buf.len() * 2) as u32,
                Some(&mut needed),
            )
        };
        unsafe {
            let _ = CloseDesktop(desk);
        }
        if ok.is_err() {
            return false;
        }
        let len = name_buf.iter().position(|&c| c == 0).unwrap_or(name_buf.len());
        let name = String::from_utf16_lossy(&name_buf[..len]);
        !name.eq_ignore_ascii_case("Default")
    }

    pub fn is_foreground_fullscreen() -> bool {
        let fg: HWND = unsafe { GetForegroundWindow() };
        if fg.0.is_null() {
            return false;
        }
        unsafe {
            if !IsWindowVisible(fg).as_bool() || IsIconic(fg).as_bool() {
                return false;
            }
        }
        let mut fg_pid: u32 = 0;
        unsafe {
            GetWindowThreadProcessId(fg, Some(&mut fg_pid));
        }
        if fg_pid == std::process::id() {
            return false;
        }

        let mut cls = [0u16; 64];
        let cls_len = unsafe { GetClassNameW(fg, &mut cls) };
        if cls_len > 0 {
            let name = String::from_utf16_lossy(&cls[..cls_len as usize]);
            if matches!(
                name.as_str(),
                "Progman" | "WorkerW" | "Shell_TrayWnd" | "Shell_SecondaryTrayWnd" | "Windows.UI.Core.CoreWindow"
            ) {
                return false;
            }
        }

        let mut wr = RECT::default();
        if unsafe { GetWindowRect(fg, &mut wr) }.is_err() {
            return false;
        }
        let mon = unsafe { MonitorFromWindow(fg, MONITOR_DEFAULTTONEAREST) };
        let mut mi = MONITORINFO {
            cbSize: size_of::<MONITORINFO>() as u32,
            ..Default::default()
        };
        if !unsafe { GetMonitorInfoW(mon, &mut mi) }.as_bool() {
            return false;
        }
        let mr = mi.rcMonitor;
        wr.left <= mr.left && wr.top <= mr.top && wr.right >= mr.right && wr.bottom >= mr.bottom
    }

    pub fn is_autostart_enabled() -> bool {
        let mut hkey = HKEY::default();
        let st = unsafe { RegOpenKeyExW(HKEY_CURRENT_USER, RUN_KEY, Some(0), KEY_READ, &mut hkey) };
        if st != ERROR_SUCCESS {
            return false;
        }
        let mut ty = REG_VALUE_TYPE::default();
        let mut bytes: u32 = 0;
        let res = unsafe { RegQueryValueExW(hkey, RUN_VAL, None, Some(&mut ty), None, Some(&mut bytes)) };
        unsafe {
            let _ = RegCloseKey(hkey);
        }
        res == ERROR_SUCCESS && bytes > 2
    }

    pub fn set_autostart_enabled(enabled: bool) -> Result<(), String> {
        let mut hkey = HKEY::default();
        let st = unsafe { RegOpenKeyExW(HKEY_CURRENT_USER, RUN_KEY, Some(0), KEY_WRITE, &mut hkey) };
        if st != ERROR_SUCCESS {
            return Err("Could not open HKCU Run registry key".into());
        }
        let res = if enabled {
            let exe = std::env::current_exe().map_err(|e| e.to_string())?;
            let cmd = format!("\"{}\" --minimized", exe.display());
            let wide: Vec<u16> = cmd.encode_utf16().chain(std::iter::once(0)).collect();
            let bytes = unsafe {
                std::slice::from_raw_parts(wide.as_ptr() as *const u8, wide.len() * 2)
            };
            unsafe { RegSetValueExW(hkey, RUN_VAL, Some(0), REG_SZ, Some(bytes)) }
        } else {
            let st_del = unsafe { RegDeleteValueW(hkey, RUN_VAL) };
            // Ignore missing-value error when disabling
            if st_del.0 == 2 {
                ERROR_SUCCESS
            } else {
                st_del
            }
        };
        unsafe {
            let _ = RegCloseKey(hkey);
        }
        if res == ERROR_SUCCESS {
            Ok(())
        } else {
            Err(format!("Failed to update autostart registry value (code {})", res.0))
        }
    }
}

#[cfg(not(target_os = "windows"))]
mod imp {
    pub fn is_battery_saver_active() -> bool { false }
    pub fn is_session_locked() -> bool { false }
    pub fn is_foreground_fullscreen() -> bool { false }
    pub fn is_autostart_enabled() -> bool { false }
    pub fn set_autostart_enabled(_enabled: bool) -> Result<(), String> { Ok(()) }
}

pub fn query_power_state() -> PowerState {
    PowerState {
        battery_saver: imp::is_battery_saver_active(),
        fullscreen_app: imp::is_foreground_fullscreen(),
        session_locked: imp::is_session_locked(),
    }
}

pub fn is_autostart_enabled() -> bool {
    imp::is_autostart_enabled()
}

pub fn set_autostart_enabled(enabled: bool) -> Result<(), String> {
    imp::set_autostart_enabled(enabled)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn queries_power_and_autostart_cleanly() {
        let _pwr = query_power_state();
        let _auto = is_autostart_enabled();
    }
}
