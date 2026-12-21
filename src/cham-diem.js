import { createHash } from 'node:crypto';
// Lọc bài win và chấm điểm 0-100 từ kho dữ liệu.
//
// Facebook KHÔNG cho xem doanh số, lượt thích hay tiền chi của ads ở Việt Nam.
// Vì vậy máy đoán "win" qua HÀNH VI của chủ shop: ads lỗ thì họ tắt, ads có lời thì họ để chạy lâu và nhân bản thêm.
//
// Bài WIN = ads ĐANG CHẠY, Facebook xác nhận đã chạy liên tục >= N ngày (mặc định 7),
//           được nhân bản >= M ads cùng nội dung (mặc định 5, thay cho lượt thích bài mà Facebook không công khai),
//           thuộc ngành anh quan tâm, và không phải của thương hiệu lớn.
// Số ngày chạy = từ ngày bắt đầu tới ngày cuối cùng Facebook ghi nhận ads còn hiển thị
// (bài đã tắt giữa chừng không bị tính nhầm là win).
// Các bài cùng page + cùng nội dung được gộp làm 1 (chủ shop nhân bản ads để scale).
//
// Điểm (tối đa 100):
//   - Số ngày chạy (30đ): chạy đủ 30 ngày trở lên là tối đa.
//   - Lượt hiển thị cao (15đ): vị trí tốt nhất trong bảng "Lượt hiển thị: cao đến thấp" của FB
//       (top 10 -> 15đ, top 30 -> 10đ, top 60 -> 6đ, top 100 -> 3đ).
//   - Đang scale (25đ): tổng số ads cùng nội dung (1 -> 0đ, 2 -> 6đ, 4 -> 12.5đ, 8 -> 19đ, 16+ -> 25đ).
//   - Page có nhiều bài win (10đ): 5+ bài -> tối đa.
//   - Còn mới (20đ): bắt đầu chạy trong 30 ngày -> 20đ, 60 ngày -> 12đ, 90 ngày -> 6đ.
import { ngayVN } from './tien-ich.js';
import { linkBaiAds, linkTatCaAdsCuaPage } from './quet-fb.js';
import { phanLoai, tenNganh } from './phan-loai.js';
import { ngachTheoTuKhoa } from './tu-khoa-nuoc.js';

export const NHAN = { moi: '🔥 Mới win', dang: '📈 Đang win', lau: '🏆 Win lâu dài' };

function laPageBoQua(ten, ds) {
  const t = (ten || '').toLowerCase().trim();
  return ds.some((x) => {
    const k = String(x).toLowerCase().trim();
    return k && (t === k || t.startsWith(k + ' '));
  });
}

// Ngành của page (Facebook ghi, có thể nhiều ngành cách nhau dấu phẩy) có nằm trong danh sách bỏ qua không
function laNganhBoQua(nganh, ds) {
  if (!nganh || !ds.length) return false;
  const cacNganh = nganh.toLowerCase().split(',').map((x) => x.trim());
  const boQua = new Set(ds.map((x) => String(x).toLowerCase().trim()));
  return cacNganh.some((n) => boQua.has(n));
}

