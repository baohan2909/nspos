// Nói để bán: bật micro, nói một hơi cả đơn (mã nón, màu, cỡ, số lượng, anh/chị, số điện thoại, cách trả tiền), chạm Hoàn tất.
// Cả câu được đọc lại từ đầu mỗi lần có chữ mới, nên trình duyệt sửa chữ cũ hay người bán ngắt quãng đều không thêm trùng.
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native';
import { Text } from '@/ui/Chu';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LenhNoi, phanTich, toMauCau } from '@/lib/giong-noi';
import { gomTheoMa, guiDon, thieuGi } from '@/lib/ban';
import { bao, baoLoi, goiPos, SanPham, tinhGio, useDanhMuc, useGio, usePhien } from '@/lib/kho';
import { goiYTien, hienSdt, sdtDung, so, tenHinhThuc, tien } from '@/lib/dinh-dang';
import { coNghe, ngheLien } from '@/thiet-bi/nghe';
import { Bieu } from '@/ui/Bieu';
import { DongSP } from '@/ui/DongSP';
import { Kinh } from '@/ui/Kinh';
import { NenHao } from '@/ui/NenHao';
import { TheKhach } from '@/ui/TheKhach';
import { Chip, DaiNhan, Ke, Nut, NutTron, ONhap, The, TieuDeMan, rung } from '@/ui/co-ban';
import { chu, do_, mau, quang } from '@/ui/mau';

const MAU_MAU: Record<string, [string, string]> = { MA: ['#1E5F63', '#FFFFFF'], MAU: ['#E6F4F2', '#1E5F63'], SO: ['#E6F4F2', '#1E5F63'], SDT: ['#F8F0DE', '#8A6A22'] };
const CAO_VACH = [12, 20, 28, 16, 24, 30, 18, 26, 14];
const noiChu = (...a: string[]) => a.join(' ').replace(/\s+/g, ' ').trim();
const docSo = (s: string) => parseInt((s || '').replace(/\D/g, '') || '0', 10);

function SongAm() {
  const v = useRef(CAO_VACH.map(() => new Animated.Value(0.35))).current;
  useEffect(() => {
    const ds = v.map((x, i) => Animated.loop(Animated.sequence([1, 0.35].map((toValue) => Animated.timing(x, { toValue, duration: 320 + (i % 5) * 70, easing: Easing.inOut(Easing.ease), useNativeDriver: Platform.OS !== 'web' })))));
    ds.forEach((d) => d.start()); return () => ds.forEach((d) => d.stop());
  }, [v]);
  return <View aria-hidden style={{ flexDirection: 'row', alignItems: 'center', gap: 4, height: 30 }}>{CAO_VACH.map((c, i) => <Animated.View key={i} style={{ width: 4, height: c, borderRadius: 2, backgroundColor: mau.hong, transform: [{ scaleY: v[i] }] }} />)}</View>;
}

type Them = Extract<LenhNoi, { loai: 'THEM' }>;
interface Cho { khoa: string; l: LenhNoi }

