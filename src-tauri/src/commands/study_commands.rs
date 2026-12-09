//! Flashcard study session: build today's queue, preview intervals, grade answers.
use super::word_commands::{WordRow, word_row};
use crate::db::{Db, err};
use crate::srs;
use chrono::Utc;
use rusqlite::{Connection, params};
use serde::Serialize;
use tauri::State;

const WORD_KINDS: &[&str] = &["read", "recall", "write"];
const DEFAULT_NEW_PER_DAY: i64 = 20;

fn check_kind(kind: &str, allowed: &[&str]) -> Result<(), String> {
    allowed
        .contains(&kind)
        .then_some(())
        .ok_or_else(|| format!("Loại thẻ không hợp lệ: {kind}"))
}

pub fn new_per_day(c: &Connection) -> i64 {
    c.query_row("SELECT value FROM meta WHERE key='new_per_day'", [], |r| {
        r.get::<_, String>(0)
    })
    .ok()
    .and_then(|v| v.parse().ok())
    .unwrap_or(DEFAULT_NEW_PER_DAY)
}

/// Cards of this kind studied for the first time today, across all levels.
pub fn new_today(c: &Connection, kind: &str) -> rusqlite::Result<i64> {
    c.query_row(
        "SELECT count(*) FROM reviews r JOIN cards c ON c.id=r.card_id
         WHERE c.kind=?1 AND r.prev_state=0 AND r.reviewed_at>=?2",
        params![kind, srs::start_of_today()],
        |r| r.get(0),
    )
}

#[derive(Serialize)]
pub struct StudyItem {
    word: WordRow,
    is_new: bool,
}

/// Due cards first (oldest due first), then new words (most frequent first) up to the daily limit.
#[tauri::command]
pub fn study_queue(
    db: State<Db>,
    exam: String,
    level: i64,
    kind: String,
    limit: i64,
) -> Result<Vec<StudyItem>, String> {
    check_kind(&kind, WORD_KINDS)?;
    let c = db.0.lock().map_err(|e| e.to_string())?;
    let cols = "w.id, w.simplified, w.traditional, w.pinyin, w.meaning_vi, w.meaning_en";
    let mut items = Vec::new();

    let mut due = c
        .prepare(&format!(
            "SELECT {cols} FROM cards c JOIN words w ON w.id=c.item_id
             JOIN word_levels l ON l.word_id=w.id AND l.exam=?1 AND l.level=?2
             WHERE c.kind=?3 AND c.due<=?4 ORDER BY c.due LIMIT ?5"
        ))
        .map_err(err)?;
    for w in due
        .query_map(
            params![exam, level, kind, Utc::now().timestamp(), limit],
            word_row,
        )
        .map_err(err)?
    {
        items.push(StudyItem {
            word: w.map_err(err)?,
            is_new: false,
        });
    }

    let quota =
        (new_per_day(&c) - new_today(&c, &kind).map_err(err)?).min(limit - items.len() as i64);
    if quota > 0 {
        let mut fresh = c
            .prepare(&format!(
                "SELECT {cols} FROM words w JOIN word_levels l ON l.word_id=w.id AND l.exam=?1 AND l.level=?2
                 WHERE NOT EXISTS (SELECT 1 FROM cards c WHERE c.item_id=w.id AND c.kind=?3)
                 ORDER BY w.freq_rank, w.id LIMIT ?4"
            ))
            .map_err(err)?;
        for w in fresh
            .query_map(params![exam, level, kind, quota], word_row)
            .map_err(err)?
        {
            items.push(StudyItem {
                word: w.map_err(err)?,
                is_new: true,
            });
        }
    }
    Ok(items)
}

/// Seconds until next review for ratings 1..=4, for labelling the answer buttons.
#[tauri::command]
pub fn preview_card(db: State<Db>, item_id: i64, kind: String) -> Result<[i64; 4], String> {
    let c = db.0.lock().map_err(|e| e.to_string())?;
    let now = Utc::now();
    let (_, card) = srs::load(&c, item_id, &kind, now).map_err(err)?;
    Ok(srs::preview(&card, now))
}

/// Records an answer; returns the next due time (unix seconds).
#[tauri::command]
pub fn grade_card(db: State<Db>, item_id: i64, kind: String, rating: i64) -> Result<i64, String> {
    check_kind(&kind, &["read", "recall", "write", "grammar"])?;
    let rating = srs::rating_from(rating).ok_or("Mức chấm phải từ 1 đến 4")?;
    let c = db.0.lock().map_err(|e| e.to_string())?;
    srs::grade(&c, item_id, &kind, rating, Utc::now()).map_err(err)
}

#[derive(Serialize)]
pub struct CardState {
    item_id: i64,
    due: i64,
    state: i64,
}

/// Scheduling state of the given items (items never studied are simply absent).
#[tauri::command]
pub fn card_states(
    db: State<Db>,
    kind: String,
    item_ids: Vec<i64>,
) -> Result<Vec<CardState>, String> {
    let c = db.0.lock().map_err(|e| e.to_string())?;
    let mut st = c
        .prepare("SELECT item_id, due, state FROM cards WHERE kind=?1 AND item_id=?2")
        .map_err(err)?;
    let mut out = Vec::new();
    for id in item_ids {
        if let Some(s) = st
            .query_map(params![kind, id], |r| {
                Ok(CardState {
                    item_id: r.get(0)?,
                    due: r.get(1)?,
                    state: r.get(2)?,
                })
            })
            .map_err(err)?
            .next()
        {
            out.push(s.map_err(err)?);
        }
    }
    Ok(out)
}

#[tauri::command]
pub fn get_new_per_day(db: State<Db>) -> Result<i64, String> {
    Ok(new_per_day(&*db.0.lock().map_err(|e| e.to_string())?))
}

#[tauri::command]
pub fn set_new_per_day(db: State<Db>, value: i64) -> Result<(), String> {
    let c = db.0.lock().map_err(|e| e.to_string())?;
    c.execute(
        "INSERT INTO meta(key, value) VALUES ('new_per_day', ?1) ON CONFLICT(key) DO UPDATE SET value=excluded.value",
        [value.clamp(0, 200).to_string()],
    )
    .map_err(err)?;
    Ok(())
}
