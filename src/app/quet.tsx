// Quét mã liên tục: đưa mã vào khung là sản phẩm vào giỏ
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Easing, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Redirect, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { goiPos, SanPham, useDanhMuc, useGio, usePhien } from '@/lib/kho';
import { tien } from '@/lib/dinh-dang';
import { MayQuet, coDenPin } from '@/thiet-bi/MayQuet';
import { Bieu } from '@/ui/Bieu';
import { Kinh } from '@/ui/Kinh';
import { AnhSP, DaiNhan, NutTron, rung } from '@/ui/co-ban';
import { chu, mau, quang } from '@/ui/mau';

const KHUNG_R = 270, KHUNG_C = 190;

export default function Quet() {
  const router = useRouter(); const le = useSafeAreaInsets();
  const token = usePhien((s) => s.token); const maCh = usePhien((s) => s.maCh);
  const soSp = useGio((s) => s.dong.reduce((t, d) => t + d.sl, 0));
  const [den, setDen] = useState(false); const [go, setGo] = useState('');
  const [vua, setVua] = useState<{ sp: SanPham | null; ma: string; sl: number; loi?: string } | null>(null);
  const cuoi = useRef<{ ma: string; luc: number }>({ ma: '', luc: 0 }); const ban = useRef(false);
  const tia = useRef(new Animated.Value(0)).current; const noi = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const v = Animated.loop(Animated.sequence([
      Animated.timing(tia, { toValue: 1, duration: 1200, easing: Easing.inOut(Easing.ease), useNativeDriver: Platform.OS !== 'web' }),
      Animated.timing(tia, { toValue: 0, duration: 1200, easing: Easing.inOut(Easing.ease), useNativeDriver: Platform.OS !== 'web' }),
    ])); v.start(); return () => v.stop();
  }, [tia]);
  useEffect(() => { if (vua) { noi.setValue(0); Animated.spring(noi, { toValue: 1, friction: 7, tension: 90, useNativeDriver: Platform.OS !== 'web' }).start(); } }, [vua, noi]);

  const xuLy = useCallback(async (tho: string) => {
    const ma = tho.trim(); if (!ma || ban.current) return;
    const gio = Date.now();
    if (cuoi.current.ma === ma && gio - cuoi.current.luc < 1500) return;      // cùng một mã chỉ nhận lại sau 1,5 giây
    cuoi.current = { ma, luc: gio };
    const dm = useDanhMuc.getState();
    let sp = dm.theoMa.get(ma) || dm.sp.find((x) => x.m.toUpperCase() === ma.toUpperCase()) || null;
    if (!sp) {
      ban.current = true;
      try {
        const r = await goiPos<SanPham[]>('pos_sp_tim', { p_q: ma, p_ma_ch: maCh });
        const dung = (r || []).filter((x) => x.b === ma || x.m.toUpperCase() === ma.toUpperCase());
        if (dung.length === 1) { sp = dung[0]; dm.them(sp); }
      } catch { /* mất mạng: coi như không thấy */ } finally { ban.current = false; }
    }
    if (!sp) { rung('loi'); setVua({ sp: null, ma, sl: 0, loi: 'Không có trong danh mục' }); return; }
    useGio.getState().them(sp.b); rung('vua');
    const sl = useGio.getState().dong.find((d) => d.b === sp!.b)?.sl || 1;
    setVua({ sp, ma, sl, loi: sp.k - sl < 0 ? 'Tồn hệ thống đã hết' : undefined });
  }, [maCh]);

  if (!token) return <Redirect href="/dang-nhap" />;
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: '#101617' }}>
      <MayQuet onMa={xuLy} den={den} />
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center', paddingBottom: 140 }]}>
        <View style={{ width: KHUNG_R, height: KHUNG_C }}>
          <Svg width={KHUNG_R} height={KHUNG_C} style={{ position: 'absolute' }}>
            <Path d={`M4 44V20A16 16 0 0 1 20 4h24M${KHUNG_R - 44} 4h24a16 16 0 0 1 16 16v24M${KHUNG_R - 4} ${KHUNG_C - 44}v24a16 16 0 0 1-16 16h-24M44 ${KHUNG_C - 4}H20a16 16 0 0 1-16-16v-24`}
              stroke="#FFFFFF" strokeWidth={5} strokeLinecap="round" fill="none" />
          </Svg>
          <Animated.View style={{ position: 'absolute', left: 16, right: 16, top: 0, height: 2, borderRadius: 1, backgroundColor: mau.sang,
            transform: [{ translateY: tia.interpolate({ inputRange: [0, 1], outputRange: [16, KHUNG_C - 18] }) }],
            ...(Platform.OS === 'web' ? ({ boxShadow: '0 0 14px #3FB6A8' } as any) : { shadowColor: mau.sang, shadowOpacity: 0.9, shadowRadius: 8, shadowOffset: { width: 0, height: 0 } }) }} />
        </View>
        <Text style={{ marginTop: 18, color: 'rgba(255,255,255,0.78)', fontSize: 14, fontFamily: chu.ten.fontFamily }}>Đưa mã vạch vào khung, sản phẩm tự vào giỏ</Text>
      </View>

      <View style={{ position: 'absolute', top: le.top + 10, left: 16, right: 16, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <NutTron testID="nut-dong-quet" bieu="dong" nhan="Đóng" sac="#FFF" toi onPress={() => router.back()} />
        <Kinh toi style={{ height: 44, paddingHorizontal: 16, borderRadius: 22, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: mau.sang }} />
          <Text style={{ color: '#FFF', fontSize: 14, fontWeight: '600', fontFamily: chu.ten.fontFamily }}>Quét liên tục</Text>
        </Kinh>
        {coDenPin ? <NutTron bieu="den" nhan="Đèn pin" sac={den ? '#0E1A1B' : '#FFF'} nen={den ? '#FFF' : undefined} toi onPress={() => setDen(!den)} /> : <View style={{ width: 44 }} />}
      </View>

      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 12, paddingBottom: Math.max(le.bottom, 14), alignItems: 'center' }}>
        <View style={{ width: '100%', maxWidth: 520, gap: 10 }}>
          {vua ? (
            <Animated.View testID="vua-quet" style={{ backgroundColor: 'rgba(255,255,255,0.94)', borderRadius: 28, padding: 12, flexDirection: 'row', alignItems: 'center', gap: 12,
              opacity: noi, transform: [{ translateY: noi.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) }, { scale: noi.interpolate({ inputRange: [0, 1], outputRange: [0.96, 1] }) }] }}
>
              <AnhSP uri={vua.sp?.h} co={56} bo={18} />
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text numberOfLines={1} style={[chu.ten, { fontSize: 15, fontWeight: '700' }]}>{vua.sp ? vua.sp.t : vua.ma}</Text>
                <Text numberOfLines={1} style={[chu.chuThich, chu.so, vua.loi ? { color: vua.sp ? mau.canh : mau.loi, fontWeight: '600' } : null]}>{vua.sp ? `${vua.sp.m} · ${tien(vua.sp.gs ?? vua.sp.g)}${vua.loi ? ` · ${vua.loi}` : ''}` : vua.loi}</Text>
              </View>
              {vua.sp ? <View style={{ height: 40, minWidth: 40, paddingHorizontal: 10, borderRadius: 20, backgroundColor: mau.nhan, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ color: '#FFF', fontSize: 16, fontWeight: '800', fontFamily: chu.ten.fontFamily, ...chu.so }}>×{vua.sl}</Text></View>
                : <Bieu ten="canhbao" co={24} sac={mau.loi} day={2} />}
            </Animated.View>
          ) : null}
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Kinh toi style={{ flex: 1, height: 60, borderRadius: 30, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18, gap: 10 }}>
              <Bieu ten="quet" co={18} sac="rgba(255,255,255,0.7)" day={2} />
              <TextInput testID="o-go-ma" placeholder="Gõ mã nếu mã mờ" placeholderTextColor="rgba(255,255,255,0.55)" value={go} onChangeText={setGo}
                autoCapitalize="characters" autoCorrect={false} returnKeyType="done" accessibilityLabel="Gõ mã vạch hoặc mã hàng"
                onSubmitEditing={() => { cuoi.current = { ma: '', luc: 0 }; xuLy(go); setGo(''); }}
                style={[{ flex: 1, minWidth: 0, height: 56, color: '#FFF', fontSize: 16, fontFamily: chu.ten.fontFamily, padding: 0 }, Platform.OS === 'web' ? ({ outlineStyle: 'none' } as any) : null]} />
            </Kinh>
            <Pressable testID="nut-xong-quet" accessibilityRole="button" accessibilityLabel={soSp > 0 ? `Xem giỏ, ${soSp} sản phẩm` : 'Đóng'}
              onPress={() => (soSp > 0 ? router.replace('/gio-hang') : router.back())}
              style={({ pressed }) => [{ borderRadius: 30, transform: [{ scale: pressed ? 0.96 : 1 }] }, quang]}>
              <DaiNhan style={{ height: 60, paddingHorizontal: 20, borderRadius: 30, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Text style={{ color: '#FFF', fontSize: 15, fontWeight: '700', fontFamily: chu.ten.fontFamily }}>{soSp > 0 ? 'Xem giỏ' : 'Đóng'}</Text>
                {soSp > 0 ? <View style={{ height: 24, minWidth: 24, paddingHorizontal: 6, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.25)', alignItems: 'center', justifyContent: 'center' }}>
                  <Text style={{ color: '#FFF', fontSize: 13, fontWeight: '700', ...chu.so }}>{soSp}</Text></View> : null}
              </DaiNhan>
            </Pressable>
          </View>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}
