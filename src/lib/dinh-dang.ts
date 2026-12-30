export const tien = (n: number | null | undefined) => `${Math.round(n || 0).toLocaleString('vi-VN')} đ`;
export const so = (n: number | null | undefined) => Math.round(n || 0).toLocaleString('vi-VN');
export const tienGon = (n: number) => {
  const a = Math.abs(n);
  if (a >= 1e9) return `${(n / 1e9).toLocaleString('vi-VN', { maximumFractionDigits: 2 })} tỷ`;
  if (a >= 1e6) return `${(n / 1e6).toLocaleString('vi-VN', { maximumFractionDigits: 2 })} tr`;
  return tien(n);
};
const hai = (x: number) => String(x).padStart(2, '0');
export const gioPhut = (s: string | Date) => { const d = new Date(s); return `${hai(d.getHours())}:${hai(d.getMinutes())}`; };
export const ngayThang = (s: string | Date) => { const d = new Date(s); return `${hai(d.getDate())}/${hai(d.getMonth() + 1)}/${d.getFullYear()}`; };
export const ngayGio = (s: string | Date) => `${gioPhut(s)} · ${ngayThang(s)}`;
export const ngayISO = (d = new Date()) => `${d.getFullYear()}-${hai(d.getMonth() + 1)}-${hai(d.getDate())}`;
export const congNgay = (n: number, d = new Date()) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };

export const TEN_HINH_THUC: Record<string, string> = { TIEN_MAT: 'Tiền mặt', CHUYEN_KHOAN: 'Chuyển khoản', THE: 'Thẻ' };
export const tenHinhThuc = (k: string) => TEN_HINH_THUC[k] || k;

