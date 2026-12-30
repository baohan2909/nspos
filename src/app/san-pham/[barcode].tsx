// Một sản phẩm: ảnh lớn, các màu/cỡ cùng dòng kèm tồn, cửa hàng gần còn hàng
import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, View } from 'react-native';
import { Text } from '@/ui/Chu';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { bao, baoLoi, goiPos, SanPham, useDanhMuc, useGio, usePhien } from '@/lib/kho';
import { tachMa, tenHien, tenMau, tien, xepMaTheoCo } from '@/lib/dinh-dang';
import { AnhSP, HuyHieu, ManTrong, Nut, The, TieuDeMan, rung, useKhung } from '@/ui/co-ban';
import { chu, do_, mau } from '@/ui/mau';
import { NenHao } from '@/ui/NenHao';

interface Ct { sp: SanPham; bien_the: SanPham[]; cua_hang: { ma_ch: string; ten: string; khu_vuc: string | null; ton: number; km: number | null }[] }

export default function SanPhamCt() {
  const p = useLocalSearchParams<{ barcode: string }>(); const router = useRouter(); const le = useSafeAreaInsets(); const { rong } = useKhung();
  const token = usePhien((s) => s.token); const maCh = usePhien((s) => s.maCh);
  const [b, setB] = useState(String(p.barcode || '')); const [ct, setCt] = useState<Ct | null>(null); const [tai, setTai] = useState(true);
  const trongGio = useGio((s) => s.dong.find((d) => d.b === b)?.sl || 0);

  useEffect(() => {
    let huy = false; setTai(true);
    goiPos<Ct>('pos_sp_ton', { p_barcode: b, p_ma_ch: maCh }).then((r) => { if (!huy) setCt(r); }).catch((e) => { if (!huy) { baoLoi(e); setCt(null); } }).finally(() => { if (!huy) setTai(false); });
    return () => { huy = true; };
  }, [b, maCh]);

  const mauSac = useMemo(() => {
    const m = new Map<string, SanPham[]>();
    for (const s of ct?.bien_the || []) { const k = tachMa(s.m).mau || '—'; const g = m.get(k); if (g) g.push(s); else m.set(k, [s]); }
    for (const g of m.values()) g.sort((a, b) => xepMaTheoCo(a.m, b.m));
    return [...m.entries()];
  }, [ct]);

  if (!token) return <Redirect href="/dang-nhap" />;
  const sp = ct?.sp; const rongAnh = Math.min(rong - do_.le * 2, 420);
  const them = () => { if (!sp) return; useDanhMuc.getState().them(sp); useGio.getState().them(sp.b); rung('vua'); bao(`Đã thêm ${sp.m}`, 'tot'); };
  return (
    <View style={{ flex: 1, backgroundColor: mau.nen }}>
      <NenHao kieu="nhan" />
      <TieuDeMan tieuDe={sp ? sp.m : 'Sản phẩm'} phu={sp?.n3 || undefined} quayLai={() => router.back()} />
      {!sp ? (tai ? <ActivityIndicator color={mau.nhan} style={{ marginTop: 60 }} /> : <ManTrong bieu="hop" tieuDe="Không có mã này trong danh mục" />) : (
        <>
          <ScrollView contentContainerStyle={{ paddingHorizontal: do_.le, paddingBottom: 24, gap: do_.khe, width: '100%', maxWidth: 760, alignSelf: 'center' }}>
            <View style={{ alignItems: 'center' }}><AnhSP uri={sp.h} co={rongAnh} bo={do_.boTam} /></View>
            <The style={{ gap: 6 }}>
              <Text style={chu.ten}>{tenHien(sp.t, sp.m)}</Text>
              <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
                <Text style={[chu.tongTien, { color: sp.gs != null ? mau.hong : mau.chu }]}>{tien(sp.gs ?? sp.g)}</Text>
                {sp.gs != null ? <Text style={[chu.phu, chu.so, { textDecorationLine: 'line-through' }]}>{tien(sp.g)}</Text> : null}
              </View>
              <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
                <HuyHieu chu={sp.k > 0 ? `Cửa hàng còn ${sp.k}` : 'Cửa hàng hết hàng'} loai={sp.k > 2 ? 'tot' : sp.k > 0 ? 'canh' : 'xam'} />
                {sp.gs != null ? <HuyHieu chu="Hàng giảm giá, không cộng chương trình" loai="hong" /> : null}
                {trongGio > 0 ? <HuyHieu chu={`Trong giỏ ${trongGio}`} loai="nhan" bieu="tui" /> : null}
              </View>
              <Text style={chu.chuThich}>Mã vạch {sp.b}</Text>
            </The>

            <The style={{ gap: 12 }}>
              <Text style={chu.ten}>Màu và cỡ cùng dòng</Text>
              {mauSac.map(([mauMa, ds]) => (
                <View key={mauMa} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <AnhSP uri={ds.find((x) => x.h)?.h} co={40} bo={10} />
                  <View style={{ width: 76 }}>
                    <Text numberOfLines={1} style={[chu.phu, { color: mau.chu, fontWeight: '600' }]}>{tenMau(mauMa)}</Text>
                    <Text numberOfLines={1} style={[chu.chuThich, { fontSize: 12, lineHeight: 15 }]}>{mauMa}</Text>
                  </View>
                  <View style={{ flex: 1, flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                    {ds.map((s) => {
                      const chon = s.b === sp.b; const co = tachMa(s.m).co || '•';
                      return (
                        <Pressable key={s.b} testID={`bt-${s.m}`} onPress={() => setB(s.b)} accessibilityLabel={`${s.m}, còn ${Math.max(0, s.k)}`}
                          style={{ minWidth: 52, height: 44, paddingHorizontal: 8, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: chon ? mau.nhan : s.k > 0 ? mau.nhanNhat : mau.xamNhat }}>
                          <Text style={{ fontSize: 14, fontWeight: '700', color: chon ? '#FFF' : s.k > 0 ? mau.nhan : mau.mo }}>{co}</Text>
                          <Text style={{ fontSize: 11, color: chon ? 'rgba(255,255,255,0.85)' : mau.phu, ...chu.so }}>{Math.max(0, s.k)}</Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
              ))}
            </The>

            <The testID="the-ch-gan" style={{ gap: 4 }}>
              <Text style={chu.ten}>Cửa hàng khác còn hàng</Text>
              <Text style={[chu.chuThich, { marginBottom: 6 }]}>Gần cửa hàng mình xếp trước · số tồn theo lần đồng bộ gần nhất</Text>
              {tai ? <ActivityIndicator color={mau.nhan} /> : ct!.cua_hang.length === 0 ? <Text style={chu.phu}>Không cửa hàng nào khác còn mã này.</Text> : ct!.cua_hang.map((c) => (
                <View key={c.ma_ch} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8, borderTopWidth: 1, borderTopColor: mau.ke }}>
                  <View style={{ flex: 1 }}>
                    <Text numberOfLines={1} style={[chu.noiDung, { fontSize: 15 }]}>{c.ten}</Text>
                    <Text numberOfLines={1} style={chu.chuThich}>{c.ma_ch}{c.khu_vuc ? ` · ${c.khu_vuc}` : ''}</Text>
                  </View>
                  {c.km != null ? <Text style={[chu.chuThich, chu.so]}>{String(c.km).replace('.', ',')} km</Text> : null}
                  <HuyHieu chu={`Còn ${c.ton}`} loai="tot" />
                </View>
              ))}
            </The>
          </ScrollView>
          <View style={{ paddingHorizontal: do_.le, paddingTop: 10, paddingBottom: Math.max(le.bottom, 12), backgroundColor: mau.the, borderTopWidth: 1, borderTopColor: mau.ke }}>
            <View style={{ flexDirection: 'row', gap: 10, width: '100%', maxWidth: 720, alignSelf: 'center' }}>
              <Nut testID="nut-them-gio" chu={sp.k > 0 ? 'Thêm vào giỏ' : 'Thêm vào giỏ (tồn hệ thống đã hết)'} bieu="cong" onPress={them} style={{ flex: 1 }} />
              {trongGio > 0 ? <Nut chu="Giỏ hàng" kieu="phu" bieu="tui" onPress={() => router.push('/gio-hang')} /> : null}
            </View>
          </View>
        </>
      )}
    </View>
  );
}
