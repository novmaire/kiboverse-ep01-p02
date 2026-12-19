# CHECKPOINT — Kiboverse Episode 01: "Kota yang Bisa Dilipat"

- **Episode ID**: `ep_kiboverse_001_kota_dilipat`
- **Draft ID**: `draft_ep_kiboverse_001_kota_dilipat`
- **Tahap selesai**: **Paket 01 / 07** & **Paket 02 / 07 — Denah & properti inti (properti 01–30)**
- **Status tahap**:
  - **Paket 01**: Tersimpan & dipertahankan utuh (`missing_asset` tetap dicatat jujur: 1 celah bundle Kibo + 10 aset kustom NPC + VO `waiting_vo`).
  - **Paket 02**: Lokasi `loc_valley` + 14 definisi properti kustom parametrik solid PBR + **30 instance properti inti (01–30)** tersimpan & lulus validasi skala, grounding, opacity, serta round-trip. Rig artikulasi lipat/panel berengsel penuh dijadwalkan pada **Paket 03**.
- **Format target**: `9:16` · `1080×1920` · `30 FPS` · `R15` · unit dunia `cm` · target durasi `105 detik`
- **Tahap berikutnya**: **Paket 03 — Properti lanjutan dan rig lipat**

---

## 1. Ringkasan yang Dikerjakan pada Paket 02

1. **Seluruh hasil Paket 01 dipertahankan utuh** (`cast` 12 karakter termasuk profil terkunci Kibo & Lumi + 10 NPC, `scriptText` 206 kata, 12 segmen `cues` narasi `0..105s`, `visualSpec`, `subtitleConfig`, `audioStudio`, `coverConfig`, `socialCaptions`, `scenes: []`, `motionCues: []`, `expressionCues: []`).
2. **Lokasi lembah `loc_valley`** dibangun sesuai denah PDF halaman 2:
   - Ukuran `62.000 × 8.000 × 62.000 cm`, `originCm: {-31000, 0, -31000}`, `floorLevelCm: 0`, `kind: "exterior"`, `defaultLightingProfileId: "siang_outdoor"`.
   - 4 zona produksi (`OLD`, `ROAD`, `NEW`, `SAFE OVERLOOK`), 4 `walkableAreas`, palet lembah (`#789B6E` / `#8D785F`), `lightAnchors` siang outdoor, dan **5 kamera diagnostik** (`cam_diag_overview`, `cam_diag_old_street`, `cam_diag_hotel_switch`, `cam_diag_truck_boxes`, `cam_diag_new_city_sep`).
3. **Registry properti 01–30** digabung ke `episode.world`:
   - **14 definisi properti parametrik kustom (`custom_*`)** diberi geometri `parts[]` solid opaque PBR sesuai dimensi & hex PDF (tidak ada dinding/struktur transparan; transparansi hanya pada 34 panel kaca jendela/etalase/windshield).
   - **4 ID registry existing dipakai ulang** (`prop_road_segment`, `prop_sidewalk_segment`, `prop_box_storage`, `prop_building_block`) dengan `dimensionsOverrideCm` dan `colorOverrideHex`.
   - **30 instance properti** (`p_terrain` s/d `p_new_module_06`) dengan posisi dasar, rotasi, collider, interaction anchors (`switch`, `entry`, `button`, `speaker`, `cargoGrip`, `seat`, `left`/`right`, `handle`, `latch`), dan state awal lengkap (`foldState`, `foldRatio`, `occupants`, `pressed`, `cargoDoor`, `driving`, `owner`, `neverRenderSimultaneously`).
   - **Visibilitas awal**: 15 instance aktif (`p_terrain`, `p_deck`, `p_road_old`, `p_road_link`, `p_path_1`, `p_path_2`, `p_home`, `p_store`, `p_school`, `p_hotel`, `p_switch`, `p_warning`, `p_podium`, `p_truck`, `p_case`) dan 15 instance tersembunyi (`p_road_new`, `p_path_3`, `p_path_4`, `p_hotel_new`, `p_box_1..4`, `p_new_city`, `p_new_module_01..06`).
   - **Cakupan ketat Paket 02 dipatuhi**: `propCues: []`, `secondaryCues: []` (belum membangun seluruh motion lipat), `scenes: []`, karakter tidak dibangun ulang.

