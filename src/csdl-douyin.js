// Kho dữ liệu riêng của máy săn Douyin (du-lieu/douyin.db), tách khỏi kho Facebook
// để các máy săn chạy cùng lúc không tranh nhau ghi.
import { DatabaseSync } from 'node:sqlite';
import path from 'node:path';
import { THU_MUC, gioVN } from './tien-ich.js';

export const FILE_CSDL_DOUYIN = path.join(THU_MUC.duLieu, 'douyin.db');

const CAU_TRUC = `
CREATE TABLE IF NOT EXISTS douyin_video (
  id             TEXT PRIMARY KEY,
  mo_ta          TEXT,
  mo_ta_vi       TEXT,
  hashtag        TEXT,
  tac_gia        TEXT,
  tac_gia_id     TEXT,
  so_fan         INTEGER,
  luot_thich     INTEGER,
  binh_luan      INTEGER,
  chia_se        INTEGER,
  luot_luu       INTEGER,
  ngay_dang      INTEGER,
  anh_url        TEXT,
  video_uri      TEXT,
  thoi_luong     REAL,
  rong           INTEGER,
  cao            INTEGER,
  tu_khoa        TEXT,
  nganh          TEXT,
  lan_dau_thay   TEXT,
  lan_cuoi_thay  TEXT
);
CREATE TABLE IF NOT EXISTS douyin_lich_su (
  id          TEXT,
  ngay        TEXT,
  luot_thich  INTEGER,
  luot_luu    INTEGER,
  PRIMARY KEY (id, ngay)
);
CREATE TABLE IF NOT EXISTS douyin_lan_chay (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  bat_dau     TEXT,
  ket_thuc    TEXT,
  so_tu_khoa  INTEGER,
  so_video    INTEGER,
  so_bai_dat  INTEGER,
  trang_thai  TEXT,
  ghi_chu     TEXT
);
`;

export function moCsdlDouyin() {
  const db = new DatabaseSync(FILE_CSDL_DOUYIN);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA busy_timeout = 5000;');
  db.exec(CAU_TRUC);
  // Cột thêm sau: loại video Douyin tự xếp, nhãn quảng cáo
  const cot = new Set(db.prepare('PRAGMA table_info(douyin_video)').all().map((c) => c.name));
  if (!cot.has('danh_muc')) db.exec('ALTER TABLE douyin_video ADD COLUMN danh_muc TEXT');
  if (!cot.has('quang_cao')) db.exec('ALTER TABLE douyin_video ADD COLUMN quang_cao INTEGER');
  return db;
}

