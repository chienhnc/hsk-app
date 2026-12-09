# Học HSK (HocHSK)

Ứng dụng học từ vựng, ngữ pháp, luyện viết chữ Hán và thi thử HSK (Tauri + TypeScript + Rust + SQLite + FSRS).

## Tải & Cài đặt nhanh (Windows x64)

### Cách 1: Dán lệnh vào PowerShell (tự tải & mở bộ cài mới nhất)

```powershell
irm https://raw.githubusercontent.com/chienhnc/hsk-app/main/install.ps1 | iex
```

### Cách 2: Tải trực tiếp file cài đặt

Tải bản mới nhất từ trang Releases:
- Trang Releases: https://github.com/chienhnc/hsk-app/releases/latest
- Link tải trực tiếp, luôn là bản mới nhất: https://github.com/chienhnc/hsk-app/releases/latest/download/HocHSK_x64-setup.exe

Mỗi release đính kèm bộ cài hai tên: `HocHSK_<phiên bản>_x64-setup.exe` và bản sao tên cố định `HocHSK_x64-setup.exe` (để link trên không đổi).

## Phát triển (Development)

```bash
npm install
npm run tauri dev
```

## Build Release

```bash
npm run tauri build -- --bundles nsis
```
