# Backup Pre-Reset Kiboverse (2026-12-24)

Backup ini dibuat sebelum penghapusan episode `ep_harga_kebohongan` dan modul khusus episode terkait. Backup sebelumnya tetap tersimpan di `backups/pre-reset-2026-12-21/`.

## Isi Backup
- `episodes/ep_harga_kebohongan/` — Data episode `Harga Kebohongan` (`episode.json`, `manifest.json`, dan folder `media/`).
- `removed-src/` — `hargaKebohonganProps.ts`, `episodeNpcAppearance.ts`, `episodeVfxEngine.ts`, dan `deletedEpisodes.json` sebelum pembaruan.
- `modified-src/` — Snapshot sebelum pencabutan hook pada `worldBuilder.ts`, `productionStageEngine.ts`, dan `ProductionSceneViewport.tsx`.

## Cara Memulihkan
1. Salin kembali `episodes/ep_harga_kebohongan/` ke `public/assets/episodes/`.
2. Salin kembali `removed-src/hargaKebohonganProps.ts`, `episodeNpcAppearance.ts`, dan `episodeVfxEngine.ts` ke `src/studio/`.
3. Pulihkan `removed-src/deletedEpisodes.json` ke `src/studio/deletedEpisodes.json` agar `ep_harga_kebohongan` tidak dianggap terhapus (tombstone).
4. Salin kembali file di `modified-src/` ke lokasi asalnya (`src/studio/worldBuilder.ts`, `src/studio/productionStageEngine.ts`, `src/components/ProductionSceneViewport.tsx`).
