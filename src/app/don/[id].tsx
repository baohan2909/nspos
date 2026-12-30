// Chi tiết một đơn hoặc một phiếu đổi; từ đây đổi hàng hoặc hủy
import React, { useCallback, useState } from 'react';
import { ActivityIndicator, Platform, ScrollView, Share, View } from 'react-native';
import { Text } from '@/ui/Chu';
import { Redirect, useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { bao, baoLoi, goiPos, usePhien } from '@/lib/kho';
import { khoangCach, ngayGio, tenHinhThuc, tien } from '@/lib/dinh-dang';
import { AnhSP, Dong, HuyHieu, Ke, ManTrong, Nut, ONhap, The, TieuDeMan } from '@/ui/co-ban';
import { chu, do_, mau } from '@/ui/mau';
import { nhanVai } from '../gio-hang';
import { NenHao } from '@/ui/NenHao';

export interface DongDon { id: number; loai: string; barcode: string; ma: string; ten: string; hinh: string | null; gia_niem_yet: number; gia_tra: number; vai: string | null; nhom: number | null; da_doi: boolean }
export interface ChiTietDon {
  don: any; dong: DongDon[]; thanh_toan: { hinh_thuc: string; so_tien: number }[]; goc: string; chuong_trinh_goc: any; than_thiet_goc: boolean; ngay_goc: string;
  hien_tai: DongDon[]; da_tra: number; phieu_doi: { id: string; ma_don: string; tao_luc: string; tong_tra: number; khong_hoan: number; trang_thai: string }[];
}
const nhanDong = (d: DongDon) => {
  if (d.loai === 'TRA') return 'Khách trả lại';
  const n = Number(d.gia_niem_yet); const t = Number(d.gia_tra);
  if (d.vai === 'GIAM' && n > 0) return `Giảm ${Math.round((1 - t / n) * 100)}%`;
  return nhanVai({ vai: d.vai || '', bu: d.vai === 'TANG' ? t : 0 });
};

export default function DonCt() {
  const p = useLocalSearchParams<{ id: string }>(); const router = useRouter(); const le = useSafeAreaInsets();
  const token = usePhien((s) => s.token); const nguoi = usePhien((s) => s.nguoi);
  const [ct, setCt] = useState<ChiTietDon | null>(null); const [tai, setTai] = useState(true);
  const [moHuy, setMoHuy] = useState(false); const [lyDo, setLyDo] = useState(''); const [chay, setChay] = useState(false); const [odoo, setOdoo] = useState<{ pos_order: any; pos_session: any; thieu: string[] } | null>(null);

  const nap = useCallback(() => {
    setTai(true);
    goiPos<ChiTietDon>('pos_don_ct', { p_id: p.id }).then(setCt).catch((e) => { baoLoi(e); setCt(null); }).finally(() => setTai(false));
  }, [p.id]);
  useFocusEffect(useCallback(() => { nap(); }, [nap]));

  if (!token) return <Redirect href="/dang-nhap" />;
  const d = ct?.don;
  const huy = async () => {
    if (lyDo.trim().length < 3) { bao('Ghi lý do hủy', 'loi'); return; }
    setChay(true);
    try { await goiPos('pos_don_huy', { p_id: p.id, p_ly_do: lyDo.trim() }); bao('Đã hủy', 'tot'); setMoHuy(false); setLyDo(''); nap(); }
    catch (e) { baoLoi(e); } finally { setChay(false); }
  };
  const xemOdoo = async () => { if (odoo) { setOdoo(null); return; } try { setOdoo(await goiPos('pos_odoo_xem', { p_id: p.id })); } catch (e) { baoLoi(e); } };
  const chepOdoo = async () => {
    const t = JSON.stringify({ pos_session: odoo?.pos_session, pos_order: odoo?.pos_order }, null, 2);
    try { if (Platform.OS === 'web') { await navigator.clipboard.writeText(t); bao('Đã chép, dán gửi phòng IT', 'tot'); } else await Share.share({ message: t }); } catch { /* đóng bảng chia sẻ */ }
  };
  const tuOdoo = d?.nguon === 'ODOO'; const hd = d?.hoa_don;
  const laDoi = d?.loai === 'DOI'; const hoanTat = d?.trang_thai === 'HOAN_TAT';
  const duocHuy = hoanTat && !tuOdoo && (nguoi?.vai_tro === 'ADMIN' || new Date(d?.tao_luc).toDateString() === new Date().toDateString());
  return (
    <View style={{ flex: 1, backgroundColor: mau.nen }}>
      <NenHao kieu="nhan" />
      <TieuDeMan tieuDe={d ? (laDoi ? 'Phiếu đổi hàng' : tuOdoo ? 'Đơn Odoo' : 'Đơn bán') : 'Đơn hàng'} phu={d ? d.ma_don : undefined} quayLai={() => (router.canGoBack() ? router.back() : router.replace('/don-hang'))} />
      {!d ? (tai ? <ActivityIndicator color={mau.nhan} style={{ marginTop: 60 }} /> : <ManTrong bieu="hoadon" tieuDe="Không tìm thấy đơn" />) : (
        <ScrollView contentContainerStyle={{ paddingHorizontal: do_.le, paddingBottom: le.bottom + 32, gap: do_.khe, width: '100%', maxWidth: 720, alignSelf: 'center' }}>
          <The style={{ gap: 6 }}>
            <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
              <HuyHieu chu={hoanTat ? 'Hoàn tất' : 'Đã hủy'} loai={hoanTat ? 'tot' : 'loi'} bieu={hoanTat ? 'tich' : 'dong'} />
              {tuOdoo ? <HuyHieu chu="Bán trên máy tính Odoo" loai="nhan" /> : d.odoo_trang_thai === 'XONG' ? <HuyHieu chu={`Odoo ${d.odoo_ma || ''}`} loai="nhan" /> : <HuyHieu chu="Chưa đẩy sang Odoo" loai="xam" bieu="dongho" />}
              {d.than_thiet ? <HuyHieu chu="Khách thân thiết" loai="vang" /> : null}
            </View>
            {d.ngoai_tuyen ? <HuyHieu chu="Lập lúc mất mạng" loai="canh" bieu="mang" /> : null}
            <View {...({ dataSet: { chon: '1' } } as any)}>{d.ma_bien_lai && d.ma_bien_lai !== d.ma_don ? <Dong ma trai="Biên lai" phai={d.ma_bien_lai} /> : null}</View>
            <Dong trai="Thời gian" phai={ngayGio(d.tao_luc)} />
            <Dong trai="Cửa hàng" phai={d.ten_ch || d.ma_ch} />
            {!tuOdoo ? <Dong trai="Người bán" phai={d.nhan_vien || d.nguoi_tao} /> : null}
            {d.cach_m != null && nguoi?.quan_tri ? <Dong trai="Vị trí lúc bán" phai={`cách cửa hàng ${khoangCach(Number(d.cach_m))}`} /> : null}
            {d.khach_sdt ? <Dong trai="Khách hàng" phai={`${d.khach_ten ? d.khach_ten + ' · ' : ''}${d.khach_sdt}`} /> : null}
            {!hoanTat ? <Text style={[chu.phu, { color: mau.loi }]}>Hủy bởi {d.huy_nguoi}: {d.huy_ly_do}</Text> : null}
          </The>

          <The testID="the-dong-don" style={{ paddingVertical: 6 }}>
            {ct!.dong.map((x, i) => (
              <View key={x.id}>
                {i > 0 ? <Ke style={{ marginVertical: 0 }} /> : null}
                <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center', paddingVertical: 10, opacity: x.loai === 'TRA' ? 0.7 : 1 }}>
                  <AnhSP uri={x.hinh} co={48} bo={10} />
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text numberOfLines={1} style={[chu.ten, { fontSize: 15 }]}>{x.ma}</Text>
                    <Text numberOfLines={1} style={chu.chuThich}>{x.ten}</Text>
                    <View style={{ flexDirection: 'row', gap: 4, flexWrap: 'wrap' }}>
                      {nhanDong(x) ? <HuyHieu chu={nhanDong(x)} loai={x.loai === 'TRA' ? 'canh' : x.vai === 'TANG' ? 'hong' : x.vai === 'GIAM' ? 'nhan' : 'xam'} /> : null}
                      {x.da_doi ? <HuyHieu chu="Đã đổi" loai="canh" bieu="doi" /> : null}
                    </View>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={[chu.ten, chu.so, { fontSize: 15 }]}>{x.loai === 'TRA' ? '− ' : ''}{tien(x.gia_tra)}</Text>
                    {Number(x.gia_tra) !== Number(x.gia_niem_yet) ? <Text style={[chu.chuThich, chu.so, { textDecorationLine: 'line-through' }]}>{tien(x.gia_niem_yet)}</Text> : null}
                  </View>
                </View>
              </View>
            ))}
          </The>

          <The>
            {!laDoi ? (
              <>
                <Dong trai="Giá niêm yết" phai={tien(d.tong_niem_yet)} />
                {Number(d.tong_niem_yet) - Number(d.tong_hang) > 0 ? <Dong trai={d.giai_thich?.ten || 'Khuyến mãi'} phai={`− ${tien(Number(d.tong_niem_yet) - Number(d.tong_hang))}`} sac={mau.hong} /> : null}
                {Number(d.ck_dac_biet) > 0 ? <Dong trai="Chiết khấu đặc biệt" phai={`− ${tien(d.ck_dac_biet)}`} sac="#8A6A22" /> : null}
                <Ke />
                <Dong trai="Khách đã trả" phai={tien(d.tong_tra)} dam />
              </>
            ) : (
              <>
                <Dong trai="Thu thêm của khách" phai={tien(d.tong_tra)} dam />
                {Number(d.khong_hoan) > 0 ? <Dong trai="Chênh lệch không hoàn" phai={tien(d.khong_hoan)} sac={mau.canh} /> : null}
              </>
            )}
            {ct!.thanh_toan.length ? <View><Ke />{ct!.thanh_toan.map((t, i) => <Dong key={i} trai={tenHinhThuc(t.hinh_thuc)} phai={tien(t.so_tien)} />)}
              {Number(d.tien_thoi) > 0 ? <><Dong trai="Khách đưa" phai={tien(d.khach_dua)} /><Dong trai="Tiền thừa trả khách" phai={tien(d.tien_thoi)} /></> : null}</View> : null}
          </The>

          {hd ? (
            <The testID="the-hoa-don" style={{ gap: 2 }}>
              <Text style={[chu.ten, { marginBottom: 4 }]}>Thông tin xuất hóa đơn</Text>
              {([['Người mua', hd.nguoi_mua], ['Công ty', hd.ten_cty], ['Mã số thuế', hd.mst], ['Email', hd.email], ['Địa chỉ', hd.dia_chi], ['Ghi chú', hd.ghi_chu]] as [string, string][]).filter((x) => x[1]).map((x) => <Dong key={x[0]} trai={x[0]} phai={x[1]} />)}
            </The>
          ) : null}

          {ct!.phieu_doi.length ? (
            <The style={{ gap: 4 }}>
              <Text style={chu.ten}>Lịch sử đổi hàng</Text>
              {ct!.phieu_doi.map((x) => (
                <View key={x.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 6 }}>
                  <View style={{ flex: 1 }}>
                    <Text numberOfLines={1} style={[chu.noiDung, { fontSize: 15 }]}>{x.ma_don}</Text>
                    <Text style={chu.chuThich}>{ngayGio(x.tao_luc)} · thu thêm {tien(x.tong_tra)}{x.trang_thai === 'HUY' ? ' · đã hủy' : ''}</Text>
                  </View>
                  {x.id !== d.id ? <Nut chu="Xem" kieu="mo" nho onPress={() => router.push(`/don/${x.id}`)} /> : <HuyHieu chu="Đang xem" loai="xam" />}
                </View>
              ))}
              <Dong trai="Tổng khách đã trả cho cả chuỗi" phai={tien(ct!.da_tra)} dam />
            </The>
          ) : null}

          {nguoi?.quan_tri && !tuOdoo ? (
            <The testID="the-odoo" style={{ gap: 10 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <View style={{ flex: 1 }}><Text style={chu.ten}>Dữ liệu gửi Odoo</Text><Text style={chu.chuThich}>Đúng khuôn pos.order và pos.session</Text></View>
                <Nut testID="nut-odoo" chu={odoo ? 'Thu gọn' : 'Xem'} kieu="phu" nho onPress={xemOdoo} />
              </View>
              {odoo ? (
                <>
                  {odoo.thieu.length ? <View style={{ backgroundColor: mau.vangNhat, borderRadius: 16, padding: 12, gap: 3 }}><Text style={[chu.chuThich, { color: mau.vangDam, fontWeight: '700' }]}>Còn thiếu, cần phòng IT cấp</Text>{odoo.thieu.map((t) => <Text key={t} style={chu.chuThich}>· {t}</Text>)}</View> : null}
                  <ScrollView nestedScrollEnabled style={{ maxHeight: 260, backgroundColor: mau.toi, borderRadius: 16 }} contentContainerStyle={{ padding: 12 }}>
                    <Text testID="odoo-json" selectable style={{ color: '#BFE9E2', fontSize: 11, lineHeight: 16, fontFamily: Platform.select({ ios: 'Menlo', android: 'monospace', default: 'ui-monospace, Menlo, monospace' }) }}>{JSON.stringify(odoo.pos_order, null, 1)}</Text>
                  </ScrollView>
                  <Nut chu="Chép toàn bộ" kieu="phu" nho bieu="chiase" onPress={chepOdoo} />
                </>
              ) : null}
            </The>
          ) : null}

          {laDoi ? <Nut chu="Xem đơn gốc" kieu="phu" bieu="hoadon" onPress={() => router.push(`/don/${ct!.goc}`)} /> : null}
          {hoanTat && ct!.hien_tai.length > 0 ? <Nut testID="nut-doi-hang" chu="Đổi hàng cho đơn này" bieu="doi" onPress={() => router.push(`/doi-hang/${ct!.goc}`)} /> : null}
          {duocHuy && !moHuy ? <Nut testID="nut-mo-huy" chu={laDoi ? 'Hủy phiếu đổi' : 'Hủy đơn'} kieu="nguy" onPress={() => setMoHuy(true)} /> : null}
          {moHuy ? (
            <The style={{ gap: 10 }}>
              <Text style={chu.ten}>Lý do hủy</Text>
              <ONhap testID="o-ly-do-huy" placeholder="Ví dụ: bấm nhầm sản phẩm" value={lyDo} onChangeText={setLyDo} />
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <Nut chu="Thôi" kieu="mo" nho onPress={() => setMoHuy(false)} style={{ flex: 1 }} />
                <Nut testID="nut-xac-nhan-huy" chu="Xác nhận hủy" kieu="nguy" nho onPress={huy} dangChay={chay} style={{ flex: 2 }} />
              </View>
              <Text style={chu.chuThich}>Tài khoản cửa hàng chỉ hủy được đơn trong ngày. Hủy xong tồn hiển thị được cộng lại.</Text>
            </The>
          ) : null}
        </ScrollView>
      )}
    </View>
  );
}