/** Lưu các video vừa đọc. tuKhoa, nganh: từ khóa tìm ra video và ngành của nó (lướt Đề xuất thì để trống). */
export function luuDouyin(db, ds, tuKhoa, nganh, ngay) {
  const ghi = db.prepare(`
    INSERT INTO douyin_video (id, mo_ta, hashtag, tac_gia, tac_gia_id, so_fan, luot_thich, binh_luan, chia_se, luot_luu,
      ngay_dang, anh_url, video_uri, thoi_luong, rong, cao, tu_khoa, nganh, danh_muc, quang_cao, lan_dau_thay, lan_cuoi_thay)
    VALUES ($id, $mo_ta, $hashtag, $tac_gia, $tac_gia_id, $so_fan, $luot_thich, $binh_luan, $chia_se, $luot_luu,
      $ngay_dang, $anh_url, $video_uri, $thoi_luong, $rong, $cao, $tu_khoa, $nganh, $danh_muc, $quang_cao, $ngay, $ngay)
    ON CONFLICT(id) DO UPDATE SET
      mo_ta_vi = CASE WHEN douyin_video.mo_ta = excluded.mo_ta THEN douyin_video.mo_ta_vi ELSE NULL END,
      mo_ta = excluded.mo_ta, hashtag = excluded.hashtag, tac_gia = excluded.tac_gia, tac_gia_id = excluded.tac_gia_id,
      so_fan = COALESCE(excluded.so_fan, douyin_video.so_fan),
      luot_thich = MAX(COALESCE(douyin_video.luot_thich, 0), excluded.luot_thich),
      binh_luan = MAX(COALESCE(douyin_video.binh_luan, 0), excluded.binh_luan),
      chia_se = MAX(COALESCE(douyin_video.chia_se, 0), excluded.chia_se),
      luot_luu = MAX(COALESCE(douyin_video.luot_luu, 0), excluded.luot_luu),
      anh_url = CASE WHEN excluded.anh_url != '' THEN excluded.anh_url ELSE douyin_video.anh_url END,
      video_uri = CASE WHEN excluded.video_uri != '' THEN excluded.video_uri ELSE douyin_video.video_uri END,
      thoi_luong = excluded.thoi_luong, rong = excluded.rong, cao = excluded.cao,
      nganh = COALESCE(NULLIF(douyin_video.nganh, ''), excluded.nganh),
      danh_muc = COALESCE(NULLIF(excluded.danh_muc, ''), douyin_video.danh_muc),
      quang_cao = COALESCE(excluded.quang_cao, douyin_video.quang_cao),
      lan_cuoi_thay = excluded.lan_cuoi_thay,
      tu_khoa = CASE WHEN excluded.tu_khoa = '' OR instr('|' || douyin_video.tu_khoa || '|', '|' || excluded.tu_khoa || '|') > 0
                     THEN douyin_video.tu_khoa
                     WHEN COALESCE(douyin_video.tu_khoa, '') = '' THEN excluded.tu_khoa
                     ELSE douyin_video.tu_khoa || '|' || excluded.tu_khoa END
  `);
  const ghiLichSu = db.prepare(`
    INSERT INTO douyin_lich_su (id, ngay, luot_thich, luot_luu) VALUES (?, ?, ?, ?)
    ON CONFLICT(id, ngay) DO UPDATE SET luot_thich = MAX(douyin_lich_su.luot_thich, excluded.luot_thich),
      luot_luu = MAX(douyin_lich_su.luot_luu, excluded.luot_luu)
  `);
  db.exec('BEGIN');
  try {
    for (const v of ds) {
      ghi.run({
        $id: v.id, $mo_ta: v.mo_ta, $hashtag: v.hashtag, $tac_gia: v.tac_gia, $tac_gia_id: v.tac_gia_id, $so_fan: v.so_fan,
        $luot_thich: v.luot_thich, $binh_luan: v.binh_luan, $chia_se: v.chia_se, $luot_luu: v.luot_luu, $ngay_dang: v.ngay_dang,
        $anh_url: v.anh_url, $video_uri: v.video_uri, $thoi_luong: v.thoi_luong, $rong: v.rong, $cao: v.cao,
        $tu_khoa: tuKhoa, $nganh: nganh || '', $danh_muc: v.danh_muc || '', $quang_cao: v.quang_cao ?? null, $ngay: ngay,
      });
      ghiLichSu.run(v.id, ngay, v.luot_thich, v.luot_luu);
    }
    db.exec('COMMIT');
  } catch (e) {
    db.exec('ROLLBACK');
    throw e;
  }
}

export function luuBanDich(db, ds) {
  const ghi = db.prepare('UPDATE douyin_video SET mo_ta_vi = ? WHERE id = ?');
  db.exec('BEGIN');
  for (const x of ds) ghi.run(x.vi, x.id);
  db.exec('COMMIT');
}

export function batDauLanChayDouyin(db, soTuKhoa) {
  const r = db
    .prepare(`INSERT INTO douyin_lan_chay (bat_dau, so_tu_khoa, trang_thai) VALUES (?, ?, 'dang chay')`)
    .run(gioVN(), soTuKhoa);
  return Number(r.lastInsertRowid);
}

export function ketThucLanChayDouyin(db, id, { soVideo, soBaiDat, trangThai, ghiChu }) {
  db.prepare(
    `UPDATE douyin_lan_chay SET ket_thuc = ?, so_video = ?, so_bai_dat = ?, trang_thai = ?, ghi_chu = ? WHERE id = ?`
  ).run(gioVN(), soVideo ?? 0, soBaiDat ?? 0, trangThai, ghiChu ?? '', id);
}
