// Chạy toàn bộ: quét FB Ads Library -> lưu kho -> chấm điểm -> xuất danh sách bài win.
//
//   node src/chay.js                 chạy đủ 3 vòng với mọi từ khóa trong tu-khoa.txt
//   node src/chay.js --thu           chạy thử nhanh: 2 từ khóa, cuộn ít, kiểm tra 3 page
//   node src/chay.js --tu-khoa "x"   chỉ quét 1 từ khóa
//   node src/chay.js --chi-bao-cao   không quét, chỉ xuất lại báo cáo từ kho
//   node src/chay.js --hien          hiện cửa sổ trình duyệt khi quét
//
// 3 vòng săn:
//   Vòng 1 - Lượt hiển thị cao: bài đang được đổ nhiều tiền nhất -> bài win đã rõ.
//   Vòng 2 - Mới đây nhất: bài vừa lên -> lưu lại là "đang test".
//   Vòng 3 - Theo dõi page: quay lại page có bài đang test đủ 7 ngày (còn chạy = MỚI WIN)
//            và page cá mập (phát hiện sản phẩm mới của họ).
import fs from 'node:fs';
import path from 'node:path';
import { THU_MUC, docCauHinh, docTuKhoa, ghiLog, gioVN, ngayVN, ngauNhien } from './tien-ich.js';
import { khoaSoSanh, layLanTruoc, daLuu, tomTat, luuLanNay } from './so-sanh.js';
import { moCsdl, luuQuangCao, batDauLanChay, ketThucLanChay, danhDauNgungChay, chonPageCanKiemTra } from './csdl.js';
import { moTrinhDuyet, quetUrl, taoUrlTimKiem, taoUrlPage } from './quet-fb.js';
import { tinhBaiWin } from './cham-diem.js';
import { taiAnh, xuatExcel, xuatHtml, dichBaiNuocNgoai } from './bao-cao.js';
import { NUOC, tuKhoaNuoc, damBaoTuKhoaNuoc } from './tu-khoa-nuoc.js';

const args = process.argv.slice(2);
const co = (ten) => args.includes(ten);
const giaTri = (ten) => {
  const i = args.indexOf(ten);
  return i >= 0 ? args[i + 1] : undefined;
};

// Khóa: không cho 2 lần chạy cùng lúc (ví dụ lịch tự động trùng với lúc anh bấm chạy tay)
const FILE_KHOA = path.join(THU_MUC.duLieu, '.dang-chay');
function layKhoa() {
  if (fs.existsSync(FILE_KHOA)) {
    const pid = Number(fs.readFileSync(FILE_KHOA, 'utf8'));
    try {
      process.kill(pid, 0);
      return false; // tiến trình kia vẫn đang chạy
    } catch {}
  }
  fs.writeFileSync(FILE_KHOA, String(process.pid));
  return true;
}
const thaKhoa = () => fs.rmSync(FILE_KHOA, { force: true });
const giay = (t0) => Math.round((Date.now() - t0) / 1000);

// Bấm "Dừng" trên trang (hoặc Ctrl+C): xong lượt đang quét thì dừng, vẫn xuất báo cáo phần đã quét.
// Bấm lần 2 thì thoát ngay.
let dungTay = false;
let catNgu = null;
function nhanTinDung() {
  if (dungTay) {
    ghiLog('⛔ Dừng ngay theo yêu cầu.');
    process.exit(130);
  }
  dungTay = true;
  ghiLog('⏸ Đã nhận lệnh dừng, xong lượt đang quét sẽ dừng và xuất báo cáo.');
  catNgu?.();
}
process.on('SIGTERM', nhanTinDung);
process.on('SIGINT', nhanTinDung);
// Ngủ nhưng tỉnh ngay khi có lệnh dừng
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

// Các nước sẽ quét (Cài đặt › Nước quét) và từ khóa của từng nước: [{ ma, tuKhoa: [...] }]
function nuocQuet(cfg) {
  const ds = (Array.isArray(cfg.quoc_gia_quet) ? cfg.quoc_gia_quet : [cfg.quoc_gia || 'VN']).filter((ma) => NUOC[ma]);
  return ds.length ? [...new Set(ds)] : ['VN'];
}
function keHoach(cfg, dsViet, { gioiHan = 0 } = {}) {
  return nuocQuet(cfg)
    .map((ma) => {
      let tk = tuKhoaNuoc(ma, dsViet).map((x) => x.tk);
      if (gioiHan) tk = tk.slice(0, gioiHan);
      return { ma, tuKhoa: tk };
    })
    .filter((x) => x.tuKhoa.length);
}
// Mọi từ khóa của kế hoạch, có mã nước ở trước (khóa so sánh, đếm từ khóa)
const tatCaTuKhoa = (kh) => kh.flatMap((x) => x.tuKhoa.map((t) => (x.ma === 'VN' ? t : `${x.ma}:${t}`)));

