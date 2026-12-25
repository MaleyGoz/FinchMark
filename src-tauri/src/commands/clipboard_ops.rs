// src-tauri/src/commands/clipboard_ops.rs
use serde::Serialize;
use tauri::AppHandle;
use tauri_plugin_clipboard_manager::ClipboardExt;

#[derive(Serialize)]
pub struct ClipboardPayload {
    pub text: String,
    pub html: String,
    pub markdown: String,
}

#[cfg(windows)]
fn read_windows_html_format() -> String {
    use std::ffi::CString;
    use std::ptr;
    use windows_sys::Win32::Foundation::HANDLE;
    use windows_sys::Win32::System::DataExchange::{
        CloseClipboard, GetClipboardData, IsClipboardFormatAvailable, OpenClipboard,
        RegisterClipboardFormatA,
    };
    use windows_sys::Win32::System::Memory::{GlobalLock, GlobalSize, GlobalUnlock};

    unsafe {
        if OpenClipboard(ptr::null_mut()) == 0 {
            return String::new();
        }

        let format_name = match CString::new("HTML Format") {
            Ok(s) => s,
            Err(_) => {
                CloseClipboard();
                return String::new();
            }
        };

        let cf_html = RegisterClipboardFormatA(format_name.as_ptr() as *const u8);
        if cf_html == 0 || IsClipboardFormatAvailable(cf_html) == 0 {
            CloseClipboard();
            return String::new();
        }

        let handle: HANDLE = GetClipboardData(cf_html);
        if handle.is_null() {
            CloseClipboard();
            return String::new();
        }

        let locked = GlobalLock(handle) as *const u8;
        if locked.is_null() {
            CloseClipboard();
            return String::new();
        }

        let size = GlobalSize(handle);
        let raw_slice = std::slice::from_raw_parts(locked, size);
        let raw_str = String::from_utf8_lossy(raw_slice);
        let clean_raw = raw_str.trim_end_matches('\0');

        // Windows CF_HTML 头部包含 StartHTML:数字 和 EndHTML:数字（字节偏移）
        let start_html = clean_raw
            .lines()
            .find_map(|line| line.strip_prefix("StartHTML:"))
            .and_then(|v| v.trim().parse::<usize>().ok());
        let end_html = clean_raw
            .lines()
            .find_map(|line| line.strip_prefix("EndHTML:"))
            .and_then(|v| v.trim().parse::<usize>().ok());

        let bytes = clean_raw.as_bytes();
        let extracted = match (start_html, end_html) {
            (Some(s), Some(e)) if s < e && e <= bytes.len() => {
                String::from_utf8_lossy(&bytes[s..e]).to_string()
            }
            _ => {
                if let Some(idx) = clean_raw.find('<') {
                    clean_raw[idx..].to_string()
                } else {
                    String::new()
                }
            }
        };

        GlobalUnlock(handle);
        CloseClipboard();

        extracted.trim().to_string()
    }
}

#[cfg(not(windows))]
fn read_windows_html_format() -> String {
    String::new()
}

// 读取 Chromium 写入的自定义剪贴板格式 "text/markdown"（纯 UTF-8 文本，非 CF_HTML 头部格式）
#[cfg(windows)]
fn read_windows_markdown_format() -> String {
    use std::ffi::CString;
    use std::ptr;
    use windows_sys::Win32::Foundation::HANDLE;
    use windows_sys::Win32::System::DataExchange::{
        CloseClipboard, GetClipboardData, IsClipboardFormatAvailable, OpenClipboard,
        RegisterClipboardFormatA,
    };
    use windows_sys::Win32::System::Memory::{GlobalLock, GlobalSize, GlobalUnlock};

    unsafe {
        if OpenClipboard(ptr::null_mut()) == 0 {
            return String::new();
        }

        let format_name = match CString::new("text/markdown") {
            Ok(s) => s,
            Err(_) => {
                CloseClipboard();
                return String::new();
            }
        };

        let cf_markdown = RegisterClipboardFormatA(format_name.as_ptr() as *const u8);
        if cf_markdown == 0 || IsClipboardFormatAvailable(cf_markdown) == 0 {
            CloseClipboard();
            return String::new();
        }

        let handle: HANDLE = GetClipboardData(cf_markdown);
        if handle.is_null() {
            CloseClipboard();
            return String::new();
        }

        let locked = GlobalLock(handle) as *const u8;
        if locked.is_null() {
            CloseClipboard();
            return String::new();
        }

        let size = GlobalSize(handle);
        let raw_slice = std::slice::from_raw_parts(locked, size);
        let raw_str = String::from_utf8_lossy(raw_slice);
        // text/markdown 直接是 UTF-8 纯文本；GlobalSize 可能返回对齐填充的额外 \0
        let extracted = raw_str.trim_end_matches('\0').to_string();

        GlobalUnlock(handle);
        CloseClipboard();

        extracted
    }
}

#[cfg(not(windows))]
fn read_windows_markdown_format() -> String {
    String::new()
}

#[tauri::command]
pub fn read_clipboard_payload(app: AppHandle) -> Result<ClipboardPayload, String> {
    let text = app.clipboard().read_text().unwrap_or_default();
    let html = read_windows_html_format();
    let markdown = read_windows_markdown_format();
    Ok(ClipboardPayload {
        text,
        html,
        markdown,
    })
}
