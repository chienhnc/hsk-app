//! FSRS scheduling (rs-fsrs, default parameters) plus card persistence.
use chrono::{DateTime, Local, TimeZone, Utc};
use rs_fsrs::{Card, FSRS, Parameters, Rating, State};
use rusqlite::{Connection, OptionalExtension, params};

fn fsrs() -> FSRS {
    FSRS::new(Parameters::default())
}

fn ts(t: DateTime<Utc>) -> i64 {
    t.timestamp()
}

fn dt(secs: i64) -> DateTime<Utc> {
    Utc.timestamp_opt(secs, 0).single().unwrap_or_default()
}

pub fn rating_from(n: i64) -> Option<Rating> {
    Some(match n {
        1 => Rating::Again,
        2 => Rating::Hard,
        3 => Rating::Good,
        4 => Rating::Easy,
        _ => return None,
    })
}

fn state_from(n: i64) -> State {
    match n {
        1 => State::Learning,
        2 => State::Review,
        3 => State::Relearning,
        _ => State::New,
    }
}

/// Loads (card_id, Card); a card never studied is a fresh FSRS card due now.
pub fn load(
    c: &Connection,
    item_id: i64,
    kind: &str,
    now: DateTime<Utc>,
) -> rusqlite::Result<(Option<i64>, Card)> {
    let row = c
        .query_row(
            "SELECT id, due, stability, difficulty, elapsed_days, scheduled_days, reps, lapses, state, last_review
             FROM cards WHERE item_id=?1 AND kind=?2",
            params![item_id, kind],
            |r| {
                Ok((
                    r.get::<_, i64>(0)?,
                    Card {
                        due: dt(r.get(1)?),
                        stability: r.get(2)?,
                        difficulty: r.get(3)?,
                        elapsed_days: r.get(4)?,
                        scheduled_days: r.get(5)?,
                        reps: r.get(6)?,
                        lapses: r.get(7)?,
                        state: state_from(r.get(8)?),
                        last_review: dt(r.get(9)?),
                    },
                ))
            },
        )
        .optional()?;
    Ok(match row {
        Some((id, card)) => (Some(id), card),
        None => (
            None,
            Card {
                due: now,
                last_review: now,
                ..Default::default()
            },
        ),
    })
}

/// Seconds until next review for each rating 1..=4 (shown on the answer buttons).
pub fn preview(card: &Card, now: DateTime<Utc>) -> [i64; 4] {
    let log = fsrs().repeat(card.clone(), now);
    [Rating::Again, Rating::Hard, Rating::Good, Rating::Easy]
        .map(|r| ts(log[&r].card.due) - ts(now))
}

/// Applies a rating: updates the card and logs the review in one transaction. Returns next due.
pub fn grade(
    c: &Connection,
    item_id: i64,
    kind: &str,
    rating: Rating,
    now: DateTime<Utc>,
) -> rusqlite::Result<i64> {
    let tx = c.unchecked_transaction()?;
    let (_, card) = load(&tx, item_id, kind, now)?;
    let prev_state = card.state as i64;
    let next = fsrs().next(card, now, rating).card;
    let card_id: i64 = tx.query_row(
        "INSERT INTO cards(item_id, kind, due, stability, difficulty, elapsed_days, scheduled_days, reps, lapses, state, last_review)
         VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11)
         ON CONFLICT(item_id, kind) DO UPDATE SET due=excluded.due, stability=excluded.stability,
           difficulty=excluded.difficulty, elapsed_days=excluded.elapsed_days, scheduled_days=excluded.scheduled_days,
           reps=excluded.reps, lapses=excluded.lapses, state=excluded.state, last_review=excluded.last_review
         RETURNING id",
        params![
            item_id, kind, ts(next.due), next.stability, next.difficulty, next.elapsed_days,
            next.scheduled_days, next.reps, next.lapses, next.state as i64, ts(next.last_review)
        ],
        |r| r.get(0),
    )?;
    tx.execute(
        "INSERT INTO reviews(card_id, rating, prev_state, reviewed_at) VALUES (?1,?2,?3,?4)",
        params![card_id, rating as i64, prev_state, ts(now)],
    )?;
    tx.commit()?;
    Ok(ts(next.due))
}

/// Unix seconds of local midnight today (daily limits and streaks follow the user's clock).
pub fn start_of_today() -> i64 {
    let today = Local::now()
        .date_naive()
        .and_hms_opt(0, 0, 0)
        .unwrap_or_default();
    Local
        .from_local_datetime(&today)
        .earliest()
        .map(|t| t.timestamp())
        .unwrap_or(0)
}

/// Makes a card due right now, creating a fresh one if the word was never studied
/// (used when a quiz answer was wrong, so the word shows up in the next review).
pub fn make_due_now(c: &Connection, item_id: i64, kind: &str) -> rusqlite::Result<()> {
    let now = Utc::now().timestamp();
    c.execute(
        "INSERT INTO cards(item_id, kind, due, stability, difficulty, elapsed_days, scheduled_days, reps, lapses, state, last_review)
         VALUES (?1, ?2, ?3, 0, 0, 0, 0, 0, 0, 0, ?3)
         ON CONFLICT(item_id, kind) DO UPDATE SET due=excluded.due",
        params![item_id, kind, now],
    )?;
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    fn db() -> Connection {
        let c = Connection::open_in_memory().unwrap();
        crate::db::migrations::run(&c).unwrap();
        c
    }

    #[test]
    fn harder_ratings_come_back_sooner() {
        let now = Utc::now();
        let p = preview(&load(&db(), 1, "read", now).unwrap().1, now);
        assert!(p[0] < p[2] && p[2] < p[3], "{p:?}");
    }

    #[test]
    fn grade_persists_card_and_review() {
        let c = db();
        let now = Utc::now();
        let due = grade(&c, 7, "read", Rating::Good, now).unwrap();
        assert!(due > now.timestamp());
        grade(
            &c,
            7,
            "read",
            Rating::Again,
            now + chrono::Duration::minutes(10),
        )
        .unwrap();
        let (cards, reviews): (i64, i64) = c
            .query_row(
                "SELECT (SELECT count(*) FROM cards), (SELECT count(*) FROM reviews)",
                [],
                |r| Ok((r.get(0)?, r.get(1)?)),
            )
            .unwrap();
        assert_eq!((cards, reviews), (1, 2));
        let (_, card) = load(&c, 7, "read", now).unwrap();
        assert_eq!(card.reps, 2);
    }
}
