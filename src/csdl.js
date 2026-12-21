// Kho dữ liệu SQLite: lưu mọi quảng cáo đã quét + lịch sử từng ngày.
import { DatabaseSync } from 'node:sqlite';
import path from 'node:path';
import { THU_MUC, gioVN } from './tien-ich.js';

const CAU_TRUC = `
CREATE TABLE IF NOT EXISTS quang_cao (
  ad_id          TEXT PRIMARY KEY,
  page_id        TEXT,
  page_name      TEXT,
  page_url       TEXT,
  page_likes     INTEGER,
  page_category  TEXT,
  tieu_de        TEXT,
  noi_dung       TEXT,
  cta            TEXT,
  link_dich      TEXT,
  ten_mien       TEXT,
  dinh_dang      TEXT,
  anh_url        TEXT,
  video_url      TEXT,
  nen_tang       TEXT,
  start_ts       INTEGER,
  end_ts         INTEGER,
  ngay_bat_dau   TEXT,
  dang_chay      INTEGER,
  so_mau         INTEGER,
  collation_id   TEXT,
  nhom_key       TEXT,
  tu_khoa        TEXT,
  lan_dau_thay   TEXT,
  lan_cuoi_thay  TEXT
);
CREATE INDEX IF NOT EXISTS idx_qc_nhom ON quang_cao(nhom_key);
CREATE INDEX IF NOT EXISTS idx_qc_page ON quang_cao(page_id);

CREATE TABLE IF NOT EXISTS lich_su (
  ad_id     TEXT,
  ngay      TEXT,
  dang_chay INTEGER,
  so_mau    INTEGER,
  PRIMARY KEY (ad_id, ngay)
);

CREATE TABLE IF NOT EXISTS lan_chay (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  bat_dau    TEXT,
  ket_thuc   TEXT,
  so_tu_khoa INTEGER,
  so_ads     INTEGER,
  so_bai_win INTEGER,
  trang_thai TEXT,
  ghi_chu    TEXT
);
`;

export function moCsdl() {
  const db = new DatabaseSync(path.join(THU_MUC.duLieu, 'san-hang.db'));
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec(CAU_TRUC);
  // Nâng cấp kho cũ: thêm cột còn thiếu
  const cot = new Set(db.prepare('PRAGMA table_info(quang_cao)').all().map((c) => c.name));
  if (!cot.has('end_ts')) db.exec('ALTER TABLE quang_cao ADD COLUMN end_ts INTEGER');
  if (!cot.has('ngung_chay_ngay')) db.exec('ALTER TABLE quang_cao ADD COLUMN ngung_chay_ngay TEXT');
  if (!cot.has('hang_hien_thi')) db.exec('ALTER TABLE quang_cao ADD COLUMN hang_hien_thi INTEGER');
  // Nước tìm thấy bài (Thư viện quảng cáo của nước nào). Bài cũ là Việt Nam.
  if (!cot.has('quoc_gia')) db.exec("ALTER TABLE quang_cao ADD COLUMN quoc_gia TEXT");
  // Bản dịch tiếng Việt của bài nước ngoài
  if (!cot.has('tieu_de_vi')) db.exec('ALTER TABLE quang_cao ADD COLUMN tieu_de_vi TEXT');
  if (!cot.has('noi_dung_vi')) db.exec('ALTER TABLE quang_cao ADD COLUMN noi_dung_vi TEXT');
  return db;
}