async function quet(db, cfg, keHoachQuet) {
  const ngay = ngayVN();
  const kq = { tongAds: 0, soPageKiemTra: 0, soBaiDaTat: 0, dungVi: '', boQuaNuoc: [] };
  const nghiDai = () => nghi(ngauNhien(...cfg.nghi_giua_tu_khoa_giay) * 1000);
  const nghiNgan = () => nghi(ngauNhien(3, 7) * 1000);
  const trinhDuyet = await moTrinhDuyet(cfg);

  try {
    // ----- Vòng 1 + 2: theo từ khóa -----
    const cacVong = [];
    if (cfg.vong_1_hien_thi_cao.bat) cacVong.push(['hien-thi', cfg.vong_1_hien_thi_cao.so_lan_cuon, 'hiển thị cao']);
    if (cfg.vong_2_moi_nhat.bat) cacVong.push(['moi', cfg.vong_2_moi_nhat.so_lan_cuon, 'mới nhất']);

    // Mỗi nước một lượt: Thư viện quảng cáo của nước đó, từ khóa bằng tiếng nước đó.
    // Nhiều lượt liên tiếp không ra bài ở một nước thì bỏ nốt nước đó (từ khóa chưa hợp) nhưng vẫn quét nước sau;
    // hai nước liền nhau như vậy thì nghi bị chặn, dừng hẳn.
    let nuocRongLienTiep = 0;
    vongTuKhoa: for (const { ma, tuKhoa: dsTuKhoa } of keHoachQuet) {
      const tenNuoc = NUOC[ma]?.ten || ma;
      if (keHoachQuet.length > 1) ghiLog(`--- ${NUOC[ma]?.co || ''} ${tenNuoc}: ${dsTuKhoa.length} từ khóa ---`);
      let rongLienTiep = 0;
      let soAdsNuoc = 0;
      vongNuoc: for (let i = 0; i < dsTuKhoa.length; i++) {
        const tk = dsTuKhoa[i];
        for (const [sapXep, soLanCuon, tenVong] of cacVong) {
          if (dungTay) {
            kq.dungVi = LY_DO_DUNG_TAY;
            break vongTuKhoa;
          }
          const t0 = Date.now();
          const r = await quetUrl(trinhDuyet.context, taoUrlTimKiem(tk, ma, sapXep), soLanCuon);
          // Vòng 1 xếp theo lượt hiển thị -> vị trí trong danh sách = thứ hạng hiển thị
          if (sapXep === 'hien-thi') r.ads.forEach((a, idx) => (a.hang_hien_thi = idx + 1));
          if (r.ads.length) luuQuangCao(db, r.ads, tk, ngay, ma);
          kq.tongAds += r.ads.length;
          soAdsNuoc += r.ads.length;
          ghiLog(`[${i + 1}/${dsTuKhoa.length}]${ma === 'VN' ? '' : ' ' + ma} "${tk}" (${tenVong}): ${r.ads.length} ads (${giay(t0)}s)`);

          if (r.biChan) {
            kq.dungVi = `Facebook chặn/đòi đăng nhập ở từ khóa "${tk}"`;
            break vongTuKhoa;
          }
          rongLienTiep = r.ads.length ? 0 : rongLienTiep + 1;
          if (rongLienTiep >= cfg.dung_lai_sau_so_tu_khoa_rong) {
            if (keHoachQuet.length === 1 || nuocRongLienTiep >= 1) {
              kq.dungVi = `${rongLienTiep} lượt liên tiếp không ra kết quả, nghi bị chặn`;
              break vongTuKhoa;
            }
            ghiLog(`  ${tenNuoc}: ${rongLienTiep} lượt liên tiếp không ra bài, bỏ qua phần còn lại của nước này`);
            kq.boQuaNuoc.push(tenNuoc);
            break vongNuoc;
          }
          await nghiNgan();
        }
        if (i < dsTuKhoa.length - 1) await nghiDai();
      }
      nuocRongLienTiep = soAdsNuoc ? 0 : nuocRongLienTiep + 1;
      if (keHoachQuet.length > 1) await nghiDai();
    }
    if (dungTay && !kq.dungVi) kq.dungVi = LY_DO_DUNG_TAY;

    // ----- Vòng 3: theo dõi page -----
    if (!kq.dungVi && cfg.vong_3_theo_doi_page.bat) {
      const { pageCaMap } = tinhBaiWin(db, cfg);
      const dsPage = chonPageCanKiemTra(db, {
        pageCaMap,
        soToiDa: cfg.vong_3_theo_doi_page.so_page_toi_da,
        ngay,
        soNgayToiThieu: cfg.dieu_kien_win.so_ngay_chay_toi_thieu,
      });
      ghiLog(`Vòng 3: kiểm tra lại ${dsPage.length} page`);
      let rongLienTiepPage = 0;
      for (let j = 0; j < dsPage.length; j++) {
        if (dungTay) {
          kq.dungVi = LY_DO_DUNG_TAY;
          break;
        }
        const p = dsPage[j];
        const t0 = Date.now();
        const r = await quetUrl(
          trinhDuyet.context,
          taoUrlPage(p.page_id, p.quoc_gia || 'VN'),
          cfg.vong_3_theo_doi_page.so_lan_cuon
        );
        const ads = r.ads.filter((a) => a.page_id === p.page_id);
        if (ads.length) luuQuangCao(db, ads, 'theo dõi page', ngay, p.quoc_gia || 'VN');
        let soTat = 0;
        if (r.hetDanhSach && ads.length) soTat = danhDauNgungChay(db, p.page_id, ads.map((a) => a.ad_id), ngay);
        kq.tongAds += ads.length;
        kq.soBaiDaTat += soTat;
        kq.soPageKiemTra++;
        ghiLog(
          `  [page ${j + 1}/${dsPage.length}] ${p.page_name} (${p.ly_do}): ${ads.length} ads đang chạy` +
            (soTat ? `, ${soTat} bài đã tắt` : '') + ` (${giay(t0)}s)`
        );
        if (r.biChan) {
          kq.dungVi = `Facebook chặn/đòi đăng nhập khi xem page "${p.page_name}"`;
          break;
        }
        rongLienTiepPage = ads.length ? 0 : rongLienTiepPage + 1;
        if (rongLienTiepPage >= 4) {
          kq.dungVi = `${rongLienTiepPage} page liên tiếp không ra kết quả, nghi bị chặn`;
          break;
        }
        if (j < dsPage.length - 1) await nghiDai();
      }
    }
  } finally {
    await trinhDuyet.dong();
  }
  return kq;
}

