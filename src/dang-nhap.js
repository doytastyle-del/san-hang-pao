// Đăng nhập Facebook, Douyin cho máy săn: anh tự đăng nhập (quét mã QR) trong một cửa sổ của PAO,
// máy KHÔNG giữ mật khẩu, chỉ giữ phiên đăng nhập trong hồ sơ riêng của từng nền tảng trong trình duyệt của PAO
// (xem trinh-duyet-pao.js), không dính tới trình duyệt anh dùng hằng ngày.
// Máy săn Douyin lướt mục Đề xuất của chính nick nên bắt buộc đăng nhập.
// Facebook: máy săn Thư viện quảng cáo quét không đăng nhập; chỉ máy săn Bảng tin Facebook dùng nick.
import fs from 'node:fs';
import path from 'node:path';
import { THU_MUC, ngu } from './tien-ich.js';
import { moNguCanh } from './trinh-duyet-pao.js';

const THU_MUC_HO_SO = path.join(THU_MUC.duLieu, 'ho-so');
const FILE_TRANG_THAI = path.join(THU_MUC.duLieu, 'dang-nhap.json');
const CHO_DANG_NHAP_MS = 10 * 60_000;

const laMien = (c, mien) => c.domain.replace(/^\./, '') === mien || c.domain.endsWith('.' + mien);

// Facebook: nick thường, chỉ máy săn Bảng tin dùng (lướt bảng tin, dừng ở bài "Được tài trợ"); Thư viện quảng cáo vẫn quét không đăng nhập
// Số bài đang hiện trên bảng tin (chạy trong trang). Facebook (12/2026) bỏ khung role="feed": bài nằm ngay dưới
// tiêu đề ẩn "Bài viết trên Bảng feed" / "News Feed posts". Giữ cả cách đếm cũ phòng Facebook đổi lại.
function demBaiBangTin() {
  const cu = document.querySelectorAll('[role="feed"] [aria-posinset], [role="feed"] > div [role="article"]').length;
  const h = [...document.querySelectorAll('h2, h3')].find((x) => /bảng feed|news feed|feed posts/i.test(x.innerText || ''));
  let moi = 0;
  if (h) {
    let k = h.nextElementSibling;
    while (k && !k.children.length) k = k.nextElementSibling;
    if (k) moi = [...k.children].filter((c) => (c.innerText || '').trim().length > 30 || c.querySelector('img, video')).length;
  }
  return Math.max(cu, moi);
}
const laPhienFacebook = (c) => laMien(c, 'facebook.com') && c.name === 'c_user' && /^\d+$/.test(c.value);

