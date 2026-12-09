//! Progress statistics for the stats page and home screen.
use crate::db::{Db, err};
use crate::srs;
use chrono::{Duration, Local, NaiveDate};
use rusqlite::{Connection, params};
use serde::Serialize;
use tauri::State;

#[derive(Serialize)]
pub struct LevelStat {
    level: i64,
    total: i64,
    /// Words whose "read" card reached the Review state.
    learned: i64,
    /// Words studied at least once.
    seen: i64,
}

#[derive(Serialize)]
pub struct Stats {
    levels: Vec<LevelStat>,
    due_now: i64,
    reviewed_today: i64,
    streak_days: i64,
    total_reviews: i64,
}

/// Consecutive local days with at least one review, ending today (or yesterday if not studied yet today).
fn streak(c: &Connection) -> rusqlite::Result<i64> {
    let mut st = c.prepare(
        "SELECT DISTINCT date(reviewed_at,'unixepoch','localtime') d FROM reviews ORDER BY d DESC",
    )?;
    let days: Vec<NaiveDate> = st
        .query_map([], |r| r.get::<_, String>(0))?
        .filter_map(|d| d.ok()?.parse().ok())
        .collect();
    let today = Local::now().date_naive();
    let mut expect = match days.first() {
        Some(d) if *d == today => today,
        Some(d) if *d == today - Duration::days(1) => *d,
        _ => return Ok(0),
    };
    let mut n = 0;
    for d in days {
        if d != expect {
            break;
        }
        n += 1;
        expect -= Duration::days(1);
    }
    Ok(n)
}

#[tauri::command]
pub fn stats(db: State<Db>, exam: String) -> Result<Stats, String> {
    let c = db.0.lock().map_err(|e| e.to_string())?;
    let mut st = c
        .prepare(
            "SELECT l.level, count(*),
               sum(CASE WHEN c.state=2 THEN 1 ELSE 0 END),
               sum(CASE WHEN c.id IS NOT NULL THEN 1 ELSE 0 END)
             FROM word_levels l LEFT JOIN cards c ON c.item_id=l.word_id AND c.kind='read'
             WHERE l.exam=?1 GROUP BY l.level ORDER BY l.level",
        )
        .map_err(err)?;
    let levels = st
        .query_map([&exam], |r| {
            Ok(LevelStat {
                level: r.get(0)?,
                total: r.get(1)?,
                learned: r.get(2)?,
                seen: r.get(3)?,
            })
        })
        .map_err(err)?
        .collect::<Result<_, _>>()
        .map_err(err)?;
    let one = |sql: &str, p: i64| {
        c.query_row(sql, params![p], |r| r.get::<_, i64>(0))
            .map_err(err)
    };
    Ok(Stats {
        levels,
        due_now: one(
            "SELECT count(*) FROM cards WHERE due<=?1",
            chrono::Utc::now().timestamp(),
        )?,
        reviewed_today: one(
            "SELECT count(*) FROM reviews WHERE reviewed_at>=?1",
            srs::start_of_today(),
        )?,
        streak_days: streak(&c).map_err(err)?,
        total_reviews: c
            .query_row("SELECT count(*) FROM reviews", [], |r| r.get(0))
            .map_err(err)?,
    })
}
