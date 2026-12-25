// src-tauri/src/commands/pdf_ops.rs
// PDF 导出后端
// 分区 1：新方案：ironpress（跨平台默认）
// 分区 2：Windows 备选方案：WebView2 PrintToPdf（仅 Windows 编译，可整段删除）

// ============================================================
// 分区 1：新方案：ferri-pdf（跨平台默认，A4 自动分页）
// ============================================================

// 用 ferri-pdf 将 HTML 转为 A4 PDF（跨平台，自动分页）
#[tauri::command]
pub async fn export_pdf(
    html_content: String,
    output_path: String,
    base_dir: String,
) -> Result<(), String> {
    let result = tauri::async_runtime::spawn_blocking(move || {
        use ferri_pdf::{RenderOptions, render_html};
        use std::time::Instant;

        let t0 = Instant::now();

        let mut options = RenderOptions::default();
        options.print.fonts.system_fonts = true;
        if !base_dir.is_empty() {
            options.base = ferri_pdf::ResourceBase::from(base_dir.as_str());
            options.file_root = Some(std::path::PathBuf::from(&base_dir));
        }

        let t1 = Instant::now();
        let output = render_html(&html_content, &options).map_err(|e| format!("ferri-pdf: {e}"))?;
        let t2 = Instant::now();

        // 打印诊断（过滤前缀类 / Mermaid 生成的无害 CSS InvalidDeclaration）
        for diag in &output.diagnostics {
            let s = diag.to_string();
            if s.starts_with("CSS InvalidDeclaration") {
                continue;
            }
            eprintln!("[ferri-pdf] {s}");
        }

        std::fs::write(&output_path, &output.pdf).map_err(|e| format!("write pdf: {e}"))?;
        let t3 = Instant::now();

        eprintln!("[pdf-timing] options setup: {:?}", t1 - t0);
        eprintln!(
            "[pdf-timing] render_html: {:?} (pages = {})",
            t2 - t1,
            output.page_count
        );
        eprintln!("[pdf-timing] write file: {:?}", t3 - t2);
        eprintln!("[pdf-timing] TOTAL: {:?}", t3 - t0);

        Ok::<(), String>(())
    })
    .await
    .map_err(|e| format!("task join error: {e}"))?;

    result
}

// ============================================================
// 分区 2：Windows 备选方案：WebView2 PrintToPdf（仅 Windows 编译）
// 删除时整段删掉本分区即可
// ============================================================

#[cfg(target_os = "windows")]
use std::sync::{Arc, Mutex};
#[cfg(target_os = "windows")]
use std::time::Duration;
#[cfg(target_os = "windows")]
use tauri::webview::PageLoadEvent;
#[cfg(target_os = "windows")]
use tauri::{AppHandle, Manager};
#[cfg(target_os = "windows")]
use tauri::{WebviewUrl, WebviewWindow, WebviewWindowBuilder};

// 获取/创建 PDF 临时目录（Windows 备选方案使用）
#[cfg(target_os = "windows")]
#[tauri::command]
pub fn get_pdf_temp_dir(app: AppHandle) -> Result<String, String> {
    let dir = app
        .path()
        .app_data_dir()
        .map_err(|e| format!("app_data_dir: {e}"))?
        .join("pdf-temp");
    std::fs::create_dir_all(&dir).map_err(|e| format!("create dir: {e}"))?;
    Ok(dir.to_string_lossy().to_string())
}

// 清理 PDF 临时目录（Windows 备选方案使用）
#[cfg(target_os = "windows")]
#[tauri::command]
pub fn cleanup_pdf_temp_dir(app: AppHandle) -> Result<(), String> {
    let dir = app
        .path()
        .app_data_dir()
        .map_err(|e| format!("app_data_dir: {e}"))?
        .join("pdf-temp");
    if dir.exists() {
        std::fs::remove_dir_all(&dir).map_err(|e| format!("cleanup: {e}"))?;
    }
    Ok(())
}

