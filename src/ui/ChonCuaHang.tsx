import React, { useMemo, useState } from 'react';
import { FlatList, Modal, Pressable, View } from 'react-native';
import { Text } from '@/ui/Chu';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { usePhien } from '@/lib/kho';
import { boDau } from '@/lib/dinh-dang';
import { Bieu } from './Bieu';
import { NutTron, ONhap } from './co-ban';
import { chu, do_, mau } from './mau';

export function ChonCuaHang({ mo, dong }: { mo: boolean; dong: () => void }) {
  const cuaHang = usePhien((s) => s.cuaHang); const maCh = usePhien((s) => s.maCh);
  const [q, setQ] = useState(''); const le = useSafeAreaInsets();
  const ds = useMemo(() => { const k = boDau(q.trim()); return k ? cuaHang.filter((c) => boDau(`${c.ma_ch} ${c.ten} ${c.khu_vuc || ''}`).includes(k)) : cuaHang; }, [q, cuaHang]);
  return (
    <Modal visible={mo} animationType="slide" onRequestClose={dong} presentationStyle="pageSheet">
      <View style={{ flex: 1, backgroundColor: mau.nen, paddingTop: le.top + 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: do_.le, gap: 12, marginBottom: 12 }}>
          <Text style={[chu.tieuDe, { flex: 1 }]}>Chọn cửa hàng</Text>
          <NutTron bieu="dong" nhan="Đóng" onPress={dong} />
        </View>
        <ONhap bieu="tim" placeholder="Tìm theo mã, tên, khu vực" value={q} onChangeText={setQ} khung={{ marginHorizontal: do_.le, marginBottom: 8 }} autoCorrect={false} />
        <FlatList data={ds} keyExtractor={(c) => c.ma_ch} keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: do_.le, paddingBottom: le.bottom + 24, maxWidth: 720, width: '100%', alignSelf: 'center' }}
          renderItem={({ item }) => (
            <Pressable testID={`ch-${item.ma_ch}`} onPress={() => { usePhien.getState().chonCh(item.ma_ch); dong(); }}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: mau.the, borderRadius: 16, padding: 14, marginBottom: 8, borderWidth: 1, borderColor: item.ma_ch === maCh ? mau.nhan : mau.ke }}>
              <View style={{ flex: 1 }}>
                <Text numberOfLines={1} style={chu.ten}>{item.ten}</Text>
                <Text numberOfLines={1} style={chu.chuThich}>{item.ma_ch}{item.khu_vuc ? ` · ${item.khu_vuc}` : ''}</Text>
              </View>
              {item.ma_ch === maCh ? <Bieu ten="tich" co={22} sac={mau.nhan} day={2.4} /> : <Bieu ten="phai" co={18} sac={mau.mo} />}
            </Pressable>
          )} />
      </View>
    </Modal>
  );
}
