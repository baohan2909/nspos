import React, { useEffect, useRef } from 'react';
import { Animated, Platform, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { tien } from '@/lib/dinh-dang';
import { Bieu } from '@/ui/Bieu';
import { NenHao } from '@/ui/NenHao';
import { DaiNhan, Dong, HuyHieu, Ke, Nut, The } from '@/ui/co-ban';
import { chu, mau, quang } from '@/ui/mau';

export default function HoanTat() {
  const p = useLocalSearchParams<{ ma: string; id: string; tong: string; thoi: string; sp: string; cho: string; tk: string; doi?: string }>();
  const router = useRouter(); const le = useSafeAreaInsets(); const a = useRef(new Animated.Value(0)).current;
  useEffect(() => { Animated.spring(a, { toValue: 1, friction: 5, tension: 70, useNativeDriver: Platform.OS !== 'web' }).start(); }, [a]);
  const choGui = p.cho === '1'; const thoi = Number(p.thoi || 0); const tk = Number(p.tk || 0);
  return (
    <View style={{ flex: 1, backgroundColor: mau.nen }}>
      <NenHao kieu={choGui ? 'vang' : 'tot'} cao={640} />
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20, paddingTop: le.top + 20 }}>
        <View style={{ width: '100%', maxWidth: 440, alignItems: 'center' }}>
          <Animated.View style={[{ borderRadius: 52, transform: [{ scale: a }] }, quang]}>
            <DaiNhan mauDai={choGui ? ['#8A6A22', '#CBA45A'] : undefined} style={{ width: 104, height: 104, borderRadius: 52, alignItems: 'center', justifyContent: 'center' }}>
              <Bieu ten={choGui ? 'dongho' : 'tich'} co={50} sac="#FFF" day={2.6} />
            </DaiNhan>
          </Animated.View>
          <Text testID="tieu-de-xong" style={[chu.tieuDe, { marginTop: 22, textAlign: 'center' }]}>{p.doi === '1' ? 'Đã đổi hàng' : 'Đã thanh toán'}</Text>
          <Text testID="tong-xong" style={[chu.tongTien, { fontSize: 44, lineHeight: 52, letterSpacing: -1.2, marginTop: 4 }]}>{tien(Number(p.tong || 0))}</Text>
          <Text testID="ma-xong" selectable style={[chu.chuThich, chu.so, { marginTop: 4 }]}>{p.ma || ''}</Text>
          {choGui ? <View style={{ marginTop: 10 }}><HuyHieu chu="Mất mạng: đơn đã lưu tại máy, sẽ tự gửi khi có mạng" loai="canh" bieu="dongho" /></View> : null}
          <The style={{ width: '100%', marginTop: 26, paddingVertical: 8, borderRadius: 28 }}>
            <Dong trai="Số sản phẩm" phai={p.sp || '0'} />
            {tk > 0 ? <><Ke style={{ marginVertical: 4 }} /><Dong trai="Khách được lợi" phai={tien(tk)} sac={mau.hong} /></> : null}
            {thoi > 0 ? <><Ke style={{ marginVertical: 4 }} /><Dong trai="Tiền thừa trả khách" phai={tien(thoi)} dam sac={mau.tot} /></> : null}
          </The>
        </View>
      </View>
      <View style={{ paddingHorizontal: 16, paddingBottom: Math.max(le.bottom, 16), gap: 10, width: '100%', maxWidth: 472, alignSelf: 'center' }}>
        <Nut testID="nut-don-moi" chu="Đơn mới" bieu="cong" onPress={() => router.dismissTo('/')} />
        {!choGui && p.id ? <Nut testID="nut-xem-don" chu="Xem đơn vừa tạo" kieu="phu" onPress={() => router.replace(`/don/${p.id}`)} /> : null}
      </View>
    </View>
  );
}
