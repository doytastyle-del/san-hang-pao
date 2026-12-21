// Máy săn Douyin: lướt mục 推荐 (Đề xuất) bằng nick đã đăng nhập -> lưu kho -> dịch mô tả sang tiếng Việt
// -> đoán ngành, chấm điểm -> xuất danh sách.
// KHÔNG tìm từ khóa: chỉ xem như người thật, Douyin đề xuất gì thì đọc nấy (nick tương tác nhiều với video gia dụng, TPCN
// thì Đề xuất ra nhiều video sản phẩm). Chạy ngầm, CHỈ ĐỌC (không thích, không theo dõi, không bình luận).
// Chạy độc lập với các máy săn khác (khóa, nhật ký, kho dữ liệu riêng).
//
//   node src/chay-douyin.js                 lướt 推荐 tới khi đọc đủ số video trong Cài đặt
//   node src/chay-douyin.js --thu           chạy thử nhanh: khoảng 15 video
//   node src/chay-douyin.js --chi-bao-cao   không quét, chỉ xuất lại danh sách từ kho
//   node src/chay-douyin.js --hien          hiện cửa sổ trình duyệt khi quét
import fs from 'node:fs';
import path from 'node:path';
import { THU_MUC, datFileLog, docCauHinh, docTuKhoaDouyin, ghiLog, gioVN, ngayVN } from './tien-ich.js';
import { moCsdlDouyin, luuDouyin, batDauLanChayDouyin, ketThucLanChayDouyin } from './csdl-douyin.js';
import { moTrinhDuyetDouyin, luotDeXuatDouyin } from './quet-douyin.js';
import { tinhDouyin, nganhDouyin } from './cham-diem-douyin.js';
import { soVideoPhien } from './nhu-nguoi.js';
import { taiAnhDouyin, dichMoTaDouyin, xuatDuLieuDouyin, xuatExcelDouyin } from './bao-cao-douyin.js';
import { trangThaiDangNhap, baoPhienHet } from './dang-nhap.js';
import { ganNhanClaude, chuLocClaude } from './claude-loc.js';

datFileLog('nhat-ky-douyin.log');

const args = process.argv.slice(2);
const co = (ten) => args.includes(ten);

const FILE_KHOA = path.join(THU_MUC.duLieu, '.dang-chay-douyin');
function layKhoa() {
  if (fs.existsSync(FILE_KHOA)) {
    const pid = Number(fs.readFileSync(FILE_KHOA, 'utf8'));
    try {
      process.kill(pid, 0);
      return false;
    } catch {}
  }
  fs.writeFileSync(FILE_KHOA, String(process.pid));
  return true;
}
const thaKhoa = () => fs.rmSync(FILE_KHOA, { force: true });
const giay = (t0) => Math.round((Date.now() - t0) / 1000);

// Bấm "Dừng" trên trang: thôi lướt, vẫn lưu và xuất danh sách phần đã đọc. Bấm lần 2 thì thoát ngay.
let dungTay = false;
let catNgu = null;
function nhanTinDung() {
  if (dungTay) {
    ghiLog('⛔ Dừng ngay theo yêu cầu.');
    process.exit(130);
  }
  dungTay = true;
  ghiLog('⏸ Đã nhận lệnh dừng, thôi lướt, lưu phần đã đọc và xuất báo cáo.');
  catNgu?.();
}
process.on('SIGTERM', nhanTinDung);
process.on('SIGINT', nhanTinDung);
const nghi = (ms) =>
  new Promise((r) => {
    if (dungTay) return r();
    const t = setTimeout(r, ms);
    catNgu = () => {
      clearTimeout(t);
      r();
    };
  });
const LY_DO_DUNG_TAY = 'anh bấm dừng giữa chừng';

