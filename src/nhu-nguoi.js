// Lướt cho giống người thật (Douyin): không ai xem đều tăm tắp 5 giây một video suốt mấy chục phút.
// Chỉ xem và lướt, không bấm thích, không theo dõi, không bình luận.
import { ngauNhien } from './tien-ich.js';

/**
 * Bao nhiêu giây xem video đang mở:
 *  - video đúng ngách anh săn: xem lâu 10–25 giây như người thấy món hàng hay (mục Đề xuất cũng học dần ngách này)
 *  - thỉnh thoảng (6%) xem hết một video bất kỳ: 12–30 giây
 *  - còn lại: ngẫu nhiên trong khoảng nghiGiay, lệch về phía ngắn như người lướt nhanh
 */
export function giayXem(nghiGiay, dungNgach) {
  const [a, b] = nghiGiay;
  if (dungNgach) return ngauNhien(Math.max(10, b), Math.max(25, b * 3));
  if (Math.random() < 0.06) return ngauNhien(Math.max(12, b), Math.max(30, b * 4));
  return a + (b - a) * Math.random() ** 1.6;
}

/**
 * Việc lặt vặt giữa 2 video, mỗi bước chỉ làm một việc (hoặc không làm gì):
 *  - 4%: lướt ngược lại video trước, xem lại 2–5 giây rồi lướt tiếp ('lui' -> bộ lướt tự trừ vị trí)
 *  - 2%: dừng tay 20–60 giây (đọc tin nhắn, làm việc khác)
 *  - 10%: rê chuột một chút trên khung video
 * Trả 'lui' khi vừa lướt ngược lại, còn lại null.
 */
export async function viecLatVat(page, { cho, len = () => page.keyboard.press('ArrowUp'), xuong }) {
  const r = Math.random();
  if (r < 0.04) {
    await len().catch(() => {});
    await cho(ngauNhien(2, 5) * 1000);
    await xuong().catch(() => {});
    return 'lui';
  }
  if (r < 0.06) {
    await cho(ngauNhien(20, 60) * 1000);
    return null;
  }
  if (r < 0.16) {
    const x = 560 + Math.random() * 240;
    const y = 300 + Math.random() * 260;
    await page.mouse.move(x, y, { steps: 6 + Math.floor(Math.random() * 10) }).catch(() => {});
  }
  return null;
}

/** Số video một phiên chạy tự động: dao động quanh số đặt (60–120%) cho mỗi phiên dài ngắn khác nhau */
export const soVideoPhien = (so) => Math.max(10, Math.round(so * ngauNhien(0.6, 1.2)));
