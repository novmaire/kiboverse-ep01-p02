# Backup Pre-Reset Kiboverse (2026-12-21)

Backup ini dibuat sebelum penghapusan seluruh episode lama, checkpoint produksi, dan modul Impor Otomatis Storyboard.

## Isi Backup
- `episodes/ep_kiboverse_001_kota_dilipat/` — Episode 01 ("Kota yang Bisa Dilipat") beserta manifest & media.
- `episodes/ep_mxsqjqeh_4gwfa/` — Episode lama kedua beserta manifest & media.
- `production/ep01/` — Seluruh progres `CHECKPOINT.md`, `stage-01..04.json`, `stage-01..04-merged.json`, `fold-prototype-test.json`, `paket-04-verification.json`, dan `missing-assets-report.json`.
- `removed-src/` — `StoryboardImportPanel.tsx`, `storyboardImportEngine.ts`, dan `deletedEpisodes.json` sebelum pembaruan.
- `scripts/` — `apply_stage04.ts` dan `verify_stage04.ts`.

## Cara Memulihkan
1. Salin kembali `episodes/*` ke `public/assets/episodes/`.
2. Salin kembali `production/ep01/` ke `production/kiboverse/ep01/`.
3. Pulihkan `removed-src/deletedEpisodes.json` ke `src/studio/deletedEpisodes.json` agar episode tidak dianggap terhapus (tombstone).
4. Jika ingin mengembalikan UI Impor Storyboard, pulihkan file di `removed-src/` dan pasang kembali paket `pdf-lib`.
