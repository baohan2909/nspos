// Thành phần giao diện dùng chung
import React, { useEffect, useRef } from 'react';
import {
  ActivityIndicator, Animated, Platform, Pressable, StyleProp, StyleSheet, Text, TextInput, TextInputProps, TextStyle, View, ViewStyle, useWindowDimensions,
} from 'react-native';
import { Image } from 'expo-image';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Bieu } from './Bieu';
import { bong, chu, do_, mau } from './mau';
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
export function Nut({ chu: nhan, onPress, kieu = 'chinh', bieu, dangChay, tat, style, nho, testID }: {
  chu: string; onPress?: () => void; kieu?: KieuNut; bieu?: string; dangChay?: boolean; tat?: boolean; style?: StyleProp<ViewStyle>; nho?: boolean; testID?: string;
}) {
  const nen = kieu === 'chinh' ? mau.nhan : kieu === 'nguy' ? mau.loiNhat : kieu === 'phu' ? mau.nhanNhat : 'transparent';
  const sac = kieu === 'chinh' ? '#FFFFFF' : kieu === 'nguy' ? mau.loi : mau.nhan;
  const khoa = !!tat || !!dangChay;
  return (
    <Pressable testID={testID} accessibilityRole="button" accessibilityLabel={nhan} disabled={khoa}
      onPress={() => { rung('nhe'); onPress?.(); }}
      style={({ pressed }) => [
        { height: nho ? 44 : 52, borderRadius: 999, paddingHorizontal: nho ? 16 : 22, backgroundColor: nen, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
          opacity: khoa ? 0.45 : pressed ? 0.86 : 1, transform: [{ scale: pressed ? 0.97 : 1 }] }, style]}>
      {dangChay ? <ActivityIndicator color={sac} /> : bieu ? <Bieu ten={bieu} co={nho ? 18 : 20} sac={sac} day={2} /> : null}
      <Text numberOfLines={1} style={{ color: sac, fontSize: nho ? 15 : 17, fontWeight: '600', fontFamily: chu.ten.fontFamily }}>{nhan}</Text>
    </Pressable>
  );
}

export function NutTron({ bieu, onPress, co = 44, sac = mau.chu, nen = mau.xamNhat, nhan, testID }: { bieu: string; onPress?: () => void; co?: number; sac?: string; nen?: string; nhan: string; testID?: string }) {
  return (
    <Pressable testID={testID} accessibilityRole="button" accessibilityLabel={nhan} hitSlop={6} onPress={() => { rung('nhe'); onPress?.(); }}
      style={({ pressed }) => ({ width: co, height: co, borderRadius: co / 2, backgroundColor: nen, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.7 : 1 })}>
      <Bieu ten={bieu} co={Math.round(co * 0.48)} sac={sac} day={2} />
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
      style={{ height: 36, paddingHorizontal: 14, borderRadius: 18, backgroundColor: chon ? mau.nhan : mau.the, borderWidth: 1, borderColor: chon ? mau.nhan : mau.ke, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      <Text numberOfLines={1} style={{ color: chon ? '#FFF' : mau.chu, fontSize: 15, fontWeight: chon ? '600' : '500', fontFamily: chu.ten.fontFamily }}>{nhan}</Text>
      {dem != null ? <Text style={{ color: chon ? 'rgba(255,255,255,0.8)' : mau.phu, fontSize: 13, ...chu.so }}>{dem}</Text> : null}
    </Pressable>
  );
}

export function ONhap({ nhan, bieu, style, khung, phai, ...p }: TextInputProps & { nhan?: string; bieu?: string; khung?: StyleProp<ViewStyle>; phai?: React.ReactNode }) {
  return (
    <View style={khung}>
      {nhan ? <Text style={[chu.chuThich, { marginBottom: 6, marginLeft: 4 }]}>{nhan}</Text> : null}
      <View style={{ height: 48, borderRadius: 14, backgroundColor: mau.the, borderWidth: 1, borderColor: mau.ke, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, gap: 10 }}>
        {bieu ? <Bieu ten={bieu} co={20} sac={mau.phu} /> : null}
        <TextInput placeholderTextColor={mau.mo} {...p}
          style={[{ flex: 1, minWidth: 0, height: 46, fontSize: 17, color: mau.chu, fontFamily: chu.ten.fontFamily, padding: 0 }, Platform.OS === 'web' ? ({ outlineStyle: 'none' } as any) : null, style]} />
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
      <View style={{ width: 72, height: 72, borderRadius: 36, backgroundColor: mau.xamNhat, alignItems: 'center', justifyContent: 'center' }}>
        <Bieu ten={bieu} co={32} sac={mau.phu} day={1.6} />
      </View>
      <Text style={[chu.ten, { textAlign: 'center', marginTop: 6 }]}>{tieuDe}</Text>
      {moTa ? <Text style={[chu.phu, { textAlign: 'center' }]}>{moTa}</Text> : null}
      {children}
    </View>
  );
}

export function Dong({ trai, phai, dam, sac, style }: { trai: string; phai: string; dam?: boolean; sac?: string; style?: StyleProp<TextStyle> }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12, paddingVertical: 5 }}>
      <Text numberOfLines={2} style={[dam ? chu.ten : chu.phu, { flex: 1 }, style]}>{trai}</Text>
      <Text style={[dam ? chu.ten : chu.noiDung, chu.so, { flexShrink: 0, textAlign: 'right', maxWidth: '64%' }, sac ? { color: sac } : null]}>{phai}</Text>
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
  const sac = tin.loai === 'loi' ? mau.loi : tin.loai === 'tot' ? mau.tot : mau.chu;
  return (
    <Animated.View pointerEvents="none" style={{ position: 'absolute', top: le.top + 10, left: 16, right: 16, alignItems: 'center', opacity: a, transform: [{ translateY: a.interpolate({ inputRange: [0, 1], outputRange: [-20, 0] }) }], zIndex: 1000 }}>
      <View testID="thong-bao" style={[{ maxWidth: 520, backgroundColor: mau.the, borderRadius: 16, paddingVertical: 12, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderColor: mau.ke }, bong]}>
        <Bieu ten={tin.loai === 'loi' ? 'canhbao' : tin.loai === 'tot' ? 'tich' : 'dongho'} co={20} sac={sac} day={2} />
        <Text style={[chu.phu, { color: mau.chu, flexShrink: 1 }]}>{tin.chu}</Text>
      </View>
    </Animated.View>
  );
}
