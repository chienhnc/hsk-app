//! Export / import of the whole study database (one SQLite file) for backup or moving to another PC.
use crate::db::{self, err, Db};
use rusqlite::{backup::Backup, Connection, OpenFlags};
use std::path::Path;
use tauri::Manager;
use std::time::Duration;

/// Writes a consistent snapshot of the live DB to `path`.
#[tauri::command]
pub fn export_backup(db: tauri::State<Db>, path: String) -> Result<(), String> {
    let c = db.0.lock().map_err(|e| e.to_string())?;
    if Path::new(&path).exists() {
        std::fs::remove_file(&path).map_err(|e| format!("Không ghi đè được file cũ: {e}"))?;
    }
    c.execute("VACUUM INTO ?1", [&path]).map_err(err)?;
    Ok(())
}

/// Checks that `path` is a backup made by this app and not from a newer app version.
fn validate(src: &Connection) -> Result<(), String> {
    let version: i64 = src
        .pragma_query_value(None, "user_version", |r| r.get(0))
        .map_err(|_| "File không phải dữ liệu sao lưu hợp lệ".to_string())?;
    let has_cards: bool = src
        .query_row("SELECT count(*) FROM sqlite_master WHERE type='table' AND name='cards'", [], |r| r.get::<_, i64>(0))
        .map(|n| n == 1)
        .unwrap_or(false);
    if !has_cards || version < 1 {
        return Err("File không phải dữ liệu sao lưu của ứng dụng này".into());
    }
    if version as usize > db::migrations::STEPS.len() {
        return Err("File sao lưu được tạo bởi phiên bản ứng dụng mới hơn".into());
    }
    Ok(())
}

/// Replaces all study data with the backup at `path`. The current data is first saved as
/// `before-restore.sqlite3` in the app data folder (returned), so a bad restore can be undone.
#[tauri::command]
pub fn import_backup(app: tauri::AppHandle, db: tauri::State<Db>, path: String) -> Result<String, String> {
    let src = Connection::open_with_flags(&path, OpenFlags::SQLITE_OPEN_READ_ONLY).map_err(err)?;
    validate(&src)?;
    let dir = app.path().app_data_dir().map_err(|e| e.to_string())?;
    std::fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    let safety_copy = dir.join("before-restore.sqlite3").to_string_lossy().into_owned();
    let mut c = db.0.lock().map_err(|e| e.to_string())?;
    let _ = std::fs::remove_file(&safety_copy);
    c.execute("VACUUM INTO ?1", [&safety_copy]).map_err(err)?;
    Backup::new(&src, &mut c)
        .map_err(err)?
        .run_to_completion(256, Duration::from_millis(0), None)
        .map_err(err)?;
    // An older backup gets the newer schema and the bundled word data.
    db::prepare(&c).map_err(err)?;
    Ok(safety_copy)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn rejects_foreign_sqlite_files() {
        let c = Connection::open_in_memory().unwrap();
        c.execute_batch("CREATE TABLE x(a)").unwrap();
        assert!(validate(&c).is_err());
    }

    #[test]
    fn accepts_app_db() {
        let c = Connection::open_in_memory().unwrap();
        db::migrations::run(&c).unwrap();
        assert!(validate(&c).is_ok());
    }
}
