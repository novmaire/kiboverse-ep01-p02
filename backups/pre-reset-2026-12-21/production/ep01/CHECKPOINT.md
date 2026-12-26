# CHECKPOINT — Kiboverse Episode 01: "Kota yang Bisa Dilipat"

- **Episode ID**: `ep_kiboverse_001_kota_dilipat`
- **Draft ID**: `draft_ep_kiboverse_001_kota_dilipat`
- **Tahap selesai**: **Paket 01 / 07**, **Paket 02 / 07**, & **Paket 03 / 07 — Properti lanjutan & rig lipat (properti 01–59)**
- **Status tahap**:
  - **Paket 01**: Tersimpan & dipertahankan utuh (`missing_asset` tetap dicatat jujur: 1 celah bundle Kibo + 10 aset kustom NPC + 12 VO `waiting_vo`).
  - **Paket 02**: Lokasi `loc_valley` + 14 definisi kustom + 30 instance inti (01–30) tersimpan & dipertahankan utuh.
  - **Paket 03**: **59 instance properti (01–59)** lengkap, **rig artikulasi lipat/buka reusable & data-driven** (tanpa hardcode episode di renderer), tekstur canvas papan larangan (`p_warning`), penyambungan jalan (`p_road_old` → `p_road_link`), pencegahan Z-fighting koplanar, dan **prototipe uji 14 detik (421 frame @ 30 FPS)** lulus penuh.
- **Format target**: `9:16` · `1080×1920` · `30 FPS` · `R15` · unit dunia `cm` · target durasi `105 detik`
- **Tahap berikutnya**: **Paket 04 — Adegan 01–04** (belum dimulai).

---

## 1. Ringkasan yang Dikerjakan pada Paket 03

1. **Seluruh hasil Paket 01 & Paket 02 dipertahankan utuh**: `cast` 12 karakter (profil terkunci Kibo & Lumi tidak diubah), `scriptText` 206 kata, 12 segmen narasi `0..105s`, `scenes: []`, `motionCues: []`, `expressionCues: []`, `unresolvedCount: 11`, dan episode lama `ep_mxsqjqeh_4gwfa` tidak disentuh.
2. **Properti 31–59 (`stage-03.json`) digabung → total 59 instance unik**:
   - `p_new_module_07..13` (`visible: false`, koordinat lokal relatif terhadap `p_new_city` `{11500, -180, 4200}`, berada dalam batas `X 4500..18500`, `Z 2100..6300`).
   - `p_old_module_01..06` (`parentId: p_deck`, koordinat lokal relatif terhadap `p_deck` `{-11000, -180, 0}`, `y: +180` agar dasar tepat di `Y=0`).
   - `p_lamp_01..07` (`35×310×35`, `active: false` / mati siang).
   - `p_tree_01..08` (`330×520×330`, posisi tepi lembah sesuai PDF).
   - `p_suitcase_guest` + definisi `custom_p_suitcase_guest` (`46×60×26`, `visible: false`, hard shell `#6C7780`, roda `#303438`, anchor `handle {0,88,0}`).
