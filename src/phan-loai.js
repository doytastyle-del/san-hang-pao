// Phân loại ngách cho bài ads Facebook (nội dung + tên page + loại page). Bộ chữ và từ khóa của từng ngách nằm ở ngach.js.
import { phanLoaiNgach, tenNgach, docNgach } from './ngach.js';

/** Trả mã ngách ('gia-dung', 'tpcn', ngách anh tự tạo...) hoặc 'khac' */
export function phanLoai({ tieu_de, noi_dung, page_name, page_category }) {
  return phanLoaiNgach({ chu: [tieu_de, noi_dung, page_name].filter(Boolean).join(' \n '), nganhPage: page_category || '' });
}

export const tenNganh = (ma) => tenNgach(ma);
/** { mã ngách: tên } của mọi ngách */
export const tenCacNganh = () => Object.fromEntries(docNgach().ngach.map((n) => [n.ma, n.ten]));
