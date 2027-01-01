// Thành phần giao diện dùng chung
import React, { useEffect, useRef } from 'react';
import { ActivityIndicator, Animated, Platform, Pressable, StyleProp, StyleSheet, TextInputProps, TextStyle, View, ViewStyle, useWindowDimensions } from 'react-native';
import { Text, TextInput } from '@/ui/Chu';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Bieu } from './Bieu';
import { bong, chu, DAI_DO, DAI_NHAN, DAI_NHAT, DAI_TOI, DAI_TRANG, do_, mau, quang, quangDo, quangNhat, quangToi } from './mau';
import { Kinh } from './Kinh';
import { useBao } from '../lib/kho';

export const rung = (kieu: 'nhe' | 'vua' | 'tot' | 'loi' = 'nhe') => {
  if (Platform.OS === 'web') return;
  try {
    if (kieu === 'tot') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    else if (kieu === 'loi') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    else Haptics.impactAsync(kieu === 'vua' ? Haptics.ImpactFeedbackStyle.Medium : Haptics.ImpactFeedbackStyle.Light);
  } catch { /* máy không hỗ trợ rung */ }
};

// Bề rộng nội dung: điện thoại dùng hết, màn rộng thì canh giữa
export function useKhung() {
  const { width, height } = useWindowDimensions();
  const rong = Math.min(width, 1120);
  const cot = rong < 560 ? 2 : rong < 820 ? 3 : rong < 1000 ? 4 : 5;
  return { manRong: width, manCao: height, rong, cot, leNgoai: (width - rong) / 2 };
}