export const NEN = {
  facebook: {
    ten: 'Facebook',
    batBuoc: true,
    moiTruong: { locale: 'vi-VN', timezoneId: 'Asia/Ho_Chi_Minh' },
    buocThu: 'Đang mở thử bảng tin…',
    moDau: 'https://www.facebook.com/login/',
    // Cookie c_user có trước khi qua bước mã 2 lớp: chờ thêm cookie xs và trang đã rời khỏi trang đăng nhập, xác minh
    daDangNhap: (ck, m) =>
      ck.some(laPhienFacebook) && ck.some((c) => laMien(c, 'facebook.com') && c.name === 'xs' && c.value) &&
      !/\/(login|checkpoint|two_step_verification)/.test(m?.trang?.url() || ''),
    async layTen(page) {
      await page.goto('https://www.facebook.com/me', { waitUntil: 'domcontentloaded', timeout: 30000 });
      await ngu(3000);
      const t = (await page.title()).replace(/^\(\d+\+?\)\s*/, '').replace(/\s*\|\s*Facebook\s*$/, '').trim();
      if (t && t !== 'Facebook') return t;
      // Tiêu đề trang giờ chỉ còn "Facebook": lấy tên ở dòng tiêu đề lớn của trang cá nhân
      const h1 = await page.evaluate(() => (document.querySelector('[role="main"] h1') || {}).innerText || '').catch(() => '');
      return String(h1).trim().split('\n')[0].slice(0, 80);
    },
    // Mở trang chủ, chờ bảng tin hiện vài bài. Không bấm gì, không cuộn.
    async thu(page) {
      await page.goto('https://www.facebook.com/', { waitUntil: 'domcontentloaded', timeout: 45000 });
      let soBai = 0;
      for (let t = Date.now(); Date.now() - t < 25000; ) {
        const url = page.url();
        if (/\/checkpoint\//.test(url)) return { ok: false, chu: 'Facebook đang bắt xác minh nick (checkpoint). Mở Facebook trên điện thoại xử lý trước, chưa quét được.' };
        if (/\/login/.test(url)) return { ok: false, chu: 'Facebook đòi đăng nhập lại, phiên đã hết. Bấm Đăng nhập lại.' };
        soBai = await page.evaluate(demBaiBangTin).catch(() => 0);
        if (soBai >= 2) break;
        await ngu(1000);
      }
      if (!soBai) return { ok: false, chu: 'Facebook chưa hiện bảng tin. Thử lại sau ít phút.' };
      return { ok: true, chu: `Mở thử bảng tin: hiện ${soBai} bài` };
    },
  },
  douyin: {
    batBuoc: true,
    ten: 'Douyin',
    buocThu: 'Đang lướt thử mục 推荐…',
    moDau: 'https://www.douyin.com/',
    daDangNhap: (ck) => ck.some((c) => laMien(c, 'douyin.com') && (c.name === 'sessionid' || c.name === 'sessionid_ss') && c.value),
    async layTen(page) {
      await page.goto('https://www.douyin.com/user/self', { waitUntil: 'domcontentloaded', timeout: 30000 });
      await ngu(4000);
      const m = /^(.+?)的抖音/.exec(await page.title());
      return m ? m[1].trim() : '';
    },
    // Lướt thử vài video ở mục 推荐: nick còn đăng nhập và Douyin trả video là dùng được
    async thu(page) {
      const { luotDeXuatDouyin } = await import('./quet-douyin.js');
      const r = await luotDeXuatDouyin(page, { soVideo: 6, nghiGiay: [2, 4] });
      if (r.chan === 'dang-nhap') return { ok: false, chu: 'Douyin vẫn đòi đăng nhập, phiên đã hết. Bấm Đăng nhập lại.' };
      if (r.chan === 'xac-minh') return { ok: false, chu: 'Douyin đang bắt xác minh. Để nick nghỉ vài tiếng rồi thử lại.' };
      if (!r.ds.length) return { ok: false, chu: 'Douyin chưa trả video ở mục 推荐. Thử lại sau ít phút.' };
      const like = Math.max(...r.ds.map((x) => x.luot_thich));
      return { ok: true, chu: `Lướt thử 推荐: ${r.ds.length} video, nhiều nhất ${like.toLocaleString('en-US')} like` };
    },
  },
};

// Hồ sơ Chrome cũ của từng nền tảng (trước khi chuyển sang trình duyệt của PAO): chỉ còn để đăng xuất thì xóa
export const hoSoNen = (nen) => path.join(THU_MUC_HO_SO, nen);

// ---------- Trạng thái (ghi file để máy chủ khởi động lại vẫn nhớ) ----------

function docFile() {
  try {
    return JSON.parse(fs.readFileSync(FILE_TRANG_THAI, 'utf8'));
  } catch {
    return {};
  }
}
function ghiNen(nen, them) {
  const d = docFile();
  d[nen] = { ...(d[nen] || {}), ...them };
  fs.mkdirSync(path.dirname(FILE_TRANG_THAI), { recursive: true });
  fs.writeFileSync(FILE_TRANG_THAI, JSON.stringify(d, null, 2));
}

const dangMo = new Map(); // nen -> { viec, buoc, context }

export function trangThaiDangNhap() {
  const d = docFile();
  const kq = {};
  for (const nen of Object.keys(NEN)) {
    const s = d[nen] || {};
    const m = dangMo.get(nen);
    kq[nen] = {
      ten: NEN[nen].ten,
      batBuoc: NEN[nen].batBuoc !== false,
      // Phiên đăng nhập trong Chrome trước đây không dùng được ở PAO: phải đăng nhập lại một lần
      daDangNhap: !!s.luc && s.trinh === 'pao',
      nick: s.nick || '',
      luc: s.luc || null,
      kiemTra: s.kiemTra || null,
      thongBao: s.thongBao || null,
      dangMo: m ? m.viec : null,
      buoc: m ? m.buoc : null,
    };
  }
  return kq;
}

/** Máy săn (chạy ở tiến trình riêng) báo nền tảng đòi đăng nhập lại: trang Tài khoản hiện "Chưa đăng nhập" */
export function baoPhienHet(nen, chu) {
  const luc = Date.now();
  ghiNen(nen, { luc: null, kiemTra: { ok: false, chu, luc }, thongBao: { loai: 'loi', chu: `${NEN[nen].ten}: ${chu}`, luc } });
}

/** Máy săn dùng: nền tảng đã đăng nhập chưa, hồ sơ có đang bị cửa sổ đăng nhập giữ không. */
export const nenDangBan = (nen) => dangMo.has(nen);

/**
 * Mở hồ sơ đã đăng nhập của một nền tảng trong trình duyệt của PAO.
 * an = true: chạy ngầm, trang nằm ngoài màn hình (máy săn, tìm thử). an = false: cửa sổ PAO (để anh đăng nhập, hoặc xem máy săn lướt).
 */
export async function moHoSo(nen, { an = true, tieuDe, kichHoat = false } = {}) {
  return moNguCanh({ hoSo: nen, an, kichHoat, tieuDe: tieuDe || `Máy săn ${NEN[nen]?.ten || nen} · PAO` });
}

// Chạy một việc trong cửa sổ của nền tảng; mỗi nền tảng một việc một lúc
function chayViec(nen, viec, lam, { an = false } = {}) {
  if (!NEN[nen]) throw new Error('Không có nền tảng này');
  if (dangMo.has(nen)) {
    const m = dangMo.get(nen);
    m.trang?.bringToFront().catch(() => {});
    return;
  }
  const m = { viec, buoc: an ? 'Đang chạy ngầm…' : 'Đang mở cửa sổ…', context: null, trang: null, daDong: false };
  dangMo.set(nen, m);
  (async () => {
    let thongBao = null;
    try {
      m.context = await moHoSo(nen, an ? { an } : { an, kichHoat: true, tieuDe: `${viec === 'dang-nhap' ? 'Đăng nhập' : 'Lướt thử'} ${NEN[nen].ten} · PAO` });
      m.context.on('close', () => {
        m.daDong = true;
      });
      m.trang = m.context.pages()[0] || (await m.context.newPage());
      thongBao = await lam(m);
    } catch (e) {
      thongBao = m.daDong
        ? { loai: 'huy', chu: an ? 'Đã dừng trước khi xong' : 'Cửa sổ đã đóng trước khi xong' }
        : { loai: 'loi', chu: `Lỗi khi mở ${NEN[nen].ten}: ${String(e.message || e).split('\n')[0]}` };
    } finally {
      ghiNen(nen, { thongBao: thongBao && { ...thongBao, luc: Date.now() } });
      dangMo.delete(nen);
      await m.context?.close().catch(() => {});
    }
  })();
}

async function kiemTraTrong(nen, m) {
  m.buoc = NEN[nen].buocThu || 'Đang tìm thử…';
  const kq = await NEN[nen].thu(m.trang).catch((e) => ({ ok: false, chu: 'Không thử được: ' + String(e.message || e).split('\n')[0] }));
  ghiNen(nen, { kiemTra: { ...kq, luc: Date.now() } });
  return kq;
}

/** Mở cửa sổ cho anh đăng nhập; đăng nhập xong máy tự tìm thử rồi đóng cửa sổ. */
export function moDangNhap(nen) {
  chayViec(nen, 'dang-nhap', async (m) => {
    const cfg = NEN[nen];
    cfg.batDau?.(m);
    await m.trang.goto(cfg.moDau, { waitUntil: 'domcontentloaded', timeout: 45000 }).catch(() => {});
    await cfg.sauKhiMo?.(m.trang).catch(() => {});
    m.buoc = 'Chờ anh đăng nhập trong cửa sổ PAO';
    const han = Date.now() + CHO_DANG_NHAP_MS;
    let xong = false;
    while (!m.daDong && Date.now() < han) {
      const ck = await m.context.cookies().catch(() => []);
      if (cfg.daDangNhap(ck, m)) {
        xong = true;
        break;
      }
      await cfg.nhacKiemTra?.(m, ck).catch(() => {});
      await ngu(1500);
    }
    if (!xong) {
      return m.daDong
        ? { loai: 'huy', chu: `Anh đã đóng cửa sổ, chưa đăng nhập ${cfg.ten}` }
        : { loai: 'huy', chu: `Quá 10 phút chưa đăng nhập ${cfg.ten}, máy đóng cửa sổ` };
    }
    m.buoc = 'Đã đăng nhập, đang lấy tên nick…';
    await ngu(3000); // chờ trang ghi xong phiên đăng nhập
    const nick = await cfg.layTen(m.trang, m).catch(() => '');
    ghiNen(nen, { luc: Date.now(), nick, trinh: 'pao', kiemTra: null });
    const kq = await kiemTraTrong(nen, m);
    await ngu(1500);
    return { loai: kq.ok ? 'xong' : 'canh-bao', chu: `Đã đăng nhập ${cfg.ten}${nick ? ' (' + nick + ')' : ''}. ${kq.chu}` };
  });
}

/** Mở ngầm hồ sơ đã đăng nhập (không hiện cửa sổ), tìm thử một từ khóa để biết phiên còn dùng được không. */
export function kiemTraDangNhap(nen) {
  chayViec(nen, 'kiem-tra', async (m) => {
    const kq = await kiemTraTrong(nen, m);
    return { loai: kq.ok ? 'xong' : 'canh-bao', chu: `${NEN[nen].ten}: ${kq.chu}` };
  }, { an: true });
}

/** Đăng xuất: xóa hết dữ liệu của nền tảng trong trình duyệt của PAO (và hồ sơ Chrome cũ nếu còn). */
export async function dangXuat(nen) {
  if (!NEN[nen]) throw new Error('Không có nền tảng này');
  if (dangMo.has(nen)) throw new Error(`Cửa sổ ${NEN[nen].ten} đang mở, đóng cửa sổ trước rồi đăng xuất`);
  const nc = await moNguCanh({ hoSo: nen, an: true });
  try {
    await nc.xoaHet();
  } finally {
    await nc.close();
  }
  fs.rmSync(hoSoNen(nen), { recursive: true, force: true });
  const d = docFile();
  delete d[nen];
  fs.writeFileSync(FILE_TRANG_THAI, JSON.stringify(d, null, 2));
}

/** Đóng cửa sổ đang mở (anh bấm Hủy trên trang). */
export async function dongCuaSo(nen) {
  const m = dangMo.get(nen);
  if (m) await m.context?.close().catch(() => {});
}
