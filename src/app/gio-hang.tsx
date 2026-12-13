// Giỏ hàng và thanh toán: khuyến mãi tự áp, khách hàng, chiết khấu đặc biệt chờ duyệt, hình thức trả
import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, Switch, Text, View } from 'react-native';
import { Redirect, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LoiApi } from '@/lib/api';
import { bao, baoLoi, DonViGio, dongGuiDi, goiPos, taoId, taoMaDon, tinhGio, useDanhMuc, useGio, useHangCho, usePhien } from '@/lib/kho';
import { so, tenHinhThuc, tien } from '@/lib/dinh-dang';
import { Bieu } from '@/ui/Bieu';
import { AnhSP, Chip, DaiNhan, Dong, HuyHieu, Ke, ManTrong, Nut, NutTron, ONhap, SoLuong, The, TieuDeMan, rung } from '@/ui/co-ban';
import { Kinh } from '@/ui/Kinh';
import { chu, DAI_HONG, do_, mau } from '@/ui/mau';

const docTien = (s: string) => parseInt((s || '').replace(/\D/g, '') || '0', 10);
export const nhanVai = (d: { vai: string; bu?: number; tyLe?: number }) =>
  d.vai === 'MUA' ? 'Nguyên giá' : d.vai === 'TANG' ? ((d.bu || 0) > 0 ? `Tặng · bù ${so(d.bu)}` : 'Tặng') :
  d.vai === 'GIAM' ? `Giảm ${Math.round((d.tyLe || 0) * 100)}%` : d.vai === 'SALE' ? 'Giá đang giảm' : '';

function gomTheoMa(donVi: DonViGio[]) {
  const m = new Map<string, { sp: DonViGio['sp']; dv: DonViGio[] }>();
  for (const d of donVi) { const g = m.get(d.sp.b); if (g) g.dv.push(d); else m.set(d.sp.b, { sp: d.sp, dv: [d] }); }
  return [...m.values()];
}

