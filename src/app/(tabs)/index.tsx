// Màn Bán hàng: lưới sản phẩm có ảnh, tìm kiếm, lọc ngành, chạm cỡ để thêm vào giỏ
import React, { useEffect, useMemo, useState } from 'react';
import { FlatList, Platform, Pressable, RefreshControl, ScrollView, View } from 'react-native';
import { Text } from '@/ui/Chu';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { bao, baoLoi, SanPham, tinhGio, useDanhMuc, useGio, useHangCho, usePhien, useViTri } from '@/lib/kho';
import { boDau, gioPhut, hienSdt, tachMa, tenHien, tien, xepMaTheoCo } from '@/lib/dinh-dang';
import { ghepDanhXung } from '@/lib/giong-noi';
import { Bieu } from '@/ui/Bieu';
import { ChonCuaHang } from '@/ui/ChonCuaHang';
import { AnhSP, Chip, DaiNhan, HuyHieu, ManTrong, NutTron, ONhap, TieuDeMan, rung, useKhung } from '@/ui/co-ban';
import { Kinh } from '@/ui/Kinh';
import { bong, chu, do_, mau, quang } from '@/ui/mau';
import { NenHao } from '@/ui/NenHao';
import { VienTrangThai } from '@/ui/VienTrangThai';

interface MauSP { khoa: string; ten: string; hinh: string | null; gia: number; giaSale: number | null; ton: number; bienThe: SanPham[] }
const xepCo = (a: SanPham, b: SanPham) => xepMaTheoCo(a.m, b.m);
type Loc = 'TAT' | 'BH' | 'NV' | 'PK' | 'SALE';

