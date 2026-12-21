// Chạy liên tục: máy chủ tự bật từng máy săn đang bật ở Trung tâm săn, xong một phiên thì nghỉ ngẫu nhiên rồi chạy tiếp.
//   - Nghỉ giữa 2 phiên: ngẫu nhiên trong khoảng anh đặt cho từng máy (mặc định Douyin 25–50 phút).
//   - Giờ ngủ (mặc định 1–7 giờ sáng): không mở phiên mới, như người đi ngủ.
//   - Phiên bị bắt xác minh: máy đó nghỉ 6 tiếng. Lỗi hoặc bị ngắt: thử lại sau 30 phút.
//   - Mất đăng nhập, cửa sổ đăng nhập đang mở: máy đó chờ, không tự chạy.
// Máy Mac đang bật chế độ này thì giữ máy không ngủ (caffeinate) để máy săn chạy được cả khi anh không đụng vào máy.
// Trạng thái (giờ chạy tiếp, kết quả phiên trước) ghi ở du-lieu/tu-dong.json để máy chủ khởi động lại vẫn nhớ.
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { THU_MUC, docCauHinh, ngauNhien, ngayVN } from './tien-ich.js';

const FILE_TRANG_THAI = path.join(THU_MUC.duLieu, 'tu-dong.json');
const NGHI_SAU_CHAN_PHUT = 360;
const NGHI_SAU_LOI_PHUT = 30;
const NGHI_SAU_LOI_TOI_THIEU_PHUT = 5; // máy nghỉ 0 phút mà lỗi thì không thử lại dồn dập
const NGHI_SAU_DUNG_PHUT = 30; // anh bấm dừng thì ít nhất 30 phút sau mới tự chạy lại
const NHIP_MS = 15_000;
const TZ = 'Asia/Ho_Chi_Minh';

function docTrangThai(file) {
  try {
    const d = JSON.parse(fs.readFileSync(file, 'utf8'));
    return d && typeof d.may === 'object' ? d : { may: {} };
  } catch {
    return { may: {} };
  }
}
function ghiTrangThai(d, file) {
  const tam = file + '.tam';
  fs.writeFileSync(tam, JSON.stringify(d, null, 2));
  fs.renameSync(tam, file);
}

/** Giờ hiện tại ở Việt Nam, dạng số thập phân (7.5 = 7 giờ 30) */
function gioVN(ms = Date.now()) {
  const [h, m] = new Date(ms).toLocaleTimeString('en-GB', { timeZone: TZ, hour12: false }).split(':').map(Number);
  return (h % 24) + m / 60;
}
const trongGioNgu = ([a, b], ms = Date.now()) => {
  if (a === b) return false;
  const h = gioVN(ms);
  return a < b ? h >= a && h < b : h >= a || h < b;
};
/** Lúc hết giờ ngủ gần nhất (đúng b giờ theo giờ Việt Nam) */
function hetGioNgu([, b], ms = Date.now()) {
  const conLai = (((b - gioVN(ms)) % 24) + 24) % 24;
  return ms + Math.round(conLai * 3600_000 / 60_000) * 60_000;
}

/**
 * may: { tenMay(k), dangQuet(k), batQuet(k), ketQuaPhien(k) -> { ketQua, ghiChu } | null, lyDoCho(k) -> chữ | null }
 * Trả { trangThai(), batDauLai(), nhip() }
 */
