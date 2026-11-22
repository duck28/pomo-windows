use serde::{Deserialize, Serialize};
use std::fs;
use std::io::Write;
use std::path::{Path, PathBuf};
use std::sync::Mutex;
use std::time::{Duration, Instant};
use tauri::menu::{Menu, MenuItem};
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::{Emitter, LogicalSize, Manager, PhysicalPosition, Position, Size, State, WindowEvent};

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
struct AppPrefs {
    hide_in_tray: bool,
}

impl Default for AppPrefs {
    fn default() -> Self {
        Self { hide_in_tray: true }
    }
}

struct RuntimeInner {
    hide_in_tray: bool,
    last_popover_blur: Option<Instant>,
    suppress_blur_until: Option<Instant>,
    last_tray_anchor: Option<(f64, f64)>,
}

struct AppRuntimeState(Mutex<RuntimeInner>);

impl AppRuntimeState {
    fn new(hide_in_tray: bool) -> Self {
        Self(Mutex::new(RuntimeInner {
            hide_in_tray,
            last_popover_blur: None,
            suppress_blur_until: None,
            last_tray_anchor: None,
        }))
    }
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
struct ReactionPayload {
    started_at: f64,
    grew: bool,
}

fn get_pomo_data_dir() -> PathBuf {
    #[cfg(target_os = "windows")]
    {
        if let Ok(app_data) = std::env::var("APPDATA") {
            return PathBuf::from(app_data).join("Pomo");
        }
    }

    if let Some(data_dir) = dirs::data_dir() {
        data_dir.join("Pomo")
    } else {
        PathBuf::from(".")
    }
}

fn get_progress_file_path() -> PathBuf {
    get_pomo_data_dir().join("progress.json")
}

fn get_prefs_file_path() -> PathBuf {
    get_pomo_data_dir().join("prefs.json")
}

fn write_file_atomic(path: &Path, contents: &str) -> Result<(), String> {
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent)
            .map_err(|e| format!("Failed to create directory {}: {}", parent.display(), e))?;
    }
    let tmp_path = path.with_extension("json.tmp");
    {
        let mut file = fs::File::create(&tmp_path)
            .map_err(|e| format!("Failed to create temp file {}: {}", tmp_path.display(), e))?;
        file.write_all(contents.as_bytes())
            .map_err(|e| format!("Failed to write temp file {}: {}", tmp_path.display(), e))?;
        file.sync_all()
            .map_err(|e| format!("Failed to flush temp file {}: {}", tmp_path.display(), e))?;
    }
    fs::rename(&tmp_path, path)
        .map_err(|e| format!("Failed to save {}: {}", path.display(), e))?;
    Ok(())
}

fn load_prefs_from(path: &Path) -> AppPrefs {
    if let Ok(raw) = fs::read_to_string(path) {
        if let Ok(parsed) = serde_json::from_str::<AppPrefs>(&raw) {
            return parsed;
        }
    }
    AppPrefs::default()
}

fn save_prefs_to(path: &Path, prefs: &AppPrefs) -> Result<(), String> {
    let json = serde_json::to_string_pretty(prefs).map_err(|e| e.to_string())?;
    write_file_atomic(path, &json)
}

#[derive(Debug, Clone, Copy)]
struct WorkRect {
    x: i32,
    y: i32,
    w: i32,
    h: i32,
}

fn clamp_popover_position(
    anchor: Option<(f64, f64)>,
    pop_size: (i32, i32),
    work: WorkRect,
    margin: i32,
) -> (i32, i32) {
    let (pop_w, pop_h) = pop_size;
    let min_x = work.x + margin;
    let max_x = (work.x + work.w - pop_w - margin).max(min_x);
    let min_y = work.y + margin;
    let max_y = (work.y + work.h - pop_h - margin).max(min_y);

    let (raw_x, raw_y) = match anchor {
        Some((ax, ay)) => {
            let centered_x = (ax.round() as i32) - (pop_w / 2);
            let preferred_y = if ay >= (work.y + work.h / 2) as f64 {
                max_y
            } else {
                min_y
            };
            (centered_x, preferred_y)
        }
        None => (max_x, max_y),
    };

    (raw_x.clamp(min_x, max_x), raw_y.clamp(min_y, max_y))
}