// idLanChay: lần quét mà báo cáo này thuộc về (để so với lần quét trước). luu: ghi bản tóm tắt cho lần sau so.
async function xuatBaoCao(db, cfg, dsTuKhoa, { idLanChay = null, luu = false, luc = gioVN() } = {}) {
  const khoa = khoaSoSanh(cfg, dsTuKhoa);
  const truoc = idLanChay ? layLanTruoc(khoa, idLanChay) : null;
  const { baiWin, pageCaMap, soAdsDaXet } = tinhBaiWin(db, cfg);
  const soDich = await dichBaiNuocNgoai(db, baiWin);
  if (soDich) ghiLog(`Dịch sang tiếng Việt ${soDich} bài nước ngoài`);
  const soAnh = await taiAnh(baiWin);
  const fileExcel = path.join(THU_MUC.ketQua, 'danh-sach-bai-win.xlsx');
  const fileHtml = path.join(THU_MUC.ketQua, 'danh-sach-bai-win.html');
  await xuatExcel(baiWin, pageCaMap, fileExcel);
  xuatHtml(
    baiWin,
    pageCaMap,
    fileHtml,
    {
      soTuKhoa: dsTuKhoa.length,
      nuocQuet: nuocQuet(cfg),
      tuKhoa: [...new Set(dsTuKhoa.map((t) => t.replace(/^[A-Z]{2}:/, '')))].sort((x, y) => x.localeCompare(y, 'vi')),
      moiPage: cfg.so_bai_toi_da_moi_page,
      soAdsDaXet,
      likeToiThieu: cfg.page_toi_thieu_so_luot_thich || 0,
      nhanBanToiThieu: cfg.so_ads_nhan_ban_toi_thieu || 1,
      soNgayToiThieu: cfg.dieu_kien_win.so_ngay_chay_toi_thieu,
      quetLuc: luc,
      soVoi: truoc ? { luc: truoc.luc, tong: truoc.tong } : null,
    },
    truoc ? truoc.bai : null
  );
  if (luu && idLanChay) luuLanNay({ lanChay: idLanChay, luc, khoa, ...tomTat(baiWin, pageCaMap, soAdsDaXet) });
  ghiLog(`Báo cáo: ${baiWin.length} bài win, ${pageCaMap.length} page cá mập, tải mới ${soAnh} ảnh`);
  ghiLog(`  Excel: ${fileExcel}`);
  ghiLog(`  HTML : ${fileHtml}`);
  return { baiWin, pageCaMap };
}

