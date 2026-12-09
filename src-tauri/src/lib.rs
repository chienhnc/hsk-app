mod commands;
mod db;
mod quiz;
mod srs;

use commands::{backup_commands, quiz_commands, stats_commands, study_commands, word_commands};
use std::sync::Mutex;
use tauri::Manager;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_opener::init())
        .setup(|app| {
            // HSK_DB_PATH lets tests use a throwaway DB instead of the user's real progress.
            let path = match std::env::var_os("HSK_DB_PATH") {
                Some(p) => p.into(),
                None => {
                    let dir = app.path().app_data_dir()?;
                    std::fs::create_dir_all(&dir)?;
                    dir.join("hsk.sqlite3")
                }
            };
            let conn = db::open(&path)?;
            app.manage(db::Db(Mutex::new(conn)));
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            word_commands::list_levels,
            word_commands::list_words,
            study_commands::study_queue,
            study_commands::preview_card,
            study_commands::grade_card,
            study_commands::card_states,
            study_commands::get_new_per_day,
            study_commands::set_new_per_day,
            stats_commands::stats,
            backup_commands::export_backup,
            backup_commands::import_backup,
            quiz_commands::start_quiz,
            quiz_commands::answer_quiz,
            quiz_commands::finish_quiz,
            quiz_commands::quiz_history,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
