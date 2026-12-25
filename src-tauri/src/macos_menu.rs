// src-tauri/src/macos_menu.rs

use serde::Deserialize;
use std::collections::HashMap;
use std::sync::{Mutex, OnceLock};
use tauri::menu::{Menu, MenuEvent, MenuItem, PredefinedMenuItem, Submenu};
use tauri::{AppHandle, Emitter, Manager, Runtime};

pub const MENU_ACTION_EVENT: &str = "finchmark:menu-action";

// 固定菜单 ID（切换语言时保持不变，避免事件监听与状态映射失效）
pub const ID_APP_ABOUT: &str = "app.about";
pub const ID_APP_CHECK_UPDATES: &str = "app.checkUpdates";
pub const ID_APP_SETTINGS: &str = "app.settings";

pub const ID_FILE_NEW: &str = "file.new";
pub const ID_FILE_OPEN: &str = "file.open";
pub const ID_FILE_SAVE: &str = "file.save";
pub const ID_FILE_SAVE_AS: &str = "file.saveAs";
pub const ID_FILE_EXPORT_PDF: &str = "file.exportPdf";
pub const ID_FILE_EXPORT_HTML: &str = "file.exportHtml";
pub const ID_FILE_CLOSE: &str = "file.close";

pub const ID_HELP_DOCS: &str = "help.docs";

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MacosMenuLabels {
    pub app_name: Option<String>,
    pub about: Option<String>,
    pub check_updates: Option<String>,
    pub settings: Option<String>,

    pub file_menu: Option<String>,
    pub new_tab: Option<String>,
    pub open: Option<String>,
    pub save: Option<String>,
    pub save_as: Option<String>,
    pub export_pdf: Option<String>,
    pub export_html: Option<String>,
    pub close_tab: Option<String>,

    pub edit_menu: Option<String>,
    pub undo: Option<String>,
    pub redo: Option<String>,
    pub cut: Option<String>,
    pub copy: Option<String>,
    pub paste: Option<String>,
    pub select_all: Option<String>,

    pub window_menu: Option<String>,
    pub minimize: Option<String>,
    pub zoom: Option<String>,
    pub close_window: Option<String>,

    pub hide: Option<String>,
    pub hide_others: Option<String>,
    pub show_all: Option<String>,
    pub quit: Option<String>,

    pub help_menu: Option<String>,
    pub help_docs: Option<String>,
}

#[derive(Debug, Clone, Default, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MacosMenuEnabledState {
    pub check_updates: Option<bool>,
    pub save: Option<bool>,
    pub save_as: Option<bool>,
    pub export_pdf: Option<bool>,
    pub export_html: Option<bool>,
    pub close_tab: Option<bool>,
}

struct MenuItemRegistry<R: Runtime> {
    items: HashMap<String, MenuItem<R>>,
    last_enabled: HashMap<String, bool>,
}

static MENU_EVENT_LISTENER_INSTALLED: OnceLock<()> = OnceLock::new();

fn registry_mutex<R: Runtime>() -> &'static Mutex<MenuItemRegistry<R>> {
    struct TypedSlot<R: Runtime>(Mutex<MenuItemRegistry<R>>);

    static SLOT: OnceLock<Box<dyn std::any::Any + Send + Sync>> = OnceLock::new();
    let any = SLOT.get_or_init(|| {
        Box::new(TypedSlot::<R>(Mutex::new(MenuItemRegistry {
            items: HashMap::new(),
            last_enabled: HashMap::new(),
        })))
    });

    &any.as_ref()
        .downcast_ref::<TypedSlot<R>>()
        .expect("MenuItemRegistry runtime mismatch")
        .0
}

fn non_empty_or(val: Option<String>, fallback: &str) -> String {
    match val {
        Some(s) => {
            let trimmed = s.trim();
            if trimmed.is_empty() {
                fallback.to_string()
            } else {
                trimmed.to_string()
            }
        }
        None => fallback.to_string(),
    }
}

