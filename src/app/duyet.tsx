// Phòng Camera duyệt chiết khấu đặc biệt: thay cho việc gọi điện xin mật khẩu
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { RefreshControl, ScrollView, View } from 'react-native';
import { Text } from '@/ui/Chu';
import { Redirect, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { bao, baoLoi, goiPos, usePhien } from '@/lib/kho';
import { ngayGio, so, tien } from '@/lib/dinh-dang';
import { AnhSP, Chip, Dong, HuyHieu, Ke, ManTrong, Nut, ONhap, The, TieuDeMan, rung } from '@/ui/co-ban';
import { chu, do_, mau } from '@/ui/mau';
import { NenHao } from '@/ui/NenHao';

interface Yc {
  id: string; ma_ch: string; ten_ch: string; nguoi_gui: string; nhan_vien: string | null; gio: any; tong_truoc: number; loai: string; muc: number; so_tien: number;
  ly_do: string; ghi_chu: string | null; trang_thai: string; ten_duyet: string | null; nguoi_duyet: string | null; so_tien_duyet: number | null; ly_do_tu_choi: string | null;
  tao_luc: string; gio_may_chu: string; ls_30?: { so_yc: number; da_duyet: number; tong_tien: number };
}
const LY_DO_TU_CHOI = ['Mức giảm quá cao', 'Không đủ căn cứ', 'Đã có khuyến mãi tốt'];
const TEN_TT: Record<string, [string, string]> = { DUYET: ['Đã duyệt', 'tot'], DA_DUNG: ['Đã dùng', 'tot'], TU_CHOI: ['Từ chối', 'loi'], HET_HAN: ['Quá hạn', 'xam'], HUY: ['Đã hủy', 'xam'] };
const docTien = (s: string) => parseInt((s || '').replace(/\D/g, '') || '0', 10);

function gomDong(dong: any[]) {
  const m = new Map<string, { ma: string; ten: string; hinh: string | null; sl: number; ny: number; tra: number }>();
  for (const d of dong || []) {
    const g = m.get(d.barcode);
    if (g) { g.sl++; g.ny += Number(d.gia_niem_yet); g.tra += Number(d.gia_tra); }
    else m.set(d.barcode, { ma: d.ma || d.barcode, ten: d.ten || '', hinh: d.hinh || null, sl: 1, ny: Number(d.gia_niem_yet), tra: Number(d.gia_tra) });
  }
  return [...m.values()];
}

function TheYeuCau({ y, xong }: { y: Yc; xong: () => void }) {
  const [che, setChe] = useState<'' | 'SUA' | 'TU_CHOI'>(''); const [muc, setMuc] = useState(''); const [lyDo, setLyDo] = useState(''); const [chay, setChay] = useState(false);
  const cho = Math.max(0, Math.round((new Date(y.gio_may_chu).getTime() - new Date(y.tao_luc).getTime()) / 1000));
  const dong = gomDong(y.gio?.dong); const ny = Number(y.gio?.tong_niem_yet || 0);
  const xuLy = async (viec: 'DUYET' | 'TU_CHOI', soTien?: number) => {
    if (viec === 'TU_CHOI' && lyDo.trim().length < 2) { bao('Ghi lý do từ chối', 'loi'); return; }
    if (viec === 'DUYET' && soTien != null && (soTien <= 0 || soTien > Number(y.tong_truoc))) { bao('Mức duyệt không hợp lệ', 'loi'); return; }
    setChay(true);
    try { await goiPos('pos_ck_xu_ly', { p_id: y.id, p_viec: viec, p_so_tien: soTien ?? null, p_ly_do: viec === 'TU_CHOI' ? lyDo.trim() : null }); rung('tot'); bao(viec === 'DUYET' ? 'Đã duyệt' : 'Đã từ chối', 'tot'); xong(); }
    catch (e) { baoLoi(e); xong(); } finally { setChay(false); }
  };
  return (
    <The testID={`yc-${y.ma_ch}`} style={{ gap: 10, borderWidth: 1, borderColor: mau.vang }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View style={{ flex: 1 }}>
          <Text numberOfLines={1} style={chu.ten}>{y.ten_ch || y.ma_ch}</Text>
          <Text numberOfLines={1} style={chu.chuThich}>{y.ma_ch}{y.nhan_vien ? ` · ${y.nhan_vien}` : y.nguoi_gui !== y.ma_ch ? ` · ${y.nguoi_gui}` : ''} · chờ {cho >= 60 ? `${Math.floor(cho / 60)} phút ${cho % 60} giây` : `${cho} giây`}</Text>
        </View>
        <HuyHieu chu={y.loai === 'PT' ? `Xin giảm ${String(y.muc).replace('.', ',')}%` : 'Xin giảm số tiền'} loai="vang" />
      </View>
      <View style={{ backgroundColor: mau.nen, borderRadius: 14, padding: 12 }}>
        <Text style={chu.chuThich}>Số tiền xin giảm</Text>
        <Text testID="so-tien-xin" style={[chu.tongTien, { color: '#8A6A22' }]}>{tien(y.so_tien)}</Text>
        <Text style={[chu.phu, { color: mau.chu, marginTop: 4 }]}>Lý do: {y.ly_do}{y.ghi_chu ? ` · ${y.ghi_chu}` : ''}</Text>
      </View>
      <View>
        {dong.map((d) => (
          <View key={d.ma} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 5 }}>
            <AnhSP uri={d.hinh} co={36} bo={8} />
            <Text numberOfLines={1} style={[chu.phu, { flex: 1, color: mau.chu }]}>{d.ma} × {d.sl}</Text>
            <Text style={[chu.phu, chu.so, { color: mau.chu }]}>{tien(d.tra)}</Text>
          </View>
        ))}
        <Ke />
        <Dong trai="Giá niêm yết" phai={tien(ny)} />
        <Dong trai={`Sau khuyến mãi${y.gio?.phuong_an ? ` (${String(y.gio.phuong_an).toLowerCase()})` : ''}`} phai={tien(y.tong_truoc)} />
        <Dong trai="Nếu duyệt, khách trả" phai={tien(Number(y.tong_truoc) - Number(y.so_tien))} dam />
        {ny > 0 ? <Text style={chu.chuThich}>Tổng mức giảm so với niêm yết: {Math.round((1 - (Number(y.tong_truoc) - Number(y.so_tien)) / ny) * 100)}%</Text> : null}
      </View>
      {y.ls_30 ? <Text style={chu.chuThich}>30 ngày qua cửa hàng này: {so(y.ls_30.so_yc)} yêu cầu, duyệt {so(y.ls_30.da_duyet)}, đã dùng {tien(y.ls_30.tong_tien)}.</Text> : null}

      {che === '' ? (
        <View style={{ gap: 8 }}>
          <Nut testID="nut-duyet" chu={`Duyệt giảm ${tien(y.so_tien)}`} bieu="tich" onPress={() => xuLy('DUYET')} dangChay={chay} />
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Nut testID="nut-sua-muc" chu="Duyệt mức khác" kieu="phu" nho onPress={() => setChe('SUA')} style={{ flex: 1 }} />
            <Nut testID="nut-tu-choi" chu="Từ chối" kieu="nguy" nho onPress={() => setChe('TU_CHOI')} style={{ flex: 1 }} />
          </View>
        </View>
      ) : che === 'SUA' ? (
        <View style={{ gap: 8 }}>
          <ONhap testID="o-muc-duyet" nhan="Số tiền được giảm" bieu="tien" keyboardType="numeric" placeholder={so(y.so_tien)} value={muc ? so(docTien(muc)) : ''} onChangeText={setMuc} />
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Nut chu="Quay lại" kieu="mo" nho onPress={() => setChe('')} style={{ flex: 1 }} />
            <Nut testID="nut-duyet-muc" chu="Duyệt mức này" nho onPress={() => xuLy('DUYET', docTien(muc))} dangChay={chay} style={{ flex: 2 }} />
          </View>
        </View>
      ) : (
        <View style={{ gap: 8 }}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{LY_DO_TU_CHOI.map((l) => <Chip key={l} chu={l} chon={lyDo === l} onPress={() => setLyDo(l)} />)}</View>
          <ONhap testID="o-ly-do-tu-choi" placeholder="Lý do từ chối" value={lyDo} onChangeText={setLyDo} />
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Nut chu="Quay lại" kieu="mo" nho onPress={() => setChe('')} style={{ flex: 1 }} />
            <Nut testID="nut-xac-nhan-tu-choi" chu="Từ chối yêu cầu" kieu="nguy" nho onPress={() => xuLy('TU_CHOI')} dangChay={chay} style={{ flex: 2 }} />
          </View>
        </View>
      )}
    </The>
  );
}

