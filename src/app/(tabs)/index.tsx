// Màn Bán hàng: lưới sản phẩm có ảnh, tìm kiếm, lọc ngành, chạm cỡ để thêm vào giỏ
import React, { useEffect, useMemo, useState } from 'react';
import { FlatList, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { bao, baoLoi, SanPham, tinhGio, useDanhMuc, useGio, useHangCho, usePhien } from '@/lib/kho';
import { boDau, tachMa, tenHien, tien, xepMaTheoCo } from '@/lib/dinh-dang';
import { Bieu } from '@/ui/Bieu';
import { ChonCuaHang } from '@/ui/ChonCuaHang';
import { AnhSP, Chip, HuyHieu, ManTrong, NutTron, ONhap, TieuDeMan, rung, useKhung } from '@/ui/co-ban';
import { bong, chu, do_, mau } from '@/ui/mau';

interface MauSP { khoa: string; ten: string; hinh: string | null; gia: number; giaSale: number | null; ton: number; bienThe: SanPham[] }
const xepCo = (a: SanPham, b: SanPham) => xepMaTheoCo(a.m, b.m);
type Loc = 'TAT' | 'BH' | 'NV' | 'PK' | 'SALE';

export function gomMau(sp: SanPham[], q: string, loc: Loc, chiCon: boolean): MauSP[] {
  const tu = boDau(q.trim()).split(/\s+/).filter(Boolean);
  const m = new Map<string, MauSP>();
  for (const s of sp) {
    if (loc === 'SALE' ? s.gs == null : loc !== 'TAT' && s.n !== loc) continue;
    if (tu.length && !tu.every((t) => (s._tim || '').includes(t))) continue;
    const khoa = tachMa(s.m).mauSP;
    let g = m.get(khoa);
    if (!g) { g = { khoa, ten: tenHien(s.t, s.m), hinh: s.h, gia: s.g, giaSale: s.gs, ton: 0, bienThe: [] }; m.set(khoa, g); }
    if (!g.hinh && s.h) g.hinh = s.h;
    g.ton += Math.max(0, s.k); g.bienThe.push(s);
  }
  let ds = [...m.values()];
  if (chiCon && !tu.length) ds = ds.filter((g) => g.ton > 0);
  for (const g of ds) g.bienThe.sort(xepCo);
  return ds.sort((a, b) => (b.ton > 0 ? 1 : 0) - (a.ton > 0 ? 1 : 0) || a.khoa.localeCompare(b.khoa));
}

function TheMau({ g, rong, trongGio, onThem, onXem }: { g: MauSP; rong: number; trongGio: Map<string, number>; onThem: (s: SanPham) => void; onXem: (s: SanPham) => void }) {
  return (
    <View style={[{ width: rong, backgroundColor: mau.the, borderRadius: do_.boThe, padding: 10 }, bong]}>
      <Pressable testID={`anh-${g.khoa}`} onPress={() => onXem(g.bienThe[0])} accessibilityLabel={`Xem ${g.ten}`}>
        <AnhSP uri={g.hinh} style={{ width: '100%' }} />
        {g.giaSale != null ? <View style={{ position: 'absolute', left: 8, top: 8 }}><HuyHieu chu="Giảm giá" loai="hong" /></View> : null}
        {g.ton <= 0 ? <View style={{ position: 'absolute', right: 8, top: 8 }}><HuyHieu chu="Hết" loai="xam" /></View> : null}
      </Pressable>
      <Text numberOfLines={2} style={[chu.ten, { fontSize: 15, lineHeight: 20, marginTop: 10, minHeight: 40 }]}>{g.ten}</Text>
      <Text numberOfLines={1} style={[chu.chuThich, { marginTop: 2 }]}>{g.khoa}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6, marginTop: 4 }}>
        <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85} style={[chu.ten, chu.so, { color: g.giaSale != null ? mau.hong : mau.chu }]}>{tien(g.giaSale ?? g.gia)}</Text>
        {g.giaSale != null ? <Text numberOfLines={1} style={[chu.chuThich, chu.so, { textDecorationLine: 'line-through' }]}>{tien(g.gia)}</Text> : null}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
        {g.bienThe.map((s) => {
          const co = tachMa(s.m).co; const sl = trongGio.get(s.b) || 0; const het = s.k <= 0;
          return (
            <Pressable key={s.b} testID={`them-${s.m}`} accessibilityRole="button" accessibilityLabel={`Thêm ${s.m}, còn ${Math.max(0, s.k)}`}
              onPress={() => onThem(s)}
              style={({ pressed }) => ({ height: 36, minWidth: 52, paddingHorizontal: 10, borderRadius: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5,
                backgroundColor: sl > 0 ? mau.nhan : het ? mau.xamNhat : mau.nhanNhat, opacity: pressed ? 0.7 : 1 })}>
              {co ? <Text style={{ fontSize: 14, fontWeight: '700', color: sl > 0 ? '#FFF' : het ? mau.mo : mau.nhan }}>{co}</Text> : <Bieu ten="cong" co={15} sac={sl > 0 ? '#FFF' : het ? mau.mo : mau.nhan} day={2.4} />}
              <Text style={{ fontSize: 12, color: sl > 0 ? 'rgba(255,255,255,0.85)' : mau.phu, ...chu.so }}>{sl > 0 ? `× ${sl}` : `còn ${Math.max(0, s.k)}`}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export default function BanHang() {
  const router = useRouter(); const le = useSafeAreaInsets(); const { rong, cot, leNgoai } = useKhung();
  const maCh = usePhien((s) => s.maCh); const cuaHang = usePhien((s) => s.cuaHang); const cauHinh = usePhien((s) => s.cauHinh);
  const tenCh = cuaHang.find((c) => c.ma_ch === maCh)?.ten || '';
  const sp = useDanhMuc((s) => s.sp); const theoMa = useDanhMuc((s) => s.theoMa); const dangTai = useDanhMuc((s) => s.dangTai);
  const dong = useGio((s) => s.dong); const khach = useGio((s) => s.khach); const soCho = useHangCho((s) => s.viec.length);
  const [q, setQ] = useState(''); const [loc, setLoc] = useState<Loc>('TAT'); const [chiCon, setChiCon] = useState(true); const [moCh, setMoCh] = useState(false);

  useEffect(() => { if (maCh) useDanhMuc.getState().tai().catch(baoLoi); else if (cuaHang.length > 1) setMoCh(true); }, [maCh, cuaHang.length]);
  const ds = useMemo(() => gomMau(sp, q, loc, chiCon), [sp, q, loc, chiCon]);
  const trongGio = useMemo(() => new Map(dong.map((d) => [d.b, d.sl])), [dong]);
  const gio = useMemo(() => tinhGio(dong, theoMa, cauHinh.chuong_trinh, khach.thanThiet), [dong, theoMa, cauHinh, khach.thanThiet]);
  const rongThe = (rong - do_.le * 2 - do_.khe * (cot - 1)) / cot;

  const them = (s: SanPham) => {
    useGio.getState().them(s.b); rung('nhe');
    if (s.k - (trongGio.get(s.b) || 0) <= 0) bao(`${s.m}: tồn hệ thống đã hết, vẫn thêm vào giỏ`, 'thuong');
  };
  const dem = (l: Loc) => (l === 'SALE' ? sp.filter((s) => s.gs != null).length : l === 'TAT' ? sp.length : sp.filter((s) => s.n === l).length);

  return (
    <View style={{ flex: 1, backgroundColor: mau.nen }}>
      <FlatList
        key={cot} data={ds} numColumns={cot} keyExtractor={(g) => g.khoa} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag"
        columnWrapperStyle={{ gap: do_.khe, paddingHorizontal: do_.le + leNgoai }}
        contentContainerStyle={{ gap: do_.khe, paddingBottom: le.bottom + (gio.soSp ? 190 : 110) }}
        refreshControl={<RefreshControl refreshing={dangTai} onRefresh={() => useDanhMuc.getState().tai(true).catch(baoLoi)} tintColor={mau.nhan} />}
        ListHeaderComponent={(
          <View style={{ paddingHorizontal: leNgoai }}>
            <TieuDeMan tieuDe="Bán hàng" phu={tenCh ? `${tenCh} · ${maCh}` : 'Chưa chọn cửa hàng'}
              phai={<View style={{ flexDirection: 'row', gap: 8 }}>
                {soCho > 0 ? <HuyHieu chu={`${soCho} đơn chờ gửi`} loai="canh" bieu="dongho" /> : null}
                {cuaHang.length > 1 ? <NutTron testID="nut-doi-ch" bieu="cuahang" nhan="Đổi cửa hàng" onPress={() => setMoCh(true)} /> : null}
                <NutTron testID="nut-noi" bieu="mic" nhan="Nói để lên đơn" onPress={() => router.push('/noi')} />
              </View>} />
            <ONhap testID="o-tim" bieu="tim" placeholder="Tìm mã, tên sản phẩm" value={q} onChangeText={setQ} autoCorrect={false} autoCapitalize="none"
              khung={{ marginHorizontal: do_.le }} phai={q ? <Pressable onPress={() => setQ('')} hitSlop={10} accessibilityLabel="Xóa tìm kiếm"><Bieu ten="dong" co={18} sac={mau.phu} /></Pressable> : null} />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: do_.le, paddingVertical: 12 }}>
              <Chip testID="loc-TAT" chu="Tất cả" chon={loc === 'TAT'} onPress={() => setLoc('TAT')} dem={dem('TAT')} />
              <Chip testID="loc-BH" chu="Mũ bảo hiểm" chon={loc === 'BH'} onPress={() => setLoc('BH')} dem={dem('BH')} />
              <Chip testID="loc-NV" chu="Nón vải" chon={loc === 'NV'} onPress={() => setLoc('NV')} dem={dem('NV')} />
              <Chip testID="loc-SALE" chu="Giảm giá" chon={loc === 'SALE'} onPress={() => setLoc('SALE')} dem={dem('SALE')} />
              <Chip testID="loc-PK" chu="Phụ kiện" chon={loc === 'PK'} onPress={() => setLoc('PK')} dem={dem('PK')} />
              <Chip testID="loc-con" chu={chiCon ? 'Chỉ hàng còn' : 'Cả hàng hết'} chon={chiCon} onPress={() => setChiCon(!chiCon)} />
            </ScrollView>
          </View>
        )}
        ListEmptyComponent={dangTai && sp.length === 0
          ? <ManTrong bieu="lammoi" tieuDe="Đang tải danh mục" moTa="Lần đầu mất vài giây, các lần sau mở là có ngay." />
          : <ManTrong bieu="tim" tieuDe={q ? 'Không thấy sản phẩm' : 'Chưa có sản phẩm'} moTa={q ? 'Thử gõ mã ngắn hơn, hoặc tra ở tab Tồn kho để tìm trong toàn bộ danh mục.' : 'Kéo xuống để tải lại danh mục.'} />}
        renderItem={({ item }) => <TheMau g={item} rong={rongThe} trongGio={trongGio} onThem={them} onXem={(s) => router.push(`/san-pham/${s.b}`)} />}
      />

      {gio.soSp > 0 ? (
        <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: Math.max(le.bottom, 12) + 76, alignItems: 'center' }}>
          <Pressable testID="thanh-gio" accessibilityRole="button" accessibilityLabel={`Mở giỏ hàng, ${gio.soSp} sản phẩm, ${tien(gio.kq.tongTra)}`} onPress={() => router.push('/gio-hang')}
            style={({ pressed }) => [{ width: '100%', maxWidth: 536, paddingHorizontal: 12 }, { transform: [{ scale: pressed ? 0.985 : 1 }] }]}>
            <View style={[{ backgroundColor: mau.chu, borderRadius: 24, paddingVertical: 12, paddingLeft: 18, paddingRight: 12, flexDirection: 'row', alignItems: 'center', gap: 12 }, bong]}>
              <View style={{ flex: 1 }}>
                <Text numberOfLines={1} style={{ color: 'rgba(255,255,255,0.72)', fontSize: 13, lineHeight: 18 }}>{gio.soSp} sản phẩm{gio.kq.tietKiem > 0 ? ` · ${gio.kq.ten}` : ''}</Text>
                <Text testID="tong-gio" numberOfLines={1} style={{ color: '#FFF', fontSize: 20, lineHeight: 26, fontWeight: '700', ...chu.so }}>{tien(gio.kq.tongTra)}</Text>
              </View>
              <View style={{ height: 44, paddingHorizontal: 18, borderRadius: 22, backgroundColor: mau.sang, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Text style={{ color: '#06302F', fontSize: 16, fontWeight: '700' }}>Thanh toán</Text>
                <Bieu ten="phai" co={16} sac="#06302F" day={2.4} />
              </View>
            </View>
          </Pressable>
        </View>
      ) : null}
      <ChonCuaHang mo={moCh} dong={() => setMoCh(false)} />
    </View>
  );
}