3. **Kemampuan reusable data-driven di engine (tanpa hardcode episode ID)**:
   - `src/types/productionLayout.ts`: menambah `WorldPropSignage`, `WorldPropPartFoldRig`, `WorldPropFoldConfig`, `'warning_sign'`, `'lid'`, `'sign_board'`, `foldRatio`, `compactRatio`, dan operasi cue `'fold'`/`'unfold'`.
   - `src/studio/worldEngine.ts`:
     - Helper reusable: `computeCompactRatio()`, `computeLocalFoldProgress()`, `evaluateFoldPartTransform()`, `evaluateFoldedReferenceSize()`, dan `computeCompactScale()`.
     - Operasi `'fold'` & `'unfold'` deterministik pada clock tunggal; `compactRatio` **terjamin `0` sebelum panel selesai menutup** (`compressStartRatio`).
     - Inisialisasi `foldRatio`/`compactRatio` dari `initialState` (agar `p_new_city` tetap terlipat `foldRatio: 1` di `t=0`).
     - Propagasi visibilitas parent→child saat `parent.foldRatio >= hideChildrenAt` tanpa menghapus state/posisi child.
     - Perhitungan collider dinamis mengikuti transformasi panel & kompresi pasca-lipat (dan otomatis `null` saat hidden/swapped).
     - `open`/`close` clamshell mendukung `lidOpenAngleDeg: 105°`.
   - `src/studio/worldBuilder.ts`:
     - Tekstur canvas prosedural `warning_sign` / `getSignageCanvas()` resolusi tinggi (latar `#E0B547`, bingkai `#B8423D`, ikon manusia-dalam-rumah dicoret, teks `"JANGAN LIPAT JIKA ADA ORANG"`).
     - **Pencegahan Z-fighting koplanar `Y=0`**: `polygonOffset` bertingkat pada `floor_slab`, `exterior_skirt`, terrain, deck, road, dan sidewalk + render-offset Y visual kecil (`terrain -0.6 cm`, `road +0.8 cm`, `sidewalk +1.2 cm`) sementara data dunia & collision tetap tepat di `Y=0`.
     - Pivot grup lokal berengsel (`foldParts[]`), `lidPivot` clamshell (`105°` ke arah `+Z`), serta `contentRoot.scale` untuk kompresi fantasi pasca-lipat (tidak pernah membuat dinding opaque menjadi transparan).
     - Perbaikan agar warna tombol `p_switch` tidak tertimpa logika warna `alarm_clock`.
4. **Penyelesaian carry-forward Paket 02**:
   - **Celah jalan `p_road_old` → `p_road_link` (`1500 cm`) ditutup**: `p_road_old` diperpanjang sisi timurnya flush ke `X = -3500` (`posX: -10250`, `sizeX: 13500`, total instance tetap tepat **59**).
   - **Tekstur papan larangan `p_warning`**: diganti board prosedural `sign_board` berikon + tulisan `"JANGAN LIPAT JIKA ADA ORANG"`.
   - **Rig artikulasi lipat terpasang** pada `custom_p_home`, `custom_p_store`, `custom_p_school`, `custom_p_hotel`, `custom_p_hotel_new` (`panel_sequence`), `custom_p_deck` & `custom_p_new_city` (`deck_grid` 4×4 perimeter→pusat), dan `custom_p_case` (`clamshell` `105°`).

---

## 2. Perubahan File

### Kode Engine (Reusable, Non-Hardcoded)
- `src/types/productionLayout.ts`
- `src/studio/worldEngine.ts`
- `src/studio/worldBuilder.ts`

### Artefak & Data Episode
- `/production/kiboverse/ep01/stage-03.json` — fragment sumber ekstraksi PDF Paket 03 (29,360 byte).
- `/production/kiboverse/ep01/stage-03-merged.json` — snapshot gabungan Paket 01 + 02 + 03.
- `/production/kiboverse/ep01/fold-prototype-test.json` — laporan pengujian prototipe animasi lipat/buka 14 detik @ 30 FPS.
- `/production/kiboverse/ep01/missing-assets-report.json` — diperbarui (seluruh item `missing_asset` Paket 01 dipertahankan utuh; status resolver Paket 03 diperbarui).
- `/production/kiboverse/ep01/CHECKPOINT.md` — file ini.
- `/public/assets/episodes/ep_kiboverse_001_kota_dilipat/episode.json` & `manifest.json` — diperbarui lewat `POST /api/episodes/save`.

### File Utama yang Dijaga Utuh
- `src/studio/permanentCharacters.json`, `src/studio/permanentLibrary.json`
- `public/assets/characters/builtin-lumi-standar-utama/`
- `public/assets/episodes/ep_mxsqjqeh_4gwfa/`

---