fn position_popover_near_anchor(
    app_handle: &tauri::AppHandle,
    popover: &tauri::WebviewWindow,
    anchor_override: Option<(f64, f64)>,
) {
    let anchor = anchor_override.or_else(|| {
        app_handle
            .state::<AppRuntimeState>()
            .0
            .lock()
            .ok()
            .and_then(|g| g.last_tray_anchor)
    });

    let monitors = app_handle.available_monitors().unwrap_or_default();
    let target_monitor = anchor
        .and_then(|(ax, ay)| {
            monitors.iter().find(|m| {
                let p = m.position();
                let s = m.size();
                ax >= p.x as f64
                    && ax <= (p.x + s.width as i32) as f64
                    && ay >= p.y as f64
                    && ay <= (p.y + s.height as i32) as f64
            })
        })
        .cloned()
        .or_else(|| popover.current_monitor().ok().flatten())
        .or_else(|| app_handle.primary_monitor().ok().flatten());

    let Some(monitor) = target_monitor else {
        return;
    };

    let work = monitor.work_area();
    let scale = monitor.scale_factor();
    let margin = (12.0 * scale).round() as i32;
    let pop_size = popover
        .outer_size()
        .or_else(|_| popover.inner_size())
        .unwrap_or_else(|_| tauri::PhysicalSize::new((328.0 * scale) as u32, (556.0 * scale) as u32));

    let (x, y) = clamp_popover_position(
        anchor,
        (pop_size.width as i32, pop_size.height as i32),
        WorkRect {
            x: work.position.x,
            y: work.position.y,
            w: work.size.width as i32,
            h: work.size.height as i32,
        },
        margin,
    );
    let _ = popover.set_position(Position::Physical(PhysicalPosition::new(x, y)));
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
fn save_progress(app_handle: tauri::AppHandle, progress_json: String) -> Result<(), String> {
    let path = get_progress_file_path();
    write_file_atomic(&path, &progress_json)?;
    let _ = app_handle.emit("pomo://state-updated", &progress_json);
    Ok(())
}

#[tauri::command]
fn broadcast_reaction(app_handle: tauri::AppHandle, started_at: f64, grew: bool) -> Result<(), String> {
    app_handle
        .emit("pomo://reaction", ReactionPayload { started_at, grew })
        .map_err(|e| e.to_string())
}

#[tauri::command]
fn show_main_window(app_handle: tauri::AppHandle) -> Result<(), String> {
    if let Some(popover) = app_handle.get_webview_window("popover") {
        if popover.is_visible().unwrap_or(false) {
            let _ = popover.hide();
        }
    }
    if let Some(window) = app_handle.get_webview_window("main") {
        window.show().map_err(|e| e.to_string())?;
        window.unminimize().map_err(|e| e.to_string())?;
        window.set_focus().map_err(|e| e.to_string())?;
    }
    Ok(())
}

#[tauri::command]
fn hide_popover(app_handle: tauri::AppHandle) -> Result<(), String> {
    if let Some(popover) = app_handle.get_webview_window("popover") {
        popover.hide().map_err(|e| e.to_string())?;
    }
    Ok(())
}

#[tauri::command]
fn resize_popover(
    app_handle: tauri::AppHandle,
    state: State<'_, AppRuntimeState>,
    width: f64,
    height: f64,
) -> Result<(), String> {
    if let Ok(mut guard) = state.0.lock() {
        guard.suppress_blur_until = Some(Instant::now() + Duration::from_millis(350));
    }
    if let Some(popover) = app_handle.get_webview_window("popover") {
        popover
            .set_size(Size::Logical(LogicalSize::new(width, height)))
            .map_err(|e| e.to_string())?;
        position_popover_near_anchor(&app_handle, &popover, None);
    }
    Ok(())
}

#[tauri::command]
fn toggle_popover(app_handle: tauri::AppHandle) -> Result<(), String> {
    if let Some(popover) = app_handle.get_webview_window("popover") {
        if popover.is_visible().unwrap_or(false) {
            popover.hide().map_err(|e| e.to_string())?;
        } else {
            position_popover_near_anchor(&app_handle, &popover, None);
            popover.show().map_err(|e| e.to_string())?;
            popover.set_focus().map_err(|e| e.to_string())?;
            let _ = app_handle.emit("pomo://popover-opened", ());
        }
    }
    Ok(())
}

#[tauri::command]
fn quit_app(app_handle: tauri::AppHandle) {
    app_handle.exit(0);
}

#[tauri::command]
fn get_tray_only_mode(state: State<'_, AppRuntimeState>) -> bool {
    state.0.lock().map(|g| g.hide_in_tray).unwrap_or(true)
}

#[tauri::command]
fn set_tray_only_mode(
    app_handle: tauri::AppHandle,
    state: State<'_, AppRuntimeState>,
    enabled: bool,
) -> Result<(), String> {
    if let Ok(mut guard) = state.0.lock() {
        guard.hide_in_tray = enabled;
    }
    save_prefs_to(&get_prefs_file_path(), &AppPrefs { hide_in_tray: enabled })?;
    if let Some(main_win) = app_handle.get_webview_window("main") {
        let _ = main_win.set_skip_taskbar(enabled);
    }
    let _ = app_handle.emit("pomo://tray-mode", enabled);
    Ok(())
}

#[tauri::command]
fn update_tray_tooltip(app_handle: tauri::AppHandle, tooltip: String) -> Result<(), String> {
    if let Some(tray) = app_handle.tray_by_id("pomo-tray") {
        tray.set_tooltip(Some(tooltip)).map_err(|e| e.to_string())?;
    }
    Ok(())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let prefs = load_prefs_from(&get_prefs_file_path());
    let initial_hide_in_tray = prefs.hide_in_tray;

    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .manage(AppRuntimeState::new(initial_hide_in_tray))
        .invoke_handler(tauri::generate_handler![
            load_progress,
            save_progress,
            broadcast_reaction,
            show_main_window,
            hide_popover,
            resize_popover,
            toggle_popover,
            quit_app,
            get_tray_only_mode,
            set_tray_only_mode,
            update_tray_tooltip
        ])
        .setup(move |app| {
            let show_i = MenuItem::with_id(app, "show", "Show Pomo", true, None::<&str>)?;
            let popover_i = MenuItem::with_id(app, "popover", "Companion Popover", true, None::<&str>)?;
            let quit_i = MenuItem::with_id(app, "quit", "Quit", true, None::<&str>)?;
            let menu = Menu::with_items(app, &[&show_i, &popover_i, &quit_i])?;

            let _tray = TrayIconBuilder::with_id("pomo-tray")
                .icon(app.default_window_icon().unwrap().clone())
                .tooltip("Pomo")
                .menu(&menu)
                .show_menu_on_left_click(false)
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
                        position,
                        ..
                    } = event
                    {
                        let app = tray.app_handle();
                        let state = app.state::<AppRuntimeState>();
                        let recently_blurred = state
                            .0
                            .lock()
                            .ok()
                            .and_then(|g| g.last_popover_blur)
                            .map(|t| t.elapsed() < Duration::from_millis(220))
                            .unwrap_or(false);

                        if let Ok(mut guard) = state.0.lock() {
                            guard.last_tray_anchor = Some((position.x, position.y));
                            guard.last_popover_blur = None;
                        }

                        if recently_blurred {
                            return;
                        }

                        if let Some(popover) = app.get_webview_window("popover") {
                            if popover.is_visible().unwrap_or(false) {
                                let _ = popover.hide();
                            } else {
                                if let Ok(mut guard) = state.0.lock() {
                                    guard.suppress_blur_until =
                                        Some(Instant::now() + Duration::from_millis(250));
                                }
                                position_popover_near_anchor(app, &popover, Some((position.x, position.y)));
                                let _ = popover.show();
                                let _ = popover.set_focus();
                                let _ = app.emit("pomo://popover-opened", ());
                            }
                        }
                    }
                })
                .build(app)?;

            if let Some(main_win) = app.get_webview_window("main") {
                let _ = main_win.set_skip_taskbar(initial_hide_in_tray);
                let app_handle = app.handle().clone();
                let win_clone = main_win.clone();
                main_win.on_window_event(move |event| {
                    if let WindowEvent::CloseRequested { api, .. } = event {
                        let hide = app_handle
                            .state::<AppRuntimeState>()
                            .0
                            .lock()
                            .map(|g| g.hide_in_tray)
                            .unwrap_or(true);
                        if hide {
                            api.prevent_close();
                            let _ = win_clone.hide();
                        } else {
                            app_handle.exit(0);
                        }
                    }
                });
            }

            if let Some(popover_win) = app.get_webview_window("popover") {
                let app_handle = app.handle().clone();
                let pop_clone = popover_win.clone();
                popover_win.on_window_event(move |event| {
                    if let WindowEvent::Focused(false) = event {
                        let state = app_handle.state::<AppRuntimeState>();
                        let suppressed = state
                            .0
                            .lock()
                            .ok()
                            .and_then(|g| g.suppress_blur_until)
                            .map(|until| Instant::now() < until)
                            .unwrap_or(false);
                        if suppressed {
                            return;
                        }
                        if let Ok(mut guard) = state.0.lock() {
                            guard.last_popover_blur = Some(Instant::now());
                        }
                        let _ = pop_clone.hide();
                    }
                });
            }

            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running Pomo");
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn app_prefs_roundtrip_and_default() {
        let dir = std::env::temp_dir().join(format!("pomo-prefs-test-{}", std::process::id()));
        let _ = fs::remove_dir_all(&dir);
        let path = dir.join("prefs.json");

        assert_eq!(load_prefs_from(&path), AppPrefs { hide_in_tray: true });

        let custom = AppPrefs { hide_in_tray: false };
        save_prefs_to(&path, &custom).expect("save prefs");
        assert_eq!(load_prefs_from(&path), custom);

        let _ = fs::remove_dir_all(&dir);
    }

    #[test]
    fn write_file_atomic_overwrites_cleanly_without_leftover_tmp() {
        let dir = std::env::temp_dir().join(format!("pomo-atomic-test-{}", std::process::id()));
        let _ = fs::remove_dir_all(&dir);
        let path = dir.join("progress.json");

        write_file_atomic(&path, "{\"version\":1}").expect("first atomic write");
        write_file_atomic(&path, "{\"version\":2}").expect("second atomic write");

        assert_eq!(fs::read_to_string(&path).unwrap(), "{\"version\":2}");
        assert!(!path.with_extension("json.tmp").exists());

        let _ = fs::remove_dir_all(&dir);
    }

    #[test]
    fn clamp_popover_position_stays_inside_work_area() {
        let full = WorkRect { x: 0, y: 0, w: 1920, h: 1040 };
        // Bottom-right tray click near edge should clamp cleanly inside monitor bounds
        let (x, y) = clamp_popover_position(Some((1915.0, 1060.0)), (328, 556), full, 12);
        assert_eq!(x, 1920 - 328 - 12);
        assert_eq!(y, 1040 - 556 - 12);

        // Top taskbar click should snap near top work area margin
        let (x_top, y_top) = clamp_popover_position(
            Some((50.0, 20.0)),
            (328, 556),
            WorkRect { x: 0, y: 40, w: 1920, h: 1040 },
            12,
        );
        assert_eq!(x_top, 12);
        assert_eq!(y_top, 52);

        // No anchor falls back to bottom-right
        let (x_none, y_none) = clamp_popover_position(None, (328, 556), full, 12);
        assert_eq!(x_none, 1920 - 328 - 12);
        assert_eq!(y_none, 1040 - 556 - 12);
    }
}
