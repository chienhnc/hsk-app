//! SQLite storage: open, migrate, import embedded HSK data.
pub mod hsk_data_import;
pub mod migrations;

use rusqlite::Connection;
use std::path::Path;
use std::sync::Mutex;

/// Single connection behind a mutex: one local user, tiny write volume, no pool needed.
pub struct Db(pub Mutex<Connection>);

pub fn open(path: &Path) -> rusqlite::Result<Connection> {
    let conn = Connection::open(path)?;
    prepare(&conn)?;
    Ok(conn)
}

/// Settings + schema + data, shared by the real DB file and in-memory test DBs.
pub fn prepare(conn: &Connection) -> rusqlite::Result<()> {
    conn.pragma_update(None, "journal_mode", "WAL")?;
    conn.pragma_update(None, "foreign_keys", "ON")?;
    migrations::run(conn)?;
    hsk_data_import::import_if_changed(conn)?;
    Ok(())
}

/// Commands return `Result<T, String>` so errors reach the UI as readable text.
pub fn err(e: rusqlite::Error) -> String {
    e.to_string()
}
