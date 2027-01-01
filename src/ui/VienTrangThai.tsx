// Hai viên dưới tiêu đề Bán hàng: ai đang bán (chạm để đổi người) và máy đang ở đâu so với cửa hàng
import React from 'react';
import { Pressable, View } from 'react-native';
import { usePhien, useViTri } from '@/lib/kho';
import { khoangCach } from '@/lib/dinh-dang';
import { Text } from './Chu';
import { Bieu } from './Bieu';
import { Kinh } from './Kinh';
import { chu, mau } from './mau';
import { AnhNguoi, tenGon } from './VaoBan';

export function VienTrangThai() {
  const nguoi = usePhien((s) => s.nguoi); const nb = usePhien((s) => s.nguoiBan); const { tt, cachM, lucDuoc } = useViTri();
  if (!nguoi) return null; const doiDuoc = nguoi.loai === 'TK' && nguoi.vai_tro === 'CH'; const ch = nguoi.vai_tro === 'CH';
  const cu = ch && Date.now() - lucDuoc > 6 * 60000;
  return (
    <View style={{ flexDirection: 'row', gap: 8 }}>
      {nb ? (
        <Pressable testID="vien-nguoi-ban" disabled={!doiDuoc} onPress={() => usePhien.getState().raBan()} accessibilityRole="button" accessibilityLabel={`Người bán ${nb.ten}. Chạm để đổi người`}>
          <Kinh style={{ height: 36, borderRadius: 18, paddingLeft: 4, paddingRight: 12, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <AnhNguoi ten={nb.ten} co={28} /><Text numberOfLines={1} style={{ fontSize: 13, fontWeight: '700', color: mau.chu, fontFamily: chu.ten.fontFamily, maxWidth: 130 }}>{tenGon(nb.ten)}</Text>
            {doiDuoc ? <Bieu ten="doi" co={14} sac={mau.nhan} day={2.2} /> : null}
          </Kinh>
        </Pressable>
      ) : null}
      {ch ? (
        <Pressable testID="vien-vi-tri" onPress={() => useViTri.getState().do(true)} accessibilityRole="button" accessibilityLabel="Kiểm tra lại vị trí">
          <Kinh style={{ height: 36, borderRadius: 18, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 7 }}>
            <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: cu ? mau.vang : tt === 'DUOC' ? mau.tot : mau.loi }} />
            <Text numberOfLines={1} style={{ fontSize: 13, fontWeight: '600', color: mau.chu, fontFamily: chu.ten.fontFamily, ...chu.so }}>{cu ? 'Đang mất mạng' : cachM != null ? `Tại cửa hàng · ${khoangCach(cachM)}` : 'Tại cửa hàng'}</Text>
          </Kinh>
        </Pressable>
      ) : null}
    </View>
  );
}
