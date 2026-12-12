// So bộ máy khuyến mãi mới với hàm gốc của app chấm công trên giỏ ngẫu nhiên + các ví dụ trong tài liệu
import fs from 'node:fs';
import vm from 'node:vm';
import { tinhKhuyenMai, CAU_HINH_MAC_DINH } from '../src/lib/khuyen-mai';

const BAC = [550, 650, 700, 750, 850, 950, 1000, 1250, 1500, 2000, 2500, 3000, 3500, 7000].map((x) => x * 1000);
let lech = 0;
if (process.argv[2]) {
  // có đường dẫn tệp gốc của app chấm công (js/admin/02-khuyenmai-checklist-suco.js): so trên giỏ ngẫu nhiên
  const goc = fs.readFileSync(process.argv[2], 'utf8');
  const dau = goc.indexOf('function _ctTinhToan');
  const cuoi = goc.indexOf('function ctRecalc');
  const ctx: any = {};
  vm.createContext(ctx);
  vm.runInContext(goc.slice(dau, cuoi) + '\nthis._ctTinhToan = _ctTinhToan;', ctx);

  let seed = 20261212;
  const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
  let soGio = 0;
  for (let lan = 0; lan < 3000; lan++) {
    const n = 2 + Math.floor(rnd() * 8);            // 2..9 sản phẩm
    const gia = Array.from({ length: n }, () => BAC[Math.floor(rnd() * BAC.length)]);
    const g = ctx._ctTinhToan(gia);
    const m = tinhKhuyenMai(gia.map((x, i) => ({ khoa: String(i), gia: x })), CAU_HINH_MAC_DINH, false);
    soGio++;
    const traGoc = Math.round(g.best.paid ?? g.total - g.best.saving);
    if (traGoc !== m.tongTra || (g.best.key || 'A') !== m.phuongAn) {
      lech++;
      if (lech <= 5) console.log('LỆCH', gia.join(','), '| gốc', traGoc, g.best.key, '| mới', m.tongTra, m.phuongAn);
    }
  }
  console.log(`So với app chấm công: ${soGio} giỏ ngẫu nhiên, lệch ${lech}`);
} else console.log('Bỏ qua phần so với app chấm công (không truyền đường dẫn tệp gốc)');

const vd: [string, number[], boolean, number, string][] = [
  ['1 sản phẩm, khách thường', [850], false, 850, 'KHONG'],
  ['1 sản phẩm, khách thân thiết', [850], true, 765, 'THAN_THIET'],
  ['850 + 1.000', [850, 1000], false, 1480, 'A'],
  ['850 × 3', [850, 850, 850], false, 1700, 'B'],
  ['1.000 × 4', [1000, 1000, 1000, 1000], false, 2800, 'B'],
  ['1.000 + 1.000 + 1.500', [1000, 1000, 1500], false, 2500, 'B'],
  ['650 + 3.000 + 2.500', [650, 3000, 2500], false, 4325, 'B'],
  ['850 × 6', [850, 850, 850, 850, 850, 850], false, 3400, 'B'],
  ['đổi hàng: 1.000 + 850 × 3', [1000, 850, 850, 850], false, 2500, 'B'],
  ['đổi hàng: 650 + 850 × 3', [650, 850, 850, 850], false, 2220, 'B'],
];
let sai = 0;
for (const [ten, gia, tt, mong, pa] of vd) {
  const m = tinhKhuyenMai(gia.map((x, i) => ({ khoa: String(i), gia: x * 1000 })), CAU_HINH_MAC_DINH, tt);
  const ok = m.tongTra === mong * 1000 && m.phuongAn === pa;
  if (!ok) sai++;
  console.log((ok ? 'ĐẠT ' : 'SAI ') + ten.padEnd(30), 'trả', (m.tongTra / 1000).toLocaleString('vi-VN'), m.phuongAn, '·', m.ten, m.goiY ? '· gợi ý: ' + m.goiY : '');
}
// hàng sale và phụ kiện đứng ngoài chương trình
const k = tinhKhuyenMai([
  { khoa: 'a', gia: 850000 }, { khoa: 'b', gia: 850000 }, { khoa: 's', gia: 400000, laSale: true }, { khoa: 'p', gia: 5000, nganh: 'PK' },
], CAU_HINH_MAC_DINH, false);
const okNgoai = k.tongTra === 1360000 + 400000 + 5000;
console.log((okNgoai ? 'ĐẠT ' : 'SAI ') + 'hàng sale + phụ kiện đứng ngoài', k.tongTra);
// giỏ 16 sản phẩm (đi đường tham lam) không được tệ hơn giảm 20%
const to = tinhKhuyenMai(Array.from({ length: 16 }, (_, i) => ({ khoa: String(i), gia: BAC[i % BAC.length] })), CAU_HINH_MAC_DINH, false);
const okTo = to.tongTra <= (to.traA as number);
console.log((okTo ? 'ĐẠT ' : 'SAI ') + 'giỏ 16 sản phẩm', to.tongTra, '≤', to.traA);
if (lech || sai || !okNgoai || !okTo) { console.log('CÓ LỖI'); process.exit(1); }
console.log('BỘ MÁY KHUYẾN MÃI: TẤT CẢ ĐẠT');
