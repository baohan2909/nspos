import React from 'react';
import { Platform, Pressable, Text, View } from 'react-native';
import { Redirect, Tabs, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { usePhien } from '@/lib/kho';
import { Bieu } from '@/ui/Bieu';
import { Kinh } from '@/ui/Kinh';
import { rung } from '@/ui/co-ban';
import { bong, chu, mau } from '@/ui/mau';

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
        <Kinh style={[{ flex: 1, height: 64, borderRadius: 32, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 6 }, bong]}>
          {state.routes.map((r: any, i: number) => {
            const m = MUC[r.name]; if (!m) return null;
            const chon = state.index === i;
            return (
              <Pressable key={r.key} testID={`tab-${r.name}`} accessibilityRole="tab" accessibilityLabel={m.nhan} accessibilityState={{ selected: chon }}
                onPress={() => { rung('nhe'); const e = emitter?.emit?.({ type: 'tabPress', target: r.key, canPreventDefault: true }); if (!chon && !e?.defaultPrevented) navigateToTab(r.key); }}
                style={{ flex: 1, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', gap: 2, backgroundColor: chon ? mau.nhanNhat : 'transparent' }}>
                <Bieu ten={m.bieu} co={22} sac={chon ? mau.nhan : mau.phu} day={chon ? 2.1 : 1.8} />
                <Text numberOfLines={1} style={{ fontSize: 11, lineHeight: 13, fontWeight: chon ? '700' : '500', color: chon ? mau.nhan : mau.phu, fontFamily: chu.ten.fontFamily }}>{m.nhan}</Text>
              </Pressable>
            );
          })}
        </Kinh>
        <Pressable testID="nut-quet" accessibilityRole="button" accessibilityLabel="Quét mã. Nhấn giữ để nói"
          onPress={() => { rung('vua'); router.push('/quet'); }} onLongPress={() => { rung('vua'); router.push('/noi'); }} delayLongPress={350}
          style={({ pressed }) => [{ width: 64, height: 64, borderRadius: 32, backgroundColor: mau.nhan, alignItems: 'center', justifyContent: 'center', transform: [{ scale: pressed ? 0.95 : 1 }] }, bong]}>
          <Bieu ten="quet" co={28} sac="#FFF" day={2} />
        </Pressable>
      </View>
    </View>
  );
}

export default function BoTab() {
  const token = usePhien((s) => s.token); const nguoi = usePhien((s) => s.nguoi);
  if (!token || !nguoi) return <Redirect href="/dang-nhap" />;
  return (
    <Tabs tabBar={(p) => <ThanhTab {...p} />} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: mau.nen }, ...(Platform.OS === 'web' ? {} : { lazy: true }) }}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="don-hang" />
      <Tabs.Screen name="ton-kho" />
      <Tabs.Screen name="tai-khoan" />
    </Tabs>
  );
}
