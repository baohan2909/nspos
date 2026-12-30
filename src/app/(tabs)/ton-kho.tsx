// Tra tồn: tìm trong toàn bộ danh mục, xem tồn tại cửa hàng mình; chạm để xem các cửa hàng gần còn hàng
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, Pressable, View } from 'react-native';
import { Text } from '@/ui/Chu';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { baoLoi, goiPos, SanPham, useDanhMuc, usePhien } from '@/lib/kho';
import { boDau, ngayGio, tien } from '@/lib/dinh-dang';
import { Bieu } from '@/ui/Bieu';
import { AnhSP, HuyHieu, ManTrong, ONhap, TieuDeMan, useKhung } from '@/ui/co-ban';
import { chu, do_, mau } from '@/ui/mau';
import { NenHao } from '@/ui/NenHao';

export default function TonKho() {
  const router = useRouter(); const le = useSafeAreaInsets(); const { leNgoai } = useKhung();
  const maCh = usePhien((s) => s.maCh); const sp = useDanhMuc((s) => s.sp); const tonLuc = useDanhMuc((s) => s.tonLuc);
  const [q, setQ] = useState(''); const [xa, setXa] = useState<SanPham[]>([]); const [tai, setTai] = useState(false); const dem = useRef(0);

  const gan = useMemo(() => {
    const tu = boDau(q.trim()).split(/\s+/).filter(Boolean);
    if (!tu.length) return [...sp].filter((s) => s.k > 0 && s.k <= 2).sort((a, b) => a.k - b.k || a.m.localeCompare(b.m)).slice(0, 60);
    return sp.filter((s) => tu.every((t) => (s._tim || '').includes(t))).slice(0, 80);
  }, [q, sp]);
  // ngoài hàng đang có ở cửa hàng: hỏi máy chủ để tìm trong toàn bộ danh mục
  useEffect(() => {
    const k = q.trim(); const lan = ++dem.current;
    if (k.length < 2) { setXa([]); return; }
    const hen = setTimeout(async () => {
      setTai(true);
      try { const r = await goiPos<SanPham[]>('pos_sp_tim', { p_q: k, p_ma_ch: maCh }); if (lan === dem.current) setXa(r || []); }
      catch (e) { if (lan === dem.current) baoLoi(e); } finally { if (lan === dem.current) setTai(false); }
    }, 350);
    return () => clearTimeout(hen);
  }, [q, maCh]);
  const ds = useMemo(() => { const co = new Set(gan.map((s) => s.b)); return [...gan, ...xa.filter((s) => !co.has(s.b))]; }, [gan, xa]);

  return (
    <View style={{ flex: 1, backgroundColor: mau.nen }}>
      <NenHao kieu="nhan" />
      <FlatList data={ds} keyExtractor={(s) => s.b} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag"
        contentContainerStyle={{ paddingHorizontal: do_.le + leNgoai, paddingBottom: le.bottom + 110 }}
        ListHeaderComponent={(
          <View style={{ marginHorizontal: -do_.le }}>
            <TieuDeMan tieuDe="Tồn kho" phu={tonLuc ? `Số tồn cập nhật ${ngayGio(tonLuc)}` : 'Tra tồn cửa hàng và cửa hàng gần'} />
            <ONhap testID="o-tim-ton" bieu="tim" placeholder="Nhập mã hàng, tên hoặc mã vạch" value={q} onChangeText={setQ} autoCapitalize="none" autoCorrect={false} khung={{ marginHorizontal: do_.le }}
              phai={q ? <Pressable onPress={() => setQ('')} hitSlop={10} accessibilityLabel="Xóa"><Bieu ten="dong" co={18} sac={mau.phu} /></Pressable> : null} />
            <Text style={[chu.chuThich, { paddingHorizontal: do_.le + 4, paddingVertical: 12 }]}>{q.trim() ? `${ds.length} kết quả${tai ? ' · đang tìm thêm…' : ''}` : 'Sắp hết hàng tại cửa hàng (còn 1 đến 2)'}</Text>
          </View>
        )}
        ListEmptyComponent={<ManTrong bieu="hop" tieuDe={q.trim() ? (tai ? 'Đang tìm' : 'Không thấy sản phẩm') : 'Không có mã nào sắp hết'} moTa={q.trim() ? 'Thử gõ mã ngắn hơn, ví dụ MC037.' : 'Gõ mã hoặc tên để tra tồn.'} />}
        renderItem={({ item }) => (
          <Pressable testID={`ton-${item.m}`} onPress={() => router.push(`/san-pham/${item.b}`)}
            style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: mau.the, borderRadius: 16, padding: 10, marginBottom: 8, opacity: pressed ? 0.85 : 1 })}>
            <AnhSP uri={item.h} co={52} bo={12} />
            <View style={{ flex: 1 }}>
              <Text numberOfLines={1} style={[chu.ten, { fontSize: 15 }]}>{item.m}</Text>
              <Text numberOfLines={1} style={chu.chuThich}>{item.t}</Text>
              <Text numberOfLines={1} style={[chu.chuThich, chu.so]}>{tien(item.gs ?? item.g)}</Text>
            </View>
            <HuyHieu chu={item.k > 0 ? `Còn ${item.k}` : 'Hết'} loai={item.k > 2 ? 'tot' : item.k > 0 ? 'canh' : 'xam'} />
            <Bieu ten="phai" co={16} sac={mau.mo} />
          </Pressable>
        )}
      />
    </View>
  );
}
