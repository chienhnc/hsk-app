//! Timed vocabulary mock tests. Answer keys never leave Rust until the test is finished.
use crate::db::{Db, err};
use crate::quiz::question_generator::{QWord, generate};
use crate::srs;
use chrono::Utc;
use rusqlite::{Connection, params};
use serde::Serialize;
use tauri::State;

#[derive(Serialize)]
pub struct QuizQuestion {
    idx: i64,
    qtype: String,
    prompt: String,
    options: Vec<String>,
}

#[derive(Serialize)]
pub struct QuizView {
    attempt_id: i64,
    deadline: i64,
    questions: Vec<QuizQuestion>,
}

#[derive(Serialize)]
pub struct QuizResultItem {
    qtype: String,
    prompt: String,
    options: Vec<String>,
    answer: i64,
    chosen: Option<i64>,
    hanzi: String,
    pinyin: String,
    meaning: String,
}

#[derive(Serialize)]
pub struct QuizResult {
    total: i64,
    correct: i64,
    items: Vec<QuizResultItem>,
}

#[derive(Serialize)]
pub struct QuizAttempt {
    id: i64,
    level: i64,
    finished_at: i64,
    total: i64,
    correct: i64,
}

fn qwords(c: &Connection, exam: &str, level_sql: &str, level: i64) -> rusqlite::Result<Vec<QWord>> {
    let mut st = c.prepare(&format!(
        "SELECT w.id, w.simplified, w.pinyin, CASE WHEN w.meaning_vi<>'' THEN w.meaning_vi ELSE w.meaning_en END
         FROM words w JOIN word_levels l ON l.word_id=w.id WHERE l.exam=?1 AND l.level {level_sql} ?2"
    ))?;
    let rows = st.query_map(params![exam, level], |r| {
        Ok(QWord {
            id: r.get(0)?,
            hanzi: r.get(1)?,
            pinyin: r.get(2)?,
            meaning: r.get(3)?,
        })
    })?;
    rows.collect()
}

#[tauri::command]
pub fn start_quiz(
    db: State<Db>,
    exam: String,
    level: i64,
    count: i64,
    minutes: i64,
) -> Result<QuizView, String> {
    let c = db.0.lock().map_err(|e| e.to_string())?;
    let targets = qwords(&c, &exam, "=", level).map_err(err)?;
    // Wrong options come from this level and the ones below, so tiny levels still get 4 options.
    let pool = qwords(&c, &exam, "<=", level).map_err(err)?;
    let now = Utc::now();
    let seed = now.timestamp_nanos_opt().unwrap_or(1) as u64;
    let qs = generate(&targets, &pool, count.clamp(1, 200) as usize, seed);
    if qs.is_empty() {
        return Err("Cấp này không đủ từ để tạo đề".into());
    }
    let deadline = now.timestamp() + minutes.clamp(1, 180) * 60;

    let tx = c.unchecked_transaction().map_err(err)?;
    tx.execute(
        "INSERT INTO quiz_attempts(exam, level, started_at, deadline, total) VALUES (?1,?2,?3,?4,?5)",
        params![exam, level, now.timestamp(), deadline, qs.len() as i64],
    )
    .map_err(err)?;
    let attempt_id = tx.last_insert_rowid();
    let mut questions = Vec::new();
    for (i, q) in qs.into_iter().enumerate() {
        let opts = serde_json::to_string(&q.options).map_err(|e| e.to_string())?;
        tx.execute(
            "INSERT INTO quiz_questions(attempt_id, idx, word_id, qtype, prompt, options, answer) VALUES (?1,?2,?3,?4,?5,?6,?7)",
            params![attempt_id, i as i64, q.word_id, q.qtype, q.prompt, opts, q.answer as i64],
        )
        .map_err(err)?;
        questions.push(QuizQuestion {
            idx: i as i64,
            qtype: q.qtype.into(),
            prompt: q.prompt,
            options: q.options,
        });
    }
    tx.commit().map_err(err)?;
    Ok(QuizView {
        attempt_id,
        deadline,
        questions,
    })
}

