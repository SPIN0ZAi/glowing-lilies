#![allow(unsafe_code)]

use serde::{Deserialize, Serialize};
use std::ffi::c_void;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SystemAppearanceState {
    pub is_windows_11_22h2_or_greater: bool,
    pub reduced_motion: bool,
    pub high_contrast: bool,
    pub transparency_enabled: bool,
}

#[cfg(target_os = "windows")]
mod imp {
    use super::*;
    use std::mem::size_of;
    use windows::Win32::Foundation::{ERROR_SUCCESS, HWND};
    use windows::Win32::Graphics::Dwm::{
        DwmExtendFrameIntoClientArea, DwmSetWindowAttribute, DWMWA_SYSTEMBACKDROP_TYPE,
        DWMWA_USE_IMMERSIVE_DARK_MODE, DWMWA_WINDOW_CORNER_PREFERENCE,
    };
    use windows::Win32::System::LibraryLoader::{GetModuleHandleW, GetProcAddress};
    use windows::Win32::System::Registry::{
        RegCloseKey, RegOpenKeyExW, RegQueryValueExW, HKEY, HKEY_CURRENT_USER, HKEY_LOCAL_MACHINE,
        KEY_READ, REG_VALUE_TYPE,
    };
    use windows::Win32::UI::Accessibility::HIGHCONTRASTA;
    use windows::Win32::UI::Controls::MARGINS;
    use windows::Win32::UI::WindowsAndMessaging::{
        SystemParametersInfoW, SPI_GETCLIENTAREAANIMATION, SPI_GETHIGHCONTRAST,
        SYSTEM_PARAMETERS_INFO_UPDATE_FLAGS,
    };
    use windows::core::{s, w, BOOL, PCSTR};

    const DWMSBT_NONE: i32 = 1;
    const DWMSBT_TRANSIENTWINDOW: i32 = 3; // Acrylic
    const DWMWCP_ROUND: i32 = 2;
    const WCA_ACCENT_POLICY: i32 = 19;
    const ACCENT_DISABLED: i32 = 0;
    const ACCENT_ENABLE_ACRYLICBLURBEHIND: i32 = 4;

    #[repr(C)]
    struct AccentPolicy {
        accent_state: i32,
        accent_flags: i32,
        gradient_color: u32,
        animation_id: i32,
    }

    #[repr(C)]
    struct WindowCompositionAttributeData {
        attribute: i32,
        data: *mut c_void,
        size_of_data: usize,
    }

    type SetWindowCompositionAttributeFn =
        unsafe extern "system" fn(HWND, *mut WindowCompositionAttributeData) -> i32;

    pub fn is_windows_11_22h2_or_greater() -> bool {
        let mut hkey = HKEY::default();
        let status = unsafe {
            RegOpenKeyExW(
                HKEY_LOCAL_MACHINE,
                w!(r"SOFTWARE\Microsoft\Windows NT\CurrentVersion"),
                Some(0),
                KEY_READ,
                &mut hkey,
            )
        };
        if status != ERROR_SUCCESS {
            return true;
        }
        let mut buf = [0u16; 32];
        let mut bytes = (buf.len() * 2) as u32;
        let mut ty = REG_VALUE_TYPE::default();
        let res = unsafe {
            RegQueryValueExW(
                hkey,
                w!("CurrentBuildNumber"),
                None,
                Some(&mut ty),
                Some(buf.as_mut_ptr() as *mut u8),
                Some(&mut bytes),
            )
        };
        unsafe {
            let _ = RegCloseKey(hkey);
        }
        if res == ERROR_SUCCESS {
            let len = buf.iter().position(|&c| c == 0).unwrap_or(buf.len());
            let s = String::from_utf16_lossy(&buf[..len]);
            if let Ok(build) = s.trim().parse::<u32>() {
                return build >= 22621;
            }
        }
        true
    }

    pub fn is_reduced_motion_enabled() -> bool {
        let mut anim_enabled = BOOL(1);
        let ok = unsafe {
            SystemParametersInfoW(
                SPI_GETCLIENTAREAANIMATION,
                0,
                Some((&mut anim_enabled as *mut BOOL) as *mut c_void),
                SYSTEM_PARAMETERS_INFO_UPDATE_FLAGS(0),
            )
        };
        ok.is_ok() && !anim_enabled.as_bool()
    }

    pub fn is_high_contrast_enabled() -> bool {
        let mut hc = HIGHCONTRASTA {
            cbSize: size_of::<HIGHCONTRASTA>() as u32,
            ..Default::default()
        };
        let ok = unsafe {
            SystemParametersInfoW(
                SPI_GETHIGHCONTRAST,
                hc.cbSize,
                Some((&mut hc as *mut HIGHCONTRASTA) as *mut c_void),
                SYSTEM_PARAMETERS_INFO_UPDATE_FLAGS(0),
            )
        };
        ok.is_ok() && (hc.dwFlags.0 & 1) != 0
    }

