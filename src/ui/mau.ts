// Bộ quy tắc thiết kế NS POS (theo tài liệu kiến trúc): nền sáng, một màu nhấn, không tím
import { Platform, TextStyle } from 'react-native';
export const mau = {
  nen: '#F5F5F7', the: '#FFFFFF', chu: '#1D1D1F', phu: '#6E6E73', mo: '#A1A1A6',
  ke: 'rgba(60,60,67,0.12)', keDam: 'rgba(60,60,67,0.22)',
  nhan: '#1E5F63', nhanNhat: 'rgba(30,95,99,0.10)', sang: '#3FB6A8',
  hong: '#D6006C', hongNhat: 'rgba(214,0,108,0.09)', vang: '#CBA45A', vangNhat: 'rgba(203,164,90,0.16)',
  tot: '#1F8A5B', totNhat: 'rgba(31,138,91,0.12)', canh: '#B7791F', canhNhat: 'rgba(183,121,31,0.13)',
  loi: '#C8322B', loiNhat: 'rgba(200,50,43,0.10)', xamNhat: 'rgba(110,110,115,0.12)', anhNen: '#F2F2F4',
};
export const do_ = { le: 20, khe: 12, dem: 16, boThe: 20, boTam: 28, boAnh: 14 };
const phong = Platform.select({ ios: undefined, android: undefined, default: '-apple-system, BlinkMacSystemFont, "SF Pro Text", "Be Vietnam Pro", "Segoe UI", Roboto, sans-serif' });
const coSo: TextStyle = { color: mau.chu, fontFamily: phong };
const soDeu: TextStyle = { fontVariant: ['tabular-nums'] };
export const chu = {
  tieuDeLon: { ...coSo, fontSize: 34, lineHeight: 41, fontWeight: '700', letterSpacing: 0.2 } as TextStyle,
  tieuDe: { ...coSo, fontSize: 22, lineHeight: 28, fontWeight: '700' } as TextStyle,
  tongTien: { ...coSo, ...soDeu, fontSize: 28, lineHeight: 34, fontWeight: '700' } as TextStyle,
  ten: { ...coSo, fontSize: 17, lineHeight: 22, fontWeight: '600' } as TextStyle,
  noiDung: { ...coSo, fontSize: 17, lineHeight: 22 } as TextStyle,
  phu: { ...coSo, fontSize: 15, lineHeight: 20, color: mau.phu } as TextStyle,
  chuThich: { ...coSo, fontSize: 13, lineHeight: 18, color: mau.phu } as TextStyle,
  so: soDeu,
};
export const bong = Platform.select({
  web: { boxShadow: '0 1px 2px rgba(0,0,0,0.04), 0 8px 24px rgba(0,0,0,0.06)' } as any,
  default: { shadowColor: '#000', shadowOpacity: 0.07, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 3 },
});
