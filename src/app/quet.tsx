// Quét mã liên tục: đưa mã vào khung là sản phẩm vào giỏ
import React, { useCallback, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, Text, View } from 'react-native';
import { Redirect, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { goiPos, SanPham, useDanhMuc, useGio, usePhien } from '@/lib/kho';
import { tien } from '@/lib/dinh-dang';
import { MayQuet, coDenPin } from '@/thiet-bi/MayQuet';
import { AnhSP, Nut, NutTron, ONhap, rung } from '@/ui/co-ban';
import { chu, mau } from '@/ui/mau';

export default function Quet() {
  const router = useRouter(); const le = useSafeAreaInsets();
  const token = usePhien((s) => s.token); const maCh = usePhien((s) => s.maCh);
  const soSp = useGio((s) => s.dong.reduce((t, d) => t + d.sl, 0));
  const [den, setDen] = useState(false); const [go, setGo] = useState('');
  const [vua, setVua] = useState<{ sp: SanPham | null; ma: string; sl: number; loi?: string } | null>(null);
  const cuoi = useRef<{ ma: string; luc: number }>({ ma: '', luc: 0 }); const ban = useRef(false);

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
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: '#000' }}>
      <MayQuet onMa={xuLy} den={den} />
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}>
        <View style={{ width: '78%', maxWidth: 420, aspectRatio: 1.7, borderRadius: 24, borderWidth: 3, borderColor: 'rgba(255,255,255,0.9)', marginBottom: 120 }} />
        <Text style={[chu.chuThich, { color: 'rgba(255,255,255,0.85)', marginTop: -104 }]}>Đưa mã vạch vào khung</Text>
      </View>
      <View style={{ position: 'absolute', top: le.top + 10, left: 16, right: 16, flexDirection: 'row', justifyContent: 'space-between' }}>
        <NutTron testID="nut-dong-quet" bieu="dong" nhan="Đóng" sac="#FFF" nen="rgba(0,0,0,0.45)" onPress={() => router.back()} />
        {coDenPin ? <NutTron bieu="den" nhan="Đèn pin" sac={den ? '#000' : '#FFF'} nen={den ? '#FFF' : 'rgba(0,0,0,0.45)'} onPress={() => setDen(!den)} /> : <View />}
      </View>
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 16, paddingBottom: Math.max(le.bottom, 14), alignItems: 'center' }}>
        <View style={{ width: '100%', maxWidth: 520, gap: 10 }}>
          {vua ? (
            <View testID="vua-quet" style={{ backgroundColor: mau.the, borderRadius: 20, padding: 12, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <AnhSP uri={vua.sp?.h} co={56} bo={12} />
              <View style={{ flex: 1 }}>
                <Text numberOfLines={1} style={[chu.ten, { fontSize: 15 }]}>{vua.sp ? vua.sp.t : vua.ma}</Text>
                <Text numberOfLines={1} style={[chu.chuThich, vua.loi ? { color: vua.sp ? mau.canh : mau.loi, fontWeight: '600' } : null]}>{vua.sp ? `${vua.sp.m} · ${tien(vua.sp.gs ?? vua.sp.g)}${vua.loi ? ` · ${vua.loi}` : ''}` : vua.loi}</Text>
              </View>
              {vua.sp ? <Text style={[chu.tieuDe, { color: mau.nhan }]}>× {vua.sl}</Text> : null}
            </View>
          ) : null}
          <ONhap testID="o-go-ma" bieu="quet" placeholder="Gõ mã vạch hoặc mã hàng" value={go} onChangeText={setGo} autoCapitalize="characters" autoCorrect={false}
            returnKeyType="done" onSubmitEditing={() => { cuoi.current = { ma: '', luc: 0 }; xuLy(go); setGo(''); }} />
          <Nut testID="nut-xong-quet" chu={soSp > 0 ? `Xem giỏ · ${soSp} sản phẩm` : 'Đóng'} onPress={() => (soSp > 0 ? router.replace('/gio-hang') : router.back())} />
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}
