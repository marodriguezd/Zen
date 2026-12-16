// Zen desktop shell (Tauri v2) — replaces the Electron main process.
//
// Surface area is deliberately identical in spirit to the old shell:
//   * exactly one window showing the bundled web app,
//   * exactly one bridge command, `set_keep_awake`, the equivalent of the
//     Electron IPC channel `zen:set-keep-awake` (powerSaveBlocker),
//   * navigation locked to the bundled app; external https:// links open
//     in the OS browser instead of navigating the webview,
//   * the Content-Security-Policy lives in tauri.conf.json (`app.security.csp`),
//     mirroring the header policy the Electron main used to send.
//
// Everything else (storage, audio, sessions) is pure web code shared with
// the Android (Capacitor) and GitHub Pages builds.

use std::sync::Mutex;

use tauri_plugin_opener::OpenerExt;

/// Holds the active keep-awake assertion, if any. Dropping the handle
/// releases the inhibition, exactly like `powerSaveBlocker.stop(id)`.
struct KeepAwakeState(Mutex<Option<keepawake::KeepAwake>>);

/// Toggle display sleep inhibition. Mirrors the Electron handler contract:
/// the payload must be a boolean (Tauri rejects any other type before the
/// command runs), enabling is idempotent, and the command reports the
/// resulting state (`true` = display kept awake).
#[tauri::command]
fn set_keep_awake(enable: bool, state: tauri::State<'_, KeepAwakeState>) -> bool {
    let mut guard = match state.0.lock() {
        Ok(guard) => guard,
        Err(_) => return false,
    };
    if enable {
        if guard.is_none() {
            // 'prevent-display-sleep' equivalent: keep the display on (the
            // keepawake crate also inhibits system sleep in this mode on
            // macOS/Windows; on Linux it uses the ScreenSaver inhibit API).
            match keepawake::Builder::default()
                .display(true)
                .reason("Zen session in progress")
                .app_name("Zen")
                .app_reverse_domain("com.marodriguezd.zen")
                .create()
            {
                Ok(handle) => *guard = Some(handle),
                Err(err) => {
                    eprintln!("Failed to start keep-awake: {err}");
                    return false;
                }
            }
        }
        true
    } else {
        // Dropping the handle releases the assertion.
        *guard = None;
        false
    }
}

/// Navigation allowlist, the counterpart of Electron's
/// `isAllowedNavigationTarget`: the packaged app has exactly one document
/// (served by Tauri from the bundled frontend), plus the local Vite dev
/// server during development. Anything else is refused; https:// links are
/// handed to the OS browser so the webview never leaves the app.
fn is_allowed_navigation(url: &tauri::Url) -> bool {
    let s = url.as_str();
    s.starts_with("tauri://localhost")
        || s.starts_with("http://tauri.localhost")
        || s.starts_with("https://tauri.localhost")
        || s.starts_with("http://localhost:")
        || s.starts_with("http://127.0.0.1:")
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_os::init())
        .manage(KeepAwakeState(Mutex::new(None)))
        .invoke_handler(tauri::generate_handler![set_keep_awake])
        .setup(|app| {
            let handle = app.handle().clone();
            // The window is built here, in code, and tauri.conf.json must
            // NOT define it as well: Tauri auto-creates every window in
            // `app.windows`, and building a second one with the same label
            // fails startup ("a webview with label `main` already exists"
            // — the published v1.1.4 desktop builds died exactly there).
            // Setup is also the only place the navigation handler can be
            // attached: it is a builder-only option.
            tauri::WebviewWindowBuilder::new(
                app,
                "main",
                tauri::WebviewUrl::App("index.html".into()),
            )
            .title("Zen")
            .inner_size(1200.0, 800.0)
            .min_inner_size(768.0, 520.0)
            .background_color(tauri::window::Color(0x0a, 0x0e, 0x13, 0xff))
            .on_navigation(move |url| {
                if is_allowed_navigation(url) {
                    return true;
                }
                if url.scheme() == "https" {
                    // External links open in the OS browser, never in
                    // the app webview (Electron: shell.openExternal).
                    let _ = handle.opener().open_url(url.as_str(), None::<&str>);
                }
                false
            })
            .build()?;
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running Zen desktop application");
}
