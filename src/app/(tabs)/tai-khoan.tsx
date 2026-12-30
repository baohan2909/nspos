// Tài khoản: người dùng, cửa hàng, báo cáo bán (có trung bình/ngày), duyệt chiết khấu, đơn chờ gửi
import React, { useCallback, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, View } from 'react-native';
import { Text } from '@/ui/Chu';
import { useFocusEffect, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PHIEN_BAN } from '@/lib/cau-hinh';
import { baoLoi, goiPos, useDanhMuc, useHangCho, usePhien } from '@/lib/kho';
import { congNgay, ngayGio, ngayISO, ngayThang, so, tenHinhThuc, tien } from '@/lib/dinh-dang';
import { Bieu } from '@/ui/Bieu';
import { ChonCuaHang } from '@/ui/ChonCuaHang';
import { AnhSP, Chip, Dong, HuyHieu, Ke, Nut, The, TieuDeMan, useKhung } from '@/ui/co-ban';
import { chu, do_, mau } from '@/ui/mau';
import { NenHao } from '@/ui/NenHao';
import { TheCa } from '@/ui/TheCa';
import { AnhNguoi } from '@/ui/VaoBan';
import { DoiPin } from '@/ui/DoiPin';

const KY = [{ k: 'HOM_NAY', t: 'Hôm nay', n: 0 }, { k: 'BAY', t: '7 ngày', n: 6 }, { k: 'BA_MUOI', t: '30 ngày', n: 29 }];
function O({ nhan, lon, nho, ca, testID }: { nhan: string; lon: string; nho: string; ca?: boolean; testID?: string }) {
  return (
    <View testID={testID} style={{ flexGrow: 1, flexBasis: ca ? '100%' : '40%', backgroundColor: mau.nen, borderRadius: 14, padding: 12 }}>
      <Text style={chu.chuThich}>{nhan}</Text>
      <Text style={[ca ? chu.tongTien : chu.tieuDe, chu.so, { marginTop: 2 }]}>{lon}</Text>
      <Text style={[chu.chuThich, chu.so, { color: mau.nhan, fontWeight: '600', marginTop: 2 }]}>{nho}</Text>
    </View>
  );
}

