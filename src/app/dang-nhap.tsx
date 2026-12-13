import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { Redirect } from 'expo-router';
import { baoLoi, usePhien } from '@/lib/kho';
import { PHIEN_BAN } from '@/lib/cau-hinh';
import { DaiNhan, Nut, ONhap, The } from '@/ui/co-ban';
import { chu, mau, quang } from '@/ui/mau';
import { NenHao } from '@/ui/NenHao';

export default function DangNhap() {
  const token = usePhien((s) => s.token); const nguoi = usePhien((s) => s.nguoi);
  const [ma, setMa] = useState(''); const [mk, setMk] = useState(''); const [chay, setChay] = useState(false); const [loi, setLoi] = useState('');
  if (token && nguoi) return <Redirect href="/" />;
  const vao = async () => {
    if (!ma.trim() || !mk) { setLoi('Nhập mã đăng nhập và mật khẩu'); return; }
    setChay(true); setLoi('');
    try { await usePhien.getState().dangNhap(ma, mk); }
    catch (e) { setLoi(e instanceof Error ? e.message : 'Không đăng nhập được'); usePhien.setState({ token: null }); if (!(e instanceof Error)) baoLoi(e); }
    finally { setChay(false); }
  };
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: mau.nen }}>
      <NenHao kieu="nhan" />
      <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 24 }} keyboardShouldPersistTaps="handled">
        <View style={{ width: '100%', maxWidth: 420, alignSelf: 'center' }}>
          <View style={[{ width: 72, height: 72, borderRadius: 22, marginBottom: 22, alignSelf: 'flex-start' }, quang]}>
            <DaiNhan style={{ width: 72, height: 72, borderRadius: 22, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ color: '#FFF', fontSize: 26, fontWeight: '800', letterSpacing: 0.5 }}>NS</Text>
            </DaiNhan>
          </View>
          <Text style={chu.tieuDeLon}>NS POS</Text>
          <Text style={[chu.phu, { marginTop: 4, marginBottom: 24 }]}>Bán hàng tại cửa hàng Nón Sơn</Text>
          <The style={{ gap: 14 }}>
            <ONhap testID="o-ma" nhan="Mã đăng nhập" bieu="cuahang" value={ma} onChangeText={setMa} autoCapitalize="characters" autoCorrect={false}
              placeholder="Mã cửa hàng hoặc mã quản lý" returnKeyType="next" />
            <ONhap testID="o-mk" nhan="Mật khẩu" bieu="khien" value={mk} onChangeText={setMk} secureTextEntry placeholder="Mật khẩu" returnKeyType="go" onSubmitEditing={vao} />
            {loi ? <Text testID="loi-dang-nhap" style={[chu.chuThich, { color: mau.loi }]}>{loi}</Text> : null}
            <Nut testID="nut-dang-nhap" chu="Đăng nhập" onPress={vao} dangChay={chay} style={{ marginTop: 4 }} />
          </The>
          <Text style={[chu.chuThich, { textAlign: 'center', marginTop: 18 }]}>Dùng tài khoản của app Đề nghị hàng hóa · bản {PHIEN_BAN}</Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
