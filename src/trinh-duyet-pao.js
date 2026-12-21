// Trình duyệt của PAO cho máy săn: thay Chrome (Playwright) bằng WebKit của chính PAO.
//
// PAO đang mở thì nghe ở du-lieu/pao-trinh-duyet.sock. Máy săn nối vào đó, gửi lệnh (mở trang, đi tới địa chỉ,
// chạy hàm trong trang, bấm phím, rê / bấm / lăn chuột, chụp trang, đọc cookie) và nhận lại dữ liệu trang tải về.
//   - Mỗi nền tảng một hồ sơ đăng nhập riêng trong PAO, như mỗi nền tảng từng có hồ sơ Chrome riêng.
//     Mở không hồ sơ (hoSo: null) thì không giữ gì lại sau khi đóng.
//   - Trang của máy săn nằm trong cửa sổ ẩn ngoài màn hình nhưng vẫn chạy như đang được xem: video tự phát,
//     trang không bị máy cho ngủ. Đăng nhập thì mở cửa sổ PAO cho anh quét mã.
//   - Phím, chuột là sự kiện thật của hệ thống nên trang coi như người bấm. Tên trình duyệt là Safari trên máy.
//   - Dữ liệu trang tải về (fetch, XHR, JSONP) PAO đọc ngay trong trang, chỉ gửi những địa chỉ máy săn hỏi (chiNghe).
//
// File này dựng lại phần nhỏ của Playwright mà máy săn dùng (context, page, locator, response),
// để quet-*.js và dang-nhap.js gần như giữ nguyên.
import net from 'node:net';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { EventEmitter } from 'node:events';
import { THU_MUC, ngu } from './tien-ich.js';

// PAO_TRINH_DUYET: chỉ để thử với một PAO khác (bản đang dựng)
export const CONG_PAO = process.env.PAO_TRINH_DUYET || path.join(THU_MUC.duLieu, 'pao-trinh-duyet.sock');
export const LOI_CHUA_MO_PAO = 'PAO chưa mở. Máy săn dùng trình duyệt của PAO, mở PAO rồi quét lại';

const khoang = (a, b) => a + Math.random() * (b - a);
const loiHetGio = (viec, ms) => Object.assign(new Error(`${viec}: Timeout ${ms}ms exceeded.`), { name: 'TimeoutError' });