export default function TaiKhoan() {
  const router = useRouter(); const le = useSafeAreaInsets(); const { leNgoai } = useKhung();
  const nguoi = usePhien((s) => s.nguoi); const nguoiBan = usePhien((s) => s.nguoiBan); const maCh = usePhien((s) => s.maCh); const cuaHang = usePhien((s) => s.cuaHang);
  const tenCh = cuaHang.find((c) => c.ma_ch === maCh)?.ten || 'Chưa chọn';
  const taiLuc = useDanhMuc((s) => s.taiLuc); const soSp = useDanhMuc((s) => s.sp.length); const viec = useHangCho((s) => s.viec);
  const [ky, setKy] = useState('HOM_NAY'); const [bc, setBc] = useState<any>(null); const [tai, setTai] = useState(false); const [moCh, setMoCh] = useState(false); const [soCho, setSoCho] = useState(0);

  const nap = useCallback(async () => {
    if (!maCh) return; setTai(true);
    try {
      const n = KY.find((x) => x.k === ky)?.n || 0;
      setBc(await goiPos('pos_bao_cao', { p_ma_ch: maCh, p_tu: ngayISO(congNgay(-n)), p_den: ngayISO() }));
      if (nguoi?.duyet_ck) { const r = await goiPos<any>('pos_ck_ds'); setSoCho((r?.cho || []).length); }
    } catch (e) { baoLoi(e); } finally { setTai(false); }
  }, [maCh, ky, nguoi?.duyet_ck]);
  useFocusEffect(useCallback(() => { nap(); }, [nap]));

  return (
    <View style={{ flex: 1, backgroundColor: mau.nen }}>
    <NenHao kieu="nhan" />
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: leNgoai, paddingBottom: le.bottom + 120 }}
      refreshControl={<RefreshControl refreshing={tai} onRefresh={nap} tintColor={mau.nhan} />}>
      <TieuDeMan tieuDe="Tài khoản" phu={`NS POS ${PHIEN_BAN}`} />
      <View style={{ paddingHorizontal: do_.le, gap: do_.khe, width: '100%', maxWidth: 760, alignSelf: 'center' }}>
        <The style={{ gap: 12 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            <AnhNguoi ten={nguoiBan?.ten || nguoi?.ten || '?'} co={52} />
            <View style={{ flex: 1, gap: 2 }}>
              <Text testID="ten-nguoi" numberOfLines={1} style={chu.ten}>{nguoiBan?.ten || nguoi?.ten || ''}</Text>
              <Text numberOfLines={1} style={chu.chuThich}>{nguoiBan?.ma || nguoi?.ma}{nguoi?.quan_tri ? ' · Quản trị' : nguoi?.loai === 'NV' ? ' · Tài khoản cá nhân' : ''}</Text>
              {nguoi?.duyet_ck ? <View style={{ marginTop: 4 }}><HuyHieu chu="Được duyệt chiết khấu" loai="vang" bieu="khien" /></View> : null}
            </View>
            {nguoi?.loai === 'TK' && nguoi.vai_tro === 'CH' ? <Nut testID="nut-doi-nguoi" chu="Đổi người" kieu="phu" nho onPress={() => usePhien.getState().raBan()} /> : null}
          </View>
          <Ke style={{ marginVertical: 0 }} />
          <Pressable disabled={cuaHang.length <= 1} onPress={() => setMoCh(true)} style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            <View style={{ width: 52, alignItems: 'center' }}><Bieu ten="cuahang" co={24} sac={mau.nhan} /></View>
            <View style={{ flex: 1 }}>
              <Text numberOfLines={1} style={chu.ten}>{tenCh}</Text>
              <Text numberOfLines={1} style={chu.chuThich}>{maCh || ''} · {so(soSp)} mã hàng{taiLuc ? ` · tải ${ngayGio(taiLuc)}` : ''}</Text>
            </View>
            {cuaHang.length > 1 ? <Bieu ten="phai" co={18} sac={mau.mo} /> : null}
          </Pressable>
        </The>

        {maCh ? <TheCa /> : null}

        {nguoi?.duyet_ck ? (
          <The testID="the-duyet" onPress={() => router.push('/duyet')} style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: mau.vangNhat, alignItems: 'center', justifyContent: 'center' }}><Bieu ten="khien" co={22} sac="#8A6A22" /></View>
            <View style={{ flex: 1 }}><Text style={chu.ten}>Duyệt chiết khấu đặc biệt</Text><Text style={chu.chuThich}>Yêu cầu từ các cửa hàng gửi về phòng Camera</Text></View>
            {soCho > 0 ? <HuyHieu chu={`${soCho} đang chờ`} loai="hong" /> : null}
            <Bieu ten="phai" co={18} sac={mau.mo} />
          </The>
        ) : null}

        {nguoi?.quan_tri ? (
          <The testID="the-bao-mat" onPress={() => router.push('/bao-mat')} style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: mau.nhanNhat, alignItems: 'center', justifyContent: 'center' }}><Bieu ten="khoa" co={22} sac={mau.nhan} /></View>
            <View style={{ flex: 1 }}><Text style={chu.ten}>Bảo mật</Text><Text style={chu.chuThich}>Bán kính, máy bán hàng, nhân viên, cảnh báo</Text></View>
            <Bieu ten="phai" co={18} sac={mau.mo} />
          </The>
        ) : null}

        <The testID="the-bao-cao" style={{ gap: 12 }}>
          <Text style={chu.ten}>Kết quả bán hàng</Text>
          <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
            {KY.map((x) => <Chip key={x.k} testID={`bc-${x.k}`} chu={x.t} chon={ky === x.k} onPress={() => setKy(x.k)} />)}
          </View>
          {bc ? (
            <>
              <Text style={chu.chuThich}>{ngayThang(bc.tu)}{bc.tu !== bc.den ? ` đến ${ngayThang(bc.den)}` : ''} · {bc.so_ngay} ngày</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
                <O testID="o-doanh-thu" ca nhan="Doanh thu" lon={tien(bc.doanh_thu)} nho={`Trung bình ${tien(bc.tb_ngay.doanh_thu)} / ngày`} />
                <O nhan="Số đơn" lon={so(bc.so_don)} nho={`TB ${String(bc.tb_ngay.so_don).replace('.', ',')} / ngày`} />
                <O nhan="Sản phẩm bán" lon={so(bc.so_sp)} nho={`TB ${String(bc.tb_ngay.so_sp).replace('.', ',')} / ngày`} />
              </View>
              {bc.hinh_thuc.length ? <View><Ke />{bc.hinh_thuc.map((h: any) => <Dong key={h.hinh_thuc} trai={tenHinhThuc(h.hinh_thuc)} phai={tien(h.so_tien)} />)}</View> : null}
              {bc.so_phieu_doi > 0 || bc.ck_dac_biet > 0 ? <View><Ke />{bc.so_phieu_doi > 0 ? <Dong trai="Phiếu đổi hàng" phai={so(bc.so_phieu_doi)} /> : null}{bc.ck_dac_biet > 0 ? <Dong trai="Chiết khấu đặc biệt đã cho" phai={tien(bc.ck_dac_biet)} /> : null}</View> : null}
              {bc.top.length ? (
                <View><Ke /><Text style={[chu.chuThich, { marginBottom: 6 }]}>Bán nhiều nhất</Text>
                  {bc.top.slice(0, 5).map((t: any) => (
                    <View key={t.ma} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 5 }}>
                      <AnhSP uri={t.hinh} co={36} bo={8} /><Text numberOfLines={1} style={[chu.phu, { flex: 1, color: mau.chu }]}>{t.ma}</Text><Text style={[chu.ten, chu.so, { fontSize: 15 }]}>{t.sl}</Text>
                    </View>
                  ))}
                </View>
              ) : null}
              {bc.cho_odoo > 0 ? <Text style={chu.chuThich}>{bc.cho_odoo} đơn chưa đẩy sang Odoo (chờ nối API).</Text> : null}
            </>
          ) : <Text style={chu.chuThich}>{tai ? 'Đang tải…' : 'Kéo xuống để tải báo cáo.'}</Text>}
        </The>

        {viec.length > 0 ? (
          <The style={{ backgroundColor: mau.canhNhat, gap: 8 }}>
            <Text style={chu.ten}>{viec.length} đơn chờ gửi</Text>
            <Text style={chu.chuThich}>Đơn tạo lúc mất mạng được giữ trong máy và tự gửi lại mỗi 30 giây.</Text>
            <Nut chu="Gửi lại ngay" kieu="phu" nho onPress={() => useHangCho.getState().guiHet().catch(baoLoi)} />
          </The>
        ) : null}

        {nguoiBan && !nguoi?.quan_tri ? <DoiPin /> : null}
        <Nut testID="nut-tai-lai" chu="Tải lại danh mục và tồn kho" kieu="phu" bieu="lammoi" onPress={() => useDanhMuc.getState().tai(true).catch(baoLoi)} />
        <Nut testID="nut-dang-xuat" chu="Đăng xuất" kieu="nguy" bieu="ra" onPress={() => { usePhien.getState().dangXuat(); router.replace('/dang-nhap'); }} />
      </View>
      <ChonCuaHang mo={moCh} dong={() => setMoCh(false)} />
    </ScrollView>
    </View>
  );
}
