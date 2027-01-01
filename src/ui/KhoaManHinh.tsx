// Màn khóa theo vị trí: chỉ bán được trong bán kính cửa hàng. Ra đa vẽ cửa hàng ở tâm, chấm là máy đang cầm.
import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Linking, Platform, View, useWindowDimensions } from 'react-native';
import Svg, { Circle, Defs, Line, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { bao, TrangThaiVT, usePhien, useViTri } from '@/lib/kho';
import { khoangCach } from '@/lib/dinh-dang';
import { Text } from './Chu';
import { Bieu } from './Bieu';
import { DaiNhan, Nut } from './co-ban';
import { chu, quang } from './mau';

const TEAL = '#3FB6A8'; const VANG = '#E3BE74'; const DO = '#FF7A72';
export function RaDa({ co, tt, tiLe }: { co: number; tt: TrangThaiVT; tiLe: number }) {
  const quay = useRef(new Animated.Value(0)).current; const dap = useRef(new Animated.Value(0)).current; const web = Platform.OS === 'web';
  useEffect(() => {
    const a = Animated.loop(Animated.timing(quay, { toValue: 1, duration: 3200, easing: Easing.linear, useNativeDriver: !web }));
    const b = Animated.loop(Animated.timing(dap, { toValue: 1, duration: 1800, easing: Easing.out(Easing.quad), useNativeDriver: !web }));
    a.start(); b.start(); return () => { a.stop(); b.stop(); };
  }, [quay, dap, web]);
  const r = co / 2; const vung = r * 0.46; const goc = -Math.PI * 0.27;   // bán kính cho phép và hướng đặt chấm
  const xa = tt === 'DANG_DO' || tt === 'YEU' ? vung * 0.7 : Math.min(r * 0.9, vung * Math.max(tiLe, 1.35));
  const x = r + Math.cos(goc) * xa; const y = r + Math.sin(goc) * xa;
  const sac = tt === 'NGOAI_VUNG' ? VANG : tt === 'GIA_LAP' ? DO : TEAL;
  const hienCham = ['NGOAI_VUNG', 'GIA_LAP', 'YEU'].includes(tt);
  const quet = `M${r} ${r} L${r} ${r * 0.08} A${r * 0.92} ${r * 0.92} 0 0 1 ${r + r * 0.92 * Math.sin(Math.PI / 3)} ${r - r * 0.92 * Math.cos(Math.PI / 3)} Z`;
  return (
    <View style={{ width: co, height: co }}>
      <Svg width={co} height={co} style={{ position: 'absolute' }}>
        <Defs><RadialGradient id="tam" cx="50%" cy="50%" r="50%"><Stop offset="0" stopColor={TEAL} stopOpacity={0.34} /><Stop offset="1" stopColor={TEAL} stopOpacity={0} /></RadialGradient></Defs>
        <Circle cx={r} cy={r} r={r} fill="url(#tam)" />
        {[0.24, 0.7, 0.92].map((k) => <Circle key={k} cx={r} cy={r} r={r * k} stroke="rgba(120,214,202,0.20)" strokeWidth={1} fill="none" />)}
        <Circle cx={r} cy={r} r={vung} stroke={TEAL} strokeWidth={2} fill="rgba(63,182,168,0.10)" />
        <Line x1={r} y1={r * 0.08} x2={r} y2={r * 1.92} stroke="rgba(120,214,202,0.12)" /><Line x1={r * 0.08} y1={r} x2={r * 1.92} y2={r} stroke="rgba(120,214,202,0.12)" />
        {hienCham ? <Line x1={r} y1={r} x2={x} y2={y} stroke={sac} strokeWidth={1.5} strokeDasharray="4 6" /> : null}
      </Svg>
      <Animated.View style={{ position: 'absolute', width: co, height: co, transform: [{ rotate: quay.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }] }}>
        <Svg width={co} height={co}><Defs><LinearGradient id="quet" x1="0" y1="0" x2="1" y2="0.4"><Stop offset="0" stopColor={TEAL} stopOpacity={0} /><Stop offset="1" stopColor={TEAL} stopOpacity={0.42} /></LinearGradient></Defs><Path d={quet} fill="url(#quet)" /></Svg>
      </Animated.View>
      <View style={[{ position: 'absolute', left: r - 27, top: r - 27, borderRadius: 27 }, quang]}>
        <DaiNhan style={{ width: 54, height: 54, borderRadius: 27, alignItems: 'center', justifyContent: 'center' }}><Bieu ten="cuahang" co={26} sac="#FFF" day={2} /></DaiNhan>
      </View>
      {hienCham ? (
        <View style={{ position: 'absolute', left: x - 9, top: y - 9, width: 18, height: 18 }}>
          <Animated.View style={{ position: 'absolute', width: 18, height: 18, borderRadius: 9, backgroundColor: sac, opacity: dap.interpolate({ inputRange: [0, 1], outputRange: [0.55, 0] }), transform: [{ scale: dap.interpolate({ inputRange: [0, 1], outputRange: [1, 3.2] }) }] }} />
          <View style={{ width: 18, height: 18, borderRadius: 9, backgroundColor: sac, borderWidth: 3, borderColor: '#0A1415' }} />
        </View>
      ) : null}
    </View>
  );
}

const laIos = Platform.OS === 'ios' || (Platform.OS === 'web' && typeof navigator !== 'undefined' && /iPhone|iPad/.test(navigator.userAgent));
function noiDung(tt: TrangThaiVT, tenCh: string, bk: number, saiSo: number | null): { t: string; m: string } {
  switch (tt) {
    case 'NGOAI_VUNG': return { t: 'Ngoài khu vực cửa hàng', m: `App chỉ hoạt động trong bán kính ${khoangCach(bk)} quanh ${tenCh}. Giỏ hàng vẫn được giữ, về cửa hàng là mở lại ngay.` };
    case 'YEU': return { t: 'Tín hiệu vị trí yếu', m: `${saiSo ? `Sai số đang là ${khoangCach(saiSo)}. ` : ''}Bật Wi-Fi trên máy (không cần kết nối), đứng gần cửa ra vào rồi kiểm tra lại.` };
    case 'TU_CHOI': return { t: 'Chưa cho phép vị trí', m: laIos ? 'Mở Cài đặt, chọn Quyền riêng tư và bảo mật, Dịch vụ định vị, chọn trình duyệt hoặc NS POS rồi bật "Khi dùng ứng dụng" và "Vị trí chính xác".' : 'Bấm biểu tượng ổ khóa cạnh địa chỉ trang hoặc mở cài đặt ứng dụng, cho phép Vị trí rồi kiểm tra lại.' };
    case 'TAT': return { t: 'Máy đang tắt định vị', m: 'Bật Dịch vụ định vị (GPS) trong cài đặt của máy rồi kiểm tra lại.' };
    case 'GIA_LAP': return { t: 'Phát hiện vị trí giả', m: 'Máy đang dùng phần mềm thay đổi vị trí. Tắt phần mềm đó rồi kiểm tra lại. Hệ thống đã ghi nhận.' };
    case 'CHUA_TOA_DO': return { t: 'Chưa có điểm bán', m: `${tenCh} chưa được đặt vị trí trên hệ thống. Nhờ quản trị đặt điểm bán trong mục Bảo mật.` };
    case 'CHO_DUYET': return { t: 'Đã dùng trên máy khác', m: `Mỗi cửa hàng chỉ dùng một máy, tài khoản này đang gắn với máy khác. Muốn chuyển sang máy này, nhờ quản trị duyệt; duyệt xong máy này tự mở và máy cũ tự ngắt.` };
    case 'MAT_MANG': return { t: 'Chưa có mạng', m: 'Cần mạng để xác nhận vị trí lần đầu trong ngày. Kiểm tra Wi-Fi hoặc 4G rồi kiểm tra lại.' };
    default: return { t: 'Đang xác nhận vị trí', m: `Kiểm tra máy đang ở ${tenCh}.` };
  }
}

export function KhoaManHinh() {
  const token = usePhien((s) => s.token); const nguoi = usePhien((s) => s.nguoi); const cuaHang = usePhien((s) => s.cuaHang); const maCh = usePhien((s) => s.maCh); const cauHinh = usePhien((s) => s.cauHinh); const banCu = usePhien((s) => s.banCu);
  const { tt, cachM, banKinh, saiSo, tenCh, dangDo } = useViTri();
  const le = useSafeAreaInsets(); const { height, width } = useWindowDimensions();
  if (token && banCu) return (
    <Nen le={le}><View style={{ width: 84, height: 84, borderRadius: 42, backgroundColor: 'rgba(63,182,168,0.16)', alignItems: 'center', justifyContent: 'center' }}><Bieu ten="lammoi" co={36} sac={TEAL} day={2} /></View>
      <Text testID="tieu-de-khoa" style={[chu.tieuDe, { color: '#FFF', textAlign: 'center', marginTop: 22 }]}>Có bản mới</Text>
      <Text style={[chu.phu, { color: 'rgba(255,255,255,0.72)', textAlign: 'center', marginTop: 8 }]}>{Platform.OS === 'web' ? 'Bản đang dùng không còn được hỗ trợ. Cập nhật để tiếp tục bán hàng.' : 'Bản đang cài không còn được hỗ trợ. Cài tệp mới do phòng IT gửi rồi mở lại; đơn chưa gửi vẫn được giữ.'}</Text>
      {Platform.OS === 'web' ? <Nut chu="Cập nhật ngay" bieu="lammoi" style={{ marginTop: 26, alignSelf: 'stretch' }} onPress={() => { const u = new URL(window.location.href); u.searchParams.set('b', String(Date.now())); window.location.replace(u.toString()); }} /> : null}</Nen>
  );
  if (!token || !nguoi || nguoi.vai_tro !== 'CH' || !cauHinh.bao_mat.bat || tt === 'DUOC') return null;
  const ten = tenCh || cuaHang.find((c) => c.ma_ch === maCh)?.ten || maCh || 'cửa hàng'; const bk = banKinh || cauHinh.bao_mat.ban_kinh;
  const nd = noiDung(tt, ten, bk, saiSo); const co = Math.round(Math.min(300, width - 72, height * 0.38));
  return (
    <Nen le={le}>
      <RaDa co={co} tt={tt} tiLe={(cachM || bk * 2) / bk} />
      {tt === 'NGOAI_VUNG' && cachM != null ? (
        <View style={{ alignItems: 'center', marginTop: 10 }}>
          <Text testID="cach-xa" style={[chu.tongTien, { color: VANG, fontSize: 44, lineHeight: 50, letterSpacing: -1.2 }]}>{khoangCach(cachM)}</Text>
          <Text style={[chu.chuThich, { color: 'rgba(255,255,255,0.6)' }]}>cách {ten}</Text>
        </View>
      ) : null}
      <Text testID="tieu-de-khoa" style={[chu.tieuDe, { color: '#FFF', textAlign: 'center', marginTop: 16 }]}>{nd.t}</Text>
      <Text style={[chu.phu, { color: 'rgba(255,255,255,0.74)', textAlign: 'center', marginTop: 8, maxWidth: 360 }]}>{nd.m}</Text>
      <View style={{ alignSelf: 'stretch', gap: 12, marginTop: 24 }}>
        <Nut testID="nut-kiem-vi-tri" chu={dangDo ? 'Đang đo vị trí' : 'Kiểm tra lại'} bieu={dangDo ? undefined : 'vitri'} dangChay={dangDo}
          onPress={() => useViTri.getState().do(true).then((x) => { if (x === 'DUOC') bao('Đã xác nhận vị trí', 'tot'); })} />
        {tt === 'TU_CHOI' && Platform.OS !== 'web' ? <Nut chu="Mở cài đặt" kieu="phu" onPress={() => Linking.openSettings()} /> : null}
        {tt !== 'DANG_DO' ? <Nut testID="nut-khoa-dang-xuat" chu="Đăng xuất" kieu="mo" onPress={() => usePhien.getState().dangXuat()} /> : null}
      </View>
    </Nen>
  );
}
function Nen({ children, le }: { children: React.ReactNode; le: { top: number; bottom: number } }) {
  return (
    <View testID="man-khoa" accessibilityViewIsModal style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 950, backgroundColor: '#0A1415' }}>
      <Svg width="100%" height="100%" style={{ position: 'absolute' }}><Defs><RadialGradient id="nk" cx="50%" cy="28%" r="75%"><Stop offset="0" stopColor="#14403F" stopOpacity={1} /><Stop offset="1" stopColor="#0A1415" stopOpacity={1} /></RadialGradient></Defs><Rect width="100%" height="100%" fill="url(#nk)" /></Svg>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 28, paddingTop: le.top + 12, paddingBottom: Math.max(le.bottom, 16), width: '100%', maxWidth: 460, alignSelf: 'center' }}>{children}</View>
    </View>
  );
}
