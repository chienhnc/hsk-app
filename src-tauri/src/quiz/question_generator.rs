//! Builds multiple-choice vocabulary questions from a word pool. Pure logic, no DB.

#[derive(Clone)]
pub struct QWord {
    pub id: i64,
    pub hanzi: String,
    pub pinyin: String,
    pub meaning: String,
}

#[derive(Debug)]
pub struct Question {
    pub word_id: i64,
    pub qtype: &'static str,
    pub prompt: String,
    pub options: Vec<String>,
    pub answer: usize,
}

/// xorshift64: tiny deterministic RNG so the same seed gives the same test (no extra crate).
pub struct Rng(u64);

impl Rng {
    pub fn new(seed: u64) -> Self {
        Rng(seed.max(1))
    }
    fn next(&mut self) -> u64 {
        self.0 ^= self.0 << 13;
        self.0 ^= self.0 >> 7;
        self.0 ^= self.0 << 17;
        self.0
    }
    pub fn below(&mut self, n: usize) -> usize {
        (self.next() % n as u64) as usize
    }
    pub fn shuffle<T>(&mut self, v: &mut [T]) {
        for i in (1..v.len()).rev() {
            v.swap(i, self.below(i + 1));
        }
    }
}

const TYPES: [&str; 3] = ["meaning", "hanzi", "pinyin"];

/// `targets`: words to ask about; `pool`: words used as wrong options (should include targets).
/// Returns at most `count` questions, each with 4 distinct options and exactly one correct.
pub fn generate(targets: &[QWord], pool: &[QWord], count: usize, seed: u64) -> Vec<Question> {
    let mut rng = Rng::new(seed);
    let mut order: Vec<&QWord> = targets.iter().collect();
    rng.shuffle(&mut order);
    let mut out = Vec::new();
    for w in order.into_iter().take(count) {
        let qtype = TYPES[rng.below(TYPES.len())];
        let (prompt, field): (String, fn(&QWord) -> &str) = match qtype {
            "meaning" => (w.hanzi.clone(), |x| &x.meaning),
            "hanzi" => (w.meaning.clone(), |x| &x.hanzi),
            _ => (w.hanzi.clone(), |x| &x.pinyin),
        };
        let correct = field(w).to_string();
        let mut options = vec![correct.clone()];
        // Random probes over the pool; skip duplicates so no two options read the same.
        for _ in 0..pool.len().max(1) * 4 {
            if options.len() == 4 {
                break;
            }
            let cand = field(&pool[rng.below(pool.len())]).to_string();
            if !cand.is_empty() && !options.contains(&cand) {
                options.push(cand);
            }
        }
        if options.len() < 4 {
            continue; // pool too small for this question type
        }
        rng.shuffle(&mut options);
        let answer = options.iter().position(|o| *o == correct).unwrap_or(0);
        out.push(Question {
            word_id: w.id,
            qtype,
            prompt,
            options,
            answer,
        });
    }
    out
}

#[cfg(test)]
mod tests {
    use super::*;

    fn words(n: usize) -> Vec<QWord> {
        (0..n)
            .map(|i| QWord {
                id: i as i64,
                hanzi: format!("字{i}"),
                pinyin: format!("zi{i}"),
                meaning: format!("nghĩa {i}"),
            })
            .collect()
    }

    #[test]
    fn same_seed_same_test() {
        let w = words(30);
        let a = generate(&w, &w, 10, 42);
        let b = generate(&w, &w, 10, 42);
        assert_eq!(format!("{a:?}"), format!("{b:?}"));
    }

    #[test]
    fn four_distinct_options_one_correct() {
        let w = words(30);
        let qs = generate(&w, &w, 30, 7);
        assert_eq!(qs.len(), 30);
        for q in &qs {
            let mut o = q.options.clone();
            o.sort();
            o.dedup();
            assert_eq!(o.len(), 4);
            let src = &w[q.word_id as usize];
            let right = match q.qtype {
                "meaning" => &src.meaning,
                "hanzi" => &src.hanzi,
                _ => &src.pinyin,
            };
            assert_eq!(&q.options[q.answer], right);
        }
    }

    #[test]
    fn count_never_exceeds_targets() {
        let w = words(5);
        assert_eq!(generate(&w, &w, 50, 1).len(), 5);
    }
}