## 3. Hasil Pengujian Aktual

| Uji | Hasil | Detail |
| --- | --- | --- |
| `validateEpisodeWorld()` | **PASS** | `ok: true`, `propDefinitionCount: 15`, `propInstanceCount: 59`, `propCueCount: 0`, `errorCount: 0`, `warningCount: 0` |
| Round-trip API `GET /api/episodes/list` | **PASS** | `ep_kiboverse_001_kota_dilipat` (`cast: 12`, `propInstances: 59`) & `ep_mxsqjqeh_4gwfa` utuh |
| Penyambungan jalan (`p_road_old` → `p_road_link`) | **PASS** | Celah **`0 cm`** (sebelumnya 1500 cm) |
| Grounding 59 properti | **PASS** | Semua slab terbuka top `Y=0`, properti base `Y=0`; `p_new_city` saat terlipat `58×22×42 cm` tepat & saat terbuka top `Y=0` jarak `225 cm` dari `p_hotel_new` |
| Opacity & material | **PASS** | `0` dinding/struktur transparan (hanya part kaca) |
| Lampu siang (`p_lamp_01..07`) | **PASS** | Semua 7 lampu `active: false` |
| Prototipe 14 detik (`421` frame @ 30 FPS) | **PASS** | `maxPrematureCompression: 0`; urutan atap → dinding samping → fasad → belakang; `p_deck` perimeter → pusat; tombol tidak tertekan sebelum kontak `2.4s` |
| Swap box & occupancy | **PASS** | `p_home` ↔ `p_box_1`, `p_hotel` ↔ `p_box_4`; `occupants` (`cast_dara,cast_rafi,cast_vina,cast_nino`, count `4`) utuh saat hotel invisible; `p_hotel` & `p_hotel_new` tidak pernah tampil bersamaan |
| Dynamic collider | **PASS** | Tinggi collider `p_home`: `620 cm` → `148.5 cm` (t=5.6s) → `~35 cm` (t=5.95s) → `620 cm` setelah unfold |
| Seek mundur & replay deterministik | **PASS** | Identik di `t=1.5s`, `6.5s`, `12.0s`, dan reset `t=0s` |
| Clamshell `p_case` | **PASS** | Tutup terbuka tepat **`105°`** ke arah `+Z` |
| Skala aktor manusia | **PASS** | **Tidak ada scaling manusia** selama lipat/buka |
| Build (`compile_applet`) & Typecheck (`lint_applet`) | **VERIFIED** | Dijalankan bersama setelah patch akhir |

---

## 4. Issue yang Masih Belum Selesai (Tetap Jujur & Terjaga)

1. **Dipertahankan dari Paket 01 (`missing_asset`, `unresolvedCount: 11`)**:
   - **Kibo (`char-1797480322252-b4imh`)**: 7 file bundle karakter di `public/assets/characters/char-1797480322252-b4imh/` belum ada di disk (binary rambut `/assets/hair/Rambut_Perak.glb` tetap tersedia).
   - **10 NPC**: rambut GLB, outfit kustom, dan aksesori sesuai PDF Paket 01 belum tersedia di library aktif.
   - **12 segmen narasi VO**: masih `waiting_vo`.
2. **Catatan visual runtime WebGL**: Pengujian prototipe Paket 03 dilakukan menyeluruh pada math & evaluator deterministik 421 frame (`worldEngine.ts`); verifikasi tangkapan layar WebGL 3D penuh terhadap seluruh shot & pencahayaan siang/bayangan akan dilakukan bersamaan dengan penyusunan adegan pada **Paket 04–07**.
3. **Catatan keamanan/backup**: Tidak ada token/API key dalam repo. Lakukan backup/export terpisah untuk GLB, profil permanen, dan data episode sebelum commit/push.

- **Langkah selanjutnya**: Lanjutkan ke **Paket 04 — Adegan 01–04** (hanya setelah diminta/disetujui).