type KieuNut = 'chinh' | 'phu' | 'mo' | 'nguy';
// Nền dải xanh ngọc cho nút chính và các khối nhấn
export function DaiNhan({ style, children, mauDai }: { style?: StyleProp<ViewStyle>; children?: React.ReactNode; mauDai?: readonly string[] }) {
  return <LinearGradient colors={(mauDai || DAI_NHAN) as any} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={style}>{children}</LinearGradient>;
}
export function Nut({ chu: nhan, onPress, kieu = 'chinh', bieu, dangChay, tat, style, nho, testID }: {
  chu: string; onPress?: () => void; kieu?: KieuNut; bieu?: string; dangChay?: boolean; tat?: boolean; style?: StyleProp<ViewStyle>; nho?: boolean; testID?: string;
}) {
  // chinh: dải xanh ngọc, chữ trắng · phu/mo: dải xanh ngọc nhạt, chữ xanh ngọc đậm · nguy: dải đỏ, chữ trắng — tất cả có quầng sáng tròn
  const dai = kieu === 'chinh' ? DAI_NHAN : kieu === 'nguy' ? DAI_DO : DAI_NHAT;
  const vien = kieu === 'chinh' ? quang : kieu === 'nguy' ? quangDo : quangNhat;
  const sac = kieu === 'chinh' || kieu === 'nguy' ? '#FFFFFF' : mau.nhan;
  const khoa = !!tat || !!dangChay;
  const cao = nho ? 44 : 54;
  return (
    <Pressable testID={testID} accessibilityRole="button" accessibilityLabel={nhan} accessibilityState={{ disabled: khoa }} aria-disabled={khoa} disabled={khoa}
      onPress={() => { rung('nhe'); onPress?.(); }}
      style={({ pressed }) => [{ borderRadius: cao / 2, opacity: khoa ? 0.45 : 1, transform: [{ scale: pressed ? 0.97 : 1 }] }, khoa ? null : vien, style]}>
      <DaiNhan mauDai={dai} style={{ height: cao, borderRadius: cao / 2, paddingHorizontal: nho ? 16 : 22, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
        {dangChay ? <ActivityIndicator color={sac} /> : bieu ? <Bieu ten={bieu} co={nho ? 18 : 20} sac={sac} day={2.2} /> : null}
        <Text numberOfLines={1} style={{ color: sac, fontSize: nho ? 15 : 16, fontWeight: '700', fontFamily: chu.ten.fontFamily }}>{nhan}</Text>
      </DaiNhan>
    </Pressable>
  );
}

// Nút tròn biểu tượng: cũng là dải chuyển sắc + quầng sáng tròn. kieu: nhat (mặc định) · chinh · nguy · toi (trên nền tối) · sang (đèn đang bật)
export function NutTron({ bieu, onPress, co = 44, sac, kieu = 'nhat', toi, nhan, testID }: {
  bieu: string; onPress?: () => void; co?: number; sac?: string; kieu?: 'nhat' | 'chinh' | 'nguy' | 'toi' | 'sang'; toi?: boolean; nhan: string; testID?: string;
}) {
  const k = toi && kieu === 'nhat' ? 'toi' : kieu;
  const dai = k === 'chinh' ? DAI_NHAN : k === 'nguy' ? DAI_DO : k === 'toi' ? DAI_TOI : k === 'sang' ? DAI_TRANG : DAI_NHAT;
  const vien = k === 'chinh' ? quang : k === 'nguy' ? quangDo : k === 'toi' ? quangToi : quangNhat;
  const mauBieu = sac || (k === 'nhat' ? mau.nhan : k === 'sang' ? mau.chu : '#FFFFFF');
  return (
    <Pressable testID={testID} accessibilityRole="button" accessibilityLabel={nhan} hitSlop={6} onPress={() => { rung('nhe'); onPress?.(); }}
      style={({ pressed }) => [{ borderRadius: co / 2, transform: [{ scale: pressed ? 0.92 : 1 }] }, vien]}>
      <DaiNhan mauDai={dai} style={{ width: co, height: co, borderRadius: co / 2, alignItems: 'center', justifyContent: 'center' }}>
        <Bieu ten={bieu} co={Math.round(co * 0.45)} sac={mauBieu} day={2.1} />
      </DaiNhan>
    </Pressable>
  );
}

export function The({ children, style, onPress, testID }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void; testID?: string }) {
  const s: StyleProp<ViewStyle> = [{ backgroundColor: mau.the, borderRadius: do_.boThe, padding: do_.dem }, bong, style];
  if (!onPress) return <View testID={testID} style={s}>{children}</View>;
  return <Pressable testID={testID} onPress={onPress} style={({ pressed }) => [s, { opacity: pressed ? 0.9 : 1, transform: [{ scale: pressed ? 0.99 : 1 }] }]}>{children}</Pressable>;
}

const SAC_HH: Record<string, [string, string]> = {
  tot: [mau.tot, mau.totNhat], canh: [mau.canh, mau.canhNhat], loi: [mau.loi, mau.loiNhat], xam: [mau.phu, mau.xamNhat],
  hong: [mau.hong, mau.hongNhat], nhan: [mau.nhan, mau.nhanNhat], vang: ['#8A6A22', mau.vangNhat],
};
export function HuyHieu({ chu: nhan, loai = 'xam', bieu }: { chu: string; loai?: keyof typeof SAC_HH | string; bieu?: string }) {
  const [sac, nen] = SAC_HH[loai] || SAC_HH.xam;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start', backgroundColor: nen, borderRadius: 999, paddingHorizontal: 9, paddingVertical: 3 }}>
      {bieu ? <Bieu ten={bieu} co={13} sac={sac} day={2.2} /> : null}
      <Text numberOfLines={1} style={{ color: sac, fontSize: 13, lineHeight: 18, fontWeight: '600', fontFamily: chu.ten.fontFamily }}>{nhan}</Text>
    </View>
  );
}