export function tinhBaiWin(db, cfg) {
  const dk = cfg.dieu_kien_win;
  const homNay = ngayVN();
  const moc = ngayVN(Date.now() - dk.chi_tinh_ads_thay_trong_so_ngay * 86400000);
  const rows = db.prepare(`SELECT * FROM quang_cao WHERE dang_chay = 1 AND lan_cuoi_thay >= ?`).all(moc);
  // Bài nước ngoài: bộ chữ phân loại ngách là tiếng Việt, nên ngách lấy theo từ khóa (tiếng nước đó) đã tìm ra bài.
  // Bài chỉ thấy khi theo dõi page thì lấy ngách hay gặp nhất của page đó.
  const ngachTk = ngachTheoTuKhoa();
  const ngachNuocNgoai = (r) => {
    const m = ngachTk[r.quoc_gia] || {};
    for (const t of String(r.tu_khoa || '').split('|')) if (m[t.toLowerCase()]) return m[t.toLowerCase()];
    return '';
  };
  const ngachPage = new Map();
  for (const r of rows) {
    if (!r.quoc_gia || r.quoc_gia === 'VN') continue;
    const n = ngachNuocNgoai(r);
    if (!n) continue;
    const d = ngachPage.get(r.page_id) || {};
    d[n] = (d[n] || 0) + 1;
    ngachPage.set(r.page_id, d);
  }
  const ngachCuaPage = (id) => {
    const d = ngachPage.get(id);
    return d ? Object.keys(d).sort((a, b) => d[b] - d[a])[0] : '';
  };

  const nhom = new Map();
  for (const r of rows) {
    if (cfg.bo_qua_quang_cao_catalog && r.dinh_dang === 'DPA') continue;
    if (laPageBoQua(r.page_name, cfg.bo_qua_page)) continue;
    if (laNganhBoQua(r.page_category, cfg.bo_qua_nganh_page)) continue;
    const gioiHanLike = cfg.bo_qua_page_tren_so_luot_thich;
    if (gioiHanLike > 0 && (r.page_likes || 0) > gioiHanLike) continue; // thương hiệu lớn
    if ((r.page_likes || 0) < (cfg.page_toi_thieu_so_luot_thich || 0)) continue; // page quá ít người thích
    r.quoc_gia = r.quoc_gia || 'VN';
    r.nganh = r.quoc_gia === 'VN' ? phanLoai(r) : ngachNuocNgoai(r) || ngachCuaPage(r.page_id) || phanLoai(r);
    if (cfg.nganh_quan_tam.length && !cfg.nganh_quan_tam.includes(r.nganh)) continue;
    if (!r.start_ts) continue;
    if (!nhom.has(r.nhom_key)) nhom.set(r.nhom_key, []);
    nhom.get(r.nhom_key).push(r);
  }

  const baiWin = [];
  for (const [khoaNhom, ds] of nhom) {
    const batDauSomNhat = Math.min(...ds.map((a) => a.start_ts));
    const chayDen = Math.max(...ds.map((a) => a.end_ts || a.start_ts));
    const soNgay = Math.floor((chayDen - batDauSomNhat) / 86400) + 1;
    if (soNgay < dk.so_ngay_chay_toi_thieu) continue;
    // Chủ shop nhân bản nhiều ads cùng nội dung = bài đang có lời, đang đổ tiền
    const tongAds = ds.reduce((s, a) => s + (a.so_mau || 1), 0);
    if (tongAds < (cfg.so_ads_nhan_ban_toi_thieu || 1)) continue;

    const daiDien = [...ds].sort(
      (a, b) => Number(!!b.anh_url) - Number(!!a.anh_url) || b.so_mau - a.so_mau || a.start_ts - b.start_ts
    )[0];
    const lanDau = ds.map((a) => a.lan_dau_thay).sort()[0];
    const cacHang = ds.map((a) => a.hang_hien_thi).filter((h) => h > 0);
    const lanCuoi = ds.map((a) => a.lan_cuoi_thay).sort().at(-1);
    // Video: ưu tiên video của bài đại diện, không có thì lấy bài cùng nhóm thấy gần nhất (link mới nhất, lâu hết hạn nhất)
    const coVideo = daiDien.video_url
      ? daiDien
      : ds.filter((a) => a.video_url).sort((a, b) => String(b.lan_cuoi_thay).localeCompare(String(a.lan_cuoi_thay)))[0];

    baiWin.push({
      ad_id: daiDien.ad_id,
      link_bai_ads: linkBaiAds(daiDien.ad_id),
      cac_ad_id: ds.map((a) => a.ad_id),
      page_id: daiDien.page_id,
      ma_nhom: createHash('sha1').update(String(khoaNhom)).digest('hex').slice(0, 12),
      page_name: daiDien.page_name,
      page_url: daiDien.page_url,
      page_likes: daiDien.page_likes,
      link_tat_ca_ads_page: linkTatCaAdsCuaPage(daiDien.page_id, daiDien.quoc_gia),
      quoc_gia: daiDien.quoc_gia,
      tieu_de_vi: daiDien.tieu_de_vi || '',
      noi_dung_vi: daiDien.noi_dung_vi || '',
      nganh: daiDien.nganh,
      ten_nganh: tenNganh(daiDien.nganh),
      hang_hien_thi: cacHang.length ? Math.min(...cacHang) : null,
      tieu_de: daiDien.tieu_de,
      noi_dung: daiDien.noi_dung,
      cta: daiDien.cta,
      link_dich: daiDien.link_dich,
      dinh_dang: daiDien.dinh_dang,
      anh_url: daiDien.anh_url,
      co_video: !!coVideo,
      video_url: coVideo?.video_url || '',
      ngay_bat_dau: ngayVN(batDauSomNhat * 1000),
      chay_den: ngayVN(chayDen * 1000),
      so_ngay: soNgay,
      tong_ads: tongAds,
      tu_khoa: [...new Set(ds.flatMap((a) => (a.tu_khoa || '').split('|').filter(Boolean)))],
      lan_dau_thay: lanDau,
      lan_cuoi_thay: lanCuoi,
      moi_phat_hien: lanDau === homNay,
    });
  }

  // Thống kê theo page -> tìm "page cá mập"
  const theoPage = new Map();
  for (const b of baiWin) {
    if (!theoPage.has(b.page_id)) {
      theoPage.set(b.page_id, {
        page_id: b.page_id,
        page_name: b.page_name,
        page_url: b.page_url,
        page_likes: b.page_likes,
        link_tat_ca_ads_page: b.link_tat_ca_ads_page,
        quoc_gia: b.quoc_gia,
        so_bai_win: 0,
        tong_ads: 0,
        bai_lau_nhat_ngay: 0,
      });
    }
    const p = theoPage.get(b.page_id);
    p.so_bai_win++;
    p.tong_ads += b.tong_ads;
    p.bai_lau_nhat_ngay = Math.max(p.bai_lau_nhat_ngay, b.so_ngay);
  }

  for (const b of baiWin) {
    const p = theoPage.get(b.page_id);
    const h = b.hang_hien_thi;
    const diemNgay = (Math.min(b.so_ngay, 30) / 30) * 30;
    const diemHienThi = !h ? 0 : h <= 10 ? 15 : h <= 30 ? 10 : h <= 60 ? 6 : h <= 100 ? 3 : 0;
    const diemScale = Math.min(Math.log2(b.tong_ads) / 4, 1) * 25;
    const diemPage = (Math.min(p.so_bai_win - 1, 4) / 4) * 10;
    const diemMoi = b.so_ngay <= 30 ? 20 : b.so_ngay <= 60 ? 12 : b.so_ngay <= 90 ? 6 : 0;
    b.diem = Math.round(diemNgay + diemHienThi + diemScale + diemPage + diemMoi);
    b.diem_chi_tiet = {
      ngay: Math.round(diemNgay),
      hienThi: diemHienThi,
      scale: Math.round(diemScale),
      page: Math.round(diemPage),
      moi: diemMoi,
    };
    b.nhan = b.so_ngay <= 30 ? NHAN.moi : b.so_ngay <= 90 ? NHAN.dang : NHAN.lau;
    b.so_bai_win_cua_page = p.so_bai_win;
    b.la_page_ca_map = p.so_bai_win >= cfg.page_ca_map_toi_thieu_so_bai_win;
  }

  baiWin.sort((a, b) => b.diem - a.diem || b.tong_ads - a.tong_ads || b.so_ngay - a.so_ngay);

  // Mỗi page chỉ giữ N bài điểm cao nhất để danh sách đa dạng sản phẩm, không bị 1 thương hiệu lớn chiếm hết
  const toiDa = cfg.so_bai_toi_da_moi_page || Infinity;
  const demTheoPage = new Map();
  const baiWinGon = baiWin.filter((b) => {
    const n = (demTheoPage.get(b.page_id) || 0) + 1;
    demTheoPage.set(b.page_id, n);
    return n <= toiDa;
  });
  const pageCaMap = [...theoPage.values()]
    .filter((p) => p.so_bai_win >= cfg.page_ca_map_toi_thieu_so_bai_win)
    .sort((a, b) => b.so_bai_win - a.so_bai_win || b.tong_ads - a.tong_ads);

  return { baiWin: baiWinGon, pageCaMap, soAdsDaXet: rows.length };
}
