// Một dòng sản phẩm trong giỏ: ảnh, mã, khuyến mãi được hưởng, giá, tăng giảm số lượng
import React from 'react';
import { View } from 'react-native';
import { tien, so } from '@/lib/dinh-dang';
import { DonViGio, useGio } from '@/lib/kho';
import { Text } from './Chu';
import { AnhSP, HuyHieu, SoLuong } from './co-ban';
import { chu } from './mau';

export const nhanVai = (d: { vai: string; bu?: number; tyLe?: number }) =>
  d.vai === 'MUA' ? 'Nguyên giá' : d.vai === 'TANG' ? ((d.bu || 0) > 0 ? `Tặng · bù ${so(d.bu)}` : 'Tặng') :
  d.vai === 'GIAM' ? `Giảm ${Math.round((d.tyLe || 0) * 100)}%` : d.vai === 'SALE' ? 'Giá đang giảm' : '';

export function DongSP({ g, gon }: { g: { sp: DonViGio['sp']; dv: DonViGio[] }; gon?: boolean }) {
  const tra = g.dv.reduce((s, d) => s + d.tra, 0); const ny = g.dv.reduce((s, d) => s + d.gia, 0);
  const nhan = [...new Set(g.dv.map(nhanVai).filter(Boolean))].filter((n) => !gon || n !== 'Nguyên giá');
  return (
    <View testID={`dong-${g.sp.m}`} style={{ flexDirection: 'row', gap: 12, paddingVertical: gon ? 10 : 12, alignItems: 'center' }}>
      <AnhSP uri={g.sp.h} co={gon ? 48 : 56} bo={12} />
      <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
        {gon ? <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={[chu.ten, { fontSize: 15, lineHeight: 20, fontWeight: '700' }]}>{g.sp.m}</Text>
          : <><Text numberOfLines={2} style={[chu.ten, { fontSize: 15, lineHeight: 20 }]}>{g.sp.t}</Text><Text numberOfLines={1} style={chu.chuThich}>{g.sp.m}</Text></>}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4, marginTop: 2 }}>
          {nhan.map((n) => <HuyHieu key={n} chu={n} loai={n.startsWith('Tặng') ? 'hong' : n.startsWith('Giảm') ? 'nhan' : 'xam'} />)}
          {g.sp.k < g.dv.length ? <HuyHieu chu="Tồn không đủ" loai="canh" bieu="canhbao" /> : null}
        </View>
      </View>
      <View style={{ alignItems: 'flex-end', gap: 6 }}>
        <Text numberOfLines={1} style={[chu.ten, chu.so]}>{tien(tra)}</Text>
        {tra !== ny && !gon ? <Text numberOfLines={1} style={[chu.chuThich, chu.so, { textDecorationLine: 'line-through' }]}>{tien(ny)}</Text> : null}
        <SoLuong testID={`sl-${g.sp.m}`} nho sl={g.dv.length} onDoi={(sl) => useGio.getState().datSl(g.sp.b, sl)} />
      </View>
    </View>
  );
}
