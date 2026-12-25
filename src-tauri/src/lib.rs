// src-tauri/src/lib.rs
mod commands;

#[cfg(target_os = "macos")]
mod macos_menu;

use std::path::{Path, PathBuf};
use std::sync::Mutex;
use std::sync::atomic::{AtomicBool, Ordering};
use tauri::{Emitter, Manager};

#[tauri::command]
fn read_clipboard_plain_text(app: tauri::AppHandle) -> Result<String, String> {
    use tauri_plugin_clipboard_manager::ClipboardExt;
    app.clipboard().read_text().map_err(|e| e.to_string())
}

static PENDING_OPEN_FILES: Mutex<Vec<String>> = Mutex::new(Vec::new());
static FRONTEND_READY: AtomicBool = AtomicBool::new(false);

fn is_supported_doc_ext(path: &Path) -> bool {
    let ext = path
        .extension()
        .and_then(|s| s.to_str())
        .map(|s| s.to_lowercase())
        .unwrap_or_default();
    matches!(ext.as_str(), "md" | "markdown" | "mdz")
}

fn extract_supported_file_arg(raw_arg: &str, cwd: Option<&Path>) -> Option<String> {
    let trimmed = raw_arg.trim().trim_matches('"');
    if trimmed.is_empty() || trimmed.starts_with('-') {
        return None;
    }
    let mut path = PathBuf::from(trimmed);
    if path.is_relative() {
        if let Some(base) = cwd {
            path = base.join(path);
        }
    }
    if !path.is_file() || !is_supported_doc_ext(&path) {
        return None;
    }
    Some(path.to_string_lossy().to_string())
}

fn push_unique_paths(target: &mut Vec<String>, paths: Vec<String>) {
    for p in paths {
        if !target.contains(&p) {
            target.push(p);
        }
    }
}

fn focus_main_window<R: tauri::Runtime>(app: &tauri::AppHandle<R>) {
    if let Some(win) = app.get_webview_window("main") {
        let _ = win.unminimize();
        let _ = win.show();
        let _ = win.set_focus();
    }
}

fn queue_open_files<R: tauri::Runtime>(app: &tauri::AppHandle<R>, paths: Vec<String>) {
    if paths.is_empty() {
        return;
    }
    if FRONTEND_READY.load(Ordering::SeqCst) {
        focus_main_window(app);
        let _ = app.emit("finchmark:open-files", paths);
        return;
    }
    if let Ok(mut guard) = PENDING_OPEN_FILES.lock() {
        if FRONTEND_READY.load(Ordering::SeqCst) {
            drop(guard);
            focus_main_window(app);
            let _ = app.emit("finchmark:open-files", paths);
        } else {
            push_unique_paths(&mut guard, paths);
        }
    }
}

#[tauri::command]
fn consume_pending_open_files() -> Vec<String> {
    let mut guard = PENDING_OPEN_FILES.lock().unwrap_or_else(|e| e.into_inner());
    let pending = std::mem::take(&mut *guard);
    FRONTEND_READY.store(true, Ordering::SeqCst);
    pending
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_single_instance::init(|app, argv, cwd| {
            if FRONTEND_READY.load(Ordering::SeqCst) {
                focus_main_window(app);
            }
            let cwd_path = PathBuf::from(cwd);
            let paths: Vec<String> = argv
                .into_iter()
                .skip(1)
                .filter_map(|arg| extract_supported_file_arg(&arg, Some(&cwd_path)))
                .collect();
            queue_open_files(app, paths);
        }))
        .plugin(tauri_plugin_fs::init())
        // 注册 Tauri 插件
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_os::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_clipboard_manager::init())
        // 注册 Rust 命令
        .invoke_handler(tauri::generate_handler![
            // 剪切板
            read_clipboard_plain_text,
            commands::clipboard_ops::read_clipboard_payload,
            // 文件读写
            commands::file_ops::get_file_metadata,
            commands::file_ops::read_file,
            commands::file_ops::save_file,
            commands::file_ops::save_text_file,
            commands::file_ops::copy_file_overwrite,
            commands::file_ops::rename_file,
            commands::file_ops::list_directory_entries,
            commands::file_ops::open_containing_folder,
            commands::file_ops::inspect_image_file,
            commands::file_ops::copy_image_preserve_original,
            commands::file_ops::copy_images_for_migration,
            commands::file_ops::transcode_image_fallback,
            commands::file_ops::convert_special_image_asset,
            commands::file_ops::directory_exists,
            commands::file_ops::rename_directory,
            commands::file_ops::stage_draft_image,
            commands::file_ops::remove_draft_image_cache,
            commands::file_ops::save_clipboard_image_bytes,
            commands::file_ops::remove_temp_image_file,
            //另存为PDF
            commands::pdf_ops::export_pdf,
            #[cfg(target_os = "windows")]
            commands::pdf_ops::export_pdf_windows,
            #[cfg(target_os = "windows")]
            commands::pdf_ops::get_pdf_temp_dir,
            #[cfg(target_os = "windows")]
            commands::pdf_ops::cleanup_pdf_temp_dir,
            // 缓存
            commands::cache_ops::upsert_draft_cache,
            commands::cache_ops::remove_draft_cache,
            commands::cache_ops::clear_all_draft_cache,
            commands::cache_ops::list_draft_caches,
            // mdz格式解压和打包
            commands::mdz_ops::mdz_create_workspace,
            commands::mdz_ops::mdz_extract,
            commands::mdz_ops::mdz_pack,
            commands::mdz_ops::mdz_cleanup,
            commands::mdz_ops::mdz_cleanup_stale_workspaces,
            // 系统关联/右键打开传入的文件
            consume_pending_open_files,
            // macOS 原生菜单
            #[cfg(target_os = "macos")]
            macos_menu::set_macos_menu,
            #[cfg(target_os = "macos")]
            macos_menu::set_macos_menu_enabled,
        ])
        .setup(|app| {
            let cwd = std::env::current_dir().ok();
            let initial_paths: Vec<String> = std::env::args()
                .skip(1)
                .filter_map(|arg| extract_supported_file_arg(&arg, cwd.as_deref()))
                .collect();
            if !initial_paths.is_empty() {
                if let Ok(mut guard) = PENDING_OPEN_FILES.lock() {
                    push_unique_paths(&mut guard, initial_paths);
                }
            }

            #[cfg(target_os = "macos")]
            if let Err(err) = macos_menu::build_and_apply_menu(app.handle(), None) {
                eprintln!("初始化 macOS 原生菜单失败: {err}");
            }

            let handle = app.handle().clone();
            std::thread::spawn(move || {
                let _ = commands::mdz_ops::mdz_cleanup_stale_workspaces(handle, Some(24));
            });
            Ok(())
        })
        .build(tauri::generate_context!())
        .expect("error while building tauri application")
        .run(|app_handle, event| {
            #[cfg(target_os = "macos")]
            if let tauri::RunEvent::Opened { urls } = event {
                let paths: Vec<String> = urls
                    .into_iter()
                    .filter_map(|url| url.to_file_path().ok())
                    .filter(|p| p.is_file() && is_supported_doc_ext(p))
                    .map(|p| p.to_string_lossy().to_string())
                    .collect();
                queue_open_files(app_handle, paths);
            }
            #[cfg(not(target_os = "macos"))]
            let _ = (app_handle, event);
        });
}
