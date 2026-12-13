import React, { useEffect } from 'react';
import { ActivityIndicator, AppState, View } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useDanhMuc, useHangCho, usePhien } from '@/lib/kho';
import { ThongBaoNoi } from '@/ui/co-ban';
import { DaoTrangThai } from '@/ui/DaoTrangThai';
import { mau } from '@/ui/mau';

export default function Goc() {
  const sanSang = usePhien((s) => s.sanSang);
  const token = usePhien((s) => s.token); const maCh = usePhien((s) => s.maCh);
  useEffect(() => { usePhien.getState().khoiPhuc(); }, []);
  // danh mục của cửa hàng: nạp ngay khi có phiên, để mở thẳng màn quét/nói/giỏ vẫn có dữ liệu
  useEffect(() => { if (sanSang && token && maCh) useDanhMuc.getState().tai().catch(() => {}); }, [sanSang, token, maCh]);
  // gửi lại đơn chờ mỗi khi app được mở lại và định kỳ 30 giây
  useEffect(() => {
    const gui = () => { if (usePhien.getState().token) useHangCho.getState().guiHet().catch(() => {}); };
    const dk = AppState.addEventListener('change', (t) => { if (t === 'active') gui(); });
    const hen = setInterval(gui, 30000);
    return () => { dk.remove(); clearInterval(hen); };
  }, []);
  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      {sanSang ? (
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: mau.nen } }}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="dang-nhap" options={{ animation: 'fade' }} />
          <Stack.Screen name="gio-hang" options={{ presentation: 'modal' }} />
          <Stack.Screen name="quet" options={{ presentation: 'fullScreenModal', animation: 'fade' }} />
          <Stack.Screen name="noi" options={{ presentation: 'modal' }} />
          <Stack.Screen name="duyet" />
          <Stack.Screen name="hoan-tat" options={{ animation: 'fade', gestureEnabled: false }} />
        </Stack>
      ) : (
        <View style={{ flex: 1, backgroundColor: mau.nen, alignItems: 'center', justifyContent: 'center' }}><ActivityIndicator color={mau.nhan} /></View>
      )}
      {sanSang ? <DaoTrangThai /> : null}
      <ThongBaoNoi />
    </SafeAreaProvider>
  );
}