/** Tên trình duyệt trang của PAO tự xưng (Safari trên máy): để máy săn tải file kèm đúng tên đó */
export const UA_PAO = (() => {
  let ban = '18.0';
  try {
    ban = execFileSync('/usr/bin/defaults', ['read', '/Applications/Safari.app/Contents/Info', 'CFBundleShortVersionString'], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim() || ban;
  } catch {}
  return `Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/${ban} Safari/605.1.15`;
})();

// ---------- Kết nối với PAO: mỗi dòng một tin JSON ----------

class KetNoi extends EventEmitter {
  constructor(socket) {
    super();
    this.setMaxListeners(0);
    this.socket = socket;
    this.so = 0;
    this.cho = new Map(); // id -> { xong, loi, hen }
    this.daDong = false;
    this.soNguCanh = 0;
    let dem = '';
    socket.setEncoding('utf8');
    socket.on('data', (chu) => {
      dem += chu;
      for (let i; (i = dem.indexOf('\n')) >= 0; ) {
        const dong = dem.slice(0, i);
        dem = dem.slice(i + 1);
        if (!dong) continue;
        let tin;
        try {
          tin = JSON.parse(dong);
        } catch {
          continue;
        }
        if (tin.event) {
          this.emit('su', tin);
          continue;
        }
        const c = this.cho.get(tin.id);
        if (!c) continue;
        this.cho.delete(tin.id);
        clearTimeout(c.hen);
        if (tin.ok) c.xong(tin.value);
        else c.loi(new Error(tin.error || 'PAO báo lỗi'));
      }
    });
    const het = () => {
      if (this.daDong) return;
      this.daDong = true;
      for (const c of this.cho.values()) {
        clearTimeout(c.hen);
        c.loi(new Error('PAO đã đóng giữa chừng'));
      }
      this.cho.clear();
      this.emit('dong');
    };
    socket.on('close', het);
    socket.on('error', het);
  }

  goi(op, thamSo = {}, han = 60000) {
    if (this.daDong || this.daKet) return Promise.reject(new Error('PAO đã đóng giữa chừng'));
    const id = ++this.so;
    return new Promise((xong, loi) => {
      const hen = setTimeout(() => {
        this.cho.delete(id);
        loi(loiHetGio(`PAO (${op})`, han));
      }, han);
      this.cho.set(id, { xong, loi, hen });
      this.socket.write(JSON.stringify({ id, op, ...thamSo }) + '\n');
    });
  }

  // Ngữ cảnh cuối đã đóng: thôi dùng kết nối này ngay, để ngữ cảnh mở sau nối kết nối mới
  // chứ không ghi vào socket đang đóng.
  ket() {
    this.daKet = true;
    this.emit('ket');
    this.socket.end();
  }
}

let noiChung = null; // Promise<KetNoi>: một tiến trình dùng chung một kết nối

function noi() {
  if (noiChung) return noiChung;
  const p = new Promise((xong, loi) => {
    const s = net.createConnection(CONG_PAO);
    s.once('connect', () => {
      const kn = new KetNoi(s);
      const thoi = () => {
        if (noiChung === p) noiChung = null;
      };
      kn.once('dong', thoi);
      kn.once('ket', thoi);
      xong(kn);
    });
    s.once('error', (e) => {
      if (noiChung === p) noiChung = null;
      loi(new Error(['ENOENT', 'ECONNREFUSED'].includes(e.code) ? LOI_CHUA_MO_PAO : `Không nối được với PAO: ${e.message}`));
    });
  });
  noiChung = p;
  return p;
}

/** PAO có đang mở (và nghe cho máy săn) không */
export function paoDangMo(han = 1500) {
  return new Promise((xong) => {
    const s = net.createConnection(CONG_PAO);
    const t = setTimeout(() => {
      s.destroy();
      xong(false);
    }, han);
    s.once('connect', () => {
      clearTimeout(t);
      s.end();
      xong(true);
    });
    s.once('error', () => {
      clearTimeout(t);
      xong(false);
    });
  });
}

// ---------- Ngữ cảnh (thay BrowserContext của Playwright): một hồ sơ, các trang của nó ----------

/**
 * Mở một hồ sơ trong trình duyệt của PAO.
 *   hoSo: 'douyin' | 'facebook' | 'thu-vien-fb' ... (null: không giữ gì lại)
 *   an: true = trang chạy ẩn ngoài màn hình; false = cửa sổ PAO (đăng nhập, hoặc xem máy săn lướt)
 *   kichHoat: cửa sổ hiện lên trước mặt (cửa sổ đăng nhập)
 */
export async function moNguCanh({ hoSo = null, an = true, tieuDe = 'PAO', kichHoat = false, rong, cao } = {}) {
  let kn = await noi();
  if (kn.daKet || kn.daDong) kn = await noi(); // kết nối vừa thôi dùng trong lúc chờ
  kn.soNguCanh++;
  return new NguCanh(kn, { hoSo, an, tieuDe, kichHoat, rong, cao });
}

function hopUrl(c, urls) {
  return urls.some((u) => {
    let x;
    try {
      x = new URL(u);
    } catch {
      return false;
    }
    const mien = String(c.domain || '').replace(/^\./, '');
    const dungMien = x.hostname === mien || x.hostname.endsWith('.' + mien);
    return dungMien && x.pathname.startsWith(c.path || '/') && (!c.secure || x.protocol === 'https:');
  });
}

class NguCanh extends EventEmitter {
  constructor(kn, tuyChon) {
    super();
    this.kn = kn;
    this.tc = tuyChon;
    this.dsTrang = new Set();
    this.daDong = false;
    this._paoDong = () => this._ketThuc();
    kn.once('dong', this._paoDong);
  }

  pages() {
    return [...this.dsTrang].filter((t) => !t.isClosed());
  }

  /** nghe: RegExp địa chỉ dữ liệu cần đọc (mặc định mọi fetch/XHR) · taiLieu: đọc cả HTML trang */
  async newPage({ nghe, taiLieu } = {}) {
    if (this.daDong) throw new Error('Trình duyệt đã đóng');
    const { hoSo, an, tieuDe, kichHoat, rong, cao } = this.tc;
    const id = await this.kn.goi('open', {
      profile: hoSo,
      visible: !an,
      activate: kichHoat,
      title: tieuDe,
      width: rong,
      height: cao,
      watch: nghe?.source ?? '.',
      document: !!taiLieu,
    });
    const t = new Trang(this, id, { rong: rong || (an ? 1366 : 1180), cao: cao || 860 });
    this.dsTrang.add(t);
    t.once('close', () => {
      this.dsTrang.delete(t);
      // Anh đóng cửa sổ (đăng nhập) bằng tay: cả ngữ cảnh coi như đóng, như đóng cửa sổ Chrome trước đây
      if (t._nguoiDong) this.close().catch(() => {});
    });
    return t;
  }

  /** Cookie của hồ sơ (mọi trang web), hoặc chỉ những cookie trang ở urls nhận được */
  async cookies(urls) {
    const ds = await this.kn.goi('cookies', { profile: this.tc.hoSo });
    const loc = urls == null ? ds : ds.filter((c) => hopUrl(c, [].concat(urls)));
    return loc.map((c) => ({ ...c, sameSite: 'Lax' }));
  }

  /** Xóa hết dữ liệu (đăng xuất) của hồ sơ này trong PAO */
  async xoaHet() {
    if (this.tc.hoSo) await this.kn.goi('forget', { profile: this.tc.hoSo });
  }

  browser() {
    return {
      version: () => 'PAO',
      isConnected: () => !this.daDong && !this.kn.daDong,
      close: () => this.close(),
    };
  }

  /** PAO tự giữ phiên trong hồ sơ của nó, không cần ghi ra file */
  async storageState() {
    return { cookies: [], origins: [] };
  }

  async close() {
    if (this.daDong) return;
    await Promise.all(this.pages().map((t) => t.close().catch(() => {})));
    this._ketThuc();
  }

  _ketThuc() {
    if (this.daDong) return;
    this.daDong = true;
    this.kn.off('dong', this._paoDong);
    for (const t of this.dsTrang) t._daDong();
    this.emit('close');
    if (--this.kn.soNguCanh <= 0) this.kn.ket();
  }
}

// ---------- Trang (thay Page của Playwright) ----------

class PhanHoi {
  constructor(d) {
    this.d = d;
  }
  url() {
    return this.d.url;
  }
  status() {
    return this.d.status;
  }
  ok() {
    return this.d.status >= 200 && this.d.status < 300;
  }
  async text() {
    return this.d.body;
  }
  async json() {
    return JSON.parse(this.d.body);
  }
  request() {
    const d = this.d;
    return {
      url: () => d.url,
      method: () => (d.post == null ? 'GET' : 'POST'),
      postData: () => d.post,
      resourceType: () => d.kind, // 'document' | 'xhr' | 'fetch' | 'script'
    };
  }
}

class Trang extends EventEmitter {
  constructor(nc, id, { rong, cao }) {
    super();
    this.setMaxListeners(0);
    this.nc = nc;
    this.kn = nc.kn;
    this.id = id;
    this._url = 'about:blank';
    this._han = 30000;
    this._dong = false;
    this._nguoiDong = false;
    this._kichThuoc = { width: rong, height: cao };
    this._viTriChuot = { x: rong / 2, y: cao / 2 };
    this._nghe = (tin) => {
      if (tin.page !== this.id) return;
      if (tin.event === 'page') {
        const d = tin.data || {};
        if (d.kind === 'url') {
          this._url = d.url;
          this.emit('framenavigated');
        } else this.emit('response', new PhanHoi(d));
      } else if (tin.event === 'closed') {
        this._nguoiDong = true;
        this._daDong();
      } else if (tin.event === 'crashed') this.emit('crash');
    };
    this.kn.on('su', this._nghe);

    const suKien = (kind, x, y, them = {}) => this._goi('mouse', { kind, x, y, ...them });
    this.mouse = {
      move: async (x, y, { steps = 1 } = {}) => {
        const { x: x0, y: y0 } = this._viTriChuot;
        const n = Math.max(1, Math.round(steps));
        for (let i = 1; i <= n; i++) {
          const k = i / n;
          await suKien('move', x0 + (x - x0) * k, y0 + (y - y0) * k);
          if (i < n) await ngu(khoang(8, 20));
        }
        this._viTriChuot = { x, y };
      },
      wheel: (dx, dy) => suKien('wheel', this._viTriChuot.x, this._viTriChuot.y, { dx, dy }),
      down: () => suKien('down', this._viTriChuot.x, this._viTriChuot.y),
      up: () => suKien('up', this._viTriChuot.x, this._viTriChuot.y),
      click: async (x, y, { delay } = {}) => {
        await this.mouse.move(x, y, { steps: Math.round(khoang(6, 14)) });
        await this.mouse.down();
        await ngu(delay ?? khoang(40, 120));
        await this.mouse.up();
      },
    };
    this.keyboard = {
      down: (key) => this._goi('key', { key, phase: 'down' }),
      up: (key) => this._goi('key', { key, phase: 'up' }),
      press: async (key, { delay } = {}) => {
        await this.keyboard.down(key);
        await ngu(delay ?? khoang(50, 110));
        await this.keyboard.up(key);
      },
    };
  }

  _goi(op, thamSo = {}, han = this._han) {
    if (this._dong) return Promise.reject(new Error('Trang đã đóng'));
    return this.kn.goi(op, { page: this.id, ...thamSo }, han);
  }

  _daDong() {
    if (this._dong) return;
    this._dong = true;
    this.kn.off('su', this._nghe);
    this.emit('close');
  }

  isClosed() {
    return this._dong;
  }
  context() {
    return this.nc;
  }
  setDefaultTimeout(ms) {
    this._han = ms;
  }
  setDefaultNavigationTimeout(ms) {
    this._han = ms;
  }
  url() {
    return this._url;
  }
  viewportSize() {
    return { ...this._kichThuoc };
  }
  waitForTimeout(ms) {
    return ngu(ms);
  }

  /** Chỉ đọc dữ liệu ở các địa chỉ này (taiLieu: đọc cả HTML trang), từ lần mở trang sau */
  chiNghe(mau, { taiLieu = false } = {}) {
    return this._goi('watch', { watch: mau.source, document: taiLieu });
  }

  async goto(url, { waitUntil = 'load', timeout = this._han } = {}) {
    const den = Date.now() + timeout;
    let r;
    try {
      r = await this._goi('goto', { url }, timeout);
    } catch (e) {
      throw e.name === 'TimeoutError' ? loiHetGio('page.goto', timeout) : new Error(`page.goto: ${e.message} (${url})`);
    }
    // WebKit thay địa chỉ nó chặn (vd cổng cấm) bằng trang trắng: coi là lỗi, như Chrome
    if (r?.url === 'about:blank' && !/^about:/i.test(url)) throw new Error(`page.goto: trình duyệt không mở địa chỉ này (${url})`);
    if (r?.url) this._url = r.url;
    if (waitUntil === 'commit') return null;
    const xong = waitUntil === 'domcontentloaded' ? /^(interactive|complete)$/ : /^complete$/;
    for (;;) {
      const tt = await this.evaluate(() => document.readyState).catch(() => null);
      if (tt && xong.test(tt)) return null;
      if (Date.now() > den) throw loiHetGio('page.goto', timeout);
      await ngu(150);
    }
  }

  async reload(tuyChon) {
    return this.goto(this._url, tuyChon);
  }

  /** Chạy hàm trong trang (thấy DOM của trang, không thấy biến của mã trang). Hàm async thì chờ xong. */
  async evaluate(ham, doiSo) {
    const source = typeof ham === 'function' ? ham.toString() : `() => (${ham})`;
    const v = await this._goi('eval', { source, arg: doiSo === undefined ? null : doiSo });
    return v == null ? undefined : JSON.parse(v);
  }

  title() {
    return this._goi('title');
  }

  content() {
    return this.evaluate(() => '<!DOCTYPE html>' + document.documentElement.outerHTML);
  }

  async screenshot({ path: duongDan } = {}) {
    if (!duongDan) throw new Error('screenshot: cần đường dẫn file');
    await this._goi('shot', { path: path.resolve(duongDan) });
  }

  bringToFront() {
    return this._goi('front');
  }

  async close() {
    if (this._dong) return;
    await this._goi('close').catch(() => {});
    this._daDong();
  }

  locator(css) {
    return new ViTri(this, { css });
  }

  getByText(chu, { exact = false } = {}) {
    return new ViTri(this, { chu, dung: exact });
  }
}

// ---------- Locator: tìm phần tử theo CSS hoặc theo chữ, bấm bằng chuột thật ----------

/** Chạy trong trang: phần tử thứ `thu` khớp (CSS, hoặc phần tử nhỏ nhất có đúng chữ), cuộn tới nếu khuất */
function timTrongTrang({ css, chu, dung, thu, dem }) {
  let ds;
  if (css) ds = [...document.querySelectorAll(css)];
  else {
    const khop = (e) => {
      const t = (e.innerText || e.textContent || '').trim().replace(/\s+/g, ' ');
      return dung ? t === chu : t.includes(chu);
    };
    const hop = [...document.querySelectorAll('body *')].filter(khop);
    ds = hop.filter((e) => !hop.some((k) => k !== e && e.contains(k)));
  }
  if (dem) return ds.length;
  const e = thu < 0 ? ds[ds.length - 1] : ds[thu];
  if (!e) return null;
  let r = e.getBoundingClientRect();
  if (r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth) {
    e.scrollIntoView({ block: 'center', inline: 'center' });
    r = e.getBoundingClientRect();
  }
  const st = getComputedStyle(e);
  return {
    x: r.left,
    y: r.top,
    w: r.width,
    h: r.height,
    hien: r.width > 0 && r.height > 0 && st.visibility !== 'hidden' && st.display !== 'none',
    tat: !!e.disabled || e.getAttribute('aria-disabled') === 'true',
  };
}

class ViTri {
  constructor(trang, chon, thu = 0) {
    this.t = trang;
    this.chon = chon;
    this.thu = thu;
  }
  first() {
    return new ViTri(this.t, this.chon, 0);
  }
  last() {
    return new ViTri(this.t, this.chon, -1);
  }
  nth(i) {
    return new ViTri(this.t, this.chon, i);
  }
  count() {
    return this.t.evaluate(timTrongTrang, { ...this.chon, thu: this.thu, dem: true });
  }
  async _cho(timeout = this.t._han) {
    const den = Date.now() + timeout;
    for (;;) {
      const r = await this.t.evaluate(timTrongTrang, { ...this.chon, thu: this.thu }).catch(() => null);
      if (r?.hien) return r;
      if (Date.now() > den) throw loiHetGio('locator', timeout);
      await ngu(200);
    }
  }
  async isVisible() {
    const r = await this.t.evaluate(timTrongTrang, { ...this.chon, thu: this.thu }).catch(() => null);
    return !!r?.hien;
  }
  async isEnabled({ timeout } = {}) {
    return !(await this._cho(timeout)).tat;
  }
  /** Bấm như người: rê chuột tới một điểm ngẫu nhiên giữa phần tử, nhấn, nhả */
  async click({ timeout } = {}) {
    const r = await this._cho(timeout);
    await this.t.mouse.click(r.x + r.w * khoang(0.3, 0.7), r.y + r.h * khoang(0.3, 0.7));
  }
}