### Penyesuaian Teknis terhadap Engine Aktif (Penting)
1. **Normalisasi yaw jalan & trotoar (`90° → 0°`)**: `worldBuilder.ts` merender `W` (`sizeCm.x = 12000` / `8000`) sejajar sumbu **+X**. Bila `rotationDeg.y: 90` dari fragment dipakai mentah, jalan akan berputar sejajar Z. Oleh karena itu `rotationDeg.y` pada `p_road_old`, `p_road_link`, `p_road_new`, dan `p_path_1..4` dinormalisasi ke **`0`** (dengan penanda `custom.specYawNormalizedFrom90To0: true`) agar seluruh jalan lurus sejajar **+X** sesuai denah PDF.
2. **Koordinat lokal child `p_new_module_01..06`**: `evaluateWorldState()` menjumlahkan `parent.positionCm + localPos`. Agar posisi dunia evaluasi 6 modul tetap persis sesuai PDF (`{6500,0,2600}`, `{8000,0,2600}`, `{10000,0,2700}`, `{12500,0,2700}`, `{14500,0,2700}`, `{16000,0,2700}`), posisi yang disimpan di child dikonversi ke offset lokal relatif terhadap `p_new_city` (`{11500, -180, 4200}`).
3. **Format `occupants` pada `p_hotel`**: `sanitizePropState()` hanya mengizinkan tipe primitif di `custom`, sehingga array occupant disimpan sebagai string `"cast_dara,cast_rafi,cast_vina,cast_nino"` + `occupantCount: 4`.

---

## 2. Perubahan File

### File Dibuat / Diperbarui
- `/production/kiboverse/ep01/stage-02.json` — fragment JSON tertanam hasil ekstraksi dari PDF Paket 02 (50,799 byte).
- `/production/kiboverse/ep01/stage-02-merged.json` — record `KiboverseEpisodeRecord` v2 hasil penggabungan Paket 01 + Paket 02.
- `/production/kiboverse/ep01/missing-assets-report.json` — laporan lengkap Paket 01 (utuh) + pemeriksaan dunia & daftar 14 custom fold-rig pending Paket 03.
- `/production/kiboverse/ep01/CHECKPOINT.md` — checkpoint ini.
- `/public/assets/episodes/ep_kiboverse_001_kota_dilipat/episode.json` — diperbarui melalui `POST /api/episodes/save` (399,797 byte).
- `/public/assets/episodes/ep_kiboverse_001_kota_dilipat/manifest.json` — diperbarui & diverifikasi atomik oleh server (5,286 byte).

### File Utama yang Dijaga Utuh (Tidak Diubah)
- `src/studio/permanentCharacters.json` (hash SHA-256 tidak berubah)
- `src/studio/permanentLibrary.json` (hash SHA-256 tidak berubah)
- `public/assets/characters/builtin-lumi-standar-utama/`
- `public/assets/episodes/ep_mxsqjqeh_4gwfa/` (hash SHA-256 tidak berubah)
- Kode aplikasi utama (`src/`, `server.ts`) tidak dimodifikasi pada Paket 02.
- File Paket 01 sebelumnya (`stage-01.json`, `stage-01-merged.json`) tetap utuh.

---

## 3. Hasil Pengujian Aktual

| Uji | Hasil | Detail |
| --- | --- | --- |
| `validateEpisodeWorld()` | **PASS** | `ok: true`, `locationCount: 1`, `propDefinitionCount: 14`, `propInstanceCount: 30`, `propCueCount: 0`, `invalidRefCount: 0`, `errorCount: 0`, `warningCount: 0` |
| `POST /api/episodes/save` | **PASS** | HTTP 200 `{ ok: true, persistedToSource: true, verified: true }` |
| `GET /api/episodes/list` (round-trip) | **PASS** | `ep_kiboverse_001_kota_dilipat` + `ep_mxsqjqeh_4gwfa` utuh; 30 instance, 5 kamera diagnostik, 15 visible / 15 hidden, `worldValidation` 0 error / 0 warning |
| Preservasi Paket 01 | **PASS** | `cast` (12), `cues` (12), `scriptText` (206 kata), `durationSec: 105`, `scenes: 0`, `unresolvedCount: 11` tidak berubah |
| Uji grounding (30 properti) | **PASS** | **30 lulus, 0 gagal** — semua slab atas `Y=0`, semua bangunan/properti dasar `Y=0` (tidak melayang) |
| Uji opacity / transparansi | **PASS** | **0 dinding/struktur transparan**; 34 part kaca (`win`/`glass`/`display`/`windshield`) memakai material glass |
| Skala pintu vs NPC tertinggi (Bram 182 cm) | **PASS** | `p_home` 100×210 (+28 cm), `p_store` 105×210 (+28 cm), `p_school` 190×220 (+38 cm), `p_hotel` 200×230 (+48 cm) |
| Skala jalan vs truk | **PASS** | Lebar jalan 700 cm vs lebar truk 230 cm (+470 cm ruang dua arah) |
| Pemisahan fisik hotel baru & kota cadangan | **PASS** | `p_hotel_new` maxZ `1875 cm` vs `p_new_city` minZ `2100 cm` (**jarak bersih 225 cm**) |
| Posisi dunia 6 modul kota baru (`parentId: p_new_city`) | **PASS** | Semua 6 evaluasi `evaluateWorldState()` tepat di `Y=0` sesuai koordinat PDF dan `visible: false` |
| Aset Paket 01 (`missing_asset`) | **DIJAGA** | Tetap `unresolvedCount: 11` (bundle Kibo + 10 NPC) & 12 VO `waiting_vo` |
| Custom fold-rig artikulasi Paket 02 | **PENDING (Paket 03)** | 14 definisi `custom_*` saat ini direpresentasikan sebagai part parametrik solid PBR; belum memiliki rig artikulasi lipat penuh |

