import { phanTich } from '../src/lib/giong-noi';
import { tachMa, tenHien, tenMau } from '../src/lib/dinh-dang';
import type { SanPham } from '../src/lib/kho';
const mk = (m: string, k = 1): SanPham => ({ b: 'B' + m, m, t: m, h: null, g: 850000, gs: null, n: 'NV', n3: null, k });
const dm = ['MC037A-ĐN1-M', 'MC037A-ĐN1-L', 'MC037A-TR1-M', 'MC037A-NU2-M', 'NS008ATG-ĐN052-L', 'NS008ATG-TR052-L', 'NS008SMP-XH566-M', 'MC031-TR1',
  // các dạng mã thật khác trong danh mục
  'NS008BTG-XM151-L', 'NS008BTG-XM151-XL', 'NS008BTG-XM198-XXL', 'XH001-118-ĐO1.NU1', 'XH001-118-ĐO2.ĐN1', 'XH001-97-TM1',
  'NS008F-002-36', 'NS008F-002-41', 'MC001A-ĐXH1', 'MC001A-ĐN1', 'MC043-XRCM1-M'].map((m) => mk(m));
const ca: [string, (k: ReturnType<typeof phanTich>) => boolean][] = [
  ['Mã MC037A, đen 1, số lượng 1', (k) => k.length === 1 && k[0].loai === 'THEM' && k[0].sl === 1 && k[0].ungVien.length === 2 && k[0].ungVien.every((x) => x.m.startsWith('MC037A-ĐN1'))],
  ['mc 037 a đen một size m số lượng hai', (k) => k[0].loai === 'THEM' && k[0].sl === 2 && k[0].ungVien.length === 1 && k[0].ungVien[0].m === 'MC037A-ĐN1-M'],
  ['Số điện thoại khách hàng là 0901 234 567', (k) => k.length === 1 && k[0].loai === 'KHACH' && k[0].sdt === '0901234567'],
  ['số điện thoại không chín không một hai ba bốn năm sáu bảy', (k) => k[0].loai === 'KHACH' && k[0].sdt === '0901234567'],
  ['Thêm hai cái NS008ATG trắng', (k) => k[0].loai === 'THEM' && k[0].sl === 2 && k[0].ungVien.length === 1 && k[0].ungVien[0].m === 'NS008ATG-TR052-L'],
  ['mc037a nâu 2; mc031 trắng 1 số lượng 3', (k) => k.length === 2 && k[0].loai === 'THEM' && k[0].ungVien[0].m === 'MC037A-NU2-M' && k[1].loai === 'THEM' && k[1].sl === 3 && k[1].ungVien[0].m === 'MC031-TR1'],
  ['bỏ cái vừa rồi', (k) => k[0].loai === 'XOA_CUOI'],
  ['khách chuyển khoản', (k) => k[0].loai === 'HINH_THUC' && k[0].hinhThuc === 'CHUYEN_KHOAN'],
  ['khách quen', (k) => k[0].loai === 'THAN_THIET'],
  ['MC999 đen 1', (k) => k[0].loai === 'KHONG_HIEU'],
  ['mc037a hồng 1', (k) => k[0].loai === 'THEM' && k[0].moTa.includes('không khớp') && k[0].ungVien.length === 4],
  ['NS008BTG xám 151 cỡ XL', (k) => k[0].loai === 'THEM' && k[0].ungVien.length === 1 && k[0].ungVien[0].m === 'NS008BTG-XM151-XL'],
  ['ns008btg xám 198', (k) => k[0].loai === 'THEM' && k[0].ungVien.length === 1 && k[0].ungVien[0].m === 'NS008BTG-XM198-XXL'],
  ['xh001 118 đỏ 2', (k) => k[0].loai === 'THEM' && k[0].ungVien.length === 1 && k[0].ungVien[0].m === 'XH001-118-ĐO2.ĐN1'],
  ['xh001 97 tím', (k) => k[0].loai === 'THEM' && k[0].ungVien.length === 1 && k[0].ungVien[0].m === 'XH001-97-TM1'],
  ['NS008F 002 36', (k) => k[0].loai === 'THEM' && k[0].ungVien.length === 1 && k[0].ungVien[0].m === 'NS008F-002-36'],
  ['mc001a đen xanh 1', (k) => k[0].loai === 'THEM' && k[0].ungVien.length === 1 && k[0].ungVien[0].m === 'MC001A-ĐXH1'],
  ['mc001a đen 1', (k) => k[0].loai === 'THEM' && k[0].ungVien.length === 1 && k[0].ungVien[0].m === 'MC001A-ĐN1'],
];
// tách mã + tên hiển thị
const tm: [string, string, string, string, string][] = [   // mã, dòng, màu, cỡ, mẫu gộp
  ['NS008BTG-XM151-L', 'NS008BTG', 'XM151', 'L', 'NS008BTG-XM151'], ['MC001H-ĐN1', 'MC001H', 'ĐN1', '', 'MC001H-ĐN1'],
  ['XH001-118-ĐO1.NU1', 'XH001-118', 'ĐO1.NU1', '', 'XH001-118-ĐO1.NU1'], ['NS008F-002-36', 'NS008F-002', '36', '', 'NS008F-002-36'],
  ['MC043-XRCM1-M', 'MC043', 'XRCM1', 'M', 'MC043-XRCM1'], ['KINH150', 'KINH150', '', '', 'KINH150'], ['TUIHONG-S', 'TUIHONG', 'S', '', 'TUIHONG-S'],
  ['NS008APE-TR129-XS', 'NS008APE', 'TR129', 'XS', 'NS008APE-TR129'],
];
let saiMa = 0;
for (const [ma, dong, mau, co, gop] of tm) { const t = tachMa(ma); if (t.dong !== dong || t.mau !== mau || t.co !== co || t.mauSP !== gop) { saiMa++; console.log('SAI tách mã', ma, t); } }
const th: [string, string, string][] = [
  ['Mũ bảo hiểm trơn NS008BTG-XM151-L (12001)', 'NS008BTG-XM151-L', 'Mũ bảo hiểm trơn Xám 151'],
  ['Nón kết MC043 Rêu cam size M', 'MC043-XRCM1-M', 'Nón kết MC043 Rêu cam'], ['Nón da  MC003D Đen Size L', 'MC003D-ĐN1-L', 'Nón da MC003D Đen'],
  ['Mũ bảo hiểm hoa văn NS008FA-002-37 (002-37)', 'NS008FA-002-37', 'Mũ bảo hiểm hoa văn'], ['Kính 150', 'KINH150', 'Kính 150'],
];
for (const [ten, ma, mong] of th) if (tenHien(ten, ma) !== mong) { saiMa++; console.log('SAI tên hiển thị', ten, '→', tenHien(ten, ma), '≠', mong); }
for (const [ma, mong] of [['ĐN1', 'Đen 1'], ['XM151', 'Xám 151'], ['VG1', 'Vàng 1'], ['ĐXH1', 'Đen xanh 1'], ['KM604', 'Kem 604'], ['36', '36'], ['XL544', 'XL544'], ['NM', 'Nhiều màu']]) if (tenMau(ma) !== mong) { saiMa++; console.log('SAI tên màu', ma, tenMau(ma)); }
console.log(saiMa ? 'TÁCH MÃ: CÓ LỖI' : 'TÁCH MÃ + TÊN HIỂN THỊ: TẤT CẢ ĐẠT');
let sai = 0;
for (const [cau, kt] of ca) { const k = phanTich(cau, dm); const ok = kt(k); if (!ok) { sai++; console.log('SAI', cau, JSON.stringify(k.map((x) => x.loai === 'THEM' ? { ...x, ungVien: x.ungVien.map((u) => u.m) } : x))); } else console.log('ĐẠT', cau); }
if (sai || saiMa) process.exit(1); console.log('HIỂU CÂU NÓI: TẤT CẢ ĐẠT');
