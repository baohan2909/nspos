// Bộ quy tắc thiết kế NS POS — kính lỏng kiểu iOS 27 (bản thiết kế: Claude Design "NS POS — giao diện iOS 27")
// Nền sương xanh ngọc, một màu nhấn xanh ngọc đậm, hồng cánh sen cho khuyến mãi, vàng cho duyệt. Không tím.
import { Platform, TextStyle } from 'react-native';
export const mau = {
  nen: '#EEF2F1', nenTam: '#F4F6F5', the: '#FFFFFF', chu: '#0E1A1B', phu: '#5B6B6C', mo: '#8A9697',
  ke: 'rgba(14,26,27,0.07)', keDam: 'rgba(14,26,27,0.14)',
  nhan: '#1E5F63', nhanNhat: '#E6F4F2', sang: '#3FB6A8', nhanChon: 'rgba(63,182,168,0.16)',
  hong: '#B3005A', hongDam: '#D6006C', hongNhat: '#FBE3EE', vang: '#CBA45A', vangDam: '#8A6A22', vangNhat: '#F8F0DE',
  tot: '#1F8A5B', totNhat: 'rgba(31,138,91,0.12)', canh: '#9A6414', canhNhat: 'rgba(183,121,31,0.13)',
  loi: '#C8322B', loiNhat: 'rgba(200,50,43,0.10)', xamNhat: '#EEF1F1', anhNen: '#F1F3F3', toi: '#0E1A1B',
};
// Dải chuyển sắc của nút chính: xanh ngọc đậm → xanh ngọc sáng, kèm quầng sáng đều (không đổ bóng tối xuống)
export const DAI_NHAN = ['#1E5F63', '#3FB6A8'] as const;
export const DAI_HONG = ['#B3005A', '#D6006C', '#E2407F'] as const;
// Mọi nút đều là dải chuyển sắc + quầng sáng tròn lan đều (anh chốt 13/12/2026). Nút phụ: dải xanh ngọc nhạt.
export const DAI_NHAT = ['#F4FBF9', '#D6EEE9'] as const;
export const DAI_DO = ['#C8322B', '#E0594F'] as const;
export const DAI_TOI = ['#34413F', '#151C1D'] as const;
export const DAI_TRANG = ['#FFFFFF', '#E3E8E7'] as const;
export const do_ = { le: 20, khe: 12, dem: 16, boThe: 24, boTam: 28, boAnh: 16 };
const phong = Platform.select({ ios: undefined, android: undefined, default: '-apple-system, BlinkMacSystemFont, "SF Pro Text", "Be Vietnam Pro", "Segoe UI", Roboto, sans-serif' });
const coSo: TextStyle = { color: mau.chu, fontFamily: phong };
const soDeu: TextStyle = { fontVariant: ['tabular-nums'] };
export const chu = {
  tieuDeLon: { ...coSo, fontSize: 34, lineHeight: 40, fontWeight: '800', letterSpacing: -0.8 } as TextStyle,
  tieuDe: { ...coSo, fontSize: 24, lineHeight: 30, fontWeight: '800', letterSpacing: -0.4 } as TextStyle,
  tongTien: { ...coSo, ...soDeu, fontSize: 28, lineHeight: 34, fontWeight: '800', letterSpacing: -0.5 } as TextStyle,
  ten: { ...coSo, fontSize: 17, lineHeight: 22, fontWeight: '600' } as TextStyle,
  noiDung: { ...coSo, fontSize: 17, lineHeight: 22 } as TextStyle,
  phu: { ...coSo, fontSize: 15, lineHeight: 20, color: mau.phu } as TextStyle,
  chuThich: { ...coSo, fontSize: 13, lineHeight: 18, color: mau.phu } as TextStyle,
  so: soDeu,
};
export const bong = Platform.select({
  web: { boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.9), 0 6px 20px rgba(16,40,42,0.06)' } as any,
  default: { shadowColor: '#10282A', shadowOpacity: 0.07, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 2 },
});
// Quầng sáng tròn quanh nút: lan đều, offset 0 — không đổ bóng tối xuống (theo quy tắc nút của anh)
const taoQuang = (mauQuang: string, doDam: number, web: string) => Platform.select({
  web: { boxShadow: `${web}, inset 0 1px 0 rgba(255,255,255,0.35)` } as any,
  default: { shadowColor: mauQuang, shadowOpacity: doDam, shadowRadius: 10, shadowOffset: { width: 0, height: 0 }, elevation: 4 },
});
export const quang = taoQuang('#3FB6A8', 0.35, '0 0 10px rgba(63,182,168,0.28)');
export const quangNhat = taoQuang('#3FB6A8', 0.25, '0 0 10px rgba(63,182,168,0.22)');
export const quangDo = taoQuang('#C8322B', 0.3, '0 0 10px rgba(200,50,43,0.28)');
export const quangToi = taoQuang('#FFFFFF', 0.15, '0 0 10px rgba(255,255,255,0.14)');
