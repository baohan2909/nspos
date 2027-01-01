// Khách hàng: chạm Anh hoặc Chị, gõ số điện thoại là xong. Đủ số thì tự tra khách cũ và cất bàn phím. Cần hóa đơn thì mở thêm các ô đúng như Odoo.
import React, { useEffect, useRef, useState } from 'react';
import { Keyboard, Pressable, View } from 'react-native';
import { mstDung } from '@/lib/ban';
import { DanhXung, tachDanhXung } from '@/lib/giong-noi';
import { goiPos, useGio } from '@/lib/kho';
import { chuanSdt, hienSdt, sdtDung, tien } from '@/lib/dinh-dang';
import { Text } from './Chu';
import { Chip, DaiNhan, HuyHieu, ONhap, rung, The } from './co-ban';
import { chu, mau } from './mau';

// Hai nút tròn liền nhau: chạm một cái là xong giới tính, chạm lại để bỏ
function AnhChi({ gt, dat }: { gt: DanhXung; dat: (d: DanhXung) => void }) {
  return (
    <View style={{ flexDirection: 'row', gap: 6, height: 50, alignItems: 'center' }}>
      {([['ANH', 'Anh'], ['CHI', 'Chị']] as [DanhXung, string][]).map(([k, ten]) => (
        <Pressable key={k} testID={`dx-${k}`} accessibilityRole="radio" aria-checked={gt === k} accessibilityLabel={`Khách là ${ten.toLowerCase()}`} onPress={() => { rung('nhe'); dat(gt === k ? '' : k); }}
          style={({ pressed }) => ({ width: 50, height: 50, borderRadius: 25, overflow: 'hidden', transform: [{ scale: pressed ? 0.94 : 1 }] })}>
          {gt === k ? <DaiNhan style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#FFF', fontSize: 15, fontWeight: '800', fontFamily: chu.ten.fontFamily }}>{ten}</Text></DaiNhan>
            : <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: mau.nhanNhat }}><Text style={{ color: mau.nhan, fontSize: 15, fontWeight: '700', fontFamily: chu.ten.fontFamily }}>{ten}</Text></View>}
        </Pressable>
      ))}
    </View>
  );
}