/** nguon: từ khóa đã tìm ra bài này (hoặc 'theo dõi page'). quocGia: Thư viện quảng cáo của nước nào */
export function luuQuangCao(db, dsAds, nguon, ngay, quocGia = 'VN') {
  const ghi = db.prepare(`
    INSERT INTO quang_cao (ad_id, page_id, page_name, page_url, page_likes, page_category, tieu_de, noi_dung, cta,
      link_dich, ten_mien, dinh_dang, anh_url, video_url, nen_tang, start_ts, end_ts, ngay_bat_dau, dang_chay, so_mau,
      collation_id, nhom_key, hang_hien_thi, tu_khoa, lan_dau_thay, lan_cuoi_thay, quoc_gia)
    VALUES ($ad_id, $page_id, $page_name, $page_url, $page_likes, $page_category, $tieu_de, $noi_dung, $cta,
      $link_dich, $ten_mien, $dinh_dang, $anh_url, $video_url, $nen_tang, $start_ts, $end_ts, $ngay_bat_dau, $dang_chay, $so_mau,
      $collation_id, $nhom_key, $hang_hien_thi, $tu_khoa, $ngay, $ngay, $quoc_gia)
    ON CONFLICT(ad_id) DO UPDATE SET
      page_name = excluded.page_name, page_url = excluded.page_url, page_likes = excluded.page_likes,
      page_category = excluded.page_category, tieu_de = excluded.tieu_de, noi_dung = excluded.noi_dung,
      cta = excluded.cta, link_dich = excluded.link_dich, ten_mien = excluded.ten_mien,
      dinh_dang = excluded.dinh_dang, anh_url = excluded.anh_url, video_url = excluded.video_url,
      nen_tang = excluded.nen_tang, dang_chay = excluded.dang_chay, so_mau = excluded.so_mau,
      end_ts = MAX(COALESCE(quang_cao.end_ts, 0), COALESCE(excluded.end_ts, 0)), ngung_chay_ngay = NULL,
      collation_id = excluded.collation_id, nhom_key = excluded.nhom_key,
      hang_hien_thi = CASE
        WHEN excluded.hang_hien_thi IS NULL THEN quang_cao.hang_hien_thi
        WHEN quang_cao.hang_hien_thi IS NULL THEN excluded.hang_hien_thi
        ELSE MIN(quang_cao.hang_hien_thi, excluded.hang_hien_thi) END,
      lan_cuoi_thay = excluded.lan_cuoi_thay,
      quoc_gia = COALESCE(quang_cao.quoc_gia, excluded.quoc_gia),
      noi_dung_vi = CASE WHEN quang_cao.noi_dung IS excluded.noi_dung THEN quang_cao.noi_dung_vi ELSE NULL END,
      tieu_de_vi = CASE WHEN quang_cao.tieu_de IS excluded.tieu_de THEN quang_cao.tieu_de_vi ELSE NULL END,
      tu_khoa = CASE WHEN instr('|' || quang_cao.tu_khoa || '|', '|' || excluded.tu_khoa || '|') > 0
                     THEN quang_cao.tu_khoa ELSE quang_cao.tu_khoa || '|' || excluded.tu_khoa END
  `);
  const ghiLichSu = db.prepare(`
    INSERT OR REPLACE INTO lich_su (ad_id, ngay, dang_chay, so_mau) VALUES ($ad_id, $ngay, $dang_chay, $so_mau)
  `);
  db.exec('BEGIN');
  try {
    for (const a of dsAds) {
      ghi.run({ ...prefix(a), $tu_khoa: nguon, $ngay: ngay, $quoc_gia: quocGia || 'VN' });
      ghiLichSu.run({ $ad_id: a.ad_id, $ngay: ngay, $dang_chay: a.dang_chay, $so_mau: a.so_mau });
    }
    db.exec('COMMIT');
  } catch (e) {
    db.exec('ROLLBACK');
    throw e;
  }
}

// Các cột lấy từ bản ghi quảng cáo đã chuẩn hóa (xem chuanHoaQuangCao trong quet-fb.js)
const COT = [
  'ad_id', 'page_id', 'page_name', 'page_url', 'page_likes', 'page_category', 'tieu_de', 'noi_dung', 'cta',
  'link_dich', 'ten_mien', 'dinh_dang', 'anh_url', 'video_url', 'nen_tang', 'start_ts', 'end_ts', 'ngay_bat_dau',
  'dang_chay', 'so_mau', 'collation_id', 'nhom_key', 'hang_hien_thi',
];
const prefix = (o) => Object.fromEntries(COT.map((k) => ['$' + k, o[k] ?? null]));

export function batDauLanChay(db, soTuKhoa) {
  const r = db
    .prepare(`INSERT INTO lan_chay (bat_dau, so_tu_khoa, trang_thai) VALUES (?, ?, 'dang chay')`)
    .run(gioVN(), soTuKhoa);
  return Number(r.lastInsertRowid);
}