// Bỏ dấu, về chữ thường — dùng cho tìm kiếm và nhận giọng nói
export const boDau = (s: string) => (s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();

// Mã hàng thật của Nón Sơn (đã soát trên danh mục 10.381 mã):
//   NS008BTG-XM151-L      mũ bảo hiểm: DÒNG-MÀU(+số hoa văn)-CỠ, cỡ chỉ gồm XS S M L XL XXL
//   MC043-XRCM1-M         nón vải có cỡ          MC001H-ĐN1   nón vải không cỡ
//   XH001-118-ĐO1.NU1     dòng có gạch nối, đuôi là màu (không phải cỡ)      NS008F-002-36  đuôi số là số màu
// Quy tắc: đuôi là cỡ chỉ khi đúng một trong các cỡ chữ; phần cuối còn lại là màu; mọi phần trước là dòng.
const LA_CO = /^(XXS|XS|S|M|L|XL|XXL|XXXL|[2-4]XL)$/i;
export function tachMa(ma: string) {
  const p = (ma || '').split('-');
  let co = '';
  if (p.length >= 3 && LA_CO.test(p[p.length - 1])) co = p.pop() as string;
  const mau = p.length >= 2 ? p[p.length - 1] : '';
  const dong = p.length >= 2 ? p.slice(0, -1).join('-') : (p[0] || '');
  return { dong, mau, co, mauSP: co ? p.join('-') : ma };
}
export const boCo = (ten: string) => (ten || '').replace(/\s+size\s+\S+\s*$/i, '').trim();

export function taoId(): string {
  const h = '0123456789abcdef'; let s = '';
  for (let i = 0; i < 36; i++) {
    if (i === 8 || i === 13 || i === 18 || i === 23) s += '-';
    else if (i === 14) s += '4';
    else if (i === 19) s += h[8 + Math.floor(Math.random() * 4)];
    else s += h[Math.floor(Math.random() * 16)];
  }
  return s;
}
// Tham chiếu biên lai theo khuôn Odoo: CH06013-26123016401803 = cửa hàng + năm tháng ngày giờ phút giây + 2 số.
// Máy bán tự sinh nên có cả khi mất mạng. Mã đơn (060132612305001) do máy chủ cấp để không trùng.
export function taoBienLai(maCh: string, batDau: number | null, soThu: number): string {
  const d = new Date(batDau || Date.now());
  return `${maCh}-${String(d.getFullYear()).slice(2)}${hai(d.getMonth() + 1)}${hai(d.getDate())}${hai(d.getHours())}${hai(d.getMinutes())}${hai(d.getSeconds())}${hai(((soThu - 1) % 99) + 1)}`;
}
// Số điện thoại: bỏ dấu cách, đổi +84 thành 0. Đủ và đúng thì trả về số, chưa đúng trả null.
export const chuanSdt = (s: string) => { let v = (s || '').replace(/\D/g, ''); if (v.startsWith('84') && v.length >= 11) v = '0' + v.slice(2); return v; };
export const sdtDung = (s: string) => /^0(3|5|7|8|9)\d{8}$|^02\d{9}$/.test(chuanSdt(s));
export const hienSdt = (s: string) => { const v = chuanSdt(s); return v.length <= 4 ? v : v.length <= 7 ? `${v.slice(0, 4)} ${v.slice(4)}` : `${v.slice(0, 4)} ${v.slice(4, 7)} ${v.slice(7)}`; };
export const khoangCach = (m: number | null | undefined) => (m == null ? '' : m >= 1000 ? `${(m / 1000).toLocaleString('vi-VN', { maximumFractionDigits: 1 })} km` : `${Math.round(m)} m`);
// Mệnh giá gợi ý khi khách trả tiền mặt: vừa đủ rồi tới các mức tròn khách hay đưa
export function goiYTien(tra: number): number[] {
  const ra = new Set<number>([tra]);
  for (const b of [50000, 100000, 200000, 500000]) ra.add(Math.ceil(tra / b) * b);
  return [...ra].filter((x) => x >= tra && x > 0).sort((a, b) => a - b).slice(0, 5);
}

// Tên màu rút từ chính tên sản phẩm trong danh mục (ĐN1 → Đen 1, XM151 → Xám 151); mã lạ thì giữ nguyên
export const TEN_MAU: Record<string, string> = {
  'ĐN': 'Đen', TR: 'Trắng', XM: 'Xám', XH: 'Xanh', 'ĐO': 'Đỏ', KM: 'Kem', XR: 'Rêu', NU: 'Nâu', HG: 'Hồng', VG: 'Vàng', CM: 'Cam', TM: 'Tím',
  NM: 'Nhiều màu', HV: 'Hoa văn', THV: 'Hoa văn', 'ĐXH': 'Đen xanh', 'ĐXM': 'Đen xám', TXH: 'Trắng xanh', THG: 'Trắng hồng', 'ĐĐO': 'Đen đỏ', XXH: 'Xám xanh',
  'DĐN': 'Da đen', DNU: 'Da nâu', DXH: 'Da xanh',
};
export const tenMau = (ma: string) => { const m = /^(\D+?)(\d*)$/.exec((ma || '').toUpperCase()); if (!m) return ma; const t = TEN_MAU[m[1]]; return t ? `${t}${m[2] ? ' ' + parseInt(m[2], 10) : ''}` : ma; };
// Tên để hiện trên thẻ gộp nhiều cỡ: bỏ đuôi "(04516)", bỏ "size M", bỏ mã hàng đầy đủ nằm trong tên rồi thêm tên màu
export function tenHien(ten: string, ma: string) {
  let t = (ten || '').replace(/\s*\([\d\s\-.]+\)\s*$/, '').replace(/\s+size\s+\S+\s*$/i, '');
  if (ma && t.includes(ma)) { const mau = tenMau(tachMa(ma).mau); t = t.replace(ma, mau !== tachMa(ma).mau ? mau : ''); }
  return t.replace(/\s+/g, ' ').trim() || ten || ma;
}
const THU_TU_CO = ['XS', 'S', 'M', 'L', 'XL', 'XXL', '3XL'];
export const xepMaTheoCo = (a: string, b: string) => {
  const x = THU_TU_CO.indexOf(tachMa(a).co.toUpperCase()); const y = THU_TU_CO.indexOf(tachMa(b).co.toUpperCase());
  return (x < 0 ? 99 : x) - (y < 0 ? 99 : y) || a.localeCompare(b);
};
// Hôm nay chỉ hiện giờ; ngày khác hiện ngày/tháng + giờ
export const lucGon = (s: string | Date) => { const d = new Date(s); return d.toDateString() === new Date().toDateString() ? gioPhut(d) : `${hai(d.getDate())}/${hai(d.getMonth() + 1)} ${gioPhut(d)}`; };