export function TheKhach({ thieu }: { thieu: boolean }) {
  const khach = useGio((s) => s.khach); const hd = useGio((s) => s.hoaDon);
  const [cu, setCu] = useState<{ so_don: number; tong_mua: number } | null>(null); const daTra = useRef('');
  const sdt = chuanSdt(khach.sdt); const dung = sdtDung(sdt); const { datKhach, datHoaDon } = useGio.getState();
  useEffect(() => {
    if (!dung) { setCu(null); daTra.current = ''; return; }
    if (daTra.current === sdt) return; daTra.current = sdt;
    goiPos<any>('pos_khach', { p_sdt: sdt }).then((r) => {
      if (daTra.current !== sdt) return;
      if (!r || r.moi) { setCu(null); return; }
      setCu({ so_don: r.so_don, tong_mua: r.tong_mua });
      const g = useGio.getState();
      const cuTen = tachDanhXung(r.ten === 'Anh' ? 'Anh ' : r.ten || '');
      g.datKhach({ ten: g.khach.ten || cuTen.ten, danhXung: g.khach.danhXung || cuTen.danhXung, thanThiet: g.khach.thanThiet || !!r.than_thiet || r.so_don > 0 });
      if (r.hoa_don && !g.hoaDon.ten_cty && !g.hoaDon.nguoi_mua) g.datHoaDon({ ...r.hoa_don });   // điền sẵn thông tin hóa đơn lần trước, chưa bật
    }).catch(() => { /* tra khách không chặn bán hàng */ });
  }, [sdt, dung]);
  const saiSdt = sdt.length >= 10 && !dung; const mst = hd.mst.replace(/\s/g, ''); const mstLa = mst.length > 0 && !/^\d{12}$/.test(mst) && mst.replace(/\D/g, '').length >= 10 && !mstDung(mst);
  return (
    <The testID="the-khach" style={[{ gap: 10, padding: 14 }, thieu ? { borderWidth: 2, borderColor: mau.loi } : null]}>
      <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
        <AnhChi gt={khach.danhXung} dat={(d) => datKhach({ danhXung: d })} />
        <ONhap testID="o-sdt" khung={{ flex: 1, minWidth: 0 }} placeholder="Số điện thoại" accessibilityLabel="Số điện thoại khách" keyboardType="phone-pad" inputMode="tel" autoComplete="off" value={khach.sdt ? hienSdt(khach.sdt) : ''}
          onChangeText={(t) => { const v = chuanSdt(t).slice(0, 11); datKhach({ sdt: v, le: false }); if (sdtDung(v) && !sdtDung(khach.sdt)) { rung('nhe'); Keyboard.dismiss(); } }} />
      </View>
      <ONhap testID="o-ten-khach" placeholder="Tên khách (không bắt buộc)" accessibilityLabel="Tên khách" autoCapitalize="words" autoComplete="off" value={khach.ten}
        onChangeText={(t) => { const r = tachDanhXung(t); if (r.danhXung && !(khach.danhXung === 'CHI' && /^anh\s/i.test(t))) datKhach({ danhXung: r.danhXung, ten: r.ten }); else datKhach({ ten: t }); }} />
      {saiSdt ? <Text testID="sdt-sai" style={[chu.chuThich, { color: mau.loi }]}>Số điện thoại chưa đúng, kiểm tra lại đầu số.</Text> : null}
      {thieu && !saiSdt ? <Text style={[chu.chuThich, { color: mau.loi }]}>Nhập số điện thoại khách, hoặc chọn Khách lẻ.</Text> : null}
      {cu ? <HuyHieu chu={`Khách cũ · ${cu.so_don} đơn · ${tien(cu.tong_mua)}`} loai="vang" bieu="tich" /> : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {!sdt ? <Chip testID="chip-khach-le" chu="Khách lẻ" chon={khach.le} onPress={() => datKhach({ le: !khach.le })} /> : null}
        <Chip testID="cong-tac-than-thiet" chu="Khách quen" chon={khach.thanThiet} onPress={() => datKhach({ thanThiet: !khach.thanThiet })} />
        <Chip testID="chip-hoa-don" chu="Hóa đơn" chon={hd.bat} onPress={() => datHoaDon({ bat: !hd.bat, nguoi_mua: hd.nguoi_mua || khach.ten })} />
      </View>
      {hd.bat ? (
        <View testID="khung-hoa-don" style={{ gap: 10, paddingTop: 4 }}>
          <ONhap testID="hd-mst" nhan="Mã số thuế" placeholder="10 số, hoặc 10 số kèm -001" keyboardType="numbers-and-punctuation" value={hd.mst} onChangeText={(t) => datHoaDon({ mst: t.replace(/[^\d-]/g, '').slice(0, 14) })} />
          {mstLa ? <Text testID="mst-la" style={[chu.chuThich, { color: mau.canh, marginTop: -4 }]}>Số cuối không khớp cách tính mã số thuế, nhờ khách đọc lại.</Text> : null}
          <ONhap testID="hd-cty" nhan="Tên công ty" value={hd.ten_cty} onChangeText={(t) => datHoaDon({ ten_cty: t })} />
          <ONhap testID="hd-dc" nhan="Địa chỉ" value={hd.dia_chi} onChangeText={(t) => datHoaDon({ dia_chi: t })} />
          <ONhap testID="hd-email" nhan="Email nhận hóa đơn" keyboardType="email-address" autoCapitalize="none" autoCorrect={false} value={hd.email} onChangeText={(t) => datHoaDon({ email: t })} />
          <ONhap testID="hd-nguoi" nhan="Tên người mua hàng" value={hd.nguoi_mua} onChangeText={(t) => datHoaDon({ nguoi_mua: t })} />
          <ONhap testID="hd-ghi-chu" nhan="Ghi chú xuất hóa đơn" value={hd.ghi_chu} onChangeText={(t) => datHoaDon({ ghi_chu: t })} />
        </View>
      ) : null}
    </The>
  );
}