export default function Noi() {
  const router = useRouter(); const le = useSafeAreaInsets(); const { nghe: tuBat } = useLocalSearchParams<{ nghe?: string }>();
  const token = usePhien((s) => s.token); const maCh = usePhien((s) => s.maCh); const cauHinh = usePhien((s) => s.cauHinh); const theoMa = useDanhMuc((s) => s.theoMa);
  const dong = useGio((s) => s.dong); const khach = useGio((s) => s.khach); const ck = useGio((s) => s.ck); const hinhThuc = useGio((s) => s.hinhThuc) || cauHinh.thanh_toan[0] || 'TIEN_MAT'; const khachDua = useGio((s) => s.khachDua);
  const gio = useMemo(() => tinhGio(dong, theoMa, cauHinh.chuong_trinh, khach.thanThiet), [dong, theoMa, cauHinh, khach.thanThiet]);
  const dongGio = useMemo(() => gomTheoMa(gio.donVi).reverse(), [gio.donVi]); const phaiTra = gio.kq.tongTra;
  const [daNoi, setDaNoi] = useState(''); const [dangNoi, setDangNoi] = useState(''); const [go, setGo] = useState('');
  const [nghe, setNghe] = useState(false); const [imLau, setImLau] = useState(false); const [cho, setCho] = useState<Cho[]>([]); const [chay, setChay] = useState(false); const [thieuKhach, setThieuKhach] = useState(false); const [tra, setTra] = useState('');
  const coMic = useMemo(() => coNghe(), []); const cuon = useRef<any>(null); const oGo = useRef<any>(null); const yKhach = useRef(0);
  const dung = useRef<() => void>(() => {}); const luc = useRef(0); const xongCau = useRef(false);
  const ca = noiChu(daNoi, dangNoi, go); const caRef = useRef(ca); caRef.current = ca; const noiRef = useRef(''); noiRef.current = dangNoi;
  // những gì câu nói đã đưa vào giỏ, để lần đọc lại chỉ thêm bớt phần chênh
  const daDua = useRef(new Map<string, number>()); const daChon = useRef(new Map<string, string>()); const boQua = useRef(new Set<string>()); const truoc = useRef<Record<string, string | boolean>>({}); const soBo = useRef(0); const daXong = useRef(false); const choRef = useRef<Cho[]>([]);

  const apDung = useCallback((cau: string) => {
    const lenh = phanTich(cau, useDanhMuc.getState().sp); const G = useGio.getState(); const muon = new Map<string, number>(); const conCho: Cho[] = []; const dem = new Map<string, number>();
    const khachMoi: Record<string, string | boolean> = {}; let bo = 0; let xong = false; let themMoi = false;
    for (const l of lenh) {
      if (l.loai === 'THEM') {
        const n = dem.get(l.dong) || 0; dem.set(l.dong, n + 1); const khoa = `${l.dong}#${n}`; if (boQua.current.has(khoa)) continue;
        const con = l.khop ? l.ungVien.filter((x) => x.k > 0) : []; const tay = l.ungVien.find((x) => x.b === daChon.current.get(khoa));
        const sp = tay || (l.khop && l.ungVien.length === 1 ? l.ungVien[0] : con.length === 1 ? con[0] : null);
        if (sp) muon.set(sp.b, (muon.get(sp.b) || 0) + l.sl); else conCho.push({ khoa, l });
      } else if (l.loai === 'KHACH') { if (l.sdt) { khachMoi.sdt = l.sdt; khachMoi.le = false; } if (l.ten) khachMoi.ten = l.ten; if (l.danhXung) khachMoi.danhXung = l.danhXung; }
      else if (l.loai === 'THAN_THIET') khachMoi.thanThiet = true; else if (l.loai === 'KHACH_LE') khachMoi.le = true;
      else if (l.loai === 'HINH_THUC') khachMoi.hinhThuc = l.hinhThuc; else if (l.loai === 'KHACH_DUA') khachMoi.khachDua = String(l.soTien);
      else if (l.loai === 'XONG') xong = true;
      else if (l.loai === 'XOA_CUOI' || l.loai === 'BO') { if (++bo > soBo.current) { const d = l.loai === 'BO' ? useGio.getState().dong.find((x) => l.dong.includes(x.b)) : useGio.getState().dong.slice(-1)[0]; if (d) { G.datSl(d.b, l.loai === 'BO' ? 0 : d.sl - 1); rung('vua'); } else bao('Trong giỏ chưa có sản phẩm đó', 'loi'); } }
      else conCho.push({ khoa: l.loai + (l.loai === 'KHONG_HIEU' ? l.cau : ''), l });
    }
    soBo.current = Math.max(soBo.current, bo);
    for (const b of new Set([...muon.keys(), ...daDua.current.keys()])) {
      const lech = (muon.get(b) || 0) - (daDua.current.get(b) || 0); if (!lech) continue;
      const co = useGio.getState().dong.find((x) => x.b === b);
      if (lech > 0) { G.them(b, lech); themMoi = true; } else if (co) G.datSl(b, co.sl + lech);
    }
    daDua.current = muon; if (themMoi) rung('vua');
    const doi = (k: string) => khachMoi[k] !== undefined && khachMoi[k] !== truoc.current[k]; const k: Record<string, string | boolean> = {};
    for (const x of ['sdt', 'le', 'ten', 'danhXung', 'thanThiet']) if (doi(x)) k[x] = khachMoi[x];
    if (Object.keys(k).length) { G.datKhach(k as any); rung('nhe'); }
    if (doi('hinhThuc') || doi('khachDua')) G.datTra({ ...(doi('hinhThuc') ? { hinhThuc: khachMoi.hinhThuc as string } : {}), ...(doi('khachDua') ? { khachDua: khachMoi.khachDua as string } : {}) });
    truoc.current = { ...truoc.current, ...khachMoi }; choRef.current = conCho; setCho(conCho);
    if (xong && !daXong.current && !conCho.some((x) => x.l.loai === 'THEM')) {
      dung.current(); const s = useGio.getState(); const phai = tinhGio(s.dong, useDanhMuc.getState().theoMa, usePhien.getState().cauHinh.chuong_trinh, s.khach.thanThiet).kq.tongTra; const dua = (s.hinhThuc || 'TIEN_MAT') === 'TIEN_MAT' ? docSo(s.khachDua) : 0;
      const thieu = !s.dong.length ? 'Chưa có sản phẩm nào' : thieuGi() || (dua && dua < phai ? `Khách đưa còn thiếu ${tien(phai - dua)}` : '');
      if (thieu) { bao(thieu, 'loi'); if (s.dong.length && !s.khach.le && !sdtDung(s.khach.sdt)) { setThieuKhach(true); cuon.current?.scrollTo({ y: Math.max(0, yKhach.current - 12), animated: true }); } } else bao('Đủ rồi, xem lại tiền rồi chạm Hoàn tất', 'tot');
    }
    daXong.current = xong;
  }, []);

  // có chữ mới: chờ câu đứng yên một nhịp rồi đọc lại cả câu
  useEffect(() => { const h = setTimeout(() => apDung(ca), go ? 800 : xongCau.current ? 60 : 550); return () => clearTimeout(h); }, [ca, go, apDung]);
  useEffect(() => { if (khach.le || sdtDung(khach.sdt)) setThieuKhach(false); }, [khach.le, khach.sdt]);
  useEffect(() => { if (!nghe) { setImLau(false); return; } const h = setInterval(() => setImLau(Date.now() - luc.current > 7000), 1000); return () => clearInterval(h); }, [nghe]);

  const bat = useCallback(() => {
    setNghe(true); luc.current = Date.now(); rung('vua'); daXong.current = false;
    dung.current = ngheLien({
      khiChu: (c, xong) => { luc.current = Date.now(); xongCau.current = xong; setDangNoi(c); setImLau(false); },
      khiLoi: (m) => bao(m, 'loi'),
      khiTat: () => { setNghe(false); xongCau.current = true; setDaNoi((d) => noiChu(d, noiRef.current)); setDangNoi(''); },
    });
  }, []);
  const batTat = () => { if (nghe) dung.current(); else bat(); };
  useEffect(() => { if (tuBat === '1' && coMic && usePhien.getState().token) bat(); return () => dung.current(); }, []);   // vào từ nút micro: nghe luôn

  const themGo = () => { const c = go.trim(); if (!c) return; setDaNoi((d) => noiChu(d, c)); setGo(''); apDung(noiChu(daNoi, dangNoi, c)); };
  const noiLai = () => { daDua.current = new Map(); daChon.current.clear(); boQua.current.clear(); truoc.current = {}; soBo.current = 0; daXong.current = false; if (nghe) dung.current(); setTimeout(() => { setDaNoi(''); setDangNoi(''); setGo(''); choRef.current = []; setCho([]); }, 0); };
  const chon = (c: Cho, s: SanPham) => { daChon.current.set(c.khoa, s.b); apDung(caRef.current); };
  const boCho = (c: Cho) => { boQua.current.add(c.khoa); choRef.current = choRef.current.filter((y) => y.khoa !== c.khoa); setCho(choRef.current); };
  const traMa = async (ma: string) => {
    setTra(ma);
    try { const r = await goiPos<SanPham[]>('pos_sp_tim', { p_q: ma, p_ma_ch: maCh }); if (!r?.length) bao(`Cả danh mục không có mã ${ma}`, 'loi'); else { r.forEach((s) => useDanhMuc.getState().them(s)); apDung(caRef.current); } }
    catch (e) { baoLoi(e); } finally { setTra(''); }
  };
  const tienMat = hinhThuc === 'TIEN_MAT'; const dua = docSo(khachDua); const thoi = tienMat && dua > phaiTra ? dua - phaiTra : 0;
  const hoanTat = async () => {
    if (go.trim()) themGo(); else apDung(caRef.current);
    const moi = useGio.getState(); const g = tinhGio(moi.dong, useDanhMuc.getState().theoMa, cauHinh.chuong_trinh, moi.khach.thanThiet); const phai = g.kq.tongTra;
    if (!g.soSp) { bao('Chưa có sản phẩm nào', 'loi'); return; }
    if (choRef.current.some((x) => x.l.loai === 'THEM')) { rung('loi'); bao('Còn mã chưa chọn màu, cỡ', 'loi'); cuon.current?.scrollTo({ y: 0, animated: true }); return; }
    const thieu = thieuGi(); if (thieu) { setThieuKhach(!moi.khach.le && !sdtDung(moi.khach.sdt)); rung('loi'); bao(thieu, 'loi'); cuon.current?.scrollTo({ y: Math.max(0, yKhach.current - 12), animated: true }); return; }
    const d = tienMat ? docSo(moi.khachDua) : 0; if (d && d < phai) { bao('Tiền khách đưa chưa đủ', 'loi'); return; }
    dung.current(); setChay(true);
    const xong = await guiDon(g, { thanhToan: [{ hinh_thuc: hinhThuc, so_tien: phai }], dua: d || null, phaiTra: phai, ckHieuLuc: 0 }); setChay(false);
    if (xong) { rung('tot'); router.replace({ pathname: '/hoan-tat', params: xong }); }
  };

  const manh = useMemo(() => { const m = toMauCau(noiChu(daNoi, dangNoi)); return m.length > 11 ? [{ chu: '…', loai: 'THUONG' as const }, ...m.slice(-11)] : m; }, [daNoi, dangNoi]);
  if (!token) return <Redirect href="/dang-nhap" />;
  const coDon = gio.soSp > 0; const f = chu.ten.fontFamily;
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: mau.nen }}>
      <NenHao kieu="nhan" />
      <TieuDeMan tieuDe="Nói để bán" phu={nghe ? 'Đang nghe, cứ nói liền một hơi' : 'Mã nón, khách, cách trả tiền'} quayLai={() => router.back()}
        phai={coDon ? <NutTron testID="nut-mo-gio" bieu="tui" nhan="Mở giỏ hàng đầy đủ" onPress={() => router.replace('/gio-hang')} /> : undefined} />
      <ScrollView ref={cuon} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: do_.le, paddingBottom: 24, gap: do_.khe, width: '100%', maxWidth: 640, alignSelf: 'center' }}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8 }}>
          <View testID="cau-dang-noi" style={{ flex: 1, minHeight: 44, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 6, rowGap: 4 }}>
            {nghe ? <SongAm /> : null}
            {manh.length ? manh.map((m, i) => {
              const c = MAU_MAU[m.loai];
              return c ? <View key={i} style={{ backgroundColor: c[0], borderRadius: 10, paddingHorizontal: 8, paddingVertical: 1 }}><Text style={{ color: c[1], fontSize: 17, lineHeight: 26, fontWeight: '700', fontFamily: f }}>{m.chu}</Text></View>
                : <Text key={i} style={{ color: mau.phu, fontSize: 17, lineHeight: 28, fontWeight: '600', fontFamily: f }}>{m.chu}</Text>;
            }) : <Text style={{ color: '#7C8889', fontSize: 19, lineHeight: 28, fontWeight: '600', fontFamily: f, flexShrink: 1 }}>{nghe ? 'Đang nghe…' : '“MC037A đen 1 cỡ L, anh Nam 0903 123 456, tiền mặt”'}</Text>}
          </View>
          {daNoi || dangNoi ? <NutTron testID="nut-noi-lai" bieu="lammoi" nhan="Xóa câu, nói lại" co={40} onPress={noiLai} /> : null}
        </View>
        {imLau ? (
          <Pressable testID="im-lau" onPress={() => { dung.current(); setTimeout(() => oGo.current?.focus(), 50); }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: 18, backgroundColor: mau.vangNhat }}>
              <Bieu ten="mic" co={20} sac={mau.vangDam} day={2} />
              <Text style={[chu.phu, { color: mau.chu, flex: 1 }]}>Nói mà chữ không hiện? Chạm vào đây rồi dùng micro trên bàn phím.</Text>
            </View>
          </Pressable>
        ) : null}
        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
          <ONhap oRef={oGo} testID="o-cau-noi" placeholder={coMic ? 'Hoặc gõ: mc037a đen 1' : 'Chạm micro trên bàn phím rồi nói'} value={go} onChangeText={setGo} autoCorrect={false} autoCapitalize="none" returnKeyType="done" onSubmitEditing={themGo} khung={{ flex: 1 }} />
          {go.trim() ? <Nut testID="nut-hieu" chu="Thêm" bieu="cong" nho onPress={themGo} /> : null}
        </View>

        {cho.map((c) => {
          const l = c.l;
          if (l.loai === 'THEM') return (
            <The key={c.khoa} testID="noi-chon" style={{ gap: 10 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <View style={{ flex: 1 }}><Text style={[chu.ten, { fontSize: 15, fontWeight: '700' }]}>{l.moTa} × {l.sl}</Text>
                  <Text style={chu.chuThich}>Nói tiếp màu, cỡ hoặc chạm đúng mã</Text></View>
                <NutTron testID="nut-bo-cho" bieu="dong" nhan="Bỏ mã này" co={36} onPress={() => boCho(c)} />
              </View>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {(l as Them).ungVien.map((s) => (
                  <Pressable key={s.b} testID={`uv-${s.m}`} onPress={() => chon(c, s)}
                    style={({ pressed }) => ({ flexGrow: 1, minWidth: 140, paddingHorizontal: 12, height: 52, borderRadius: 16, backgroundColor: s.k > 0 ? mau.nhanNhat : mau.xamNhat, alignItems: 'center', justifyContent: 'center', transform: [{ scale: pressed ? 0.96 : 1 }] })}>
                    <Text style={{ fontSize: 14, fontWeight: '700', color: s.k > 0 ? mau.nhan : mau.phu, fontFamily: f }}>{s.m}</Text>
                    <Text style={{ fontSize: 11, color: mau.phu, fontFamily: f }}>còn {Math.max(0, s.k)}</Text>
                  </Pressable>
                ))}
              </View>
            </The>
          );
          const ma = l.loai === 'KHONG_HIEU' ? l.ma : undefined;
          return (
            <View key={c.khoa} testID={l.loai === 'SDT_THIEU' ? 'noi-sdt-thieu' : 'noi-chua-hieu'} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, paddingHorizontal: 14, borderRadius: 18, backgroundColor: mau.vangNhat }}>
              <Bieu ten="canhbao" co={20} sac={mau.vangDam} day={2.2} />
              <Text style={[chu.phu, { color: mau.chu, flex: 1 }]}>{l.loai === 'SDT_THIEU' ? `Số điện thoại mới có ${l.so.length} số: ${hienSdt(l.so)}` : ma ? `Cửa hàng không có mã ${ma}` : `Chưa hiểu: “${l.loai === 'KHONG_HIEU' ? l.cau : ''}”`}</Text>
              {ma ? <Nut testID="nut-tra-ma" chu="Tra thêm" kieu="phu" nho dangChay={tra === ma} onPress={() => traMa(ma)} /> : null}
            </View>
          );
        })}

        {coDon ? <The testID="noi-gio" style={{ paddingVertical: 4 }}>{dongGio.map((g, i) => <View key={g.sp.b}>{i > 0 ? <Ke style={{ marginVertical: 0 }} /> : null}<DongSP g={g} gon /></View>)}</The> : null}
        <View onLayout={(e) => { yKhach.current = e.nativeEvent.layout.y; }}><TheKhach thieu={thieuKhach} /></View>
        {coDon ? (
          <The testID="noi-tra" style={{ gap: 10, padding: 14 }}>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{cauHinh.thanh_toan.map((k) => <Chip key={k} testID={`ht-${k}`} chu={tenHinhThuc(k)} chon={hinhThuc === k} onPress={() => useGio.getState().datTra({ hinhThuc: k })} />)}</View>
            {tienMat ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
              <Text style={chu.chuThich}>Khách đưa</Text>
              {[...new Set([...goiYTien(phaiTra), ...(dua >= phaiTra ? [dua] : [])])].map((t, i) => <Chip key={t} testID={`dua-${t}`} chu={i === 0 ? 'Vừa đủ' : so(t)} chon={dua === t} onPress={() => useGio.getState().datTra({ khachDua: dua === t ? '' : String(t) })} />)}
            </View> : null}
            {tienMat && dua > 0 && dua < phaiTra ? <Text style={[chu.chuThich, { color: mau.loi }]}>Khách đưa {tien(dua)}, còn thiếu {tien(phaiTra - dua)}</Text> : null}
            {thoi > 0 ? <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}><Text style={chu.phu}>Tiền thừa trả khách</Text><Text testID="noi-thoi" style={[chu.ten, chu.so, { color: mau.tot, fontWeight: '800' }]}>{tien(thoi)}</Text></View> : null}
          </The>
        ) : null}
      </ScrollView>

      <View style={{ paddingHorizontal: 12, paddingBottom: Math.max(le.bottom, 12), paddingTop: 6 }}>
        <Kinh style={{ width: '100%', maxWidth: 640, alignSelf: 'center', borderRadius: 40, paddingLeft: 8, paddingRight: 10, paddingVertical: 8, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          {coMic ? (
            <Pressable testID="nut-mic" accessibilityRole="button" accessibilityLabel={nghe ? 'Tắt micro' : 'Bật micro'} onPress={batTat}
              style={({ pressed }) => [{ borderRadius: 32, transform: [{ scale: pressed ? 0.94 : 1 }] }, quang, nghe && Platform.OS === 'web' ? ({ boxShadow: '0 0 0 7px rgba(214,0,108,0.14), 0 0 18px rgba(214,0,108,0.35)' } as any) : null]}>
              <DaiNhan mauDai={nghe ? ['#B3005A', '#D6006C'] : undefined} style={{ width: 60, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center' }}>
                {nghe ? <View style={{ width: 20, height: 20, borderRadius: 6, backgroundColor: '#FFF' }} /> : <Bieu ten="mic" co={28} sac="#FFF" day={2} />}
              </DaiNhan>
            </Pressable>
          ) : null}
          <View style={{ flex: 1, minWidth: 0, paddingLeft: coMic ? 0 : 10 }}>
            <Text numberOfLines={1} style={chu.chuThich}>{coDon ? gio.kq.tietKiem > 0 ? `Đã giảm ${so(gio.kq.tietKiem)}` : `${gio.soSp} sản phẩm` : nghe ? 'Đang nghe' : coMic ? 'Chạm micro để nói' : 'Chưa có sản phẩm'}</Text>
            <Text testID="phai-tra" numberOfLines={1} style={[chu.tongTien, { fontSize: phaiTra >= 1e7 ? 18 : 20, lineHeight: 26, letterSpacing: -0.4 }]}>{tien(phaiTra)}</Text>
          </View>
          {ck ? <Nut testID="nut-sang-gio" chu="Mở giỏ" kieu="phu" onPress={() => router.replace('/gio-hang')} /> : <Nut testID="nut-hoan-tat" chu="Hoàn tất" onPress={hoanTat} dangChay={chay} tat={!coDon} />}
        </Kinh>
      </View>
    </KeyboardAvoidingView>
  );
}