fn register_custom_item<R: Runtime>(
    app: &AppHandle<R>,
    id: &str,
    label: &str,
    accelerator: Option<&str>,
    default_enabled: bool,
    new_items: &mut HashMap<String, MenuItem<R>>,
) -> Result<MenuItem<R>, String> {
    let item = MenuItem::with_id(app, id, label, true, accelerator).map_err(|e| e.to_string())?;
    let prev_enabled = {
        let guard = registry_mutex::<R>().lock().map_err(|e| e.to_string())?;
        guard
            .last_enabled
            .get(id)
            .copied()
            .unwrap_or(default_enabled)
    };
    let _ = item.set_enabled(prev_enabled);
    new_items.insert(id.to_string(), item.clone());
    Ok(item)
}

fn install_menu_event_listener_once<R: Runtime>(app: &AppHandle<R>) {
    MENU_EVENT_LISTENER_INSTALLED.get_or_init(|| {
        let handle = app.clone();
        app.on_menu_event(move |_app, event: MenuEvent| {
            let id = event.id().as_ref();
            let is_custom = matches!(
                id,
                ID_APP_ABOUT
                    | ID_APP_CHECK_UPDATES
                    | ID_APP_SETTINGS
                    | ID_FILE_NEW
                    | ID_FILE_OPEN
                    | ID_FILE_SAVE
                    | ID_FILE_SAVE_AS
                    | ID_FILE_EXPORT_PDF
                    | ID_FILE_EXPORT_HTML
                    | ID_FILE_CLOSE
                    | ID_HELP_DOCS
            );
            if is_custom {
                let _ = handle.emit(MENU_ACTION_EVENT, id);
            }
        });
    });
}

