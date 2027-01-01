// Kiểm bộ hiểu câu nói trên danh mục thật (tệp riêng, không nằm trong kho mã): npx tsx scripts/kiem-noi-that.ts <tệp ma.json>
import { readFileSync } from 'fs';
import { phanTich } from '../src/lib/giong-noi';
import { boDau, tachMa } from '../src/lib/dinh-dang';
import type { SanPham } from '../src/lib/kho';
const dm: SanPham[] = (JSON.parse(readFileSync(process.argv[2], 'utf8')) as string[][]).filter((x) => x[1] !== 'PK').map((x) => ({ b: 'B' + x[0], m: x[0], t: x[0], h: null, g: 1, gs: null, n: x[1], n3: null, k: 1 } as SanPham));
const SO = ['không', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám', 'chín'];
const CHU: Record<string, string> = { A: 'a', B: 'bê', C: 'xê', D: 'đê', 'Đ': 'đê', E: 'e', F: 'ép', G: 'gờ', H: 'hát', I: 'i', K: 'ca', L: 'lờ', M: 'em', N: 'en', O: 'o', P: 'pê', R: 'rờ', S: 'ét', T: 'tê', X: 'ích', Y: 'y', U: 'u' };
const TEN: Record<string, string> = { 'ĐN': 'đen', TR: 'trắng', XH: 'xanh', XM: 'xám', 'ĐO': 'đỏ', XR: 'rêu', NU: 'nâu', HG: 'hồng', KM: 'kem', VG: 'vàng', TM: 'tím', CM: 'cam', HV: 'hoa văn', NM: 'nhiều màu', 'ĐXH': 'đen xanh', 'ĐXM': 'đen xám', 'ĐXR': 'đen rêu', 'ĐĐO': 'đen đỏ', TXH: 'trắng xanh' };
const noiMau = (m: string) => (m.match(/[^\d.\s]+\d*|\d+/g) || []).map((p) => { const c = p.replace(/\d+$/, ''); const s = p.slice(c.length); return `${TEN[c] || c} ${s ? parseInt(s, 10) : ''}`.trim(); }).join(' ');
const tu = (d: string) => d.match(/[A-ZĐ]+|\d+/gi) || [];
const kieu: [string, (d: string) => string][] = [
  ['viết liền', (d) => d.replace(/-/g, ' ')], ['cách rời', (d) => tu(d).join(' ').toLowerCase()], ['đọc số', (d) => tu(d).map((p) => (/\d/.test(p) ? [...p].map((c) => SO[+c]).join(' ') : p)).join(' ')],
  ['đọc chữ cái', (d) => tu(d).map((p) => (/\d/.test(p) ? p : [...p.toUpperCase()].map((c) => CHU[c] || c).join(' '))).join(' ')], ['bỏ số 0', (d) => tu(d).map((p) => (/\d/.test(p) ? String(+p) : p)).join(' ')],
];
const ten = ['Nam', 'Ba', 'Nguyễn Văn Năm', 'Bảy', 'Hoàng', 'Lan', 'Hồng', 'Thanh', 'Tư', 'Anh Thư']; let sai = 0; let nham = 0; const vd: string[] = [];
for (const [nhan, f] of kieu) {
  let dung = 0, nhieu = 0, lech = 0, khach = 0, n = 0;
  dm.forEach((s, i) => {
    const m = tachMa(s.m); const sdt = '09' + String(10000000 + ((i * 7919) % 89999999)); const gioi = i % 2 ? 'chị' : 'anh'; const tk = ten[i % 10]; const sl = 1 + (i % 3);
    const docSdt = i % 3 ? [...sdt].map((c) => SO[+c]).join(' ') : `${sdt.slice(0, 4)} ${sdt.slice(4, 7)} ${sdt.slice(7)}`;
    const cau = `tạo đơn ${f(m.dong)} ${noiMau(m.mau)}${m.co ? ` cỡ ${m.co}` : ''} số lượng ${i % 2 ? SO[sl] : sl} ${gioi} ${tk} ${docSdt} ${i % 2 ? 'chuyển khoản' : 'tiền mặt'}`;
    const k = phanTich(cau, dm); n++; const th = k.filter((x) => x.loai === 'THEM') as any[]; const kh = k.filter((x) => x.loai === 'KHACH') as any[];
    const coMa = th.length === 1 && th[0].khop && th[0].sl === sl && th[0].ungVien.some((u: SanPham) => u.m === s.m);
    if (th.some((x) => x.khop && x.ungVien.length === 1 && x.ungVien[0].m !== s.m)) { nham++; vd.unshift(`[THÊM NHẦM ${nhan}] ${s.m} ← "${cau}" → ${th.map((x) => x.ungVien[0].m)}`); }
    if (coMa && th[0].ungVien.length === 1) dung++; else if (coMa) nhieu++; else { lech++; if (vd.length < 25) vd.push(`[${nhan}] ${s.m} ← "${cau}" → ${JSON.stringify(k.map((x: any) => (x.loai === 'THEM' ? `${x.moTa}×${x.sl}:${x.ungVien.slice(0, 4).map((u: SanPham) => u.m)}` : x)))}`); }
    if (kh.some((x) => x.sdt === sdt) && kh.some((x) => x.danhXung === (gioi === 'anh' ? 'ANH' : 'CHI') && boDau(x.ten || '') === boDau(tk)) && k.some((x) => x.loai === 'HINH_THUC')) khach++; else if (vd.length < 25) vd.push(`[khách] "${cau}" → ${JSON.stringify(kh)}`);
  });
  sai += lech + (n - khach); console.log(`${nhan}: ${n} mã · ra đúng một mã ${dung} · đúng nhưng còn phải chọn ${nhieu} · lệch ${lech} · khách đúng ${khach}`);
}
// hai mã một câu, không có chữ "thêm"
let d2 = 0; const N = 2000; for (let i = 0; i < N; i++) { const a = dm[(i * 37) % dm.length]; const b = dm[(i * 101 + 13) % dm.length]; const s = (x: SanPham) => { const m = tachMa(x.m); return `${kieu[i % 3][1](m.dong)} ${noiMau(m.mau)}${m.co ? ` cỡ ${m.co}` : ''}`; };
  const k = phanTich(`${s(a)} ${s(b)} hai cái`, dm).filter((x) => x.loai === 'THEM') as any[]; if (k.length === 2 && k[0].ungVien.some((u: SanPham) => u.m === a.m) && k[1].ungVien.some((u: SanPham) => u.m === b.m) && k[0].sl === 1 && k[1].sl === 2) d2++; else if (vd.length < 32) vd.push(`[hai mã] ${a.m} + ${b.m} ← "${s(a)} ${s(b)} hai cái" → ${k.map((x) => `${x.moTa}×${x.sl}`)}`); }
console.log(`hai mã một câu: ${d2}/${N} · THÊM NHẦM MÃ: ${nham}`); vd.forEach((x) => console.log(x.slice(0, 420))); process.exit(sai || d2 < N ? 1 : 0);
