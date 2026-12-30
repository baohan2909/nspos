// Nhân viên tự đổi mã PIN của mình
import React, { useState } from 'react';
import { View } from 'react-native';
import { bao, baoLoi, goiPos } from '@/lib/kho';
import { Text } from './Chu';
import { Nut, ONhap, The } from './co-ban';
import { chu } from './mau';
export function DoiPin() {
  const [mo, setMo] = useState(false); const [cu, setCu] = useState(''); const [moi, setMoi] = useState(''); const [chay, setChay] = useState(false);
  if (!mo) return <Nut testID="nut-doi-pin" chu="Đổi mã PIN" kieu="phu" bieu="khoa" onPress={() => setMo(true)} />;
  const lam = async () => {
    setChay(true);
    try { const r = await goiPos<any>('pos_pin_doi', { p_cu: cu, p_moi: moi }); if (!r.ok) { bao(r.loi, 'loi'); return; } bao('Đã đổi PIN', 'tot'); setMo(false); setCu(''); setMoi(''); }
    catch (e) { baoLoi(e); } finally { setChay(false); }
  };
  const so = (f: (s: string) => void) => (t: string) => f(t.replace(/\D/g, '').slice(0, 6));
  return (
    <The style={{ gap: 10 }}>
      <Text style={chu.ten}>Đổi mã PIN</Text>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <ONhap testID="o-pin-cu" khung={{ flex: 1 }} nhan="PIN hiện tại" keyboardType="number-pad" secureTextEntry value={cu} onChangeText={so(setCu)} />
        <ONhap testID="o-pin-moi" khung={{ flex: 1 }} nhan="PIN mới, 6 số" keyboardType="number-pad" secureTextEntry value={moi} onChangeText={so(setMoi)} />
      </View>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Nut chu="Thôi" kieu="mo" nho onPress={() => setMo(false)} style={{ flex: 1 }} />
        <Nut testID="nut-luu-pin" chu="Lưu PIN mới" nho onPress={lam} dangChay={chay} tat={cu.length !== 6 || moi.length !== 6} style={{ flex: 2 }} />
      </View>
    </The>
  );
}
