// Đơn hàng của cửa hàng + lối vào đổi hàng (tìm đơn cũ ở mọi cửa hàng theo mã đơn hoặc số điện thoại)
import React, { useCallback, useEffect, useState } from 'react';
import { FlatList, RefreshControl, View } from 'react-native';
import { Text } from '@/ui/Chu';
import { useFocusEffect, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { bao, baoLoi, goiPos, useHangCho, usePhien } from '@/lib/kho';
import { congNgay, lucGon, ngayISO, tien } from '@/lib/dinh-dang';
import { AnhSP, Chip, HuyHieu, ManTrong, Nut, ONhap, The, TieuDeMan, useKhung } from '@/ui/co-ban';
import { chu, do_, mau } from '@/ui/mau';
import { NenHao } from '@/ui/NenHao';

interface DonDs { id: string; ma_don: string; loai: string; tao_luc: string; tong_tra: number; khach_sdt: string | null; khach_ten: string | null; trang_thai: string; odoo_trang_thai: string; nhan_vien?: string | null; so_sp: number; hinh: string | null; ck_dac_biet: number; ten_ch?: string; ma_ch?: string }
const KY = [{ k: 'HOM_NAY', t: 'Hôm nay', n: 0 }, { k: 'BAY', t: '7 ngày', n: 6 }, { k: 'BA_MUOI', t: '30 ngày', n: 29 }];

export function TheDon({ d, onPress }: { d: DonDs; onPress: () => void }) {
  return (
    <The testID={`don-${d.ma_don}`} onPress={onPress} style={{ flexDirection: 'row', gap: 12, alignItems: 'center', marginBottom: 10, padding: 12 }}>
      <AnhSP uri={d.hinh} co={52} bo={12} />
      <View style={{ flex: 1, gap: 3 }}>
        <Text numberOfLines={1} style={[chu.ten, { fontSize: 15 }]}>{d.ma_don}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
          <Text numberOfLines={1} style={[chu.chuThich, { flex: 1 }]}>{lucGon(d.tao_luc)} · {d.so_sp} sản phẩm{d.khach_ten || d.khach_sdt ? ` · ${d.khach_ten || d.khach_sdt}` : ''}</Text>
          <Text style={[chu.ten, chu.so, { fontSize: 15 }, d.trang_thai === 'HUY' ? { textDecorationLine: 'line-through', color: mau.mo } : null]}>{tien(d.tong_tra)}</Text>
        </View>
        <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
          {d.loai === 'DOI' ? <HuyHieu chu="Phiếu đổi" loai="canh" bieu="doi" /> : null}
          {d.trang_thai === 'HUY' ? <HuyHieu chu="Đã hủy" loai="loi" /> : null}
          {d.ck_dac_biet > 0 ? <HuyHieu chu="Có chiết khấu" loai="vang" /> : null}
          {d.ten_ch ? <HuyHieu chu={d.ten_ch} loai="xam" bieu="cuahang" /> : null}
        </View>
      </View>
    </The>
  );
}

export default function DonHang() {
  const router = useRouter(); const le = useSafeAreaInsets(); const { leNgoai } = useKhung();
  const maCh = usePhien((s) => s.maCh); const viec = useHangCho((s) => s.viec);
  const [che, setChe] = useState<'DS' | 'DOI'>('DS'); const [ky, setKy] = useState('HOM_NAY'); const [q, setQ] = useState('');
  const [ds, setDs] = useState<DonDs[]>([]); const [tai, setTai] = useState(false); const [daTim, setDaTim] = useState(false);

  const nap = useCallback(async () => {
    if (!maCh) return; setTai(true);
    try {
      if (che === 'DS') {
        const n = KY.find((x) => x.k === ky)?.n || 0;
        setDs(await goiPos<DonDs[]>('pos_don_ds', { p_ma_ch: maCh, p_tu: ngayISO(congNgay(-n)), p_den: ngayISO(), p_q: q.trim() || null }));
      } else if (q.trim().length >= 4) {
        const r = await goiPos<DonDs[]>('pos_don_tim', { p_q: q.trim() }); setDs(r); setDaTim(true);
        if (!r.length && /^[A-Z]{2}\d{5}-\d{14}$/i.test(q.replace(/\s/g, ''))) {   // đơn bán trên máy tính Odoo
          const o = await goiPos<any>('pos_don_odoo', { p_ma: q }); if (o.ok) router.push(`/don/${o.id}`); else bao(o.loi, 'loi');
        }
      }
      else { setDs([]); setDaTim(false); }
    } catch (e) { baoLoi(e); } finally { setTai(false); }
  }, [maCh, che, ky, q]);
  useFocusEffect(useCallback(() => { if (che === 'DS') nap(); }, [che, ky, maCh]));   // eslint-disable-line
  useEffect(() => { setDs([]); setQ(''); setDaTim(false); }, [che]);

  const tong = ds.filter((d) => d.trang_thai !== 'HUY').reduce((s, d) => s + Number(d.tong_tra), 0);
  return (
    <View style={{ flex: 1, backgroundColor: mau.nen }}>
      <NenHao kieu="nhan" />
      <FlatList data={ds} keyExtractor={(d) => d.id} keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingHorizontal: do_.le + leNgoai, paddingBottom: le.bottom + 110, maxWidth: undefined }}
        refreshControl={<RefreshControl refreshing={tai} onRefresh={nap} tintColor={mau.nhan} />}
        ListHeaderComponent={(
          <View style={{ marginHorizontal: -do_.le }}>
            <TieuDeMan tieuDe="Đơn hàng" phu={che === 'DS' ? `${ds.length} đơn · ${tien(tong)}` : 'Tìm đơn cũ để đổi hàng'} />
            <View style={{ flexDirection: 'row', gap: 8, paddingHorizontal: do_.le, marginBottom: 12 }}>
              <Chip testID="che-ds" chu="Đơn của cửa hàng" chon={che === 'DS'} onPress={() => setChe('DS')} />
              <Chip testID="che-doi" chu="Đổi hàng" chon={che === 'DOI'} onPress={() => setChe('DOI')} />
            </View>
            <ONhap testID="o-tim-don" bieu="tim" placeholder={che === 'DS' ? 'Lọc theo mã đơn, số điện thoại' : 'Mã biên lai hoặc số điện thoại'} value={q} onChangeText={setQ}
              autoCapitalize="characters" autoCorrect={false} returnKeyType="search" onSubmitEditing={nap} khung={{ marginHorizontal: do_.le }} />
            {che === 'DS' ? (
              <View style={{ flexDirection: 'row', gap: 8, paddingHorizontal: do_.le, paddingVertical: 12 }}>
                {KY.map((x) => <Chip key={x.k} testID={`ky-${x.k}`} chu={x.t} chon={ky === x.k} onPress={() => setKy(x.k)} />)}
              </View>
            ) : (
              <View style={{ paddingHorizontal: do_.le, paddingVertical: 12 }}><Nut testID="nut-tim-don" chu="Tìm đơn" bieu="tim" kieu="phu" nho onPress={nap} dangChay={tai} /></View>
            )}
            {che === 'DS' && viec.length > 0 ? (
              <View style={{ paddingHorizontal: do_.le, marginBottom: 12 }}>
                <The style={{ backgroundColor: mau.canhNhat, gap: 6 }}>
                  <Text style={[chu.ten, { fontSize: 15 }]}>{viec.length} đơn đang chờ gửi lên máy chủ</Text>
                  {viec.map((v) => <Text key={v.khoa} style={chu.chuThich}>{v.maDon} · {tien(v.tongTra)}{v.loi ? ` · Lỗi: ${v.loi}` : ''}</Text>)}
                  <Nut chu="Gửi lại ngay" kieu="phu" nho onPress={() => useHangCho.getState().guiHet().then(nap)} />
                </The>
              </View>
            ) : null}
          </View>
        )}
        ListEmptyComponent={tai ? undefined : che === 'DS'
          ? <ManTrong bieu="hoadon" tieuDe="Chưa có đơn" moTa="Đơn bán trong khoảng thời gian đã chọn sẽ hiện ở đây." />
          : <ManTrong bieu="doi" tieuDe={daTim ? 'Không tìm thấy đơn' : 'Đổi hàng theo đơn cũ'} moTa={daTim ? 'Kiểm tra lại mã. Đơn bán trên máy tính Odoo thì nhập đủ mã biên lai, ví dụ CH06013-26123016401803.' : 'Nhập mã biên lai in trên hóa đơn (kể cả đơn bán trên máy tính Odoo), mã đơn hoặc số điện thoại khách.'} />}
        renderItem={({ item }) => <TheDon d={item} onPress={() => router.push(`/don/${item.id}`)} />}
      />
    </View>
  );
}
