// "Ai đang bán?": máy của cửa hàng dùng chung, mỗi nhân viên vào bằng mã PIN 6 số của mình. Đơn ghi đúng tên người bán.
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Animated, Platform, Pressable, ScrollView, View, useWindowDimensions } from 'react-native';
import { Image } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { baoLoi, goiPos, usePhien, useViTri } from '@/lib/kho';
import { Text } from './Chu';
import { Bieu } from './Bieu';
import { DaiNhan, HuyHieu, Nut, NutTron, ONhap, rung } from './co-ban';
import { NenHao } from './NenHao';
import { bong, chu, DAI_NHAT, do_, mau, quang, quangNhat } from './mau';

interface NhanVien { ma: string; ten: string; chuc_vu: string | null; anh: string | null; trong_ca: boolean; co_pin: boolean }
export const tenGon = (t: string) => { const p = (t || '').trim().split(/\s+/); return p.length > 2 ? p.slice(-2).join(' ') : t; };
const chuDau = (t: string) => { const p = (t || '?').trim().split(/\s+/); return ((p.length > 1 ? p[p.length - 2][0] : '') + p[p.length - 1][0]).toUpperCase(); };
export function AnhNguoi({ ten, anh, co = 56 }: { ten: string; anh?: string | null; co?: number }) {
  return (
    <DaiNhan style={{ width: co, height: co, borderRadius: co / 2, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
      <Text style={{ color: '#FFF', fontSize: co * 0.34, fontWeight: '800', fontFamily: chu.ten.fontFamily }}>{chuDau(ten)}</Text>
      {anh ? <Image source={{ uri: anh }} style={{ position: 'absolute', width: co, height: co }} contentFit="cover" cachePolicy="disk" /> : null}
    </DaiNhan>
  );
}

export function BanPhimSo({ onSo, onXoa, co }: { onSo: (s: string) => void; onXoa: () => void; co: number }) {
  const phim = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'x'];
  return (
    <View style={{ width: co * 3 + 44, flexDirection: 'row', flexWrap: 'wrap', gap: 22, rowGap: Math.round(co * 0.2) }}>
      {phim.map((k, i) => (k === '' ? <View key={i} style={{ width: co, height: co }} /> : (
        <Pressable key={i} testID={`phim-${k}`} accessibilityRole="button" accessibilityLabel={k === 'x' ? 'Xóa một số' : k} onPress={() => { rung('nhe'); if (k === 'x') onXoa(); else onSo(k); }}
          style={({ pressed }) => [{ width: co, height: co, borderRadius: co / 2, transform: [{ scale: pressed ? 0.92 : 1 }] }, k === 'x' ? null : pressed ? quang : quangNhat]}>
          {({ pressed }) => (k === 'x' ? <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><Bieu ten="xoalui" co={28} sac={mau.nhan} /></View> : (
            <DaiNhan mauDai={pressed ? undefined : DAI_NHAT} style={{ flex: 1, borderRadius: co / 2, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ fontSize: 28, lineHeight: 34, fontWeight: '600', color: pressed ? '#FFF' : mau.chu, fontFamily: chu.ten.fontFamily, ...chu.so }}>{k}</Text>
            </DaiNhan>
          ))}
        </Pressable>
      )))}
    </View>
  );
}

export function VaoBan() {
  const token = usePhien((s) => s.token); const nguoi = usePhien((s) => s.nguoi); const nguoiBan = usePhien((s) => s.nguoiBan); const maCh = usePhien((s) => s.maCh);
  const tenCh = usePhien((s) => s.cuaHang.find((c) => c.ma_ch === s.maCh)?.ten || ''); const tt = useViTri((s) => s.tt);
  const hien = !!token && nguoi?.loai === 'TK' && nguoi.vai_tro === 'CH' && !nguoiBan;
  const le = useSafeAreaInsets(); const { width, height } = useWindowDimensions();
  const [ds, setDs] = useState<NhanVien[] | null>(null); const [chon, setChon] = useState<NhanVien | null>(null); const [khac, setKhac] = useState(false); const [maKhac, setMaKhac] = useState('');
  const [pin, setPin] = useState(''); const [pin1, setPin1] = useState(''); const [loi, setLoi] = useState(''); const [chay, setChay] = useState(false); const lac = useRef(new Animated.Value(0)).current;

  const nap = useCallback(() => { setDs(null); goiPos<NhanVien[]>('pos_nguoi_ban_ds').then(setDs).catch((e) => { baoLoi(e); setDs([]); }); }, []);
  useEffect(() => { if (hien && tt === 'DUOC') { setChon(null); setPin(''); setPin1(''); setLoi(''); setKhac(false); nap(); } }, [hien, tt === 'DUOC', maCh]);   // eslint-disable-line
  const rungLac = () => { rung('loi'); lac.setValue(0); Animated.sequence([10, -10, 7, -7, 0].map((x) => Animated.timing(lac, { toValue: x, duration: 55, useNativeDriver: Platform.OS !== 'web' }))).start(); };
  const mo = (n: NhanVien) => { setChon(n); setPin(''); setPin1(''); setLoi(''); };

  const xong = useCallback(async (p: string) => {
    if (!chon) return;
    if (!chon.co_pin && !pin1) { setPin1(p); setPin(''); setLoi(''); return; }
    if (!chon.co_pin && pin1 !== p) { setLoi('Hai lần nhập chưa giống nhau, tạo lại từ đầu'); setPin(''); setPin1(''); rungLac(); return; }
    setChay(true);
    try {
      const r = await usePhien.getState().vaoBan(chon.ma, p, !chon.co_pin);
      if (!r.ok) {
        if (r.ma_loi === 'CHUA_CO_PIN') setChon({ ...chon, co_pin: false });
        setLoi(r.loi || 'Không vào được'); setPin(''); setPin1(''); rungLac();
      } else rung('tot');
    } catch (e) { setLoi(e instanceof Error ? e.message : 'Không vào được'); setPin(''); setPin1(''); }
    finally { setChay(false); }
  }, [chon, pin1]);   // eslint-disable-line
  const bam = useCallback((k: string) => { if (chay) return; setLoi(''); setPin((x) => { if (x.length >= 6) return x; const y = x + k; if (y.length === 6) setTimeout(() => xong(y), 90); return y; }); }, [chay, xong]);
  const xoa = useCallback(() => setPin((x) => x.slice(0, -1)), []);
  useEffect(() => {   // máy tính: gõ bằng bàn phím
    if (Platform.OS !== 'web' || !hien || !chon) return;
    const f = (e: KeyboardEvent) => { if (/^\d$/.test(e.key)) bam(e.key); else if (e.key === 'Backspace') xoa(); };
    window.addEventListener('keydown', f); return () => window.removeEventListener('keydown', f);
  }, [hien, chon, bam, xoa]);

  if (!hien || tt !== 'DUOC') return null;
  const cot = width >= 700 ? 3 : 2; const rong = (Math.min(width, 760) - do_.le * 2 - do_.khe * (cot - 1)) / cot;
  const coPhim = Math.round(Math.min(78, (height - le.top - le.bottom - 330) / 4.8));
  return (
    <View testID="man-vao-ban" accessibilityViewIsModal style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 940, backgroundColor: mau.nen }}>
      <NenHao kieu="nhan" />
      {!chon ? (
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingTop: le.top + 18, paddingHorizontal: do_.le, paddingBottom: le.bottom + 28, width: '100%', maxWidth: 760, alignSelf: 'center' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 18 }}>
            <View style={{ flex: 1 }}><Text numberOfLines={1} style={chu.chuThich}>{tenCh} · {maCh}</Text><Text style={chu.tieuDeLon}>Ai đang bán?</Text></View>
            <NutTron testID="nut-tai-nv" bieu="lammoi" nhan="Tải lại danh sách" onPress={nap} />
          </View>
          {!ds ? <ActivityIndicator color={mau.nhan} style={{ marginTop: 60 }} /> : (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: do_.khe }}>
              {ds.map((n) => (
                <Pressable key={n.ma} testID={`nv-${n.ma}`} accessibilityRole="button" accessibilityLabel={n.ten} onPress={() => { rung('nhe'); mo(n); }}
                  style={({ pressed }) => [{ width: rong, minHeight: 168, backgroundColor: mau.the, borderRadius: 26, padding: 14, alignItems: 'center', gap: 8, transform: [{ scale: pressed ? 0.97 : 1 }] }, bong]}>
                  <View>
                    <AnhNguoi ten={n.ten} anh={n.anh} co={64} />
                    {n.trong_ca ? <View style={{ position: 'absolute', right: 0, bottom: 0, width: 18, height: 18, borderRadius: 9, backgroundColor: mau.tot, borderWidth: 3, borderColor: '#FFF' }} /> : null}
                  </View>
                  <Text numberOfLines={2} style={[chu.ten, { fontSize: 15, lineHeight: 20, textAlign: 'center' }]}>{n.ten}</Text>
                  <Text numberOfLines={1} style={[chu.chuThich, { marginTop: -4 }]}>{n.ma}</Text>
                  <View style={{ marginTop: 'auto', alignSelf: 'center' }}>{n.trong_ca ? <HuyHieu chu="Đang trong ca" loai="tot" /> : !n.co_pin ? <HuyHieu chu="Tạo PIN" loai="vang" /> : null}</View>
                </Pressable>
              ))}
              {!ds.length ? <Text style={[chu.phu, { width: '100%', textAlign: 'center', paddingVertical: 24 }]}>Chưa có danh sách nhân viên của cửa hàng này. Dùng ô bên dưới để nhập mã.</Text> : null}
            </View>
          )}
          {khac ? (
            <View style={{ marginTop: 16, gap: 10 }}>
              <ONhap testID="o-ma-nv" nhan="Mã nhân viên" bieu="nguoi" placeholder="Ví dụ NS01234" value={maKhac} onChangeText={setMaKhac} autoCapitalize="characters" autoCorrect={false} autoFocus />
              <Nut testID="nut-nv-khac-tiep" chu="Tiếp tục" tat={!/^(NS|CTV)\d{4,5}$/i.test(maKhac.trim())} onPress={() => mo({ ma: maKhac.trim().toUpperCase(), ten: maKhac.trim().toUpperCase(), chuc_vu: null, anh: null, trong_ca: false, co_pin: true })} />
            </View>
          ) : <Nut testID="nut-nv-khac" chu="Nhân viên khác" kieu="phu" bieu="cong" style={{ marginTop: 18 }} onPress={() => setKhac(true)} />}
          <Pressable testID="nut-vao-ban-dang-xuat" onPress={() => usePhien.getState().dangXuat()} style={{ alignSelf: 'center', padding: 14, marginTop: 6 }}><Text style={[chu.chuThich, { color: mau.nhan, fontWeight: '600' }]}>Đăng xuất tài khoản cửa hàng</Text></Pressable>
        </ScrollView>
      ) : (
        <View style={{ flex: 1, alignItems: 'center', paddingTop: le.top + 12, paddingBottom: le.bottom + 16 }}>
          <View style={{ alignSelf: 'stretch', paddingHorizontal: do_.le }}><View style={{ alignSelf: 'flex-start' }}><NutTron testID="nut-pin-lui" bieu="trai" nhan="Chọn người khác" onPress={() => setChon(null)} /></View></View>
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 6 }}>
            <AnhNguoi ten={chon.ten} anh={chon.anh} co={76} />
            <Text style={[chu.tieuDe, { marginTop: 10 }]}>{chon.ten}</Text>
            <Text testID="nhac-pin" style={chu.phu}>{chon.co_pin ? 'Nhập mã PIN' : pin1 ? 'Nhập lại PIN để xác nhận' : 'Tạo PIN 6 số của riêng bạn'}</Text>
            <Animated.View style={{ flexDirection: 'row', gap: 16, marginTop: 18, height: 20, alignItems: 'center', transform: [{ translateX: lac }] }}>
              {chay ? <ActivityIndicator color={mau.nhan} /> : [0, 1, 2, 3, 4, 5].map((i) => <View key={i} style={[{ width: 14, height: 14, borderRadius: 7, borderWidth: 2, borderColor: i < pin.length ? mau.sang : 'rgba(14,26,27,0.18)', backgroundColor: i < pin.length ? mau.sang : 'transparent' }, i < pin.length ? quang : null]} />)}
            </Animated.View>
            <Text testID="loi-pin" numberOfLines={2} style={[chu.chuThich, { color: mau.loi, minHeight: 36, marginTop: 10, textAlign: 'center', paddingHorizontal: 32 }]}>{loi}</Text>
          </View>
          <BanPhimSo co={coPhim} onSo={bam} onXoa={xoa} />
        </View>
      )}
    </View>
  );
}
