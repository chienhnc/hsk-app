//! Import the embedded word list (built by tools/build-word-data.py) into SQLite.
//! Upserts by `simplified` so word ids, and thus study progress, survive data updates.
use rusqlite::{Connection, OptionalExtension, params};
use serde::Deserialize;

const WORDS_JSON: &str = include_str!("../../data/words.json");

#[derive(Deserialize)]
struct WordFile {
    version: String,
    words: Vec<WordEntry>,
}

#[derive(Deserialize)]
struct WordEntry {
    s: String,
    t: String,
    p: String,
    vi: String,
    en: String,
    f: i64,
    lv: Vec<String>,
}

/// "new-7" -> ("new", 7)
fn parse_level(tag: &str) -> Option<(&str, i64)> {
    let (exam, level) = tag.split_once('-')?;
    Some((exam, level.parse().ok()?))
}

pub fn import_if_changed(conn: &Connection) -> rusqlite::Result<()> {
    let file: WordFile = serde_json::from_str(WORDS_JSON)
        .map_err(|e| rusqlite::Error::ToSqlConversionFailure(Box::new(e)))?;
    let stored: Option<String> = conn
        .query_row("SELECT value FROM meta WHERE key='data_version'", [], |r| {
            r.get(0)
        })
        .optional()?;
    if stored.as_deref() == Some(file.version.as_str()) {
        return Ok(());
    }

    let tx = conn.unchecked_transaction()?;
    tx.execute("DELETE FROM word_levels", [])?;
    {
        let mut upsert = tx.prepare(
            "INSERT INTO words(simplified, traditional, pinyin, meaning_vi, meaning_en, freq_rank)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6)
             ON CONFLICT(simplified) DO UPDATE SET traditional=excluded.traditional,
               pinyin=excluded.pinyin, meaning_vi=excluded.meaning_vi,
               meaning_en=excluded.meaning_en, freq_rank=excluded.freq_rank
             RETURNING id",
        )?;
        let mut level =
            tx.prepare("INSERT INTO word_levels(word_id, exam, level) VALUES (?1, ?2, ?3)")?;
        for w in &file.words {
            let id: i64 =
                upsert.query_row(params![w.s, w.t, w.p, w.vi, w.en, w.f], |r| r.get(0))?;
            for (exam, lv) in w.lv.iter().filter_map(|t| parse_level(t)) {
                level.execute(params![id, exam, lv])?;
            }
        }
    }
    tx.execute(
        "INSERT INTO meta(key, value) VALUES ('data_version', ?1)
         ON CONFLICT(key) DO UPDATE SET value=excluded.value",
        [&file.version],
    )?;
    tx.commit()
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::collections::HashMap;

    fn test_db() -> Connection {
        let c = Connection::open_in_memory().unwrap();
        crate::db::prepare(&c).unwrap();
        c
    }

    #[test]
    fn level_counts_match_source() {
        let c = test_db();
        let file: WordFile = serde_json::from_str(WORDS_JSON).unwrap();
        let mut expected: HashMap<String, i64> = HashMap::new();
        for w in &file.words {
            for t in &w.lv {
                *expected.entry(t.clone()).or_default() += 1;
            }
        }
        for (tag, n) in expected {
            let (exam, lv) = parse_level(&tag).unwrap();
            let got: i64 = c
                .query_row(
                    "SELECT count(*) FROM word_levels WHERE exam=?1 AND level=?2",
                    params![exam, lv],
                    |r| r.get(0),
                )
                .unwrap();
            assert_eq!(got, n, "{tag}");
        }
    }

    #[test]
    fn reimport_keeps_ids_and_no_duplicates() {
        let c = test_db();
        let id_before: i64 = c
            .query_row("SELECT id FROM words WHERE simplified='你'", [], |r| {
                r.get(0)
            })
            .unwrap();
        c.execute("DELETE FROM meta", []).unwrap(); // force a re-import
        import_if_changed(&c).unwrap();
        let id_after: i64 = c
            .query_row("SELECT id FROM words WHERE simplified='你'", [], |r| {
                r.get(0)
            })
            .unwrap();
        let total: i64 = c
            .query_row("SELECT count(*) FROM words", [], |r| r.get(0))
            .unwrap();
        assert_eq!(id_before, id_after);
        assert_eq!(
            total,
            serde_json::from_str::<WordFile>(WORDS_JSON)
                .unwrap()
                .words
                .len() as i64
        );
    }
}
