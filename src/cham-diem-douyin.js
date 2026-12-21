// Lọc và chấm điểm video Douyin (0-100).
//
// Video ĐẠT = thuộc ngành anh săn, có từ N lượt thích (mặc định 2.000), máy săn thấy lại trong M ngày gần nhất (mặc định 14).
// Ngách đoán theo chữ Trung trong mô tả + hashtag và bản dịch tiếng Việt (bộ chạy dịch trước khi chấm).
//
// Điểm (tối đa 100), đều theo thang log vì số liệu Douyin chênh nhau rất xa:
//   - Lượt thích (35đ): 1.000 -> 0đ, 200.000+ -> 35đ.
//   - Lượt lưu (25đ): người xem bấm lưu để mua sau, dấu hiệu video giới thiệu sản phẩm. 100 -> 0đ, 50.000+ -> 25đ.
//   - Chia sẻ (15đ): gửi cho người khác. 50 -> 0đ, 20.000+ -> 15đ.
//   - Bình luận (10đ): hỏi giá, hỏi mua. 20 -> 0đ, 5.000+ -> 10đ.
//   - Tốc độ (15đ): lượt thích mỗi ngày kể từ lúc đăng. 300/ngày -> 0đ, 30.000/ngày+ -> 15đ.
import { ngayVN } from './tien-ich.js';
import { phanLoaiNgach, ngachTheoTuKhoa } from './ngach.js';

export const NHAN_DOUYIN = { bung: 'Bùng nổ', viral: 'Viral', dat: 'Đạt chuẩn' };

/**
 * Ngách video Douyin: từ khóa anh nhập trước (so với bản dịch tiếng Việt và chữ Trung gốc), video tìm theo từ khóa ngày trước
 * giữ ngành của từ khóa, còn lại chấm theo bộ chữ Trung + bản dịch của từng ngách (ngach.js).
 */
export function nganhDouyin(v) {
  const tags = String(v.hashtag || '').split('|').filter(Boolean);
  const nguon = { chu: v.mo_ta_vi || '', trung: `${v.mo_ta || ''} ${tags.join(' ')}`, the: tags };
  return ngachTheoTuKhoa(nguon) || v.nganh || phanLoaiNgach(nguon);
}

const thang = (x, tu, den) => (x > 0 ? Math.max(0, Math.min(Math.log10(x / tu) / Math.log10(den / tu), 1)) : 0);

/** Số ngày từ lúc đăng tới lần cuối máy săn thấy video (số liệu được đo lúc đó), ít nhất 1 ngày */
export function tuoiVideo(v) {
  const thay = Date.parse(`${v.lan_cuoi_thay}T23:59:59+07:00`) / 1000;
  if (!v.ngay_dang || !Number.isFinite(thay)) return null;
  return Math.max(1, (thay - v.ngay_dang) / 86400);
}

export function tinhDouyin(db, cfg) {
  const d = cfg.douyin;
  const moc = ngayVN(Date.now() - d.chi_tinh_video_thay_trong_so_ngay * 86400000);
  const rows = db.prepare('SELECT * FROM douyin_video WHERE lan_cuoi_thay >= ?').all(moc);
  const truoc = db.prepare('SELECT luot_thich, luot_luu FROM douyin_lich_su WHERE id = ? AND ngay < ? ORDER BY ngay DESC LIMIT 1');

  const dat = [];
  for (const r of rows) {
    r.nganh = nganhDouyin(r);
    if (cfg.nganh_quan_tam.length && !cfg.nganh_quan_tam.includes(r.nganh)) continue;
    const like = r.luot_thich || 0;
    if (like < d.luot_thich_toi_thieu) continue;

    const tuoi = tuoiVideo(r);
    const likeNgay = tuoi ? Math.round(like / tuoi) : null;
    const diem = {
      like: thang(like, 1000, 200000) * 35,
      luu: thang(r.luot_luu || 0, 100, 50000) * 25,
      chiaSe: thang(r.chia_se || 0, 50, 20000) * 15,
      binhLuan: thang(r.binh_luan || 0, 20, 5000) * 10,
      tocDo: likeNgay ? thang(likeNgay, 300, 30000) * 15 : 0,
    };
    const t = truoc.get(r.id, r.lan_cuoi_thay);
    dat.push({
      ...r,
      like_truoc: t ? t.luot_thich : null,
      luu_truoc: t ? t.luot_luu : null,
      like_ngay: likeNgay,
      diem: Math.round(diem.like + diem.luu + diem.chiaSe + diem.binhLuan + diem.tocDo),
      diem_chi_tiet: Object.fromEntries(Object.entries(diem).map(([k, x]) => [k, Math.round(x)])),
      nhan: like >= 50000 ? 'bung' : like >= 10000 ? 'viral' : 'dat',
      tu_khoa: [...new Set(String(r.tu_khoa || '').split('|').filter(Boolean))],
      hashtag: [...new Set(String(r.hashtag || '').split('|').filter(Boolean))],
    });
  }
  dat.sort((a, b) => b.diem - a.diem || b.luot_thich - a.luot_thich);
  return { dsDat: dat, soVideoDaXet: rows.length };
}
