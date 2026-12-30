// Ca bán hàng của cửa hàng (pos.session bên Odoo): mở ca với tiền đầu ca, khép ca bằng tiền đếm được, tự tính chênh lệch
import React, { useCallback, useState } from 'react';
import { View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { bao, baoLoi, goiPos, usePhien } from '@/lib/kho';
import { gioPhut, so, tenHinhThuc, tien } from '@/lib/dinh-dang';
import { Text } from './Chu';
import { Bieu } from './Bieu';
import { Dong, HuyHieu, Ke, Nut, ONhap, The, rung } from './co-ban';
import { chu, mau } from './mau';

const docTien = (s: string) => parseInt((s || '').replace(/\D/g, '') || '0', 10);
export function TheCa() {
  const maCh = usePhien((s) => s.maCh); const nguoiBan = usePhien((s) => s.nguoiBan);
  const [ca, setCa] = useState<any>(null); const [che, setChe] = useState<'' | 'MO' | 'DONG'>(''); const [o, setO] = useState(''); const [ghiChu, setGhiChu] = useState(''); const [chay, setChay] = useState(false); const [vuaKhep, setVuaKhep] = useState<any>(null);
  const nap = useCallback(() => { goiPos('pos_ca_xem', { p_ma_ch: maCh }).then(setCa).catch(() => {}); }, [maCh]);
  useFocusEffect(useCallback(() => { setVuaKhep(null); nap(); }, [nap, nguoiBan?.ma]));   // eslint-disable-line
  const lech = docTien(o) - Number(ca?.tien_may || 0);
  const lam = async () => {
    setChay(true);
    try {
      if (che === 'MO') { setCa(await goiPos('pos_ca_mo', { p_ma_ch: maCh, p_tien_dau: docTien(o) })); setVuaKhep(null); bao('Đã mở ca', 'tot'); }
      else { setVuaKhep(await goiPos('pos_ca_dong', { p_ma_ch: maCh, p_tien_dem: docTien(o), p_ghi_chu: ghiChu })); setCa(null); bao('Đã khép ca', 'tot'); }
      rung('tot'); setChe(''); setO(''); setGhiChu('');
    } catch (e) { baoLoi(e); } finally { setChay(false); }
  };
  return (
    <The testID="the-ca" style={{ gap: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: ca ? mau.totNhat : mau.xamNhat, alignItems: 'center', justifyContent: 'center' }}><Bieu ten="tien" co={22} sac={ca ? mau.tot : mau.phu} /></View>
        <View style={{ flex: 1 }}>
          <Text style={chu.ten}>Ca bán hàng</Text>
          <Text style={[chu.chuThich, chu.so]}>{ca ? `Mở lúc ${gioPhut(ca.mo_luc)}` : 'Chưa mở. Bán đơn đầu tiên sẽ tự mở ca.'}</Text>
        </View>
        {!che ? <Nut testID={ca ? 'nut-khep-ca' : 'nut-mo-ca'} chu={ca ? 'Khép ca' : 'Mở ca'} kieu="phu" nho onPress={() => { setChe(ca ? 'DONG' : 'MO'); setO(''); nap(); }} /> : null}
      </View>
      {ca && !che ? (
        <View>
          <View testID="ma-ca"><Dong ma trai="Mã ca" phai={ca.ma_ca} /></View>
          <Dong trai={`Đã bán ${so(ca.so_don)} đơn`} phai={tien(ca.doanh_thu)} />
          {Number(ca.tien_dau) > 0 ? <Dong trai="Tiền đầu ca" phai={tien(ca.tien_dau)} /> : null}
          <Dong trai="Tiền mặt trong két" phai={tien(ca.tien_may)} dam />
          {ca.nguoi_ban.length > 1 ? <><Ke />{ca.nguoi_ban.map((n: any) => <Dong key={n.ma} trai={`${n.ten} · ${so(n.so_don)} đơn`} phai={tien(n.doanh_thu)} />)}</> : null}
        </View>
      ) : null}
      {vuaKhep ? <View style={{ gap: 4 }}><Dong trai="Tiền máy tính" phai={tien(vuaKhep.tien_may)} /><Dong trai="Tiền đếm được" phai={tien(vuaKhep.tien_dem)} /><HuyHieu chu={Number(vuaKhep.tien_dem) === Number(vuaKhep.tien_may) ? 'Khớp tiền' : `Lệch ${tien(Number(vuaKhep.tien_dem) - Number(vuaKhep.tien_may))}`} loai={Number(vuaKhep.tien_dem) === Number(vuaKhep.tien_may) ? 'tot' : 'canh'} bieu={Number(vuaKhep.tien_dem) === Number(vuaKhep.tien_may) ? 'tich' : 'canhbao'} /></View> : null}
      {che ? (
        <View style={{ gap: 10 }}>
          {che === 'DONG' && ca ? <View>{ca.hinh_thuc.map((h: any) => <Dong key={h.hinh_thuc} trai={tenHinhThuc(h.hinh_thuc)} phai={tien(h.so_tien)} />)}<Dong trai="Tiền mặt trong két" phai={tien(ca.tien_may)} dam /></View> : null}
          <ONhap testID="o-tien-ca" nhan={che === 'MO' ? 'Tiền mặt đầu ca' : 'Tiền mặt đếm được'} bieu="tien" keyboardType="numeric" placeholder="0" value={o ? so(docTien(o)) : ''} onChangeText={setO} />
          {che === 'DONG' && o && lech !== 0 ? <><Text testID="lech-ca" style={[chu.chuThich, { color: mau.loi, fontWeight: '600' }]}>{lech > 0 ? 'Thừa' : 'Thiếu'} {tien(Math.abs(lech))} so với máy, cần ghi lý do.</Text><ONhap testID="o-ly-do-ca" placeholder="Lý do chênh lệch" value={ghiChu} onChangeText={setGhiChu} /></> : null}
          {che === 'DONG' && o && lech === 0 ? <HuyHieu chu="Khớp tiền" loai="tot" bieu="tich" /> : null}
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Nut chu="Thôi" kieu="mo" nho onPress={() => setChe('')} style={{ flex: 1 }} />
            <Nut testID="nut-xac-nhan-ca" chu={che === 'MO' ? 'Mở ca' : 'Khép ca'} nho onPress={lam} dangChay={chay} tat={che === 'DONG' && (!o || (lech !== 0 && ghiChu.trim().length < 3))} style={{ flex: 2 }} />
          </View>
        </View>
      ) : null}
    </The>
  );
}
