# Giấy phép bên thứ ba

| Thành phần | Dùng cho | Giấy phép | Kiểm chứng |
|---|---|---|---|
| [complete-hsk-vocabulary](https://github.com/drkameleon/complete-hsk-vocabulary) (Yanis Zafirópulos) | Danh sách từ HSK 2.0/3.0, pinyin, phồn thể, nghĩa tiếng Anh | MIT | file LICENSE của repo (2026-12-09) |
| [CC-CEDICT](https://www.mdbg.net/chinese/dictionary?page=cc-cedict) (qua complete-hsk-vocabulary) | Nghĩa tiếng Anh gốc (`meaning_en`, `src-tauri/data/complete.json`) | CC BY-SA 4.0: phải ghi nguồn; dữ liệu phái sinh chia sẻ cùng giấy phép | README của complete-hsk-vocabulary ghi nguồn |
| [Hanzi Writer](https://github.com/chanind/hanzi-writer) 3.7.3 | Hoạt hình và luyện viết nét | MIT | `node_modules/hanzi-writer/package.json` |
| [hanzi-writer-data](https://github.com/chanind/hanzi-writer-data) 2.0.1 / Make Me a Hanzi | Dữ liệu nét chữ (`public/strokes/`) | Arphic Public License (`public/strokes/ARPHICPL.TXT`) | `node_modules/hanzi-writer-data/package.json` |
| [rs-fsrs](https://crates.io/crates/rs-fsrs) 1.2.1 | Thuật toán lịch ôn FSRS | MIT | file LICENSE trong crate |
| Tauri 2, rusqlite, serde, chrono | Khung ứng dụng, SQLite, JSON, thời gian | MIT / Apache-2.0 | crates.io |
| SQLite (bundled) | Cơ sở dữ liệu | Public domain | sqlite.org |

**Nội dung tự soạn:** nghĩa tiếng Việt (`tools/translate/out/`) dịch từ nghĩa tiếng Anh gốc CC-CEDICT, nên là dữ liệu phái sinh theo CC BY-SA 4.0. Nội dung ngữ pháp (`src-tauri/data/grammar/`) do máy soạn, chưa có người bản ngữ kiểm duyệt.