export function Chip({ chu: nhan, chon, onPress, dem, testID }: { chu: string; chon?: boolean; onPress?: () => void; dem?: number; testID?: string }) {
  return (
    <Pressable testID={testID} onPress={() => { rung('nhe'); onPress?.(); }} accessibilityRole="button" accessibilityState={{ selected: !!chon }}
      style={({ pressed }) => [{ height: 36, paddingHorizontal: 14, borderRadius: 18, backgroundColor: chon ? mau.nhan : 'rgba(255,255,255,0.66)', borderWidth: 1, borderColor: chon ? mau.nhan : 'rgba(14,26,27,0.08)', flexDirection: 'row', alignItems: 'center', gap: 6, transform: [{ scale: pressed ? 0.96 : 1 }] }, !chon && Platform.OS === 'web' ? ({ boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.9)', backdropFilter: 'blur(12px)' } as any) : null]}>
      <Text numberOfLines={1} style={{ color: chon ? '#FFF' : mau.chu, fontSize: 14, fontWeight: '600', fontFamily: chu.ten.fontFamily }}>{nhan}</Text>
      {dem != null ? <Text style={{ color: chon ? 'rgba(255,255,255,0.7)' : mau.phu, fontSize: 13, fontWeight: '500', ...chu.so }}>{dem}</Text> : null}
    </Pressable>
  );
}

export function ONhap({ nhan, bieu, style, khung, phai, oRef, ...p }: TextInputProps & { nhan?: string; bieu?: string; khung?: StyleProp<ViewStyle>; phai?: React.ReactNode; oRef?: React.Ref<any> }) {
  return (
    <View style={khung}>
      {nhan ? <Text style={[chu.chuThich, { marginBottom: 6, marginLeft: 4 }]}>{nhan}</Text> : null}
      <View style={[{ height: 50, borderRadius: 16, backgroundColor: 'rgba(246,248,247,0.92)', borderWidth: 1, borderColor: 'rgba(14,26,27,0.07)', flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, gap: 10 }, Platform.OS === 'web' ? ({ boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.9), 0 2px 10px rgba(16,40,42,0.04)', backdropFilter: 'blur(12px)' } as any) : null]}>
        {bieu ? <Bieu ten={bieu} co={20} sac={mau.phu} /> : null}
        <TextInput ref={oRef} placeholderTextColor={mau.mo} {...p}
          style={[{ flex: 1, minWidth: 0, height: 48, fontSize: 17, color: mau.chu, fontFamily: chu.ten.fontFamily, padding: 0 }, Platform.OS === 'web' ? ({ outlineStyle: 'none' } as any) : null, style]} />
        {phai}
      </View>
    </View>
  );
}

export function SoLuong({ sl, onDoi, nho, testID }: { sl: number; onDoi: (sl: number) => void; nho?: boolean; testID?: string }) {
  const c = nho ? 32 : 36;
  return (
    <View testID={testID} style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: mau.xamNhat, borderRadius: c / 2, height: c }}>
      <Pressable accessibilityLabel="Giảm số lượng" hitSlop={8} onPress={() => { rung('nhe'); onDoi(sl - 1); }} style={{ width: c + 4, height: c, alignItems: 'center', justifyContent: 'center' }}>
        <Bieu ten={sl <= 1 ? 'xoa' : 'tru'} co={16} sac={sl <= 1 ? mau.loi : mau.chu} day={2.2} />
      </Pressable>
      <Text style={{ minWidth: 22, textAlign: 'center', fontSize: 16, fontWeight: '600', color: mau.chu, ...chu.so }}>{sl}</Text>
      <Pressable accessibilityLabel="Tăng số lượng" hitSlop={8} onPress={() => { rung('nhe'); onDoi(sl + 1); }} style={{ width: c + 4, height: c, alignItems: 'center', justifyContent: 'center' }}>
        <Bieu ten="cong" co={16} sac={mau.chu} day={2.2} />
      </Pressable>
    </View>
  );
}

export function AnhSP({ uri, co, bo = do_.boAnh, style }: { uri?: string | null; co?: number; bo?: number; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[{ width: co, height: co, aspectRatio: 1, borderRadius: bo, backgroundColor: mau.anhNen, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }, style]}>
      <Bieu ten="anh" co={co ? Math.max(18, Math.round(co * 0.36)) : 36} sac="#C9C9CE" day={1.5} />
      {uri ? <Image source={{ uri }} style={StyleSheet.absoluteFill} contentFit="cover" transition={160} cachePolicy="disk" recyclingKey={uri} /> : null}
    </View>
  );
}

export function TieuDeMan({ tieuDe, phu, phai, quayLai }: { tieuDe: string; phu?: string; phai?: React.ReactNode; quayLai?: () => void }) {
  const le = useSafeAreaInsets();
  return (
    <View style={{ paddingTop: le.top + (quayLai ? 8 : 14), paddingHorizontal: do_.le, paddingBottom: 10, flexDirection: 'row', alignItems: 'flex-end', gap: 12 }}>
      {quayLai ? <NutTron bieu="trai" nhan="Quay lại" onPress={quayLai} testID="nut-quay-lai" /> : null}
      <View style={{ flex: 1 }}>
        {phu ? <Text numberOfLines={1} style={[chu.chuThich, { marginBottom: 2 }]}>{phu}</Text> : null}
        <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={[quayLai ? chu.tieuDe : chu.tieuDeLon, quayLai && tieuDe.length > 18 ? { fontSize: 18, lineHeight: 24 } : null]}>{tieuDe}</Text>
      </View>
      {phai}
    </View>
  );
}

export function ManTrong({ bieu = 'hop', tieuDe, moTa, children }: { bieu?: string; tieuDe: string; moTa?: string; children?: React.ReactNode }) {
  return (
    <View style={{ alignItems: 'center', paddingVertical: 48, paddingHorizontal: 32, gap: 10 }}>
      <Kinh style={{ width: 76, height: 76, borderRadius: 38, alignItems: 'center', justifyContent: 'center' }}>
        <Bieu ten={bieu} co={32} sac={mau.nhan} day={1.7} />
      </Kinh>
      <Text style={[chu.ten, { textAlign: 'center', marginTop: 6 }]}>{tieuDe}</Text>
      {moTa ? <Text style={[chu.phu, { textAlign: 'center' }]}>{moTa}</Text> : null}
      {children}
    </View>
  );
}

export function Dong({ trai, phai, dam, sac, ma, style }: { trai: string; phai: string; dam?: boolean; sac?: string; ma?: boolean; style?: StyleProp<TextStyle> }) {   // ma: mã đơn, mã biên lai — chữ nhỏ hơn để luôn nằm một dòng
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12, paddingVertical: 5 }}>
      <Text numberOfLines={2} style={[dam ? chu.ten : chu.phu, { flex: 1 }, style]}>{trai}</Text>
      <Text style={[dam ? chu.ten : chu.noiDung, chu.so, { flexShrink: 0, textAlign: 'right', maxWidth: ma ? '82%' : '64%' }, ma ? { fontSize: 15 } : null, sac ? { color: sac } : null]}>{phai}</Text>
    </View>
  );
}