---

## 4. Catatan Teknis & Issue yang Belum Selesai

### Dipertahankan dari Paket 01 (`missing_asset`)
1. **Kibo (`char-1797480322252-b4imh`)**: 7 file bundle karakter di `public/assets/characters/char-1797480322252-b4imh/` belum ada di disk (binary rambut `/assets/hair/Rambut_Perak.glb` tetap terverifikasi HTTP 200).
2. **10 NPC**: rambut GLB, outfit kustom, dan aksesori sesuai PDF Paket 01 belum tersedia di library aktif (tetap memakai outfit sementara tanpa meniru Kibo/Lumi; `externalConfig.enabled: false`).
3. **Audio VO final**: 12 segmen narasi masih `waiting_vo`.

### Temuan & Catatan dari Paket 02 (untuk Paket 03–04)
1. **Celah visual `p_road_old` vs `p_road_link` (`1500 cm`)**: Sesuai angka literal PDF, `p_road_old` (center `-11000`, panjang `12000`) membentang `-17000..-5000`, sedangkan `p_road_link` (center `500`, panjang `8000`) membentang `-3500..4500`. Terdapat jarak `1500 cm` di ujung timur platform kota lama (`-5000..-3500`). Diperiksa pada Paket 03/04 apakah perlu disambung segmen pendek atau diberi apron/transisi platform.
2. **Potensi Z-fighting koplanar `Y=0`**: `buildLocationGroup()` membuat `floor_slab` tepat di `Y=0`, sementara `p_terrain`, `p_deck`, `p_road_*`, dan `p_path_*` sesuai spesifikasi juga memiliki permukaan atas tepat di `Y=0`. Saat tahap visual/render (Paket 03+/04), beri sedikit render-offset Y visual atau `polygonOffset` agar tidak berkedip.
3. **14 `custom_*` properti menunggu rig artikulasi lipat penuh (Paket 03)**: `custom_p_terrain`, `custom_p_deck`, `custom_p_home`, `custom_p_store`, `custom_p_school`, `custom_p_hotel`, `custom_p_hotel_new`, `custom_p_switch`, `custom_p_warning`, `custom_p_podium`, `custom_p_truck`, `custom_p_box_4`, `custom_p_case`, `custom_p_new_city`. Saat ini semua sudah tampil solid opaque PBR pada ukuran cm akurat di `worldEngine` / `worldBuilder`.
4. **Catatan teks naskah pada `p_warning`**: panel kuning berborder merah dan garis silang diagonal sudah dimodelkan solid; tekstur tulisan `"JANGAN LIPAT JIKA ADA ORANG"` & ikon manusia-dalam-rumah dicoret perlu ditambahkan via canvas texture pada Paket 03.

### Catatan Bawaan Lintas Tahap
- **Revisi naskah final**: Panel 6 — aktor yang menekan saklar/tombol hotel adalah **Lumi** (bukan Kibo). Hotel baru dan kota cadangan **dipisah fisik**.
- Jangan menimpa data Paket 01 & 02 tanpa konfirmasi. Lakukan backup terpisah untuk GLB, profil permanen, dan data episode sebelum commit/push (tanpa token/API key dalam repo).
- **Langkah selanjutnya**: Lanjutkan ke **Paket 03 — Properti lanjutan dan rig lipat**.
