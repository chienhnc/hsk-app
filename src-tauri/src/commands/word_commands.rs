//! Vocabulary browsing commands.
use crate::db::{Db, err};
use rusqlite::params;
use serde::Serialize;
use tauri::State;

#[derive(Serialize)]
pub struct LevelInfo {
    exam: String,
    level: i64,
    count: i64,
}

#[derive(Serialize)]
pub struct WordRow {
    id: i64,
    simplified: String,
    traditional: String,
    pinyin: String,
    meaning_vi: String,
    meaning_en: String,
}

#[tauri::command]
pub fn list_levels(db: State<Db>) -> Result<Vec<LevelInfo>, String> {
    let c = db.0.lock().map_err(|e| e.to_string())?;
    let mut st = c
        .prepare("SELECT exam, level, count(*) FROM word_levels GROUP BY exam, level ORDER BY exam, level")
        .map_err(err)?;
    let rows = st
        .query_map([], |r| {
            Ok(LevelInfo {
                exam: r.get(0)?,
                level: r.get(1)?,
                count: r.get(2)?,
            })
        })
        .map_err(err)?;
    rows.collect::<Result<_, _>>().map_err(err)
}

#[tauri::command]
pub fn list_words(
    db: State<Db>,
    exam: String,
    level: i64,
    offset: i64,
    limit: i64,
) -> Result<Vec<WordRow>, String> {
    let c = db.0.lock().map_err(|e| e.to_string())?;
    let mut st = c
        .prepare(
            "SELECT w.id, w.simplified, w.traditional, w.pinyin, w.meaning_vi, w.meaning_en
             FROM words w JOIN word_levels l ON l.word_id = w.id
             WHERE l.exam = ?1 AND l.level = ?2
             ORDER BY w.freq_rank, w.id LIMIT ?3 OFFSET ?4",
        )
        .map_err(err)?;
    let rows = st
        .query_map(
            params![exam, level, limit.clamp(1, 500), offset.max(0)],
            word_row,
        )
        .map_err(err)?;
    rows.collect::<Result<_, _>>().map_err(err)
}

pub fn word_row(r: &rusqlite::Row) -> rusqlite::Result<WordRow> {
    Ok(WordRow {
        id: r.get(0)?,
        simplified: r.get(1)?,
        traditional: r.get(2)?,
        pinyin: r.get(3)?,
        meaning_vi: r.get(4)?,
        meaning_en: r.get(5)?,
    })
}