async function main() {
  const chiBaoCao = co('--chi-bao-cao');
  if (!chiBaoCao && !layKhoa()) {
    ghiLog('Đang có 1 lần chạy khác, bỏ qua lần này.');
    return;
  }
  const cfg = docCauHinh();
  if (co('--hien')) cfg.an_trinh_duyet = false;
  const db = moCsdl();
  let dsTuKhoa = docTuKhoa();
  if (giaTri('--tu-khoa')) {
    dsTuKhoa = [giaTri('--tu-khoa')];
    cfg.quoc_gia_quet = [giaTri('--nuoc') || 'VN'];
  }
  if (co('--thu')) {
    dsTuKhoa = dsTuKhoa.slice(0, 2);
    cfg.vong_1_hien_thi_cao.so_lan_cuon = 3;
    cfg.vong_2_moi_nhat.so_lan_cuon = 2;
    cfg.vong_3_theo_doi_page.so_page_toi_da = 3;
    cfg.vong_3_theo_doi_page.so_lan_cuon = 3;
    cfg.nghi_giua_tu_khoa_giay = [4, 8];
  }

  let idLanChay;
  try {
    if (co('--chi-bao-cao')) {
      // Xuất lại báo cáo của lần quét đủ gần nhất (nếu cùng bộ từ khóa hiện tại thì so được với lần trước nữa)
      const lanCuoi = db
        .prepare("SELECT id, so_tu_khoa, ket_thuc FROM lan_chay WHERE trang_thai = 'xong' ORDER BY id DESC LIMIT 1")
        .get();
      const tatCa = tatCaTuKhoa(keHoach(cfg, dsTuKhoa));
      const cungBo = !!lanCuoi && lanCuoi.so_tu_khoa === tatCa.length;
      await xuatBaoCao(db, cfg, tatCa, {
        idLanChay: cungBo ? lanCuoi.id : null,
        luu: cungBo && !daLuu(lanCuoi.id),
        luc: lanCuoi?.ket_thuc || gioVN(),
      });
      return;
    }
    if (!dsTuKhoa.length && nuocQuet(cfg).includes('VN')) throw new Error('tu-khoa.txt chưa có từ khóa nào');

    // Nước ngoài chưa có từ khóa: Claude dịch trước khi quét
    const loiDich = await damBaoTuKhoaNuoc(nuocQuet(cfg), ghiLog);
    for (const [ma, loi] of Object.entries(loiDich)) ghiLog(`⚠️ ${NUOC[ma].ten}: ${loi}`);
    const kh = keHoach(cfg, dsTuKhoa, { gioiHan: co('--thu') ? 2 : 0 });
    if (!kh.length) throw new Error('Chưa có từ khóa nào để quét');
    // Đảo thứ tự từ khóa mỗi lần cho tự nhiên
    for (const x of kh) x.tuKhoa = [...x.tuKhoa].sort(() => Math.random() - 0.5);
    const tatCa = tatCaTuKhoa(kh);
    idLanChay = batDauLanChay(db, tatCa.length);
    const t0 = Date.now();
    ghiLog(`=== Bắt đầu quét ${tatCa.length} từ khóa` + (kh.length > 1 ? ` ở ${kh.length} nước: ${kh.map((x) => NUOC[x.ma].ten).join(', ')}` : '') + ' ===');
    const kq = await quet(db, cfg, kh);
    if (kq.boQuaNuoc.length) ghiLog(`Bỏ qua một phần vì không ra bài: ${kq.boQuaNuoc.join(', ')}`);
    if (kq.dungVi === LY_DO_DUNG_TAY) ghiLog(`⏹ Đã dừng theo yêu cầu. Xuất báo cáo phần đã quét.`);
    else if (kq.dungVi) ghiLog(`⛔ Dừng sớm: ${kq.dungVi}. Lần sau chạy lại bình thường.`);
    const { baiWin } = await xuatBaoCao(db, cfg, tatCa, {
      idLanChay,
      luu: !co('--thu') && !giaTri('--tu-khoa') && !kq.dungVi,
    });
    ketThucLanChay(db, idLanChay, {
      soAds: kq.tongAds,
      soBaiWin: baiWin.length,
      trangThai: kq.dungVi ? 'dung som' : 'xong',
      ghiChu: kq.dungVi,
    });
    ghiLog(
      `=== Xong sau ${Math.round(giay(t0) / 60)} phút: quét ${kq.tongAds} lượt ads, ` +
        `kiểm tra ${kq.soPageKiemTra} page, phát hiện ${kq.soBaiDaTat} bài đã tắt ===`
    );
  } catch (e) {
    ghiLog('❌ Lỗi:', e.stack || e.message);
    if (idLanChay) ketThucLanChay(db, idLanChay, { trangThai: 'loi', ghiChu: e.message });
    process.exitCode = 1;
  } finally {
    db.close();
    if (!chiBaoCao) thaKhoa();
  }
}

main();