pub fn build_and_apply_menu<R: Runtime>(
    app: &AppHandle<R>,
    labels: Option<MacosMenuLabels>,
) -> Result<(), String> {
    let labels = labels.unwrap_or(MacosMenuLabels {
        app_name: None,
        about: None,
        check_updates: None,
        settings: None,
        file_menu: None,
        new_tab: None,
        open: None,
        save: None,
        save_as: None,
        export_pdf: None,
        export_html: None,
        close_tab: None,
        edit_menu: None,
        undo: None,
        redo: None,
        cut: None,
        copy: None,
        paste: None,
        select_all: None,
        window_menu: None,
        minimize: None,
        zoom: None,
        close_window: None,
        hide: None,
        hide_others: None,
        show_all: None,
        quit: None,
        help_menu: None,
        help_docs: None,
    });

    let app_name = non_empty_or(labels.app_name, "FinchMark");
    let about_label = non_empty_or(labels.about, "About FinchMark");
    let check_updates_label = non_empty_or(labels.check_updates, "Check for Updates...");
    let settings_label = non_empty_or(labels.settings, "Settings...");

    let file_menu_label = non_empty_or(labels.file_menu, "File");
    let new_tab_label = non_empty_or(labels.new_tab, "New Tab");
    let open_label = non_empty_or(labels.open, "Open...");
    let save_label = non_empty_or(labels.save, "Save");
    let save_as_label = non_empty_or(labels.save_as, "Save As...");
    let export_pdf_label = non_empty_or(labels.export_pdf, "Export PDF...");
    let export_html_label = non_empty_or(labels.export_html, "Export HTML...");
    let close_tab_label = non_empty_or(labels.close_tab, "Close Tab");

    let edit_menu_label = non_empty_or(labels.edit_menu, "Edit");
    let undo_label = labels
        .undo
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty());
    let redo_label = labels
        .redo
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty());
    let cut_label = labels
        .cut
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty());
    let copy_label = labels
        .copy
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty());
    let paste_label = labels
        .paste
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty());
    let select_all_label = labels
        .select_all
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty());

    let window_menu_label = non_empty_or(labels.window_menu, "Window");
    let minimize_label = non_empty_or(labels.minimize, "Minimize");
    let zoom_label = non_empty_or(labels.zoom, "Zoom");
    let close_window_label = non_empty_or(labels.close_window, "Close Window");

    let hide_fallback = format!("Hide {}", app_name);
    let quit_fallback = format!("Quit {}", app_name);
    let hide_label = non_empty_or(labels.hide, &hide_fallback);
    let hide_others_label = non_empty_or(labels.hide_others, "Hide Others");
    let show_all_label = non_empty_or(labels.show_all, "Show All");
    let quit_label = non_empty_or(labels.quit, &quit_fallback);

    let help_docs_label = non_empty_or(labels.help_docs, "User Guide");

    let mut new_items: HashMap<String, MenuItem<R>> = HashMap::new();

    // 1. App 菜单（FinchMark）
    let about_item =
        register_custom_item(app, ID_APP_ABOUT, &about_label, None, true, &mut new_items)?;
    let check_updates_item = register_custom_item(
        app,
        ID_APP_CHECK_UPDATES,
        &check_updates_label,
        None,
        true,
        &mut new_items,
    )?;
    let help_docs_item = register_custom_item(
        app,
        ID_HELP_DOCS,
        &help_docs_label,
        None,
        true,
        &mut new_items,
    )?;
    let settings_item = register_custom_item(
        app,
        ID_APP_SETTINGS,
        &settings_label,
        Some("CmdOrCtrl+,"),
        true,
        &mut new_items,
    )?;

    let app_submenu = Submenu::with_items(
        app,
        &app_name,
        true,
        &[
            &about_item,
            &check_updates_item,
            &help_docs_item,
            &PredefinedMenuItem::separator(app).map_err(|e| e.to_string())?,
            &settings_item,
            &PredefinedMenuItem::separator(app).map_err(|e| e.to_string())?,
            &PredefinedMenuItem::hide(app, Some(hide_label.as_str())).map_err(|e| e.to_string())?,
            &PredefinedMenuItem::hide_others(app, Some(hide_others_label.as_str()))
                .map_err(|e| e.to_string())?,
            &PredefinedMenuItem::show_all(app, Some(show_all_label.as_str()))
                .map_err(|e| e.to_string())?,
            &PredefinedMenuItem::separator(app).map_err(|e| e.to_string())?,
            &PredefinedMenuItem::quit(app, Some(quit_label.as_str())).map_err(|e| e.to_string())?,
        ],
    )
    .map_err(|e| e.to_string())?;

    // 2. File 菜单
    let new_item = register_custom_item(
        app,
        ID_FILE_NEW,
        &new_tab_label,
        Some("CmdOrCtrl+T"),
        true,
        &mut new_items,
    )?;
    let open_item = register_custom_item(
        app,
        ID_FILE_OPEN,
        &open_label,
        Some("CmdOrCtrl+O"),
        true,
        &mut new_items,
    )?;
    let save_item = register_custom_item(
        app,
        ID_FILE_SAVE,
        &save_label,
        Some("CmdOrCtrl+S"),
        false,
        &mut new_items,
    )?;
    let save_as_item = register_custom_item(
        app,
        ID_FILE_SAVE_AS,
        &save_as_label,
        Some("CmdOrCtrl+Shift+S"),
        false,
        &mut new_items,
    )?;
    let export_pdf_item = register_custom_item(
        app,
        ID_FILE_EXPORT_PDF,
        &export_pdf_label,
        Some("CmdOrCtrl+P"),
        false,
        &mut new_items,
    )?;
    let export_html_item = register_custom_item(
        app,
        ID_FILE_EXPORT_HTML,
        &export_html_label,
        None,
        false,
        &mut new_items,
    )?;
    let close_item = register_custom_item(
        app,
        ID_FILE_CLOSE,
        &close_tab_label,
        Some("CmdOrCtrl+W"),
        false,
        &mut new_items,
    )?;

    let file_submenu = Submenu::with_items(
        app,
        &file_menu_label,
        true,
        &[
            &new_item,
            &open_item,
            &PredefinedMenuItem::separator(app).map_err(|e| e.to_string())?,
            &save_item,
            &save_as_item,
            &export_pdf_item,
            &export_html_item,
            &PredefinedMenuItem::separator(app).map_err(|e| e.to_string())?,
            &close_item,
        ],
    )
    .map_err(|e| e.to_string())?;

    // 3. Edit 菜单（全部原生 PredefinedMenuItem，保住输入法/剪贴板/撤销栈）
    let edit_submenu = Submenu::with_items(
        app,
        &edit_menu_label,
        true,
        &[
            &PredefinedMenuItem::undo(app, undo_label).map_err(|e| e.to_string())?,
            &PredefinedMenuItem::redo(app, redo_label).map_err(|e| e.to_string())?,
            &PredefinedMenuItem::separator(app).map_err(|e| e.to_string())?,
            &PredefinedMenuItem::cut(app, cut_label).map_err(|e| e.to_string())?,
            &PredefinedMenuItem::copy(app, copy_label).map_err(|e| e.to_string())?,
            &PredefinedMenuItem::paste(app, paste_label).map_err(|e| e.to_string())?,
            &PredefinedMenuItem::select_all(app, select_all_label).map_err(|e| e.to_string())?,
        ],
    )
    .map_err(|e| e.to_string())?;

    // 4. Window 菜单
    let window_submenu = Submenu::with_items(
        app,
        &window_menu_label,
        true,
        &[
            &PredefinedMenuItem::minimize(app, Some(minimize_label.as_str()))
                .map_err(|e| e.to_string())?,
            &PredefinedMenuItem::maximize(app, Some(zoom_label.as_str()))
                .map_err(|e| e.to_string())?,
            &PredefinedMenuItem::separator(app).map_err(|e| e.to_string())?,
            &PredefinedMenuItem::close_window(app, Some(close_window_label.as_str()))
                .map_err(|e| e.to_string())?,
        ],
    )
    .map_err(|e| e.to_string())?;

    let menu = Menu::with_items(
        app,
        &[&app_submenu, &file_submenu, &edit_submenu, &window_submenu],
    )
    .map_err(|e| e.to_string())?;

    app.set_menu(menu).map_err(|e| e.to_string())?;

    install_menu_event_listener_once(app);

    {
        let mut guard = registry_mutex::<R>().lock().map_err(|e| e.to_string())?;
        guard.items = new_items;
    }

    // 若已有主窗口，确保菜单栏已绑定
    if let Some(win) = app.get_webview_window("main") {
        let _ = win.set_focus();
    }

    Ok(())
}