export function gomMau(sp: SanPham[], q: string, loc: Loc, chiCon: boolean): MauSP[] {
  const tu = boDau(q.trim()).split(/\s+/).filter(Boolean);
  const m = new Map<string, MauSP>();
  for (const s of sp) {
    if (!tu.length && (loc === 'SALE' ? s.gs == null : loc !== 'TAT' && s.n !== loc)) continue;   // đang tìm thì tìm mọi ngành hàng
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
  const anhCao = Math.round(Math.min(rong - 12, 220) * 0.86);
  return (
    <View style={[{ width: rong, backgroundColor: mau.the, borderRadius: 26, padding: 6, paddingBottom: 10 }, bong]}>
      <Pressable testID={`anh-${g.khoa}`} onPress={() => onXem(g.bienThe[0])} accessibilityLabel={`Xem ${g.ten}`}
        style={({ pressed }) => ({ height: anhCao, borderRadius: 21, overflow: 'hidden', backgroundColor: mau.anhNen, transform: [{ scale: pressed ? 0.985 : 1 }] })}>
        <AnhSP uri={g.hinh} bo={21} style={{ width: '100%', height: anhCao, aspectRatio: undefined }} />
        {g.giaSale != null ? <Kinh style={{ position: 'absolute', left: 8, top: 8, height: 26, paddingHorizontal: 10, borderRadius: 13, justifyContent: 'center' }}>
          <Text style={{ fontSize: 12, fontWeight: '800', color: mau.hong, fontFamily: chu.ten.fontFamily }}>Giảm giá</Text></Kinh> : null}
        <Kinh style={{ position: 'absolute', right: 8, bottom: 8, height: 26, paddingHorizontal: 10, borderRadius: 13, justifyContent: 'center' }}>
          <Text style={{ fontSize: 12, fontWeight: '700', color: g.ton > 0 ? mau.chu : mau.loi, fontFamily: chu.ten.fontFamily, ...chu.so }}>{g.ton > 0 ? `Còn ${g.ton}` : 'Hết hàng'}</Text></Kinh>
      </Pressable>
      <View style={{ paddingHorizontal: 6, paddingTop: 9 }}>
        <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={[chu.ten, { fontSize: 15, lineHeight: 20, fontWeight: '700' }]}>{g.khoa}</Text>
        <Text numberOfLines={1} style={[chu.chuThich, { fontSize: 12, lineHeight: 16 }]}>{g.ten}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6, marginTop: 3 }}>
          <Text numberOfLines={1} style={[chu.ten, chu.so, { fontSize: 16, fontWeight: '800', color: g.giaSale != null ? mau.hong : mau.chu }]}>{tien(g.giaSale ?? g.gia)}</Text>
          {g.giaSale != null ? <Text numberOfLines={1} style={[chu.chuThich, chu.so, { fontSize: 12, textDecorationLine: 'line-through' }]}>{tien(g.gia)}</Text> : null}
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
          {g.bienThe.map((s) => {
            const co = tachMa(s.m).co; const sl = trongGio.get(s.b) || 0; const het = s.k <= 0;
            return (
              <Pressable key={s.b} testID={`them-${s.m}`} accessibilityRole="button" accessibilityLabel={`Thêm ${s.m}, còn ${Math.max(0, s.k)}`}
                onPress={() => onThem(s)}
                style={({ pressed }) => ({ height: 36, minWidth: 48, flexGrow: 1, paddingHorizontal: 8, borderRadius: 12, alignItems: 'center', justifyContent: 'center',
                  backgroundColor: sl > 0 ? mau.nhan : het ? mau.xamNhat : mau.nhanNhat, transform: [{ scale: pressed ? 0.94 : 1 }] })}>
                <Text style={{ fontSize: 13, lineHeight: 16, fontWeight: '800', color: sl > 0 ? '#FFF' : het ? '#A4AEAF' : mau.nhan, fontFamily: chu.ten.fontFamily }}>{co || 'Thêm'}</Text>
                <Text style={{ fontSize: 10, lineHeight: 12, fontWeight: '600', color: sl > 0 ? 'rgba(255,255,255,0.8)' : het ? '#A4AEAF' : mau.phu, ...chu.so }}>{sl > 0 ? `trong giỏ ${sl}` : `còn ${Math.max(0, s.k)}`}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );
}

export default function BanHang() {
  const router = useRouter(); const le = useSafeAreaInsets(); const { rong, cot, leNgoai } = useKhung();
  const maCh = usePhien((s) => s.maCh); const cuaHang = usePhien((s) => s.cuaHang); const cauHinh = usePhien((s) => s.cauHinh);
  const tenCh = cuaHang.find((c) => c.ma_ch === maCh)?.ten || '';
  const sp = useDanhMuc((s) => s.sp); const theoMa = useDanhMuc((s) => s.theoMa); const dangTai = useDanhMuc((s) => s.dangTai);
  const dong = useGio((s) => s.dong); const khach = useGio((s) => s.khach); const soCho = useHangCho((s) => s.viec.length); const giu = useGio((s) => s.giu); const duoc = useViTri((s) => s.tt === 'DUOC');
  const [q, setQ] = useState(''); const [loc, setLoc] = useState<Loc>('TAT'); const [chiCon, setChiCon] = useState(true); const [moCh, setMoCh] = useState(false);

  useEffect(() => { if (maCh && duoc) useDanhMuc.getState().tai().catch(baoLoi); else if (!maCh && cuaHang.length > 1) setMoCh(true); }, [maCh, cuaHang.length, duoc]);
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
      <NenHao kieu="nhan" />
      <FlatList
        key={cot} data={ds} numColumns={cot} keyExtractor={(g) => g.khoa} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag"
        columnWrapperStyle={{ gap: do_.khe, paddingHorizontal: do_.le + leNgoai }}
        contentContainerStyle={{ gap: do_.khe, paddingBottom: le.bottom + 190 }}
        refreshControl={<RefreshControl refreshing={dangTai} onRefresh={() => useDanhMuc.getState().tai(true).catch(baoLoi)} tintColor={mau.nhan} />}
        ListHeaderComponent={(
          <View style={{ paddingHorizontal: leNgoai }}>
            <TieuDeMan tieuDe="Bán hàng" phu={tenCh ? `${tenCh} · ${maCh}` : 'Chưa chọn cửa hàng'}
              phai={<View style={{ flexDirection: 'row', gap: 8 }}>
                {soCho > 0 ? <HuyHieu chu={`${soCho} đơn chờ gửi`} loai="canh" bieu="dongho" /> : null}
                {cuaHang.length > 1 ? <NutTron testID="nut-doi-ch" bieu="cuahang" nhan="Đổi cửa hàng" onPress={() => setMoCh(true)} /> : null}
              </View>} />
            <View style={{ paddingHorizontal: do_.le, marginTop: -2, marginBottom: 12 }}><VienTrangThai /></View>
            {giu.length ? (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: do_.le, paddingBottom: 12 }}>
                {giu.map((d) => (
                  <Pressable key={d.khoa} testID="don-giu" accessibilityRole="button" accessibilityLabel="Mở đơn đang giữ" onPress={() => { useGio.getState().layDonGiu(d.khoa); router.push('/gio-hang'); }}>
                    <Kinh style={{ borderRadius: 18, paddingVertical: 8, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 9 }}>
                      <Bieu ten="giu" co={18} sac={mau.vangDam} day={2} />
                      <View><Text numberOfLines={1} style={[chu.ten, { fontSize: 13, lineHeight: 17, maxWidth: 170 }]}>{ghepDanhXung(d.khach) || (d.khach.sdt ? hienSdt(d.khach.sdt) : 'Đơn đang giữ')}</Text>
                        <Text style={[chu.chuThich, chu.so, { fontSize: 12, lineHeight: 15 }]}>{d.dong.reduce((t, x) => t + x.sl, 0)} sản phẩm · {gioPhut(new Date(d.luc))}</Text></View>
                    </Kinh>
                  </Pressable>
                ))}
              </ScrollView>
            ) : null}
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

      {/* Nút micro luôn nằm dưới ngón cái: chạm là nghe ngay */}
      <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: Math.max(le.bottom, 12) + 76, alignItems: 'center', paddingHorizontal: 12 }}>
        <View pointerEvents="box-none" style={{ width: '100%', maxWidth: 536, flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', gap: 10 }}>
        {gio.soSp > 0 ? (
          <Pressable testID="thanh-gio" accessibilityRole="button" accessibilityLabel={`Mở giỏ hàng, ${gio.soSp} sản phẩm, ${tien(gio.kq.tongTra)}`} onPress={() => router.push('/gio-hang')}
            style={({ pressed }) => [{ flex: 1, minWidth: 0 }, { transform: [{ scale: pressed ? 0.985 : 1 }] }]}>
            <View style={[{ backgroundColor: 'rgba(14,26,27,0.88)', borderRadius: 32, height: 64, paddingLeft: 20, paddingRight: 8, flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)' }, Platform.OS === 'web' ? ({ backdropFilter: 'blur(22px) saturate(160%)', boxShadow: '0 12px 30px rgba(14,26,27,0.25)' } as any) : bong]}>
              <View style={{ flex: 1 }}>
                <Text numberOfLines={1} style={{ color: 'rgba(255,255,255,0.7)', fontSize: 12, lineHeight: 16, fontFamily: chu.ten.fontFamily }}>{gio.soSp} sản phẩm{gio.kq.tietKiem > 0 ? ` · ${gio.kq.ten}` : ''}</Text>
                <Text testID="tong-gio" numberOfLines={1} style={{ color: '#FFF', fontSize: 19, lineHeight: 24, fontWeight: '800', fontFamily: chu.ten.fontFamily, ...chu.so }}>{tien(gio.kq.tongTra)}</Text>
              </View>
              <View style={[{ borderRadius: 24 }, quang]}>
                <DaiNhan style={{ height: 48, paddingHorizontal: 20, borderRadius: 24, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Text style={{ color: '#FFF', fontSize: 15, fontWeight: '700', fontFamily: chu.ten.fontFamily }}>Thanh toán</Text>
                  <Bieu ten="phai" co={16} sac="#FFF" day={2.6} />
                </DaiNhan>
              </View>
            </View>
          </Pressable>
        ) : null}
        <Pressable testID="nut-noi" accessibilityRole="button" accessibilityLabel="Nói để bán" onPress={() => { rung('vua'); router.push({ pathname: '/noi', params: { nghe: '1' } }); }} style={({ pressed }) => [{ borderRadius: 32, transform: [{ scale: pressed ? 0.95 : 1 }] }, quang]}>
          <DaiNhan style={{ width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center' }}><Bieu ten="mic" co={28} sac="#FFF" day={2} /></DaiNhan>
        </Pressable>
        </View>
      </View>
      <ChonCuaHang mo={moCh} dong={() => setMoCh(false)} />
    </View>
  );
}