async function quet(db, cfg) {
  const d = cfg.douyin;
  const nguong = d.luot_thich_toi_thieu;
  const kq = { tongVideo: 0, dungVi: '' };
  const trinhDuyet = await moTrinhDuyetDouyin({ an: cfg.an_trinh_duyet !== false });
  try {
    const r = await luotDeXuatDouyin(trinhDuyet.page, {
      soVideo: d.so_video,
      nghiGiay: d.nghi_moi_video_giay,
      dung: () => dungTay,
      cho: nghi,
      ghi: (n, tong) => ghiLog(`[Đề xuất] ${n}/${tong} video`),
      laDungNgach: (v) => cfg.nganh_quan_tam.includes(nganhDouyin(v)),
    });
    if (r.ds.length) luuDouyin(db, r.ds, '', '', ngayVN());
    kq.tongVideo = r.ds.length;
    const soDat = r.ds.filter((v) => v.luot_thich >= nguong).length;
    const nhieuNhat = r.ds.reduce((m, v) => Math.max(m, v.luot_thich), 0);
    const soNgach = r.ds.filter((v) => cfg.nganh_quan_tam.includes(nganhDouyin(v))).length;
    ghiLog(
      `Đề xuất Douyin: đọc ${r.ds.length} video (đã lướt qua ${r.daXem}), ${soNgach} video đúng ngách theo chữ Trung (xem kỹ ${r.soXemLau}), ${soDat} video từ ${nguong.toLocaleString('en-US')} like` +
        (nhieuNhat ? `, nhiều nhất ${nhieuNhat.toLocaleString('en-US')}` : '') +
        (r.loi ? ` · ${r.loi}` : '')
    );
    if (r.chan === 'dang-nhap') {
      kq.dungVi = 'Douyin đòi đăng nhập lại, vào Cài đặt › Tài khoản để đăng nhập';
      baoPhienHet('douyin', 'Máy săn thấy Douyin đòi đăng nhập lại. Bấm Đăng nhập lại.');
    } else if (r.chan === 'xac-minh') {
      kq.dungVi = 'Douyin bắt xác minh (kéo thanh trượt), để nick nghỉ vài tiếng rồi quét lại';
    } else if (r.loi && !r.ds.length) {
      kq.dungVi = r.loi;
    }
    if (dungTay && !kq.dungVi) kq.dungVi = LY_DO_DUNG_TAY;
  } finally {
    await trinhDuyet.dong();
  }
  return kq;
}

// Video đủ like mà chưa có bản dịch: dịch trước khi chấm, vì ngành được đoán cả theo bản dịch tiếng Việt
async function dichTruocKhiCham(db, cfg) {
  const d = cfg.douyin;
  const moc = ngayVN(Date.now() - d.chi_tinh_video_thay_trong_so_ngay * 86400000);
  const can = db
    .prepare(
      `SELECT id, mo_ta, hashtag, mo_ta_vi FROM douyin_video
       WHERE lan_cuoi_thay >= ? AND luot_thich >= ? AND mo_ta_vi IS NULL AND COALESCE(mo_ta, '') != ''
       ORDER BY luot_thich DESC LIMIT 400`
    )
    .all(moc, d.luot_thich_toi_thieu)
    .map((r) => ({ ...r, hashtag: String(r.hashtag || '').split('|').filter(Boolean) }));
  if (!can.length) return 0;
  ghiLog(`Dịch mô tả ${can.length} video sang tiếng Việt`);
  const soDich = await dichMoTaDouyin(db, can);
  if (soDich < can.length) ghiLog(`⚠ Mới dịch được ${soDich}/${can.length} mô tả (Google Dịch không trả lời), lần quét sau dịch tiếp`);
  return soDich;
}