export default function GioHang() {
  const router = useRouter(); const le = useSafeAreaInsets();
  const token = usePhien((s) => s.token); const maCh = usePhien((s) => s.maCh); const cauHinh = usePhien((s) => s.cauHinh);
  const theoMa = useDanhMuc((s) => s.theoMa);
  const dong = useGio((s) => s.dong); const khach = useGio((s) => s.khach); const ck = useGio((s) => s.ck);
  const gio = useMemo(() => tinhGio(dong, theoMa, cauHinh.chuong_trinh, khach.thanThiet), [dong, theoMa, cauHinh, khach.thanThiet]);
  const dongGio = useMemo(() => gomTheoMa(gio.donVi), [gio.donVi]);

  const [moCach, setMoCach] = useState(false);
  const [khachCu, setKhachCu] = useState<{ so_don: number; tong_mua: number } | null>(null);
  const [moCk, setMoCk] = useState(false); const [ckLoai, setCkLoai] = useState<'PT' | 'TIEN'>('PT'); const [ckMuc, setCkMuc] = useState(''); const [ckLyDo, setCkLyDo] = useState(''); const [ckGhiChu, setCkGhiChu] = useState('');
  const [guiCk, setGuiCk] = useState(false); const [giay, setGiay] = useState(0);
  const [hinhThuc, setHinhThuc] = useState(cauHinh.thanh_toan[0] || 'TIEN_MAT'); const [chia, setChia] = useState(false);
  const [phan, setPhan] = useState<Record<string, string>>({}); const [khachDua, setKhachDua] = useState('');
  const [nhanVien, setNhanVien] = useState(''); const [chay, setChay] = useState(false);

  const ckHieuLuc = ck && ck.trangThai === 'DUYET' && ck.dauGio === gio.dauGio ? Math.min(ck.soTienDuyet || 0, gio.kq.tongTra) : 0;
  const phaiTra = gio.kq.tongTra - ckHieuLuc;
  const ngoaiCT = gio.donVi.filter((d) => d.vai === 'SALE' || d.vai === 'NGOAI').reduce((t, d) => t + d.tra, 0);

  // Giỏ đổi sau khi gửi/duyệt chiết khấu: phê duyệt mất hiệu lực
  useEffect(() => {
    if (ck && (ck.trangThai === 'CHO' || ck.trangThai === 'DUYET') && ck.dauGio !== gio.dauGio) {
      goiPos('pos_ck_huy', { p_id: ck.id }).catch(() => {});
      useGio.getState().datCk(null); bao('Giỏ hàng đã đổi, phải gửi lại yêu cầu chiết khấu', 'loi');
    }
  }, [gio.dauGio, ck]);

  // Chờ phòng Camera duyệt: việc hỏi máy chủ do đảo trạng thái (src/ui/DaoTrangThai.tsx) làm cho mọi màn; ở đây chỉ đếm giây
  useEffect(() => {
    if (!ck || (ck.trangThai !== 'CHO' && ck.trangThai !== 'DUYET')) return;
    const b = setInterval(() => setGiay((x) => x + 1), 1000);
    return () => clearInterval(b);
  }, [ck?.id, ck?.trangThai]);
  const conLai = ck?.trangThai === 'DUYET' && ck.hetHan ? Math.max(0, Math.floor((new Date(ck.hetHan).getTime() - Date.now()) / 1000)) : 0;
  useEffect(() => { if (ck?.trangThai === 'DUYET' && ck.hetHan && conLai <= 0) useGio.getState().datCk({ ...ck, trangThai: 'HET_HAN' }); }, [giay]);

  if (!token) return <Redirect href="/dang-nhap" />;

  const traSdt = async () => {
    const sdt = khach.sdt.replace(/\D/g, ''); setKhachCu(null);
    if (sdt.length < 9) return;
    try {
      const r = await goiPos<any>('pos_khach', { p_sdt: sdt });
      if (r && !r.moi) {
        setKhachCu({ so_don: r.so_don, tong_mua: r.tong_mua });
        useGio.getState().datKhach({ ten: khach.ten || r.ten || '', thanThiet: khach.thanThiet || !!r.than_thiet || r.so_don > 0 });
      }
    } catch { /* tra khách không chặn bán hàng */ }
  };

  const guiYeuCau = async () => {
    const muc = ckLoai === 'PT' ? parseFloat(ckMuc.replace(',', '.')) : docTien(ckMuc);
    if (!muc || muc <= 0 || (ckLoai === 'PT' && muc > 100)) { bao('Nhập mức chiết khấu', 'loi'); return; }
    if (!ckLyDo) { bao('Chọn lý do', 'loi'); return; }
    setGuiCk(true);
    try {
      const id = taoId();
      const r = await goiPos<any>('pos_ck_gui', { p_yc: { id, ma_ch: maCh, dong: dongGuiDi(gio.donVi), loai: ckLoai, muc, ly_do: ckLyDo, ghi_chu: ckGhiChu, nhan_vien: nhanVien, khach, phuong_an: gio.kq.ten } });
      useGio.getState().datCk({ id, trangThai: 'CHO', soTien: r.so_tien, soTienDuyet: null, hetHan: null, lyDoTuChoi: null, tenDuyet: null, dauGio: gio.dauGio });
      setMoCk(false); setGiay(0); bao('Đã gửi yêu cầu tới phòng Camera', 'tot');
    } catch (e) { baoLoi(e); } finally { setGuiCk(false); }
  };
  const huyYeuCau = () => { if (ck) goiPos('pos_ck_huy', { p_id: ck.id }).catch(() => {}); useGio.getState().datCk(null); };

  const tongPhan = cauHinh.thanh_toan.reduce((s, k) => s + docTien(phan[k] || ''), 0);
  const thoi = hinhThuc === 'TIEN_MAT' && !chia ? Math.max(0, docTien(khachDua) - phaiTra) : 0;

  const hoanTat = async () => {
    if (!maCh) { bao('Chưa chọn cửa hàng', 'loi'); return; }
    if (ck && ck.trangThai === 'CHO') { bao('Đang chờ phòng Camera duyệt chiết khấu', 'loi'); return; }
    let thanhToan: { hinh_thuc: string; so_tien: number }[];
    if (chia) {
      if (tongPhan !== phaiTra) { bao(`Các hình thức cộng lại phải bằng ${tien(phaiTra)}`, 'loi'); return; }
      thanhToan = cauHinh.thanh_toan.map((k) => ({ hinh_thuc: k, so_tien: docTien(phan[k] || '') })).filter((x) => x.so_tien > 0);
    } else {
      if (hinhThuc === 'TIEN_MAT' && khachDua && docTien(khachDua) < phaiTra) { bao('Tiền khách đưa chưa đủ', 'loi'); return; }
      thanhToan = [{ hinh_thuc: hinhThuc, so_tien: phaiTra }];
    }
    const id = taoId(); const maDon = taoMaDon(maCh);
    const don = {
      id, ma_don: maDon, ma_ch: maCh, nhan_vien: nhanVien, khach: { sdt: khach.sdt, ten: khach.ten, than_thiet: khach.thanThiet },
      dong: dongGuiDi(gio.donVi), tong_tra: phaiTra, ck_dac_biet: ckHieuLuc, ck_id: ckHieuLuc > 0 ? ck?.id : null,
      phuong_an: gio.kq.phuongAn, giai_thich: { ten: gio.kq.ten, tra_a: gio.kq.traA, tra_b: gio.kq.traB, tiet_kiem: gio.kq.tietKiem },
      thanh_toan: thanhToan, may_luc: new Date().toISOString(),
    };
    setChay(true);
    let choGui = false;
    try {
      const r = await goiPos<any>('pos_tao_don', { p_don: don });
      if (r && r.ok === false) { bao(r.loi || 'Không tạo được đơn', 'loi'); if (r.ma_loi === 'CK_HET_HAN' && ck) useGio.getState().datCk({ ...ck, trangThai: 'HET_HAN' }); return; }
    } catch (e) {
      if (e instanceof LoiApi && e.ma === 'MAT_MANG' && ckHieuLuc === 0) {
        useHangCho.getState().them({ khoa: id, ham: 'pos_tao_don', thamSo: { p_don: don }, maDon, tongTra: phaiTra, luc: new Date().toISOString() });
        choGui = true;
      } else { baoLoi(e); return; }
    } finally { setChay(false); }
    for (const d of dong) useDanhMuc.getState().doiTon(d.b, -d.sl);
    const soSp = gio.soSp;
    useGio.getState().lamTrong(); rung('tot');
    router.replace({ pathname: '/hoan-tat', params: { ma: maDon, id, tong: String(phaiTra), thoi: String(thoi), sp: String(soSp), cho: choGui ? '1' : '0', tk: String(gio.kq.tietKiem + ckHieuLuc) } });
  };

  const trong = gio.soSp === 0;
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: mau.nenTam }}>
      <TieuDeMan tieuDe="Giỏ hàng" phu={`${gio.soSp} sản phẩm`} quayLai={() => router.back()}
        phai={!trong ? <NutTron testID="nut-xoa-gio" bieu="xoa" nhan="Xóa cả giỏ" sac={mau.loi} nen={mau.loiNhat} onPress={() => { huyYeuCau(); useGio.getState().lamTrong(); }} /> : undefined} />
      {trong ? <ManTrong bieu="tui" tieuDe="Giỏ hàng trống" moTa="Quét mã, nói hoặc chạm sản phẩm ở màn Bán hàng để thêm."><Nut chu="Về màn Bán hàng" kieu="phu" onPress={() => router.back()} style={{ marginTop: 8 }} /></ManTrong> : (
        <>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: do_.le, paddingBottom: 24, gap: do_.khe, width: '100%', maxWidth: 720, alignSelf: 'center' }}>
            <The style={{ paddingVertical: 6 }}>
              {dongGio.map((g, i) => {
                const tra = g.dv.reduce((s, d) => s + d.tra, 0); const ny = g.dv.reduce((s, d) => s + d.gia, 0);
                const nhan = [...new Set(g.dv.map(nhanVai).filter(Boolean))];
                return (
                  <View key={g.sp.b}>
                    {i > 0 ? <Ke style={{ marginVertical: 0 }} /> : null}
                    <View testID={`dong-${g.sp.m}`} style={{ flexDirection: 'row', gap: 12, paddingVertical: 12, alignItems: 'center' }}>
                      <AnhSP uri={g.sp.h} co={56} bo={12} />
                      <View style={{ flex: 1, gap: 2 }}>
                        <Text numberOfLines={2} style={[chu.ten, { fontSize: 15, lineHeight: 20 }]}>{g.sp.t}</Text>
                        <Text numberOfLines={1} style={chu.chuThich}>{g.sp.m}</Text>
                        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4, marginTop: 2 }}>
                          {nhan.map((n) => <HuyHieu key={n} chu={n} loai={n.startsWith('Tặng') ? 'hong' : n.startsWith('Giảm') ? 'nhan' : 'xam'} />)}
                          {g.sp.k < g.dv.length ? <HuyHieu chu="Tồn không đủ" loai="canh" bieu="canhbao" /> : null}
                        </View>
                      </View>
                      <View style={{ alignItems: 'flex-end', gap: 6 }}>
                        <Text numberOfLines={1} style={[chu.ten, chu.so]}>{tien(tra)}</Text>
                        {tra !== ny ? <Text numberOfLines={1} style={[chu.chuThich, chu.so, { textDecorationLine: 'line-through' }]}>{tien(ny)}</Text> : null}
                        <SoLuong testID={`sl-${g.sp.m}`} nho sl={g.dv.length} onDoi={(sl) => useGio.getState().datSl(g.sp.b, sl)} />
                      </View>
                    </View>
                  </View>
                );
              })}
            </The>

            {gio.kq.tietKiem > 0 ? (
              <View style={[{ borderRadius: 24 }, Platform.OS === 'web' ? ({ boxShadow: '0 0 12px rgba(214,0,108,0.22)' } as any) : null]}>
                <DaiNhan mauDai={DAI_HONG} style={{ borderRadius: 24, padding: 14, gap: 12 }}>
                  <Pressable testID="the-km" onPress={() => setMoCach(!moCach)} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' }}><Bieu ten="qua" co={20} sac="#FFF" day={2} /></View>
                    <View style={{ flex: 1 }}>
                      <Text testID="ten-km" numberOfLines={2} style={{ color: '#FFF', fontSize: 15, lineHeight: 20, fontWeight: '700', fontFamily: chu.ten.fontFamily }}>{gio.kq.ten}</Text>
                      <Text style={{ color: 'rgba(255,255,255,0.85)', fontSize: 12, lineHeight: 16, fontFamily: chu.ten.fontFamily }}>{moCach ? 'Chạm để thu gọn' : 'App đã chọn cách khách trả ít nhất · chạm xem cách tính'}</Text>
                    </View>
                    <Text style={{ color: '#FFF', fontSize: 17, fontWeight: '800', fontFamily: chu.ten.fontFamily, ...chu.so }}>−{tien(gio.kq.tietKiem)}</Text>
                  </Pressable>
                  {gio.kq.traA != null && gio.kq.traB != null ? (
                    <View style={{ flexDirection: 'row', gap: 6 }}>
                      {[{ ten: 'Giảm 20% tổng đơn', so: gio.kq.traA + ngoaiCT, chon: gio.kq.phuongAn === 'A' }, { ten: 'Mua 2 tặng 1', so: gio.kq.traB + ngoaiCT, chon: gio.kq.phuongAn === 'B' }].map((x) => (
                        <View key={x.ten} style={{ flex: 1, borderRadius: 14, paddingVertical: 8, paddingHorizontal: 10, backgroundColor: x.chon ? '#FFFFFF' : 'rgba(255,255,255,0.16)' }}>
                          <Text numberOfLines={1} style={{ fontSize: 11, lineHeight: 15, fontWeight: '600', color: x.chon ? mau.hong : 'rgba(255,255,255,0.85)', fontFamily: chu.ten.fontFamily }}>{x.ten}{x.chon ? ' · được chọn' : ''}</Text>
                          <Text numberOfLines={1} style={{ fontSize: 14, lineHeight: 19, fontWeight: '800', color: x.chon ? mau.hong : 'rgba(255,255,255,0.8)', textDecorationLine: x.chon ? 'none' : 'line-through', fontFamily: chu.ten.fontFamily, ...chu.so }}>{tien(x.so)}</Text>
                        </View>
                      ))}
                    </View>
                  ) : null}
                  {moCach ? (
                    <View style={{ gap: 4 }}>
                      {gio.donVi.filter((d) => d.vai === 'TANG').map((d) => (
                        <Text key={d.khoa} style={{ color: '#FFF', fontSize: 13, lineHeight: 18, fontFamily: chu.ten.fontFamily }}>Quà {d.sp.m}: mức tặng {tien(d.mucTang)} (trung bình 2 sản phẩm mua){(d.bu || 0) > 0 ? `, khách bù ${tien(d.bu)}` : ''}.</Text>
                      ))}
                      {gio.donVi.some((d) => d.vai === 'SALE' || d.vai === 'NGOAI') ? <Text style={{ color: 'rgba(255,255,255,0.85)', fontSize: 13, lineHeight: 18, fontFamily: chu.ten.fontFamily }}>Hàng đang giảm giá và phụ kiện tính nguyên giá, không cộng chương trình.</Text> : null}
                    </View>
                  ) : null}
                </DaiNhan>
              </View>
            ) : null}
            {gio.kq.goiY ? (
              <Kinh style={{ borderRadius: 20, paddingVertical: 12, paddingHorizontal: 14, flexDirection: 'row', gap: 10, alignItems: 'center' }}>
                <Bieu ten="phantram" co={18} sac={mau.nhan} day={2.2} /><Text testID="goi-y" style={[chu.phu, { color: mau.nhan, flex: 1, fontWeight: '600' }]}>{gio.kq.goiY}</Text>
              </Kinh>
            ) : null}

            <The style={{ gap: 12 }}>
              <Text style={chu.ten}>Khách hàng</Text>
              <ONhap testID="o-sdt" bieu="dienthoai" placeholder="Số điện thoại" keyboardType="phone-pad" value={khach.sdt} onChangeText={(t) => useGio.getState().datKhach({ sdt: t })} onEndEditing={traSdt} onBlur={traSdt} maxLength={13} />
              <ONhap testID="o-ten-khach" bieu="nguoi" placeholder="Tên khách (không bắt buộc)" value={khach.ten} onChangeText={(t) => useGio.getState().datKhach({ ten: t })} />
              {khachCu ? <HuyHieu chu={`Khách cũ · ${khachCu.so_don} đơn · ${tien(khachCu.tong_mua)}`} loai="vang" bieu="tich" /> : null}
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <View style={{ flex: 1 }}>
                  <Text style={chu.noiDung}>Khách thân thiết</Text>
                  <Text style={chu.chuThich}>Mua 1 sản phẩm giảm {Math.round(cauHinh.chuong_trinh.giam_1_than_thiet * 100)}%</Text>
                </View>
                <Switch testID="cong-tac-than-thiet" value={khach.thanThiet} onValueChange={(v) => useGio.getState().datKhach({ thanThiet: v })} trackColor={{ true: mau.nhan, false: '#D1D1D6' }} thumbColor="#FFF" />
              </View>
            </The>

            <The testID="the-ck" style={{ gap: 10 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: mau.vangNhat, alignItems: 'center', justifyContent: 'center' }}><Bieu ten="khien" co={20} sac="#8A6A22" /></View>
                <View style={{ flex: 1 }}><Text style={chu.ten}>Chiết khấu đặc biệt</Text><Text style={chu.chuThich}>Cần phòng Camera duyệt trên hệ thống</Text></View>
                {!ck && !moCk ? <Nut testID="nut-mo-ck" chu="Xin duyệt" kieu="phu" nho onPress={() => setMoCk(true)} /> : null}
              </View>
              {moCk && !ck ? (
                <View style={{ gap: 10 }}>
                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    <Chip chu="Theo %" chon={ckLoai === 'PT'} onPress={() => { setCkLoai('PT'); setCkMuc(''); }} />
                    <Chip chu="Số tiền" chon={ckLoai === 'TIEN'} onPress={() => { setCkLoai('TIEN'); setCkMuc(''); }} />
                  </View>
                  <ONhap testID="o-ck-muc" bieu={ckLoai === 'PT' ? 'phantram' : 'tien'} placeholder={ckLoai === 'PT' ? 'Ví dụ 10' : 'Ví dụ 100.000'} keyboardType="numeric"
                    value={ckLoai === 'TIEN' && ckMuc ? so(docTien(ckMuc)) : ckMuc} onChangeText={setCkMuc} />
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                    {cauHinh.chiet_khau.ly_do.map((l) => <Chip key={l} testID={`ly-do-${l}`} chu={l} chon={ckLyDo === l} onPress={() => setCkLyDo(l)} />)}
                  </View>
                  <ONhap placeholder="Ghi chú thêm cho người duyệt" value={ckGhiChu} onChangeText={setCkGhiChu} />
                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    <Nut chu="Thôi" kieu="mo" nho onPress={() => setMoCk(false)} style={{ flex: 1 }} />
                    <Nut testID="nut-gui-ck" chu="Gửi phòng Camera" nho onPress={guiYeuCau} dangChay={guiCk} style={{ flex: 2 }} />
                  </View>
                </View>
              ) : null}
              {ck?.trangThai === 'CHO' ? (
                <View testID="ck-cho" style={{ backgroundColor: mau.vangNhat, borderRadius: 18, padding: 12, gap: 8 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    <ActivityIndicator color={mau.vangDam} />
                    <Text style={[chu.phu, { color: mau.chu, flex: 1 }]}>Đang chờ duyệt giảm {tien(ck.soTien)} · {Math.floor(giay / 60)}:{String(giay % 60).padStart(2, '0')}</Text>
                  </View>
                  {giay >= 90 ? <Text style={chu.chuThich}>Đã quá 90 giây. Anh chị có thể gọi phòng Camera để nhắc; việc duyệt vẫn thực hiện trên app.</Text> : null}
                  <Nut chu="Hủy yêu cầu" kieu="mo" nho onPress={huyYeuCau} />
                </View>
              ) : null}
              {ck?.trangThai === 'DUYET' ? (
                <View testID="ck-duyet" style={{ backgroundColor: mau.totNhat, borderRadius: 14, padding: 12, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <Bieu ten="tich" co={22} sac={mau.tot} day={2.4} />
                  <View style={{ flex: 1 }}>
                    <Text style={[chu.ten, { fontSize: 15 }]}>Đã duyệt giảm {tien(ck.soTienDuyet)}</Text>
                    <Text style={chu.chuThich}>{ck.tenDuyet ? `${ck.tenDuyet} duyệt · ` : ''}còn {Math.floor(conLai / 60)}:{String(conLai % 60).padStart(2, '0')} để thanh toán</Text>
                  </View>
                  <NutTron bieu="dong" nhan="Bỏ chiết khấu" co={36} onPress={huyYeuCau} />
                </View>
              ) : null}
              {ck && (ck.trangThai === 'TU_CHOI' || ck.trangThai === 'HET_HAN') ? (
                <View testID="ck-tu-choi" style={{ backgroundColor: mau.loiNhat, borderRadius: 14, padding: 12, gap: 8 }}>
                  <Text style={[chu.phu, { color: mau.loi, fontWeight: '600' }]}>{ck.trangThai === 'TU_CHOI' ? `Bị từ chối: ${ck.lyDoTuChoi || 'không ghi lý do'}` : 'Phê duyệt đã quá hạn'}</Text>
                  <Nut chu="Gửi lại yêu cầu" kieu="phu" nho onPress={() => { useGio.getState().datCk(null); setMoCk(true); }} />
                </View>
              ) : null}
            </The>

            <The style={{ gap: 12 }}>
              <Text style={chu.ten}>Thanh toán</Text>
              {!chia ? (
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                  {cauHinh.thanh_toan.map((k) => <Chip key={k} testID={`ht-${k}`} chu={tenHinhThuc(k)} chon={hinhThuc === k} onPress={() => setHinhThuc(k)} />)}
                </View>
              ) : (
                <View style={{ gap: 8 }}>
                  {cauHinh.thanh_toan.map((k) => (
                    <ONhap key={k} testID={`phan-${k}`} nhan={tenHinhThuc(k)} keyboardType="numeric" placeholder="0" value={phan[k] ? so(docTien(phan[k])) : ''} onChangeText={(t) => setPhan({ ...phan, [k]: t })} />
                  ))}
                  <Text style={[chu.chuThich, { color: tongPhan === phaiTra ? mau.tot : mau.loi }]}>Đã nhập {tien(tongPhan)} / {tien(phaiTra)}</Text>
                </View>
              )}
              {!chia && hinhThuc === 'TIEN_MAT' ? (
                <View style={{ gap: 8 }}>
                  <ONhap testID="o-khach-dua" nhan="Khách đưa" bieu="tien" keyboardType="numeric" placeholder={so(phaiTra)} value={khachDua ? so(docTien(khachDua)) : ''} onChangeText={setKhachDua} />
                  {docTien(khachDua) > phaiTra ? <Dong trai="Tiền thừa trả khách" phai={tien(thoi)} dam sac={mau.tot} /> : null}
                </View>
              ) : null}
              {!chia && hinhThuc === 'CHUYEN_KHOAN' ? <Text style={chu.chuThich}>Xác nhận tiền đã về tài khoản rồi mới bấm hoàn tất. Mã QR tự xác nhận sẽ có ở bản sau.</Text> : null}
              <Pressable onPress={() => setChia(!chia)} hitSlop={8}><Text style={[chu.chuThich, { color: mau.nhan, fontWeight: '600' }]}>{chia ? 'Chỉ dùng một hình thức' : 'Khách trả bằng nhiều hình thức'}</Text></Pressable>
              <ONhap testID="o-nhan-vien" bieu="nguoi" placeholder="Nhân viên bán (không bắt buộc)" value={nhanVien} onChangeText={setNhanVien} />
            </The>
          </ScrollView>

          <View style={{ paddingHorizontal: 12, paddingBottom: Math.max(le.bottom, 12), paddingTop: 6 }}>
            <Kinh style={{ width: '100%', maxWidth: 720, alignSelf: 'center', borderRadius: 30, paddingHorizontal: 18, paddingTop: 12, paddingBottom: 12 }}>
              {gio.kq.tietKiem > 0 || ckHieuLuc > 0 ? (
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 14, rowGap: 2, marginBottom: 4 }}>
                  <Text style={[chu.chuThich, chu.so]}>Niêm yết {tien(gio.kq.tongNiemYet)}</Text>
                  {gio.kq.tietKiem > 0 ? <Text style={[chu.chuThich, chu.so, { color: mau.hong, fontWeight: '600' }]}>Khuyến mãi −{tien(gio.kq.tietKiem)}</Text> : null}
                  {ckHieuLuc > 0 ? <Text style={[chu.chuThich, chu.so, { color: mau.vangDam, fontWeight: '600' }]}>Chiết khấu −{tien(ckHieuLuc)}</Text> : null}
                </View>
              ) : null}
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={chu.chuThich}>Khách trả</Text>
                  <Text testID="phai-tra" numberOfLines={1} style={[chu.tongTien, { fontSize: 26, lineHeight: 31 }]}>{tien(phaiTra)}</Text>
                </View>
                <Nut testID="nut-hoan-tat" chu="Hoàn tất" bieu="tich" onPress={hoanTat} dangChay={chay} tat={ck?.trangThai === 'CHO'} />
              </View>
            </Kinh>
          </View>
        </>
      )}
    </KeyboardAvoidingView>
  );
}
