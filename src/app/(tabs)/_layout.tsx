import React from 'react';
import { Platform, Pressable, View } from 'react-native';
import { Text } from '@/ui/Chu';
import { Redirect, Tabs, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { usePhien } from '@/lib/kho';
import { Bieu } from '@/ui/Bieu';
import { Kinh } from '@/ui/Kinh';
import { DaiNhan, rung } from '@/ui/co-ban';
import { chu, DAI_NHAT, mau, quang, quangNhat } from '@/ui/mau';

const MUC: Record<string, { nhan: string; bieu: string }> = {
  index: { nhan: 'Bán hàng', bieu: 'tui' }, 'don-hang': { nhan: 'Đơn hàng', bieu: 'hoadon' },
  'ton-kho': { nhan: 'Tồn kho', bieu: 'hop' }, 'tai-khoan': { nhan: 'Tài khoản', bieu: 'nguoi' },
};

// Thanh tab kính nổi + nút tròn: chạm để quét mã, nhấn giữ để nói
function ThanhTab({ state, emitter, navigateToTab }: any) {
  const le = useSafeAreaInsets(); const router = useRouter();
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: Math.max(le.bottom, 12), alignItems: 'center' }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12, maxWidth: 560, width: '100%' }}>
        <Kinh style={{ flex: 1, height: 64, borderRadius: 32, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 6 }}>
          {state.routes.map((r: any, i: number) => {
            const m = MUC[r.name]; if (!m) return null;
            const chon = state.index === i;
            return (
              <Pressable key={r.key} testID={`tab-${r.name}`} accessibilityRole="tab" accessibilityLabel={m.nhan} accessibilityState={{ selected: chon }}
                onPress={() => { rung('nhe'); const e = emitter?.emit?.({ type: 'tabPress', target: r.key, canPreventDefault: true }); if (!chon && !e?.defaultPrevented) navigateToTab(r.key); }}
                style={[{ flex: 1, height: 52, borderRadius: 26 }, chon ? quangNhat : null]}>
                <DaiNhan mauDai={chon ? DAI_NHAT : ['transparent', 'transparent']} style={{ flex: 1, borderRadius: 26, alignItems: 'center', justifyContent: 'center', gap: 2 }}>
                <Bieu ten={m.bieu} co={22} sac={chon ? mau.nhan : '#3D4B4C'} day={chon ? 2.2 : 1.9} />
                <Text numberOfLines={1} style={{ fontSize: 11, lineHeight: 13, fontWeight: chon ? '700' : '600', color: chon ? mau.nhan : '#3D4B4C', fontFamily: chu.ten.fontFamily }}>{m.nhan}</Text>
                </DaiNhan>
              </Pressable>
            );
          })}
        </Kinh>
        <Pressable testID="nut-quet" accessibilityRole="button" accessibilityLabel="Quét mã. Nhấn giữ để nói"
          onPress={() => { rung('vua'); router.push('/quet'); }} onLongPress={() => { rung('vua'); router.push('/noi'); }} delayLongPress={350}
          style={({ pressed }) => [{ width: 64, height: 64, borderRadius: 32, transform: [{ scale: pressed ? 0.94 : 1 }] }, quang]}>
          <DaiNhan style={{ width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center' }}><Bieu ten="quet" co={28} sac="#FFF" day={2.1} /></DaiNhan>
        </Pressable>
      </View>
    </View>
  );
}

export default function BoTab() {
  const token = usePhien((s) => s.token); const nguoi = usePhien((s) => s.nguoi);
  if (!token || !nguoi) return <Redirect href="/dang-nhap" />;
  return (
    <Tabs tabBar={(p) => <ThanhTab {...p} />} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: 'transparent' }, ...(Platform.OS === 'web' ? {} : { lazy: true }) }}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="don-hang" />
      <Tabs.Screen name="ton-kho" />
      <Tabs.Screen name="tai-khoan" />
    </Tabs>
  );
}