// 用 WebView2 PrintToPdf 导出 PDF（仅 Windows，备选方案）
#[cfg(target_os = "windows")]
#[tauri::command]
pub async fn export_pdf_windows(
    app: AppHandle,
    html_path: String,
    output_path: String,
) -> Result<(), String> {
    let label = format!("pdf-export-{}", std::process::id());
    let file_url =
        tauri::Url::from_file_path(&html_path).map_err(|_| "invalid html_path".to_string())?;
    let url = WebviewUrl::External(file_url);

    let (win_tx, mut win_rx) = tauri::async_runtime::channel::<Result<WebviewWindow, String>>(1);
    let (loaded_tx, mut loaded_rx) = tauri::async_runtime::channel::<()>(1);

    let app_for_main = app.clone();
    let label_for_main = label.clone();
    app.run_on_main_thread(move || {
        let result = WebviewWindowBuilder::new(&app_for_main, &label_for_main, url)
            .visible(false)
            .on_page_load(move |_win, payload| {
                if matches!(payload.event(), PageLoadEvent::Finished) {
                    let _ = loaded_tx.try_send(());
                }
            })
            .build()
            .map_err(|e| format!("build window: {e}"));
        let _ = win_tx.try_send(result);
    })
    .map_err(|e| format!("run_on_main_thread: {e}"))?;

    let window = win_rx
        .recv()
        .await
        .ok_or_else(|| "window channel dropped".to_string())??;

    loaded_rx
        .recv()
        .await
        .ok_or_else(|| "load signal dropped".to_string())?;

    tauri::async_runtime::spawn_blocking(|| {
        std::thread::sleep(Duration::from_millis(300));
    })
    .await
    .ok();

    let (pdf_tx, mut pdf_rx) = tauri::async_runtime::channel::<Result<(), String>>(1);
    let pdf_tx_arc = Arc::new(Mutex::new(Some(pdf_tx)));

    let tx_for_handler = pdf_tx_arc.clone();
    let tx_for_err = pdf_tx_arc.clone();
    let output_for_cb = output_path.clone();

    window
        .with_webview(move |platform| unsafe {
            use webview2_com::Microsoft::Web::WebView2::Win32::{
                ICoreWebView2_7, ICoreWebView2Environment6, ICoreWebView2PrintSettings,
            };
            use webview2_com::PrintToPdfCompletedHandler;
            use windows_core::{HSTRING, Interface};

            let send_err = |msg: String| {
                if let Some(tx) = tx_for_err.lock().unwrap().take() {
                    let _ = tx.try_send(Err(msg));
                }
            };

            let controller = platform.controller();
            let webview = match controller.CoreWebView2() {
                Ok(w) => w,
                Err(e) => {
                    send_err(format!("CoreWebView2: {e}"));
                    return;
                }
            };
            let webview7: ICoreWebView2_7 = match webview.cast() {
                Ok(w) => w,
                Err(e) => {
                    send_err(format!("cast _7: {e}"));
                    return;
                }
            };

            let settings: Option<ICoreWebView2PrintSettings> = (|| {
                let env = webview7.Environment().ok()?;
                let env6: ICoreWebView2Environment6 = env.cast().ok()?;
                let s = env6.CreatePrintSettings().ok()?;
                let _ = s.SetShouldPrintHeaderAndFooter(false);
                let _ = s.SetShouldPrintBackgrounds(true);
                let _ = s.SetPageWidth(8.27);
                let _ = s.SetPageHeight(11.69);
                let _ = s.SetMarginTop(0.354);
                let _ = s.SetMarginBottom(0.354);
                let _ = s.SetMarginLeft(0.591);
                let _ = s.SetMarginRight(0.591);
                Some(s)
            })();

            let path_h = HSTRING::from(output_for_cb.as_str());
            let handler = PrintToPdfCompletedHandler::create(Box::new(move |hr, is_ok| {
                let msg = if is_ok {
                    Ok(())
                } else {
                    Err(format!("PrintToPdf: {hr:?}"))
                };
                if let Some(tx) = tx_for_handler.lock().unwrap().take() {
                    let _ = tx.try_send(msg);
                }
                Ok(())
            }));

            if let Err(e) = webview7.PrintToPdf(&path_h, settings.as_ref(), &handler) {
                if let Some(tx) = tx_for_err.lock().unwrap().take() {
                    let _ = tx.try_send(Err(format!("PrintToPdf call: {e}")));
                }
            }
        })
        .map_err(|e| format!("with_webview: {e}"))?;

    let result = pdf_rx
        .recv()
        .await
        .ok_or_else(|| "pdf channel dropped".to_string())?;

    let _ = window.close();

    result
}