pub fn apply_enabled_state<R: Runtime>(state: MacosMenuEnabledState) -> Result<(), String> {
    let updates: Vec<(&str, Option<bool>)> = vec![
        (ID_APP_CHECK_UPDATES, state.check_updates),
        (ID_FILE_SAVE, state.save),
        (ID_FILE_SAVE_AS, state.save_as),
        (ID_FILE_EXPORT_PDF, state.export_pdf),
        (ID_FILE_EXPORT_HTML, state.export_html),
        (ID_FILE_CLOSE, state.close_tab),
    ];

    let guard = registry_mutex::<R>().lock().map_err(|e| e.to_string())?;
    let mut last_enabled = guard.last_enabled.clone();

    for (id, opt_enabled) in updates {
        if let Some(enabled) = opt_enabled {
            last_enabled.insert(id.to_string(), enabled);
            if let Some(item) = guard.items.get(id) {
                let _ = item.set_enabled(enabled);
            }
        }
    }

    drop(guard);
    let mut guard = registry_mutex::<R>().lock().map_err(|e| e.to_string())?;
    guard.last_enabled = last_enabled;
    Ok(())
}

#[tauri::command]
pub fn set_macos_menu(app: AppHandle, labels: MacosMenuLabels) -> Result<(), String> {
    build_and_apply_menu(&app, Some(labels))
}

#[tauri::command]
pub fn set_macos_menu_enabled(state: MacosMenuEnabledState) -> Result<(), String> {
    apply_enabled_state::<tauri::Wry>(state)
}