export const Ke = ({ style }: { style?: StyleProp<ViewStyle> }) => <View style={[{ height: StyleSheet.hairlineWidth, backgroundColor: mau.keDam, marginVertical: 10 }, style]} />;

// Thông báo nổi phía trên màn hình
export function ThongBaoNoi() {
  const tin = useBao((s) => s.tin);
  const le = useSafeAreaInsets();
  const a = useRef(new Animated.Value(0)).current;
  useEffect(() => { Animated.spring(a, { toValue: tin ? 1 : 0, useNativeDriver: Platform.OS !== 'web', friction: 9, tension: 80 }).start(); }, [tin, a]);
  if (!tin) return null;
  const sac = tin.loai === 'loi' ? '#FF7A72' : tin.loai === 'tot' ? '#5FD3A0' : '#CBA45A';
  return (
    <Animated.View pointerEvents="none" style={{ position: 'absolute', top: le.top + 10, left: 16, right: 16, alignItems: 'center', opacity: a, transform: [{ translateY: a.interpolate({ inputRange: [0, 1], outputRange: [-20, 0] }) }], zIndex: 1000 }}>
      <View testID="thong-bao" style={{ maxWidth: 520, backgroundColor: '#0B0F10', borderRadius: 24, paddingVertical: 12, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Bieu ten={tin.loai === 'loi' ? 'canhbao' : tin.loai === 'tot' ? 'tich' : 'dongho'} co={20} sac={sac} day={2.2} />
        <Text style={[chu.phu, { color: '#FFFFFF', flexShrink: 1, fontWeight: '600' }]}>{tin.chu}</Text>
      </View>
    </Animated.View>
  );
}
