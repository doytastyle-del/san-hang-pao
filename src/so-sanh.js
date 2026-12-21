// So với lần quét trước: mỗi lần quét đủ (không phải chạy thử, không dừng sớm) lưu một bản tóm tắt.
// Chỉ so hai lần quét có CÙNG bộ từ khóa và cùng điều kiện lọc; khác thì không so (tránh ra ▲/▼ vô lý).
import fs from 'node:fs';
import path from 'node:path';
import { THU_MUC } from './tien-ich.js';

const FILE = path.join(THU_MUC.duLieu, 'tom-tat-cac-lan-quet.json');
const GIU_TOI_DA = 30;

export function khoaSoSanh(cfg, dsTuKhoa) {
  return JSON.stringify({
    tuKhoa: [...dsTuKhoa].map((t) => t.trim().toLowerCase()).sort(),
    nganh: [...(cfg.nganh_quan_tam || [])].sort(),
    likeMin: cfg.page_toi_thieu_so_luot_thich || 0,
    nhanBan: cfg.so_ads_nhan_ban_toi_thieu || 1,
    likeMax: cfg.bo_qua_page_tren_so_luot_thich || 0,
    soNgay: cfg.dieu_kien_win.so_ngay_chay_toi_thieu,
    moiPage: cfg.so_bai_toi_da_moi_page,
  });
}

function docTatCa() {
  try {
    const ds = JSON.parse(fs.readFileSync(FILE, 'utf8'));
    return Array.isArray(ds) ? ds : [];
  } catch {
    return [];
  }
}

/** Bản tóm tắt gần nhất TRƯỚC lần quét idLanChay, cùng khóa so sánh. Không có thì null. */
export function layLanTruoc(khoa, idLanChay) {
  const ds = docTatCa().filter((x) => x.khoa === khoa && x.lanChay < idLanChay);
  return ds.sort((a, b) => b.lanChay - a.lanChay)[0] || null;
}

export function daLuu(idLanChay) {
  return docTatCa().some((x) => x.lanChay === idLanChay);
}

/** Cùng định nghĩa với các ô số trên trang (trang tự tính lại từ danh sách, nên phải khớp). */
export function tomTat(baiWin, pageCaMap, soAdsDaXet) {
  const moi = (b) => b.so_ngay <= 30;
  return {
    tong: {
      baiWin: baiWin.length,
      moiWin: baiWin.filter(moi).length,
      giaDung: baiWin.filter((b) => b.nganh === 'gia-dung').length,
      tpcn: baiWin.filter((b) => b.nganh === 'tpcn').length,
      caMap: pageCaMap.length,
      soAds: soAdsDaXet,
    },
    bai: Object.fromEntries(baiWin.map((b) => [b.ma_nhom, b.tong_ads])),
  };
}

export function luuLanNay(banGhi) {
  const ds = docTatCa().filter((x) => x.lanChay !== banGhi.lanChay);
  ds.push(banGhi);
  ds.sort((a, b) => a.lanChay - b.lanChay);
  fs.writeFileSync(FILE, JSON.stringify(ds.slice(-GIU_TOI_DA)));
}
