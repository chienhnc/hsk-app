//! Schema migrations tracked by SQLite `user_version`. Only append; never edit an applied step.
use rusqlite::Connection;

pub const STEPS: &[&str] = &[
    // 1: vocabulary
    "CREATE TABLE words(
        id INTEGER PRIMARY KEY,
        simplified TEXT NOT NULL UNIQUE,
        traditional TEXT NOT NULL,
        pinyin TEXT NOT NULL,
        meaning_vi TEXT NOT NULL,
        meaning_en TEXT NOT NULL,
        freq_rank INTEGER NOT NULL
    );
    CREATE TABLE word_levels(
        word_id INTEGER NOT NULL REFERENCES words(id),
        exam TEXT NOT NULL,      -- old = HSK 2.0, new = HSK 3.0 (2021), newest = HSK 3.0 (2025)
        level INTEGER NOT NULL,  -- 7 means band 7-9 for HSK 3.0
        PRIMARY KEY(word_id, exam)
    );
    CREATE INDEX word_levels_exam_level ON word_levels(exam, level);
    CREATE TABLE meta(key TEXT PRIMARY KEY, value TEXT NOT NULL);",
    // 2: spaced repetition. item_id points at words.id, or grammar_points.id when kind='grammar'.
    "CREATE TABLE cards(
        id INTEGER PRIMARY KEY,
        item_id INTEGER NOT NULL,
        kind TEXT NOT NULL,              -- read | recall | write | grammar
        due INTEGER NOT NULL,            -- unix seconds
        stability REAL NOT NULL,
        difficulty REAL NOT NULL,
        elapsed_days INTEGER NOT NULL,
        scheduled_days INTEGER NOT NULL,
        reps INTEGER NOT NULL,
        lapses INTEGER NOT NULL,
        state INTEGER NOT NULL,          -- 0 new, 1 learning, 2 review, 3 relearning
        last_review INTEGER NOT NULL,
        UNIQUE(item_id, kind)
    );
    CREATE INDEX cards_kind_due ON cards(kind, due);
    CREATE TABLE reviews(
        id INTEGER PRIMARY KEY,
        card_id INTEGER NOT NULL REFERENCES cards(id),
        rating INTEGER NOT NULL,         -- 1 again, 2 hard, 3 good, 4 easy
        prev_state INTEGER NOT NULL,
        reviewed_at INTEGER NOT NULL
    );
    CREATE INDEX reviews_time ON reviews(reviewed_at);",
    // 3: mock tests. Answers stay in the DB so the UI never holds the answer key.
    "CREATE TABLE quiz_attempts(
        id INTEGER PRIMARY KEY,
        exam TEXT NOT NULL,
        level INTEGER NOT NULL,
        started_at INTEGER NOT NULL,
        deadline INTEGER NOT NULL,
        finished_at INTEGER,
        total INTEGER NOT NULL,
        correct INTEGER
    );
    CREATE TABLE quiz_questions(
        attempt_id INTEGER NOT NULL REFERENCES quiz_attempts(id),
        idx INTEGER NOT NULL,
        word_id INTEGER NOT NULL,
        qtype TEXT NOT NULL,             -- meaning | hanzi | pinyin
        prompt TEXT NOT NULL,
        options TEXT NOT NULL,           -- JSON array of 4 strings
        answer INTEGER NOT NULL,
        chosen INTEGER,
        PRIMARY KEY(attempt_id, idx)
    );",
];

pub fn run(conn: &Connection) -> rusqlite::Result<()> {
    let current: i64 = conn.pragma_query_value(None, "user_version", |r| r.get(0))?;
    for (i, sql) in STEPS.iter().enumerate().skip(current as usize) {
        let tx = conn.unchecked_transaction()?;
        tx.execute_batch(sql)?;
        tx.pragma_update(None, "user_version", (i + 1) as i64)?;
        tx.commit()?;
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    #[test]
    fn migrations_are_idempotent() {
        let c = rusqlite::Connection::open_in_memory().unwrap();
        super::run(&c).unwrap();
        super::run(&c).unwrap();
        let v: i64 = c
            .pragma_query_value(None, "user_version", |r| r.get(0))
            .unwrap();
        assert_eq!(v as usize, super::STEPS.len());
    }
}
