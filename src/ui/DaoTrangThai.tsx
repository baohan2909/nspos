// "Đảo trạng thái" kiểu iPhone: viên đen nổi trên cùng khi đang chờ phòng Camera duyệt chiết khấu.
// Hỏi máy chủ 3 giây một lần ở mọi màn, nên nhân viên bán tiếp được mà vẫn thấy ngay khi được duyệt.
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Platform, Pressable, View } from 'react-native';
import { Text } from '@/ui/Chu';
import { usePathname, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle } from 'react-native-svg';
import { bao, goiPos, useGio } from '@/lib/kho';
import { tien } from '@/lib/dinh-dang';
import { Bieu } from './Bieu';
import { rung } from './co-ban';
import { chu, mau } from './mau';

export function DaoTrangThai() {
  const ck = useGio((s) => s.ck); const router = useRouter(); const duong = usePathname(); const le = useSafeAreaInsets();
  const [giay, setGiay] = useState(0); const ckRef = useRef(ck); ckRef.current = ck;
  const hien = !!ck && (ck.trangThai === 'CHO' || ck.trangThai === 'DUYET');
  const a = useRef(new Animated.Value(0)).current;
  useEffect(() => { Animated.spring(a, { toValue: hien && duong !== '/gio-hang' ? 1 : 0, friction: 8, tension: 90, useNativeDriver: Platform.OS !== 'web' }).start(); }, [hien, duong, a]);

  useEffect(() => {
    if (!hien) { setGiay(0); return; }
    const hoi = async () => {
      const c = ckRef.current; if (!c) return;
      try {
        const r = await goiPos<any>('pos_ck_xem', { p_id: c.id });
        if (r && r.trang_thai !== c.trangThai) {
          useGio.getState().datCk({ ...c, trangThai: r.trang_thai, soTienDuyet: r.so_tien_duyet, hetHan: r.het_han, lyDoTuChoi: r.ly_do_tu_choi, tenDuyet: r.ten_duyet || r.nguoi_duyet });
          if (r.trang_thai === 'DUYET') { rung('tot'); bao('Phòng Camera đã duyệt chiết khấu', 'tot'); }
          if (r.trang_thai === 'TU_CHOI') { rung('loi'); bao('Yêu cầu chiết khấu bị từ chối', 'loi'); }
        }
      } catch { /* mất mạng tạm thời: lần sau hỏi lại */ }
    };
    const h1 = setInterval(hoi, 3000); const h2 = setInterval(() => setGiay((x) => x + 1), 1000);
    return () => { clearInterval(h1); clearInterval(h2); };
  }, [hien, ck?.id, ck?.trangThai]);

  if (!hien || !ck) return null;
  const duyet = ck.trangThai === 'DUYET';
  const conLai = duyet && ck.hetHan ? Math.max(0, Math.floor((new Date(ck.hetHan).getTime() - Date.now()) / 1000)) : 0;
  const dongHo = duyet ? `${Math.floor(conLai / 60)}:${String(conLai % 60).padStart(2, '0')}` : `${Math.floor(giay / 60)}:${String(giay % 60).padStart(2, '0')}`;
  const sac = duyet ? '#5FD3A0' : mau.vang;
  const chuVi = 2 * Math.PI * 15; const phan = duyet ? conLai / 600 : (giay % 60) / 60;
  return (
    <Animated.View pointerEvents="box-none" style={{ position: 'absolute', top: le.top + 6, left: 0, right: 0, alignItems: 'center', zIndex: 900, opacity: a,
      transform: [{ scale: a.interpolate({ inputRange: [0, 1], outputRange: [0.7, 1] }) }, { translateY: a.interpolate({ inputRange: [0, 1], outputRange: [-24, 0] }) }] }}>
      <Pressable testID="dao-trang-thai" accessibilityRole="button" accessibilityLabel={duyet ? 'Chiết khấu đã duyệt, mở giỏ hàng' : 'Đang chờ duyệt chiết khấu, mở giỏ hàng'}
        onPress={() => router.push('/gio-hang')}
        style={({ pressed }) => [{ width: 356, maxWidth: '94%', borderRadius: 30, backgroundColor: '#0B0F10', paddingVertical: 10, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 12, transform: [{ scale: pressed ? 0.97 : 1 }] },
          Platform.OS === 'web' ? ({ boxShadow: '0 10px 30px rgba(0,0,0,0.25)' } as any) : { shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 20, shadowOffset: { width: 0, height: 10 } }]}>
        <View style={{ width: 36, height: 36, alignItems: 'center', justifyContent: 'center' }}>
          <Svg width={36} height={36} style={{ position: 'absolute' }}>
            <Circle cx={18} cy={18} r={15} stroke="rgba(255,255,255,0.15)" strokeWidth={3.5} fill="none" />
            <Circle cx={18} cy={18} r={15} stroke={sac} strokeWidth={3.5} fill="none" strokeLinecap="round" strokeDasharray={`${chuVi}`} strokeDashoffset={chuVi * (1 - phan)} transform="rotate(-90 18 18)" />
          </Svg>
          <Bieu ten={duyet ? 'tich' : 'khien'} co={15} sac={sac} day={2.4} />
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text numberOfLines={1} style={{ color: '#FFF', fontSize: 13, lineHeight: 17, fontWeight: '700', fontFamily: chu.ten.fontFamily }}>{duyet ? 'Đã duyệt · thanh toán ngay' : 'Đang chờ phòng Camera'}</Text>
          <Text numberOfLines={1} style={{ color: 'rgba(255,255,255,0.65)', fontSize: 12, lineHeight: 16, fontFamily: chu.ten.fontFamily, ...chu.so }}>Giảm {tien(duyet ? ck.soTienDuyet : ck.soTien)}{duyet ? ' · còn hạn' : ''}</Text>
        </View>
        <Text style={{ color: sac, fontSize: 20, fontWeight: '700', fontFamily: chu.ten.fontFamily, ...chu.so }}>{dongHo}</Text>
      </Pressable>
    </Animated.View>
  );
}