/// Saves a choice; ignored after the test ended (small grace for clock/IPC delay).
#[tauri::command]
pub fn answer_quiz(db: State<Db>, attempt_id: i64, idx: i64, chosen: i64) -> Result<(), String> {
    let c = db.0.lock().map_err(|e| e.to_string())?;
    c.execute(
        "UPDATE quiz_questions SET chosen=?3 WHERE attempt_id=?1 AND idx=?2 AND ?3 BETWEEN 0 AND 3
         AND EXISTS (SELECT 1 FROM quiz_attempts a WHERE a.id=?1 AND a.finished_at IS NULL AND ?4 <= a.deadline + 5)",
        params![attempt_id, idx, chosen, Utc::now().timestamp()],
    )
    .map_err(err)?;
    Ok(())
}

/// Scores the test (idempotent), sends wrong words back into flashcard review, returns details.
#[tauri::command]
pub fn finish_quiz(db: State<Db>, attempt_id: i64) -> Result<QuizResult, String> {
    let c = db.0.lock().map_err(|e| e.to_string())?;
    let tx = c.unchecked_transaction().map_err(err)?;
    let finished: Option<i64> = tx
        .query_row(
            "SELECT finished_at FROM quiz_attempts WHERE id=?1",
            [attempt_id],
            |r| r.get(0),
        )
        .map_err(err)?;
    let mut st = tx
        .prepare(
            "SELECT q.qtype, q.prompt, q.options, q.answer, q.chosen, w.simplified, w.pinyin,
               CASE WHEN w.meaning_vi<>'' THEN w.meaning_vi ELSE w.meaning_en END, w.id
             FROM quiz_questions q JOIN words w ON w.id=q.word_id WHERE q.attempt_id=?1 ORDER BY q.idx",
        )
        .map_err(err)?;
    let mut items = Vec::new();
    let mut wrong = Vec::new();
    for r in st
        .query_map([attempt_id], |r| {
            let opts: String = r.get(2)?;
            Ok((
                QuizResultItem {
                    qtype: r.get(0)?,
                    prompt: r.get(1)?,
                    options: serde_json::from_str(&opts).unwrap_or_default(),
                    answer: r.get(3)?,
                    chosen: r.get(4)?,
                    hanzi: r.get(5)?,
                    pinyin: r.get(6)?,
                    meaning: r.get(7)?,
                },
                r.get::<_, i64>(8)?,
            ))
        })
        .map_err(err)?
    {
        let (item, word_id) = r.map_err(err)?;
        if item.chosen != Some(item.answer) {
            wrong.push(word_id);
        }
        items.push(item);
    }
    drop(st);
    let correct = (items.len() - wrong.len()) as i64;
    if finished.is_none() {
        for w in &wrong {
            srs::make_due_now(&tx, *w, "read").map_err(err)?;
        }
        tx.execute(
            "UPDATE quiz_attempts SET finished_at=?2, correct=?3 WHERE id=?1",
            params![attempt_id, Utc::now().timestamp(), correct],
        )
        .map_err(err)?;
    }
    tx.commit().map_err(err)?;
    Ok(QuizResult {
        total: items.len() as i64,
        correct,
        items,
    })
}

#[tauri::command]
pub fn quiz_history(db: State<Db>, exam: String) -> Result<Vec<QuizAttempt>, String> {
    let c = db.0.lock().map_err(|e| e.to_string())?;
    let mut st = c
        .prepare(
            "SELECT id, level, finished_at, total, correct FROM quiz_attempts
             WHERE exam=?1 AND finished_at IS NOT NULL ORDER BY finished_at DESC LIMIT 20",
        )
        .map_err(err)?;
    let rows = st
        .query_map([&exam], |r| {
            Ok(QuizAttempt {
                id: r.get(0)?,
                level: r.get(1)?,
                finished_at: r.get(2)?,
                total: r.get(3)?,
                correct: r.get(4)?,
            })
        })
        .map_err(err)?;
    rows.collect::<Result<_, _>>().map_err(err)
}
