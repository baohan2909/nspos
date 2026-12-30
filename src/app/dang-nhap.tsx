import React, { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { Text } from '@/ui/Chu';
import { Redirect } from 'expo-router';
import { baoLoi, maDaDung, usePhien } from '@/lib/kho';
import { PHIEN_BAN } from '@/lib/cau-hinh';
import { Bieu } from '@/ui/Bieu';
import { DaiNhan, Nut, ONhap, The } from '@/ui/co-ban';
import { chu, mau, quang } from '@/ui/mau';
import { NenHao } from '@/ui/NenHao';

// iPhone: biểu tượng ở màn hình chính và Safari giữ dữ liệu riêng nên bị tính là hai máy. Nhắc thêm biểu tượng trước khi đăng nhập.
const canThemMhChinh = Platform.OS === 'web' && typeof navigator !== 'undefined' && /iPhone|iPad/.test(navigator.userAgent) && !(navigator as any).standalone && !window.matchMedia('(display-mode: standalone)').matches;

export default function DangNhap() {
  const token = usePhien((s) => s.token); const nguoi = usePhien((s) => s.nguoi);
  const [ma, setMa] = useState(''); const [mk, setMk] = useState(''); const [chay, setChay] = useState(false); const [loi, setLoi] = useState('');
  useEffect(() => { maDaDung().then((x) => { if (x) setMa((cu) => cu || x); }).catch(() => {}); }, []);   // máy nào cũng chỉ dùng một mã: điền sẵn, mỗi sáng chỉ gõ mật khẩu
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
          {canThemMhChinh ? (
            <The testID="nhac-mh-chinh" style={{ flexDirection: 'row', gap: 12, padding: 14, marginBottom: 12 }}>
              <Bieu ten="chiase" co={22} sac={mau.vangDam} day={2} />
              <View style={{ flex: 1 }}><Text style={[chu.ten, { fontSize: 15 }]}>Thêm vào màn hình chính trước</Text>
                <Text style={chu.chuThich}>Bấm Chia sẻ, chọn Thêm vào MH chính, rồi mở NS POS từ biểu tượng và đăng nhập ở đó. Đăng nhập trong Safari sẽ bị tính là một máy khác.</Text></View>
            </The>
          ) : null}
          <The style={{ gap: 14 }}>
            <ONhap testID="o-ma" nhan="Mã đăng nhập" bieu="cuahang" value={ma} onChangeText={setMa} autoCapitalize="characters" autoCorrect={false}
              placeholder="Ví dụ CH06013" returnKeyType="next" />
            <ONhap testID="o-mk" nhan="Mật khẩu" bieu="khoa" value={mk} onChangeText={setMk} secureTextEntry placeholder="••••••" returnKeyType="go" onSubmitEditing={vao} />
            {loi ? <Text testID="loi-dang-nhap" style={[chu.chuThich, { color: mau.loi }]}>{loi}</Text> : null}
            <Nut testID="nut-dang-nhap" chu="Đăng nhập" onPress={vao} dangChay={chay} style={{ marginTop: 4 }} />
          </The>
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 18, paddingHorizontal: 6, alignItems: 'flex-start' }}>
            <Bieu ten="vitri" co={18} sac={mau.nhan} day={2} />
            <Text style={[chu.chuThich, { flex: 1 }]}>Chỉ dùng được tại đúng cửa hàng của tài khoản, trên một máy, và đăng nhập lại mỗi ngày. Khi máy hỏi quyền vị trí, chọn Cho phép.</Text>
          </View>
          <Text style={[chu.chuThich, { textAlign: 'center', marginTop: 18 }]}>Bản {PHIEN_BAN}</Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
