// Nói để lên đơn: "MC037A đen 1 số lượng 1" → app tìm đúng mã trong danh mục và thêm vào giỏ
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native';
import { Text } from '@/ui/Chu';
import { Redirect, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LenhNoi, phanTich, toMauCau } from '@/lib/giong-noi';
import { bao, SanPham, useDanhMuc, useGio, usePhien } from '@/lib/kho';
import { tenHinhThuc, tien } from '@/lib/dinh-dang';
import { batDauNghe, coNghe } from '@/thiet-bi/nghe';
import { Bieu } from '@/ui/Bieu';
import { Kinh } from '@/ui/Kinh';
import { NenHao } from '@/ui/NenHao';
import { AnhSP, DaiNhan, HuyHieu, Nut, ONhap, The, TieuDeMan, rung } from '@/ui/co-ban';
import { chu, do_, mau, quang } from '@/ui/mau';

interface Muc { id: number; lenh: LenhNoi; daThem?: { sp: SanPham; sl: number } }
let demMuc = 0;
const MAU_MAU: Record<string, [string, string]> = { MA: ['#1E5F63', '#FFFFFF'], MAU: ['#E6F4F2', '#1E5F63'], SO: ['#E6F4F2', '#1E5F63'], SDT: ['#F8F0DE', '#8A6A22'] };
const CAO_VACH = [14, 26, 40, 22, 34, 44, 30, 18, 38, 26, 42, 20, 30, 16];

function SongAm({ chay }: { chay: boolean }) {
  const v = useRef(CAO_VACH.map(() => new Animated.Value(0.35))).current;
  useEffect(() => {
    if (!chay) { v.forEach((x) => x.setValue(0.35)); return; }
    const ds = v.map((x, i) => Animated.loop(Animated.sequence([
      Animated.timing(x, { toValue: 1, duration: 320 + (i % 5) * 70, easing: Easing.inOut(Easing.ease), useNativeDriver: Platform.OS !== 'web' }),
      Animated.timing(x, { toValue: 0.35, duration: 320 + (i % 5) * 70, easing: Easing.inOut(Easing.ease), useNativeDriver: Platform.OS !== 'web' }),
    ])));
    ds.forEach((d) => d.start()); return () => ds.forEach((d) => d.stop());
  }, [chay, v]);
  return (
    <View aria-hidden style={{ flexDirection: 'row', alignItems: 'center', gap: 5, height: 44 }}>
      {CAO_VACH.map((c, i) => <Animated.View key={i} style={{ width: 5, height: c, borderRadius: 3, backgroundColor: chay ? mau.nhan : 'rgba(30,95,99,0.35)', transform: [{ scaleY: v[i] }] }} />)}
    </View>
  );
}