export function ketThucLanChay(db, id, { soAds, soBaiWin, trangThai, ghiChu }) {
  db.prepare(
    `UPDATE lan_chay SET ket_thuc = ?, so_ads = ?, so_bai_win = ?, trang_thai = ?, ghi_chu = ? WHERE id = ?`
  ).run(gioVN(), soAds ?? 0, soBaiWin ?? 0, trangThai, ghiChu ?? '', id);
}

/** Lưu bản dịch tiếng Việt của bài nước ngoài: [{ ad_id, tieu_de_vi, noi_dung_vi }] */
export function luuBanDichQuangCao(db, ds) {
  const ghi = db.prepare('UPDATE quang_cao SET tieu_de_vi = COALESCE(?, tieu_de_vi), noi_dung_vi = COALESCE(?, noi_dung_vi) WHERE ad_id = ?');
  db.exec('BEGIN');
  try {
    for (const x of ds) ghi.run(x.tieu_de_vi ?? null, x.noi_dung_vi ?? null, x.ad_id);
    db.exec('COMMIT');
  } catch (e) {
    db.exec('ROLLBACK');
    throw e;
  }
}

/** Sau khi tải HẾT danh sách ads đang chạy của 1 page: bài nào của page không còn trong danh sách -> đã tắt */
export function danhDauNgungChay(db, pageId, idsDangChay, ngay) {
  const dangChay = new Set(idsDangChay);
  const cu = db.prepare('SELECT ad_id FROM quang_cao WHERE page_id = ? AND dang_chay = 1').all(pageId);
  const tat = cu.filter((r) => !dangChay.has(r.ad_id)).map((r) => r.ad_id);
  const capNhat = db.prepare('UPDATE quang_cao SET dang_chay = 0, ngung_chay_ngay = ? WHERE ad_id = ?');
  const lichSu = db.prepare('INSERT OR REPLACE INTO lich_su (ad_id, ngay, dang_chay, so_mau) VALUES (?, ?, 0, NULL)');
  db.exec('BEGIN');
  for (const id of tat) {
    capNhat.run(ngay, id);
    lichSu.run(id, ngay);
  }
  db.exec('COMMIT');
  return tat.length;
}

/**
 * Chọn page cần quay lại kiểm tra:
 *  - Page có bài "đang test": bắt đầu chạy 7-45 ngày trước, chưa được xác nhận đủ 7 ngày, hôm nay chưa thấy lại.
 *  - Page cá mập (truyền vào), để phát hiện sản phẩm mới của họ.
 */
export function chonPageCanKiemTra(db, { pageCaMap = [], soToiDa, ngay, soNgayToiThieu }) {
  const bayGio = Math.floor(Date.now() / 1000);
  const ngayGiay = 86400;
  const dangTest = db
    .prepare(
      `SELECT page_id, MAX(page_name) AS page_name, MAX(COALESCE(quoc_gia, 'VN')) AS quoc_gia, COUNT(*) AS n FROM quang_cao
       WHERE dang_chay = 1 AND dinh_dang != 'DPA'
         AND start_ts <= ? AND start_ts >= ?
         AND (COALESCE(end_ts, start_ts) - start_ts) < ?
         AND lan_cuoi_thay < ?
       GROUP BY page_id ORDER BY n DESC`
    )
    .all(bayGio - soNgayToiThieu * ngayGiay, bayGio - 45 * ngayGiay, soNgayToiThieu * ngayGiay, ngay);

  const chon = new Map();
  // Xen kẽ: ưu tiên page có bài đang test, sau đó page cá mập
  for (const p of dangTest) if (chon.size < soToiDa) chon.set(p.page_id, { ...p, ly_do: 'bài đang test' });
  for (const p of pageCaMap)
    if (chon.size < soToiDa && !chon.has(p.page_id)) chon.set(p.page_id, { page_id: p.page_id, page_name: p.page_name, quoc_gia: p.quoc_gia || 'VN', ly_do: 'page cá mập' });
  return [...chon.values()];
}
