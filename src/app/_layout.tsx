import React, { useEffect, useRef } from 'react';
import { ActivityIndicator, AppState, Platform, View } from 'react-native';
import { ErrorBoundaryProps, Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { bao, quaNgay, useDanhMuc, useHangCho, usePhien, useViTri } from '@/lib/kho';
import { ManTrong, Nut, ThongBaoNoi } from '@/ui/co-ban';
import { DaoTrangThai } from '@/ui/DaoTrangThai';
import { KhoaManHinh } from '@/ui/KhoaManHinh';
import { VaoBan } from '@/ui/VaoBan';
import { mau } from '@/ui/mau';

// Lỗi ngoài dự kiến ở một màn: giữ app chạy, giỏ hàng vẫn còn trong máy
export function ErrorBoundary({ retry }: ErrorBoundaryProps) {
  return <View style={{ flex: 1, backgroundColor: mau.nen, justifyContent: 'center' }}><ManTrong bieu="canhbao" tieuDe="Màn hình gặp lỗi" moTa="Giỏ hàng và đơn đã lập vẫn được giữ. Mở lại màn để tiếp tục."><Nut chu="Mở lại màn" bieu="lammoi" onPress={() => { retry(); }} style={{ marginTop: 8 }} /></ManTrong></View>;
}

// Giữ nhịp vị trí: đang trong cửa hàng thì 60 giây gửi một lần, đang bị khóa thì 12 giây thử lại một lần
function useNhipViTri() {
  const token = usePhien((s) => s.token); const vaiTro = usePhien((s) => s.nguoi?.vai_tro); const bat = usePhien((s) => s.cauHinh.bao_mat.bat);
  useEffect(() => {
    if (!token || vaiTro !== 'CH' || !bat) return;
    const xem = (ngay = false) => {
      if (AppState.currentState && AppState.currentState !== 'active') return;
      const v = useViTri.getState(); const cho = v.tt === 'DUOC' ? 60000 : 12000;
      if (v.dangDo || ['TU_CHOI', 'TAT'].includes(v.tt) && !ngay) return;
      if (ngay ? Date.now() - v.lucDo > 5000 : Date.now() - v.lucDo > cho) v.do();
    };
    xem(true);
    const hen = setInterval(() => xem(), 5000); const dk = AppState.addEventListener('change', (t) => { if (t === 'active') xem(true); });
    return () => { clearInterval(hen); dk.remove(); };
  }, [token, vaiTro, bat]);
}

// Máy dùng chung để yên quá lâu (nếu quản trị đặt số phút, mặc định tắt): khóa lại, hỏi PIN. Giỏ hàng vẫn giữ.
function useTuKhoa() {
  const cham = useRef(Date.now()); const ghiLuc = useRef(0);
  const danhDau = () => { cham.current = Date.now(); if (cham.current - ghiLuc.current > 20000) { ghiLuc.current = cham.current; AsyncStorage.setItem('pos.cham', JSON.stringify(cham.current)).catch(() => {}); } };
  useEffect(() => {
    const xem = () => { const p = usePhien.getState(); if (!p.token || p.nguoi?.loai !== 'TK' || p.nguoi.vai_tro !== 'CH' || !p.nguoiBan) { cham.current = Math.max(cham.current, Date.now() - 1000); return; } const phut = p.cauHinh.bao_mat.nghi_phut; if (phut > 0 && Date.now() - cham.current > phut * 60000) { p.raBan(); bao('Máy nghỉ lâu, nhập PIN để bán tiếp'); } };
    const hen = setInterval(xem, 15000); const dk = AppState.addEventListener('change', (t) => { if (t === 'active') xem(); });
    if (Platform.OS === 'web') { window.addEventListener('pointerdown', danhDau, true); window.addEventListener('keydown', danhDau, true); }
    return () => { clearInterval(hen); dk.remove(); if (Platform.OS === 'web') { window.removeEventListener('pointerdown', danhDau, true); window.removeEventListener('keydown', danhDau, true); } };
  }, []);
  return danhDau;
}

export default function Goc() {
  const sanSang = usePhien((s) => s.sanSang); const token = usePhien((s) => s.token); const maCh = usePhien((s) => s.maCh);
  const duoc = useViTri((s) => s.tt === 'DUOC'); const danhDau = useTuKhoa(); useNhipViTri();
  useEffect(() => { usePhien.getState().khoiPhuc(); }, []);
  // danh mục của cửa hàng: nạp ngay khi có phiên và đã xác nhận vị trí, để mở thẳng màn quét/nói/giỏ vẫn có dữ liệu
  useEffect(() => { if (sanSang && token && maCh && duoc) useDanhMuc.getState().tai().catch(() => {}); }, [sanSang, token, maCh, duoc]);
  // gửi lại đơn chờ mỗi khi app được mở lại và định kỳ 30 giây
  useEffect(() => {
    const gui = () => {
      if (quaNgay()) { usePhien.getState().dangXuat(); bao('Sang ngày mới, hãy đăng nhập lại'); return; }
      if (usePhien.getState().token) useHangCho.getState().guiHet().catch(() => {}); };
    const dk = AppState.addEventListener('change', (t) => { if (t === 'active') gui(); });
    const hen = setInterval(gui, 30000);
    return () => { dk.remove(); clearInterval(hen); };
  }, []);
  return (
    <SafeAreaProvider>
      <StatusBar style={token && !duoc ? 'light' : 'dark'} />
      <View style={{ flex: 1 }} onTouchStart={Platform.OS === 'web' ? undefined : danhDau}>
        {sanSang ? (
          <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: mau.nen } }}>
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="dang-nhap" options={{ animation: 'fade' }} />
            <Stack.Screen name="gio-hang" options={{ presentation: 'card' }} />
            <Stack.Screen name="quet" options={{ animation: 'fade' }} />
            <Stack.Screen name="noi" />
            <Stack.Screen name="duyet" />
            <Stack.Screen name="bao-mat" />
            <Stack.Screen name="hoan-tat" options={{ animation: 'fade', gestureEnabled: false }} />
          </Stack>
        ) : (
          <View style={{ flex: 1, backgroundColor: mau.nen, alignItems: 'center', justifyContent: 'center' }}><ActivityIndicator color={mau.nhan} /></View>
        )}
        {sanSang ? <DaoTrangThai /> : null}
        {sanSang ? <VaoBan /> : null}
        {sanSang ? <KhoaManHinh /> : null}
      </View>
      <ThongBaoNoi />
    </SafeAreaProvider>
  );
}