export function taoTuDong({ dsMay, tenMay, dangQuet, batQuet, ketQuaPhien, lyDoCho, docCfg = () => docCauHinh().tu_dong, fileTrangThai = FILE_TRANG_THAI, tuChay = true }) {
  const tt = docTrangThai(fileTrangThai);
  let caf = null;

  function giuMayThuc(can) {
    if (process.platform !== 'darwin') return;
    if (can && !caf) {
      try {
        caf = spawn('caffeinate', ['-i', '-w', String(process.pid)], { stdio: 'ignore' });
        caf.on('exit', () => (caf = null));
        caf.on('error', () => (caf = null));
      } catch {
        caf = null;
      }
    } else if (!can && caf) {
      caf.kill();
      caf = null;
    }
  }

  function nhip() {
    const cfg = docCfg();
    const now = Date.now();
    let doi = false;
    giuMayThuc(!!cfg.bat);
    for (const k of dsMay) {
      const s = (tt.may[k] ||= {});
      if (dangQuet(k)) {
        if (!s.dangChay) Object.assign(s, { dangChay: true, batDauLuc: now }), (doi = true);
        continue;
      }
      if (s.dangChay) {
        // Phiên vừa xong (máy tự chạy hay anh bấm tay đều tính): hẹn phiên sau
        const kq = ketQuaPhien(k) || {};
        const [a, b] = cfg.may[k]?.nghi_phut || [30, 60];
        let nghiPhut = ngauNhien(a, b);
        if (kq.ketQua === 'chan') nghiPhut = Math.max(nghiPhut, NGHI_SAU_CHAN_PHUT);
        else if (kq.ketQua === 'loi' || kq.ketQua === 'ngat') nghiPhut = Math.min(Math.max(nghiPhut, NGHI_SAU_LOI_TOI_THIEU_PHUT), NGHI_SAU_LOI_PHUT);
        else if (kq.ketQua === 'dung') nghiPhut = Math.max(nghiPhut, NGHI_SAU_DUNG_PHUT);
        const ngay = ngayVN(now);
        Object.assign(s, {
          dangChay: false,
          xongLuc: now,
          ketQua: kq.ketQua || 'xong',
          ghiChu: kq.ghiChu || '',
          lanToi: now + Math.round(nghiPhut * 60_000),
          phien: s.phien?.ngay === ngay ? { ngay, so: s.phien.so + 1 } : { ngay, so: 1 },
        });
        doi = true;
      }
      if (!cfg.bat || !cfg.may[k]?.bat) continue;
      if (cfg.may[k].theo_gio_ngu !== false && trongGioNgu(cfg.gio_ngu, now)) continue; // Thư viện QC không dùng nick nên không ngủ
      if (s.lanToi && now < s.lanToi) continue;
      if (lyDoCho(k)) continue;
      try {
        batQuet(k);
        Object.assign(s, { dangChay: true, batDauLuc: now, tuDong: true });
      } catch (e) {
        Object.assign(s, { lanToi: now + NGHI_SAU_LOI_PHUT * 60_000, ketQua: 'loi', ghiChu: String(e.message || e).slice(0, 200) });
      }
      doi = true;
    }
    if (doi) ghiTrangThai(tt, fileTrangThai);
  }

  /** Vừa bật chạy liên tục: chạy lần lượt cách nhau 40–90 giây, không bật cả loạt cùng lúc */
  function batDauLai() {
    const now = Date.now();
    let cach = 0;
    for (const k of dsMay) {
      const s = (tt.may[k] ||= {});
      if (s.dangChay) continue;
      if (s.lanToi && s.lanToi > now) continue; // máy đang nghỉ (vừa chạy, vừa bị chặn) thì vẫn nghỉ đủ
      s.lanToi = now + cach * 1000;
      cach += ngauNhien(40, 90);
    }
    ghiTrangThai(tt, fileTrangThai);
    nhip();
  }

  function trangThai() {
    const cfg = docCfg();
    const now = Date.now();
    const ngu = trongGioNgu(cfg.gio_ngu, now);
    const may = {};
    for (const k of dsMay) {
      const s = tt.may[k] || {};
      const c = cfg.may[k] || {};
      let trang;
      let den = null;
      let lyDo = '';
      if (dangQuet(k)) trang = 'dang-chay';
      else if (!cfg.bat || !c.bat) trang = 'tat';
      else if ((lyDo = lyDoCho(k) || '')) trang = 'cho';
      else if (ngu && c.theo_gio_ngu !== false) (trang = 'ngu'), (den = hetGioNgu(cfg.gio_ngu, now));
      else if (s.lanToi && now < s.lanToi) (trang = 'nghi'), (den = s.lanToi);
      else trang = 'sap-chay';
      may[k] = {
        ten: tenMay(k),
        bat: !!c.bat,
        nghiPhut: c.nghi_phut,
        theoGioNgu: c.theo_gio_ngu !== false,
        trangThai: trang,
        den,
        lyDo,
        lanCuoi: s.xongLuc ? { luc: s.xongLuc, ketQua: s.ketQua, ghiChu: s.ghiChu || '' } : null,
        phienHomNay: s.phien?.ngay === ngayVN(now) ? s.phien.so : 0,
      };
    }
    return { bat: !!cfg.bat, gioNgu: cfg.gio_ngu, dangNgu: ngu, giuMayThuc: !!caf, may };
  }

  if (tuChay) {
    setTimeout(nhip, 3000);
    setInterval(nhip, NHIP_MS).unref?.();
  }
  return { trangThai, batDauLai, nhip };
}