    pub fn is_transparency_enabled() -> bool {
        let mut hkey = HKEY::default();
        let status = unsafe {
            RegOpenKeyExW(
                HKEY_CURRENT_USER,
                w!(r"Software\Microsoft\Windows\CurrentVersion\Themes\Personalize"),
                Some(0),
                KEY_READ,
                &mut hkey,
            )
        };
        if status != ERROR_SUCCESS {
            return true;
        }
        let mut val: u32 = 1;
        let mut bytes = size_of::<u32>() as u32;
        let mut ty = REG_VALUE_TYPE::default();
        let res = unsafe {
            RegQueryValueExW(
                hkey,
                w!("EnableTransparency"),
                None,
                Some(&mut ty),
                Some((&mut val as *mut u32) as *mut u8),
                Some(&mut bytes),
            )
        };
        unsafe {
            let _ = RegCloseKey(hkey);
        }
        if res == ERROR_SUCCESS {
            val != 0
        } else {
            true
        }
    }

    pub fn query_system_appearance() -> SystemAppearanceState {
        let high_contrast = is_high_contrast_enabled();
        SystemAppearanceState {
            is_windows_11_22h2_or_greater: is_windows_11_22h2_or_greater(),
            reduced_motion: is_reduced_motion_enabled(),
            high_contrast,
            transparency_enabled: is_transparency_enabled() && !high_contrast,
        }
    }

    fn apply_wca_accent(hwnd: HWND, enable_blur: bool) {
        unsafe {
            if let Ok(user32) = GetModuleHandleW(w!("user32.dll")) {
                if let Some(proc) =
                    GetProcAddress(user32, PCSTR(s!("SetWindowCompositionAttribute").0))
                {
                    let func: SetWindowCompositionAttributeFn = std::mem::transmute(proc);
                    let mut accent = AccentPolicy {
                        accent_state: if enable_blur {
                            ACCENT_ENABLE_ACRYLICBLURBEHIND
                        } else {
                            ACCENT_DISABLED
                        },
                        accent_flags: if enable_blur { 2 } else { 0 },
                        gradient_color: if enable_blur { 0xB808_050B } else { 0 },
                        animation_id: 0,
                    };
                    let mut data = WindowCompositionAttributeData {
                        attribute: WCA_ACCENT_POLICY,
                        data: (&mut accent as *mut AccentPolicy) as *mut c_void,
                        size_of_data: size_of::<AccentPolicy>(),
                    };
                    let _ = func(hwnd, &mut data);
                }
            }
        }
    }

    pub fn apply_backdrop_raw(hwnd_val: isize) {
        if hwnd_val == 0 {
            return;
        }
        let hwnd = HWND(hwnd_val as *mut c_void);
        let appearance = query_system_appearance();
        let margins = MARGINS {
            cxLeftWidth: -1,
            cxRightWidth: -1,
            cyTopHeight: -1,
            cyBottomHeight: -1,
        };
        unsafe {
            let _ = DwmExtendFrameIntoClientArea(hwnd, &margins);
            let dark: i32 = 1;
            let _ = DwmSetWindowAttribute(
                hwnd,
                DWMWA_USE_IMMERSIVE_DARK_MODE,
                (&dark as *const i32) as *const c_void,
                size_of::<i32>() as u32,
            );
        }

        if appearance.is_windows_11_22h2_or_greater {
            let corner_pref: i32 = DWMWCP_ROUND;
            let backdrop_type: i32 = if appearance.transparency_enabled {
                DWMSBT_TRANSIENTWINDOW
            } else {
                DWMSBT_NONE
            };
            unsafe {
                let _ = DwmSetWindowAttribute(
                    hwnd,
                    DWMWA_WINDOW_CORNER_PREFERENCE,
                    (&corner_pref as *const i32) as *const c_void,
                    size_of::<i32>() as u32,
                );
                if DwmSetWindowAttribute(
                    hwnd,
                    DWMWA_SYSTEMBACKDROP_TYPE,
                    (&backdrop_type as *const i32) as *const c_void,
                    size_of::<i32>() as u32,
                )
                .is_ok()
                {
                    return;
                }
            }
        }
        apply_wca_accent(hwnd, appearance.transparency_enabled);
    }
}

#[cfg(not(target_os = "windows"))]
mod imp {
    use super::*;
    pub fn query_system_appearance() -> SystemAppearanceState {
        SystemAppearanceState {
            is_windows_11_22h2_or_greater: false,
            reduced_motion: false,
            high_contrast: false,
            transparency_enabled: false,
        }
    }
    pub fn apply_backdrop_raw(_hwnd_val: isize) {}
}

pub fn query_system_appearance() -> SystemAppearanceState {
    imp::query_system_appearance()
}

pub fn apply_main_backdrop(window: &tauri::WebviewWindow) {
    #[cfg(target_os = "windows")]
    if let Ok(hwnd) = window.hwnd() {
        imp::apply_backdrop_raw(hwnd.0 as isize);
    }
    #[cfg(not(target_os = "windows"))]
    let _ = window;
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn queries_system_appearance_without_panicking() {
        let state = query_system_appearance();
        if state.high_contrast {
            assert!(!state.transparency_enabled);
        }
    }
}
