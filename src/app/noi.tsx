// Nói để lên đơn: "MC037A đen 1 số lượng 1" → app tìm đúng mã trong danh mục và thêm vào giỏ
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { Redirect, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LenhNoi, phanTich } from '@/lib/giong-noi';
import { bao, SanPham, useDanhMuc, useGio, usePhien } from '@/lib/kho';
import { tenHinhThuc, tien } from '@/lib/dinh-dang';
import { batDauNghe, coNghe } from '@/thiet-bi/nghe';
import { Bieu } from '@/ui/Bieu';
import { AnhSP, HuyHieu, Nut, ONhap, The, TieuDeMan, rung } from '@/ui/co-ban';
import { chu, do_, mau } from '@/ui/mau';

interface Muc { id: number; lenh: LenhNoi; daThem?: { sp: SanPham; sl: number } }
let demMuc = 0;

export default function Noi() {
  const router = useRouter(); const le = useSafeAreaInsets();
  const token = usePhien((s) => s.token); const sp = useDanhMuc((s) => s.sp);
  const soSp = useGio((s) => s.dong.reduce((t, d) => t + d.sl, 0));
  const [cau, setCau] = useState(''); const [nghe, setNghe] = useState(false); const [muc, setMuc] = useState<Muc[]>([]);
  const dung = useRef<() => void>(() => {}); const cauRef = useRef(''); cauRef.current = cau;
  const nhip = useRef(new Animated.Value(0)).current;
  const coMic = useMemo(() => coNghe(), []);

  useEffect(() => {
    if (!nghe) { nhip.setValue(0); return; }
    const v = Animated.loop(Animated.sequence([
      Animated.timing(nhip, { toValue: 1, duration: 700, useNativeDriver: Platform.OS !== 'web' }),
      Animated.timing(nhip, { toValue: 0, duration: 700, useNativeDriver: Platform.OS !== 'web' }),
    ])); v.start(); return () => v.stop();
  }, [nghe, nhip]);
  useEffect(() => () => dung.current(), []);

  const xuLy = (chuoi: string) => {
    const s = chuoi.trim(); if (!s) return;
    const lenh = phanTich(s, sp); const moi: Muc[] = [];
    for (const l of lenh) {
      const m: Muc = { id: ++demMuc, lenh: l };
      if (l.loai === 'THEM' && l.ungVien.length === 1) { useGio.getState().them(l.ungVien[0].b, l.sl); m.daThem = { sp: l.ungVien[0], sl: l.sl }; rung('vua'); }
      else if (l.loai === 'KHACH') useGio.getState().datKhach({ sdt: l.sdt });
      else if (l.loai === 'THAN_THIET') useGio.getState().datKhach({ thanThiet: true });
      else if (l.loai === 'XOA_CUOI') {
        setMuc((cu) => {
          const c = cu.find((x) => x.daThem);
          if (c?.daThem) { const d = useGio.getState().dong.find((x) => x.b === c.daThem!.sp.b); useGio.getState().datSl(c.daThem.sp.b, (d?.sl || 0) - c.daThem.sl); return cu.filter((x) => x.id !== c.id); }
          bao('Chưa có sản phẩm nào vừa thêm bằng giọng nói', 'loi'); return cu;
        });
        continue;
      }
      moi.push(m);
    }
    setMuc((cu) => [...moi.reverse(), ...cu]); setCau('');
  };

  const batTat = () => {
    if (nghe) { dung.current(); setNghe(false); return; }
    setNghe(true); rung('vua');
    dung.current = batDauNghe((chuoi, xong) => {
      if (chuoi) setCau(chuoi);
      if (xong) { setNghe(false); const s = chuoi || cauRef.current; if (s) xuLy(s); }
    }, (loi) => { setNghe(false); bao(loi, 'loi'); });
  };
  const chon = (m: Muc, s: SanPham, sl: number) => {
    useGio.getState().them(s.b, sl); rung('vua');
    setMuc((cu) => cu.map((x) => (x.id === m.id ? { ...x, daThem: { sp: s, sl } } : x)));
  };
  const hoanTac = (m: Muc) => {
    if (!m.daThem) return;
    const d = useGio.getState().dong.find((x) => x.b === m.daThem!.sp.b);
    useGio.getState().datSl(m.daThem.sp.b, (d?.sl || 0) - m.daThem.sl);
    setMuc((cu) => cu.filter((x) => x.id !== m.id));
  };

  if (!token) return <Redirect href="/dang-nhap" />;
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: mau.nen }}>
      <TieuDeMan tieuDe="Nói để lên đơn" phu="Đọc mã, màu, cỡ, số lượng" quayLai={() => router.back()} />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: do_.le, paddingBottom: 24, gap: do_.khe, width: '100%', maxWidth: 640, alignSelf: 'center' }}>
        <The style={{ alignItems: 'center', gap: 14, paddingVertical: 22 }}>
          {coMic ? (
            <Pressable testID="nut-mic" accessibilityRole="button" accessibilityLabel={nghe ? 'Dừng nghe' : 'Bắt đầu nói'} onPress={batTat}>
              <Animated.View style={{ position: 'absolute', left: -14, top: -14, width: 124, height: 124, borderRadius: 62, backgroundColor: mau.nhanNhat, opacity: nhip, transform: [{ scale: nhip.interpolate({ inputRange: [0, 1], outputRange: [0.85, 1.12] }) }] }} />
              <View style={{ width: 96, height: 96, borderRadius: 48, backgroundColor: nghe ? mau.hong : mau.nhan, alignItems: 'center', justifyContent: 'center' }}>
                <Bieu ten="mic" co={40} sac="#FFF" day={2} />
              </View>
            </Pressable>
          ) : null}
          <Text style={[chu.phu, { textAlign: 'center' }]}>{coMic ? (nghe ? 'Đang nghe… chạm lần nữa để dừng' : 'Chạm micro rồi nói') : 'Chạm vào ô dưới, bấm biểu tượng micro trên bàn phím rồi nói'}</Text>
          <ONhap testID="o-cau-noi" placeholder="Ví dụ: MC037A đen 1 số lượng 2" value={cau} onChangeText={setCau} autoCorrect={false} returnKeyType="done" onSubmitEditing={() => xuLy(cau)} khung={{ alignSelf: 'stretch' }} />
          <Nut testID="nut-hieu" chu="Thêm vào giỏ" bieu="cong" nho onPress={() => xuLy(cau)} tat={!cau.trim()} style={{ alignSelf: 'stretch' }} />
        </The>

        {muc.length === 0 ? (
          <The style={{ gap: 6 }}>
            <Text style={chu.ten}>Cách nói</Text>
            <Text style={chu.phu}>“MC037A nâu 2 cỡ M” — thêm 1 chiếc</Text>
            <Text style={chu.phu}>“MC113 đen 1 số lượng 2 thêm MC040 trắng” — nhiều sản phẩm trong một câu</Text>
            <Text style={chu.phu}>“Khách quen, điện thoại 0903 123 456” — gắn khách</Text>
            <Text style={chu.phu}>“Bỏ cái vừa rồi” — gỡ sản phẩm vừa thêm</Text>
            <Text style={[chu.chuThich, { marginTop: 4 }]}>App chỉ nhận mã có thật trong danh mục. Khi còn nhiều lựa chọn, app hỏi lại chứ không tự đoán.</Text>
          </The>
        ) : null}

        {muc.map((m) => {
          const l = m.lenh;
          if (m.daThem) return (
            <The key={m.id} testID="noi-da-them" style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12 }}>
              <AnhSP uri={m.daThem.sp.h} co={52} bo={12} />
              <View style={{ flex: 1 }}>
                <Text numberOfLines={1} style={[chu.ten, { fontSize: 15 }]}>{m.daThem.sp.m} × {m.daThem.sl}</Text>
                <Text numberOfLines={1} style={chu.chuThich}>{m.daThem.sp.t} · {tien(m.daThem.sp.gs ?? m.daThem.sp.g)}</Text>
                <HuyHieu chu="Đã thêm vào giỏ" loai="tot" bieu="tich" />
              </View>
              <Nut chu="Gỡ" kieu="mo" nho onPress={() => hoanTac(m)} />
            </The>
          );
          if (l.loai === 'THEM') return (
            <The key={m.id} testID="noi-chon" style={{ gap: 10 }}>
              <Text style={chu.ten}>{l.moTa} × {l.sl}</Text>
              <Text style={chu.chuThich}>{l.ungVien.length ? 'Có nhiều mã khớp, chọn đúng mã:' : 'Không có mã nào khớp trong danh mục cửa hàng.'}</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {l.ungVien.map((s) => (
                  <Pressable key={s.b} testID={`uv-${s.m}`} onPress={() => chon(m, s, l.sl)} style={{ paddingHorizontal: 12, height: 44, borderRadius: 22, backgroundColor: s.k > 0 ? mau.nhanNhat : mau.xamNhat, alignItems: 'center', justifyContent: 'center' }}>
                    <Text style={{ fontSize: 14, fontWeight: '600', color: s.k > 0 ? mau.nhan : mau.phu }}>{s.m}</Text>
                    <Text style={{ fontSize: 11, color: mau.phu }}>còn {Math.max(0, s.k)}</Text>
                  </Pressable>
                ))}
              </View>
            </The>
          );
          const chuDong = l.loai === 'KHACH' ? `Đã gắn số điện thoại ${l.sdt}` : l.loai === 'THAN_THIET' ? 'Đã đánh dấu khách thân thiết' : l.loai === 'HINH_THUC' ? `Hình thức ${tenHinhThuc(l.hinhThuc)}: chọn ở bước thanh toán` : l.loai === 'KHONG_HIEU' ? `Chưa hiểu: “${l.cau}”` : '';
          return (
            <The key={m.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12 }}>
              <Bieu ten={l.loai === 'KHONG_HIEU' ? 'canhbao' : 'tich'} co={20} sac={l.loai === 'KHONG_HIEU' ? mau.canh : mau.tot} day={2} />
              <Text style={[chu.phu, { color: mau.chu, flex: 1 }]}>{chuDong}</Text>
            </The>
          );
        })}
      </ScrollView>
      <View style={{ paddingHorizontal: do_.le, paddingTop: 10, paddingBottom: Math.max(le.bottom, 12), backgroundColor: mau.the, borderTopWidth: 1, borderTopColor: mau.ke }}>
        <Nut testID="nut-xong-noi" chu={soSp > 0 ? `Xem giỏ · ${soSp} sản phẩm` : 'Đóng'} onPress={() => (soSp > 0 ? router.replace('/gio-hang') : router.back())} style={{ width: '100%', maxWidth: 600, alignSelf: 'center' }} />
      </View>
    </KeyboardAvoidingView>
  );
}