export default function Noi() {
  const router = useRouter(); const le = useSafeAreaInsets();
  const token = usePhien((s) => s.token); const sp = useDanhMuc((s) => s.sp);
  const soSp = useGio((s) => s.dong.reduce((t, d) => t + d.sl, 0));
  const [cau, setCau] = useState(''); const [nghe, setNghe] = useState(false); const [muc, setMuc] = useState<Muc[]>([]);
  const dung = useRef<() => void>(() => {}); const cauRef = useRef(''); cauRef.current = cau;
  const coMic = useMemo(() => coNghe(), []);
  const manh = useMemo(() => toMauCau(cau), [cau]);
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
  const chon = (m: Muc, s: SanPham, sl: number) => { useGio.getState().them(s.b, sl); rung('vua'); setMuc((cu) => cu.map((x) => (x.id === m.id ? { ...x, daThem: { sp: s, sl } } : x))); };
  const hoanTac = (m: Muc) => {
    if (!m.daThem) return;
    const d = useGio.getState().dong.find((x) => x.b === m.daThem!.sp.b);
    useGio.getState().datSl(m.daThem.sp.b, (d?.sl || 0) - m.daThem.sl);
    setMuc((cu) => cu.filter((x) => x.id !== m.id));
  };

  if (!token) return <Redirect href="/dang-nhap" />;
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: mau.nen }}>
      <NenHao kieu="nhan" />
      <TieuDeMan tieuDe="Nói để lên đơn" phu="Đọc mã, màu, cỡ, số lượng, số điện thoại" quayLai={() => router.back()} />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: do_.le, paddingBottom: 24, gap: do_.khe, width: '100%', maxWidth: 640, alignSelf: 'center' }}>
        <View testID="cau-dang-noi" style={{ minHeight: 84, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 6, rowGap: 8, paddingVertical: 6 }}>
          {manh.length ? manh.map((m, i) => {
            const c = MAU_MAU[m.loai];
            return c ? <View key={i} style={{ backgroundColor: c[0], borderRadius: 10, paddingHorizontal: 8, paddingVertical: 1 }}><Text style={{ color: c[1], fontSize: 24, lineHeight: 34, fontWeight: '700', fontFamily: chu.ten.fontFamily }}>{m.chu}</Text></View>
              : <Text key={i} style={{ color: mau.phu, fontSize: 24, lineHeight: 34, fontWeight: '600', fontFamily: chu.ten.fontFamily }}>{m.chu}</Text>;
          }) : <Text style={{ color: '#A4AEAF', fontSize: 24, lineHeight: 34, fontWeight: '600', fontFamily: chu.ten.fontFamily }}>{nghe ? 'Đang nghe…' : 'MC037A đen 1 cỡ L số lượng 2'}</Text>}
        </View>
        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
          <ONhap testID="o-cau-noi" placeholder={coMic ? 'Hoặc gõ câu lệnh' : 'Chạm micro trên bàn phím rồi nói'} value={cau} onChangeText={setCau} autoCorrect={false} returnKeyType="done" onSubmitEditing={() => xuLy(cau)} khung={{ flex: 1 }} />
          <Nut testID="nut-hieu" chu="Thêm" bieu="cong" nho onPress={() => xuLy(cau)} tat={!cau.trim()} />
        </View>

        {muc.length === 0 ? (
          <Kinh style={{ borderRadius: 24, padding: 16, gap: 6 }}>
            <Text style={[chu.ten, { fontSize: 15 }]}>Cách nói</Text>
            <Text style={chu.phu}>“MC037A nâu 2 cỡ M” — thêm 1 chiếc</Text>
            <Text style={chu.phu}>“MC113 đen 1 số lượng 2 thêm MC040 trắng” — nhiều sản phẩm một câu</Text>
            <Text style={chu.phu}>“Khách quen, điện thoại 0903 123 456” — gắn khách</Text>
            <Text style={chu.phu}>“Bỏ cái vừa rồi” — gỡ sản phẩm vừa thêm</Text>
            <Text style={[chu.chuThich, { marginTop: 4 }]}>Chỉ nhận mã có thật trong danh mục. Còn nhiều lựa chọn thì app hỏi lại, không tự đoán.</Text>
          </Kinh>
        ) : null}

        {muc.map((m) => {
          const l = m.lenh;
          if (m.daThem) return (
            <The key={m.id} testID="noi-da-them" style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12 }}>
              <AnhSP uri={m.daThem.sp.h} co={52} bo={16} />
              <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
                <Text numberOfLines={1} style={[chu.ten, { fontSize: 15, fontWeight: '700' }]}>{m.daThem.sp.m} × {m.daThem.sl}</Text>
                <Text numberOfLines={1} style={[chu.chuThich, chu.so]}>{tien((m.daThem.sp.gs ?? m.daThem.sp.g) * m.daThem.sl)}</Text>
                <HuyHieu chu="Đã thêm vào giỏ" loai="tot" bieu="tich" />
              </View>
              <Nut chu="Gỡ" kieu="mo" nho onPress={() => hoanTac(m)} />
            </The>
          );
          if (l.loai === 'THEM') return (
            <The key={m.id} testID="noi-chon" style={{ gap: 10 }}>
              <View>
                <Text style={[chu.ten, { fontSize: 15, fontWeight: '700' }]}>{l.moTa} × {l.sl}</Text>
                <Text style={chu.chuThich}>{l.ungVien.length ? 'Còn nhiều lựa chọn — chạm đúng mã' : 'Không có mã nào khớp trong danh mục cửa hàng'}</Text>
              </View>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {l.ungVien.map((s) => (
                  <Pressable key={s.b} testID={`uv-${s.m}`} onPress={() => chon(m, s, l.sl)}
                    style={({ pressed }) => ({ flexGrow: 1, minWidth: 140, paddingHorizontal: 12, height: 52, borderRadius: 16, backgroundColor: s.k > 0 ? mau.nhanNhat : mau.xamNhat, alignItems: 'center', justifyContent: 'center', transform: [{ scale: pressed ? 0.96 : 1 }] })}>
                    <Text style={{ fontSize: 14, fontWeight: '700', color: s.k > 0 ? mau.nhan : mau.phu, fontFamily: chu.ten.fontFamily }}>{s.m}</Text>
                    <Text style={{ fontSize: 11, color: mau.phu, fontFamily: chu.ten.fontFamily }}>còn {Math.max(0, s.k)}</Text>
                  </Pressable>
                ))}
              </View>
            </The>
          );
          const chuDong = l.loai === 'KHACH' ? `Đã gắn số điện thoại ${l.sdt}` : l.loai === 'THAN_THIET' ? 'Đã đánh dấu khách thân thiết' : l.loai === 'HINH_THUC' ? `Hình thức ${tenHinhThuc(l.hinhThuc)}: chọn ở bước thanh toán` : l.loai === 'KHONG_HIEU' ? `Chưa hiểu: “${l.cau}”` : '';
          return (
            <The key={m.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12 }}>
              <Bieu ten={l.loai === 'KHONG_HIEU' ? 'canhbao' : 'tich'} co={20} sac={l.loai === 'KHONG_HIEU' ? mau.canh : mau.tot} day={2.2} />
              <Text style={[chu.phu, { color: mau.chu, flex: 1 }]}>{chuDong}</Text>
            </The>
          );
        })}
      </ScrollView>

      <View style={{ paddingHorizontal: do_.le, paddingTop: 8, paddingBottom: Math.max(le.bottom, 12), alignItems: 'center', gap: 12 }}>
        {coMic ? (
          <>
            <SongAm chay={nghe} />
            <Pressable testID="nut-mic" accessibilityRole="button" accessibilityLabel={nghe ? 'Dừng nghe' : 'Bắt đầu nói'} onPress={batTat}
              style={({ pressed }) => [{ borderRadius: 44, transform: [{ scale: pressed ? 0.94 : 1 }] }, quang,
                nghe && Platform.OS === 'web' ? ({ boxShadow: '0 0 0 10px rgba(63,182,168,0.15), 0 0 22px rgba(63,182,168,0.5)' } as any) : null]}>
              <DaiNhan mauDai={nghe ? ['#B3005A', '#D6006C'] : undefined} style={{ width: 88, height: 88, borderRadius: 44, alignItems: 'center', justifyContent: 'center' }}>
                {nghe ? <View style={{ width: 26, height: 26, borderRadius: 7, backgroundColor: '#FFF' }} /> : <Bieu ten="mic" co={36} sac="#FFF" day={2} />}
              </DaiNhan>
            </Pressable>
            <Text style={{ color: nghe ? mau.hong : mau.nhan, fontSize: 13, fontWeight: '700', fontFamily: chu.ten.fontFamily }}>{nghe ? 'Đang nghe · chạm để dừng' : 'Chạm để nói'}</Text>
          </>
        ) : null}
        <Nut testID="nut-xong-noi" chu={soSp > 0 ? `Xem giỏ · ${soSp} sản phẩm` : 'Đóng'} kieu={soSp > 0 ? 'chinh' : 'phu'} onPress={() => (soSp > 0 ? router.replace('/gio-hang') : router.back())} style={{ width: '100%', maxWidth: 600 }} />
      </View>
    </KeyboardAvoidingView>
  );
}
