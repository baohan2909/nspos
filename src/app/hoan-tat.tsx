import React, { useEffect, useRef } from 'react';
import { Animated, Platform, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { tien } from '@/lib/dinh-dang';
import { Bieu } from '@/ui/Bieu';
import { Dong, HuyHieu, Nut, The } from '@/ui/co-ban';
import { chu, mau } from '@/ui/mau';

export default function HoanTat() {
  const p = useLocalSearchParams<{ ma: string; id: string; tong: string; thoi: string; sp: string; cho: string; tk: string; doi?: string }>();
  const router = useRouter(); const a = useRef(new Animated.Value(0)).current;
  useEffect(() => { Animated.spring(a, { toValue: 1, friction: 6, tension: 70, useNativeDriver: Platform.OS !== 'web' }).start(); }, [a]);
  const choGui = p.cho === '1'; const thoi = Number(p.thoi || 0); const tk = Number(p.tk || 0);
  return (
    <View style={{ flex: 1, backgroundColor: mau.nen, alignItems: 'center', justifyContent: 'center', padding: 24 }}>
      <View style={{ width: '100%', maxWidth: 440, alignItems: 'center' }}>
        <Animated.View style={{ width: 96, height: 96, borderRadius: 48, backgroundColor: choGui ? mau.canhNhat : mau.totNhat, alignItems: 'center', justifyContent: 'center', transform: [{ scale: a }] }}>
          <Bieu ten={choGui ? 'dongho' : 'tich'} co={48} sac={choGui ? mau.canh : mau.tot} day={2.4} />
        </Animated.View>
        <Text testID="tieu-de-xong" style={[chu.tieuDe, { marginTop: 18, textAlign: 'center' }]}>{p.doi === '1' ? 'Đã đổi hàng' : 'Đã thanh toán'}</Text>
        <Text testID="tong-xong" style={[chu.tongTien, { marginTop: 4 }]}>{tien(Number(p.tong || 0))}</Text>
        <Text testID="ma-xong" selectable style={[chu.chuThich, chu.so, { marginTop: 6 }]}>{p.ma || ''}</Text>
        {choGui ? <View style={{ marginTop: 10 }}><HuyHieu chu="Mất mạng: đơn đã lưu tại máy, sẽ tự gửi khi có mạng" loai="canh" bieu="dongho" /></View> : null}
        <The style={{ width: '100%', marginTop: 22 }}>
          <Dong trai="Số sản phẩm" phai={p.sp || '0'} />
          {tk > 0 ? <Dong trai="Khách được lợi" phai={tien(tk)} sac={mau.hong} /> : null}
          {thoi > 0 ? <Dong trai="Tiền thừa trả khách" phai={tien(thoi)} dam sac={mau.tot} /> : null}
        </The>
        <Nut testID="nut-don-moi" chu="Đơn mới" bieu="cong" onPress={() => router.dismissTo('/')} style={{ alignSelf: 'stretch', marginTop: 18 }} />
        {!choGui && p.id ? <Nut testID="nut-xem-don" chu="Xem đơn vừa tạo" kieu="mo" onPress={() => router.replace(`/don/${p.id}`)} style={{ alignSelf: 'stretch', marginTop: 6 }} /> : null}
      </View>
    </View>
  );
}