async function xuatBaoCao(db, cfg, { luc = gioVN() } = {}) {
  const d = cfg.douyin;
  const soDich = d.dich_tieng_viet ? await dichTruocKhiCham(db, cfg) : 0;
  const { dsDat, soVideoDaXet } = tinhDouyin(db, cfg);
  const batLoc = d.claude_loc !== false;
  const loc = await ganNhanClaude(db, dsDat, { bat: batLoc }); // Claude bỏ video không bán hàng (giải trí, vlog...)
  const soAnh = await taiAnhDouyin(dsDat);
  const nghia = Object.fromEntries(docTuKhoaDouyin().map((x) => [x.tu, x.nghia]));
  xuatDuLieuDouyin(
    dsDat,
    {
      likeToiThieu: d.luot_thich_toi_thieu,
      chiTinhTrong: d.chi_tinh_video_thay_trong_so_ngay,
      soVideoMoiLan: d.so_video,
      soVideoDaXet,
      nguon: 'de-xuat',
      quetLuc: luc,
    },
    nghia
  );
  await xuatExcelDouyin(dsDat.filter((v) => v.loai_claude !== 'khong'), nghia); // Excel chỉ giữ video bán hàng
  ghiLog(`Báo cáo Douyin: ${dsDat.length} video từ ${d.luot_thich_toi_thieu} like, dịch ${soDich} mô tả, tải mới ${soAnh} ảnh`);
  ghiLog(chuLocClaude(loc, dsDat, batLoc));
  return dsDat;
}

async function main() {
  const chiBaoCao = co('--chi-bao-cao');
  if (!chiBaoCao && !layKhoa()) {
    ghiLog('Máy săn Douyin đang chạy ở lần khác, bỏ qua lần này.');
    return;
  }
  const cfg = docCauHinh();
  if (co('--hien')) cfg.an_trinh_duyet = false;
  if (co('--thu')) {
    cfg.douyin.so_video = Math.min(15, cfg.douyin.so_video);
    cfg.douyin.nghi_moi_video_giay = [2, 3];
  }
  // Chạy liên tục: mỗi phiên dài ngắn khác nhau như người thật
  if (co('--tu-dong')) cfg.douyin.so_video = soVideoPhien(cfg.douyin.so_video);
  const db = moCsdlDouyin();
  let idLanChay;
  try {
    if (chiBaoCao) {
      const lanCuoi = db.prepare('SELECT ket_thuc FROM douyin_lan_chay WHERE ket_thuc IS NOT NULL ORDER BY id DESC LIMIT 1').get();
      await xuatBaoCao(db, cfg, { luc: lanCuoi?.ket_thuc || gioVN() });
      return;
    }
    if (!trangThaiDangNhap().douyin.daDangNhap) throw new Error('Chưa đăng nhập Douyin. Vào Cài đặt › Tài khoản để đăng nhập');
    idLanChay = batDauLanChayDouyin(db, cfg.douyin.so_video);
    const t0 = Date.now();
    ghiLog(`=== Bắt đầu lướt Đề xuất Douyin ${cfg.douyin.so_video} video ===`);
    const kq = await quet(db, cfg);
    if (kq.dungVi === LY_DO_DUNG_TAY) ghiLog('⏹ Đã dừng theo yêu cầu. Xuất báo cáo phần đã đọc.');
    else if (kq.dungVi) ghiLog(`⛔ Dừng sớm: ${kq.dungVi}. Lần sau chạy lại bình thường.`);
    const dsDat = await xuatBaoCao(db, cfg);
    ketThucLanChayDouyin(db, idLanChay, {
      soVideo: kq.tongVideo,
      soBaiDat: dsDat.length,
      trangThai: kq.dungVi ? 'dung som' : 'xong',
      ghiChu: kq.dungVi,
    });
    ghiLog(`=== Xong sau ${Math.round(giay(t0) / 60)} phút: đọc ${kq.tongVideo} video Douyin ===`);
  } catch (e) {
    ghiLog('❌ Lỗi:', e.stack || e.message);
    if (idLanChay) ketThucLanChayDouyin(db, idLanChay, { trangThai: 'loi', ghiChu: e.message });
    process.exitCode = 1;
  } finally {
    db.close();
    if (!chiBaoCao) thaKhoa();
  }
}

main();