export default function Duyet() {
  const router = useRouter(); const le = useSafeAreaInsets();
  const token = usePhien((s) => s.token); const nguoi = usePhien((s) => s.nguoi);
  const [cho, setCho] = useState<Yc[]>([]); const [ganDay, setGanDay] = useState<Yc[]>([]); const [tai, setTai] = useState(true); const [loi, setLoi] = useState('');
  const soCu = useRef(0);

  const nap = useCallback(async (im = false) => {
    try {
      const r = await goiPos<{ cho: Yc[]; gan_day: Yc[] }>('pos_ck_ds');
      if ((r.cho || []).length > soCu.current) rung('vua');
      soCu.current = (r.cho || []).length;
      setCho(r.cho || []); setGanDay(r.gan_day || []); setLoi('');
    } catch (e) { if (!im) baoLoi(e); setLoi(e instanceof Error ? e.message : 'Lỗi'); } finally { setTai(false); }
  }, []);
  useEffect(() => { nap(); const h = setInterval(() => nap(true), 5000); return () => clearInterval(h); }, [nap]);

  if (!token) return <Redirect href="/dang-nhap" />;
  return (
    <View style={{ flex: 1, backgroundColor: mau.nen }}>
      <NenHao kieu="vang" />
      <TieuDeMan tieuDe="Duyệt chiết khấu" phu={`${cho.length} yêu cầu đang chờ · tự cập nhật 5 giây một lần`} quayLai={() => (router.canGoBack() ? router.back() : router.replace('/tai-khoan'))} />
      <ScrollView keyboardShouldPersistTaps="handled" refreshControl={<RefreshControl refreshing={tai} onRefresh={() => nap()} tintColor={mau.nhan} />}
        contentContainerStyle={{ paddingHorizontal: do_.le, paddingBottom: le.bottom + 32, gap: do_.khe, width: '100%', maxWidth: 720, alignSelf: 'center' }}>
        {!nguoi?.duyet_ck ? <ManTrong bieu="khien" tieuDe="Tài khoản không có quyền duyệt" moTa="Quyền duyệt chiết khấu do quản trị cấp cho tài khoản phòng Camera." /> : (
          <>
            {loi ? <HuyHieu chu={loi} loai="loi" bieu="canhbao" /> : null}
            {cho.length === 0 && !tai ? <ManTrong bieu="khien" tieuDe="Không có yêu cầu nào đang chờ" moTa="Màn này tự cập nhật. Có yêu cầu mới máy sẽ rung." /> : null}
            {cho.map((y) => <TheYeuCau key={y.id} y={y} xong={() => nap()} />)}
            {ganDay.length ? (
              <The style={{ gap: 2 }}>
                <Text style={[chu.ten, { marginBottom: 6 }]}>Đã xử lý gần đây</Text>
                {ganDay.map((y) => {
                  const [ten, loai] = TEN_TT[y.trang_thai] || [y.trang_thai, 'xam'];
                  return (
                    <View key={y.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8, borderTopWidth: 1, borderTopColor: mau.ke }}>
                      <View style={{ flex: 1 }}>
                        <Text numberOfLines={1} style={[chu.noiDung, { fontSize: 15 }]}>{y.ten_ch || y.ma_ch} · {tien(y.so_tien_duyet ?? y.so_tien)}</Text>
                        <Text numberOfLines={1} style={chu.chuThich}>{ngayGio(y.tao_luc)} · {y.ly_do}{y.ten_duyet ? ` · ${y.ten_duyet}` : ''}{y.ly_do_tu_choi ? ` · ${y.ly_do_tu_choi}` : ''}</Text>
                      </View>
                      <HuyHieu chu={ten} loai={loai} />
                    </View>
                  );
                })}
              </The>
            ) : null}
          </>
        )}
      </ScrollView>
    </View>
  );
}
