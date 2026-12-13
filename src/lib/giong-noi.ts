// Hiểu câu nói bán hàng bằng luật (không tốn phí, chạy tại máy).
// Mã hàng luôn được khớp với danh mục thật: không có trong danh mục thì không tự bịa ra.
import { boDau, tachMa } from './dinh-dang';
import type { SanPham } from './kho';

export type LenhNoi =
  | { loai: 'THEM'; ungVien: SanPham[]; sl: number; moTa: string }
  | { loai: 'KHACH'; sdt: string }
  | { loai: 'THAN_THIET' }
  | { loai: 'XOA_CUOI' }
  | { loai: 'HINH_THUC'; hinhThuc: string }
  | { loai: 'KHONG_HIEU'; cau: string };

const SO: Record<string, string> = { khong: '0', mot: '1', mốt: '1', hai: '2', ba: '3', bon: '4', tu: '4', nam: '5', lam: '5', sau: '6', bay: '7', tam: '8', chin: '9', muoi: '10' };
// Bảng màu rút từ danh mục thật (xem TEN_MAU trong dinh-dang.ts). Màu ghép hai chữ phải xét trước màu đơn.
export const MA_MAU: [RegExp, string, string][] = [
  [/\bden xanh\b/, 'ĐXH', 'Đen xanh'], [/\bden xam\b/, 'ĐXM', 'Đen xám'], [/\bden do\b/, 'ĐĐO', 'Đen đỏ'], [/\btrang xanh\b/, 'TXH', 'Trắng xanh'],
  [/\btrang hong\b/, 'THG', 'Trắng hồng'], [/\bxam xanh\b/, 'XXH', 'Xám xanh'], [/\bda den\b/, 'DĐN', 'Da đen'], [/\bda nau\b/, 'DNU', 'Da nâu'], [/\bda xanh\b/, 'DXH', 'Da xanh'],
  [/\bnhieu mau\b/, 'NM', 'Nhiều màu'], [/\bhoa van\b/, 'HV', 'Hoa văn'],
  [/\b(xanh reu|reu)\b/, 'XR', 'Rêu'], [/\bden\b/, 'ĐN', 'Đen'], [/\btrang\b/, 'TR', 'Trắng'], [/\b(xam|ghi)\b/, 'XM', 'Xám'], [/\bvang\b/, 'VG', 'Vàng'],
  [/\bhong\b/, 'HG', 'Hồng'], [/\bdo\b/, 'ĐO', 'Đỏ'], [/\bnau\b/, 'NU', 'Nâu'], [/\bkem\b/, 'KM', 'Kem'], [/\bcam\b/, 'CM', 'Cam'], [/\btim\b/, 'TM', 'Tím'],
  [/\bxanh\b/, 'XH', 'Xanh'],
];
// Mã màu của sản phẩm có đúng tiền tố này không (ĐN khớp ĐN1, ĐN109; không khớp ĐNX…), và số đi ngay sau tiền tố
const khopMau = (mauSp: string, tienTo: string) => { const m = mauSp.toUpperCase(); return m.startsWith(tienTo) && /^(\d|\.|\(|$)/.test(m.slice(tienTo.length)); };
const soSauMau = (mauSp: string, tienTo: string) => { const x = /^(\d+)/.exec(mauSp.slice(tienTo.length)); return x ? String(parseInt(x[1], 10)) : ''; };

function doiSo(s: string): string {
  return s.split(/\s+/).map((w) => (SO[w] !== undefined ? SO[w] : w)).join(' ');
}

export function phanTich(cau: string, sp: SanPham[]): LenhNoi[] {
  const kq: LenhNoi[] = [];
  const dongMa = new Map<string, string>();    // dạng nén → mã dòng thật
  for (const x of sp) { const d = tachMa(x.m).dong; if (d) dongMa.set(boDau(d).replace(/[^a-z0-9]/g, ''), d); }
  const cacDong = [...dongMa.keys()].sort((a, b) => b.length - a.length);

  const doan = cau.split(/[;\n]|(?:\s+|^)(?:và thêm|thêm|tiếp theo|tiếp|rồi)\s+/i).map((x) => x.trim()).filter(Boolean);
  for (const goc of doan) {
    let s = ' ' + doiSo(boDau(goc).replace(/[,.:!?]/g, ' ').replace(/\s+/g, ' ').trim()) + ' ';
    let hieu = false;

    // lệnh
    if (/ (bo|xoa|huy) .*(vua|cuoi|roi|do)/.test(s)) { kq.push({ loai: 'XOA_CUOI' }); continue; }
    if (/ chuyen khoan /.test(s)) { kq.push({ loai: 'HINH_THUC', hinhThuc: 'CHUYEN_KHOAN' }); hieu = true; }
    else if (/ tien mat /.test(s)) { kq.push({ loai: 'HINH_THUC', hinhThuc: 'TIEN_MAT' }); hieu = true; }
    else if (/ (quet the|tra the|ca the|bang the) /.test(s)) { kq.push({ loai: 'HINH_THUC', hinhThuc: 'THE' }); hieu = true; }
    if (/ khach (quen|than thiet) /.test(s)) { kq.push({ loai: 'THAN_THIET' }); hieu = true; }

    // số điện thoại: sau chữ "điện thoại" hoặc một dãy 10 chữ số bắt đầu bằng 0
    const dt = /(dien thoai|sdt|so khach)[a-z ]*?((?:\d ?){9,11})/.exec(s) || /(^| )(0(?: ?\d){9})( |$)/.exec(s);
    if (dt) {
      const sdt = dt[2].replace(/\D/g, '');
      if (sdt.length >= 9 && sdt.length <= 11) { kq.push({ loai: 'KHACH', sdt: sdt.length === 9 ? '0' + sdt : sdt }); s = s.replace(dt[0], ' '); hieu = true; }
    }

    // sản phẩm: tìm mã dòng dài nhất có trong câu
    const nen = s.replace(/[^a-z0-9]/g, '');
    const dNen = cacDong.find((d) => nen.includes(d));
    if (dNen) {
      const dong = dongMa.get(dNen) as string;
      // bỏ đoạn mã dòng khỏi câu (kể cả khi bị tách rời bởi dấu cách) rồi mới đọc số lượng, màu, cỡ
      let con = s;
      const mauDong = new RegExp(dNen.split('').join('\\s*'));
      con = con.replace(mauDong, ' ');
      let sl = 1;
      const mSl = / so luong (\d+)/.exec(con) || / (\d+) (cai|chiec|non|mu) /.exec(con) || / lay (\d+) /.exec(con);
      if (mSl) { sl = Math.max(1, Math.min(99, parseInt(mSl[1], 10))); con = con.replace(mSl[0], ' '); }
      let co = '';
      const mCo = / (size|co|sai) (xxl|xl|xs|s|m|l) /.exec(con);
      if (mCo) { co = mCo[2].toUpperCase(); con = con.replace(mCo[0], ' '); }
      let maMau = ''; let soMau = ''; let tenMau = '';
      for (const [rx, ma, ten] of MA_MAU) {
        const m = rx.exec(con);
        if (m) { maMau = ma; tenMau = ten; const sau = /^\s*(\d{1,3})\b/.exec(con.slice(m.index + m[0].length)); if (sau) soMau = String(parseInt(sau[1], 10)); break; }
      }
      const cungDong = sp.filter((x) => tachMa(x.m).dong === dong);
      let uv = cungDong;
      if (maMau) uv = uv.filter((x) => khopMau(tachMa(x.m).mau, maMau));
      if (maMau && soMau) uv = uv.filter((x) => soSauMau(tachMa(x.m).mau, maMau) === soMau);
      if (!maMau) {
        // mã kiểu NS008F-002-36: phần màu là một con số, người bán đọc thẳng số đó
        for (const so of con.match(/\b\d{1,3}\b/g) || []) {
          const hop = uv.filter((x) => /^\d+$/.test(tachMa(x.m).mau) && parseInt(tachMa(x.m).mau, 10) === parseInt(so, 10));
          if (hop.length) { uv = hop; soMau = String(parseInt(so, 10)); tenMau = 'số'; break; }
        }
      }
      if (co) uv = uv.filter((x) => tachMa(x.m).co.toUpperCase() === co);
      uv = [...uv].sort((a, b) => (b.k > 0 ? 1 : 0) - (a.k > 0 ? 1 : 0) || a.m.localeCompare(b.m));
      const moTa = [dong, tenMau && `${tenMau}${soMau ? ' ' + soMau : ''}`, co && `cỡ ${co}`].filter(Boolean).join(' · ');
      if (uv.length === 0) kq.push({ loai: 'THEM', ungVien: cungDong.slice(0, 12), sl, moTa: `${moTa} (không khớp màu/cỡ)` });
      else kq.push({ loai: 'THEM', ungVien: uv.slice(0, 12), sl, moTa });
      hieu = true;
    }
    if (!hieu) kq.push({ loai: 'KHONG_HIEU', cau: goc });
  }
  return kq;
}

// Tách câu đang nói thành từng mẩu để tô màu ngay khi nghe: mã hàng, màu, số, số điện thoại
export type LoaiMau = 'MA' | 'MAU' | 'SO' | 'SDT' | 'THUONG';
const TU_MAU = new Set(['den', 'trang', 'xam', 'ghi', 'vang', 'hong', 'do', 'nau', 'kem', 'cam', 'tim', 'xanh', 'reu', 'da', 'hoa', 'van', 'nhieu', 'mau']);
export function toMauCau(cau: string): { chu: string; loai: LoaiMau }[] {
  const ra: { chu: string; loai: LoaiMau }[] = [];
  const tu = (cau || '').split(/\s+/).filter(Boolean);
  for (let i = 0; i < tu.length; i++) {
    const t = tu[i]; const k = boDau(t).replace(/[^a-z0-9]/g, '');
    // gom các cụm số liền nhau thành số điện thoại (0903 123 456)
    if (/^\d+$/.test(k)) {
      let j = i; let gop = '';
      while (j < tu.length && /^\d+$/.test(boDau(tu[j]).replace(/[^0-9]/g, '')) && /^[\d.,-]+$/.test(tu[j])) { gop += boDau(tu[j]).replace(/[^0-9]/g, ''); j++; }
      if (gop.length >= 9) { ra.push({ chu: tu.slice(i, j).join(' '), loai: 'SDT' }); i = j - 1; continue; }
      ra.push({ chu: t, loai: 'SO' }); continue;
    }
    if (/[a-z]/.test(k) && /\d/.test(k) && k.length >= 4) { ra.push({ chu: t, loai: 'MA' }); continue; }
    if (TU_MAU.has(k)) { const sau = tu[i + 1] && /^\d+$/.test(tu[i + 1]) ? ` ${tu[++i]}` : ''; ra.push({ chu: t + sau, loai: 'MAU' }); continue; }
    if (/^(xs|s|m|l|xl|xxl)$/.test(k) && i > 0 && /^(co|size|sai)$/.test(boDau(tu[i - 1]))) { ra.push({ chu: t, loai: 'SO' }); continue; }
    ra.push({ chu: t, loai: 'THUONG' });
  }
  return ra;
}
