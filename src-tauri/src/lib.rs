use std::fs;
use std::path::PathBuf;
use tauri::menu::{Menu, MenuItem};
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::{Manager, WindowEvent};

fn get_progress_file_path() -> PathBuf {
    #[cfg(target_os = "windows")]
    {
        if let Ok(app_data) = std::env::var("APPDATA") {
            return PathBuf::from(app_data).join("Pomo").join("progress.json");
        }
    }

    if let Some(data_dir) = dirs::data_dir() {
        data_dir.join("Pomo").join("progress.json")
    } else {
        PathBuf::from("progress.json")
    }
}

#[tauri::command]
fn load_progress() -> Result<String, String> {
    let path = get_progress_file_path();
    if path.exists() {
        fs::read_to_string(&path).map_err(|e| format!("Failed to read {}: {}", path.display(), e))
    } else {
        Ok(String::new())
    }
}

#[tauri::command]
fn save_progress(progress_json: String) -> Result<(), String> {
    let path = get_progress_file_path();
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent).map_err(|e| format!("Failed to create directory {}: {}", parent.display(), e))?;
    }
    fs::write(&path, progress_json).map_err(|e| format!("Failed to write {}: {}", path.display(), e))?;
    Ok(())
}

#[tauri::command]
fn show_main_window(app_handle: tauri::AppHandle) -> Result<(), String> {
    if let Some(window) = app_handle.get_webview_window("main") {
        window.show().map_err(|e| e.to_string())?;
        window.unminimize().map_err(|e| e.to_string())?;
        window.set_focus().map_err(|e| e.to_string())?;
    }
    Ok(())
}

#[tauri::command]
fn toggle_popover(app_handle: tauri::AppHandle) -> Result<(), String> {
    if let Some(popover) = app_handle.get_webview_window("popover") {
        if popover.is_visible().unwrap_or(false) {
            popover.hide().map_err(|e| e.to_string())?;
        } else {
            popover.show().map_err(|e| e.to_string())?;
            popover.set_focus().map_err(|e| e.to_string())?;
        }
    }
    Ok(())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![
            load_progress,
            save_progress,
            show_main_window,
            toggle_popover
        ])
        .setup(|app| {
            // Build Tray Menu
            let show_i = MenuItem::with_id(app, "show", "Show Pomo", true, None::<&str>)?;
            let popover_i = MenuItem::with_id(app, "popover", "Companion Popover", true, None::<&str>)?;
            let quit_i = MenuItem::with_id(app, "quit", "Quit", true, None::<&str>)?;
            let menu = Menu::with_items(app, &[&show_i, &popover_i, &quit_i])?;

            // Setup Tray Icon
            let _tray = TrayIconBuilder::new()
                .icon(app.default_window_icon().unwrap().clone())
                .tooltip("Pomo")
                .menu(&menu)
                .on_menu_event(|app, event| match event.id.as_ref() {
                    "show" => {
                        let _ = show_main_window(app.clone());
                    }
                    "popover" => {
                        let _ = toggle_popover(app.clone());
                    }
                    "quit" => {
                        app.exit(0);
                    }
                    _ => {}
                })
                .on_tray_icon_event(|tray, event| {
                    if let TrayIconEvent::Click {
                        button: MouseButton::Left,
                        button_state: MouseButtonState::Up,
                        ..
                    } = event
                    {
                        let app = tray.app_handle();
                        let _ = toggle_popover(app.clone());
                    }
                })
                .build(app)?;

            // Main window behavior on close request (minimize to tray)
            if let Some(main_win) = app.get_webview_window("main") {
                let win_clone = main_win.clone();
                main_win.on_window_event(move |event| {
                    if let WindowEvent::CloseRequested { api, .. } = event {
                        api.prevent_close();
                        let _ = win_clone.hide();
                    }
                });
            }

            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running Pomo");
}
