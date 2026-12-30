// Đổi hàng: chọn hàng khách trả lại, chọn hàng mới, app tính lại cả đơn theo chương trình lúc mua.
// Khách bù phần thiếu; hàng mới rẻ hơn thì không hoàn tiền.
import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native';
import { Text } from '@/ui/Chu';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CAU_HINH_MAC_DINH, DonViVao, tinhKhuyenMai } from '@/lib/khuyen-mai';
import { bao, baoLoi, goiPos, SanPham, bienLaiMoi, taoId, useDanhMuc, usePhien, vuaXong } from '@/lib/kho';
import { boDau, ngayThang, tenHinhThuc, tien } from '@/lib/dinh-dang';
import { Bieu } from '@/ui/Bieu';
import { AnhSP, Chip, Dong, HuyHieu, Ke, ManTrong, Nut, ONhap, The, TieuDeMan, rung } from '@/ui/co-ban';
import { chu, do_, mau } from '@/ui/mau';
import type { ChiTietDon } from '../don/[id]';
import { NenHao } from '@/ui/NenHao';

export default function DoiHang() {
  const p = useLocalSearchParams<{ id: string }>(); const router = useRouter(); const le = useSafeAreaInsets();
  const token = usePhien((s) => s.token); const maCh = usePhien((s) => s.maCh); const cauHinh = usePhien((s) => s.cauHinh);
  const sp = useDanhMuc((s) => s.sp);
  const [ct, setCt] = useState<ChiTietDon | null>(null); const [tai, setTai] = useState(true);
  const [tra, setTra] = useState<Set<number>>(new Set()); const [moi, setMoi] = useState<SanPham[]>([]); const [q, setQ] = useState('');
  const [hinhThuc, setHinhThuc] = useState(cauHinh.thanh_toan[0] || 'TIEN_MAT'); const [chay, setChay] = useState(false);

  useEffect(() => {
    goiPos<ChiTietDon>('pos_don_ct', { p_id: p.id }).then(setCt).catch(baoLoi).finally(() => setTai(false));
    useDanhMuc.getState().tai().catch(() => {});
  }, [p.id]);

  const goiY = useMemo(() => {
    const tu = boDau(q.trim()).split(/\s+/).filter(Boolean); if (!tu.length) return [];
    return sp.filter((s) => tu.every((t) => (s._tim || '').includes(t))).sort((a, b) => (b.k > 0 ? 1 : 0) - (a.k > 0 ? 1 : 0)).slice(0, 8);
  }, [q, sp]);

  const tinh = useMemo(() => {
    if (!ct) return null;
    const ch = { ...CAU_HINH_MAC_DINH, ...(ct.chuong_trinh_goc || {}) };
    const giu = ct.hien_tai.filter((d) => !tra.has(d.id));
    const vao: DonViVao[] = [
      ...giu.map((d) => ({ khoa: `g${d.id}`, gia: Number(d.gia_niem_yet), laSale: d.vai === 'SALE', nganh: d.vai === 'NGOAI' ? (ch.loai_tru_nganh[0] || 'PK') : null })),
      ...moi.map((s, i) => ({ khoa: `m${i}`, gia: s.gs ?? s.g, laSale: s.gs != null, nganh: s.n })),
    ];
    const kq = tinhKhuyenMai(vao, ch, !!ct.than_thiet_goc);
    const ckGoc = Number(ct.don?.ck_dac_biet || 0);
    const daTinh = Number(ct.da_tra) + ckGoc;                 // giá trị khách đã được ghi nhận
    const thu = Math.max(0, kq.tongTra - daTinh); const khongHoan = Math.max(0, daTinh - kq.tongTra);
    const dongMoi = moi.map((s, i) => { const d = kq.donVi[giu.length + i]; return { barcode: s.b, gia_niem_yet: d.gia, gia_tra: d.tra, vai: d.vai, nhom: d.nhom ?? null }; });
    return { kq, thu, khongHoan, daTinh, dongMoi };
  }, [ct, tra, moi]);

  if (!token) return <Redirect href="/dang-nhap" />;
  const doiChon = (id: number) => { const s = new Set(tra); if (s.has(id)) s.delete(id); else s.add(id); setTra(s); rung('nhe'); };
  const xacNhan = async () => {
    if (!ct || !tinh || !maCh) return;
    if (tra.size === 0) { bao('Chọn sản phẩm khách trả lại', 'loi'); return; }
    if (moi.length === 0) { bao('Chọn sản phẩm mới cho khách', 'loi'); return; }
    setChay(true);
    const id = taoId(); const maBl = await bienLaiMoi(maCh, Date.now());
    try {
      const r = await goiPos<any>('pos_doi_hang', { p_phieu: {
        id, ma_bien_lai: maBl, ma_ch: maCh, don_goc: ct.goc, tra: [...tra], moi: tinh.dongMoi, thu_them: tinh.thu, khong_hoan: tinh.khongHoan,
        phuong_an: tinh.kq.phuongAn, giai_thich: { ten: tinh.kq.ten, tong_sau_doi: tinh.kq.tongTra, da_tinh: tinh.daTinh },
        thanh_toan: tinh.thu > 0 ? [{ hinh_thuc: hinhThuc, so_tien: tinh.thu }] : [], may_luc: new Date().toISOString(),
      } });
      for (const s of moi) useDanhMuc.getState().doiTon(s.b, -1);
      for (const d of ct.hien_tai) if (tra.has(d.id)) useDanhMuc.getState().doiTon(d.barcode, 1);
      rung('tot'); vuaXong.chu = `NÓN SƠN\nPhiếu đổi hàng ${r.ma_don}\nBiên lai ${r.ma_bien_lai}\nĐổi sang ${moi.map((x) => x.m).join(', ')}\nThu thêm ${tien(tinh.thu)}`;
      router.replace({ pathname: '/hoan-tat', params: { ma: r.ma_don, bl: r.ma_bien_lai, id, tong: String(tinh.thu), thoi: '0', sp: String(moi.length), cho: '0', tk: '0', doi: '1' } });
    } catch (e) { baoLoi(e); } finally { setChay(false); }
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: mau.nen }}>
      <NenHao kieu="nhan" />
      <TieuDeMan tieuDe="Đổi hàng" phu={ct ? `${ct.don.ma_don} · mua ${ngayThang(ct.ngay_goc)}` : undefined} quayLai={() => router.back()} />
      {!ct ? (tai ? <ActivityIndicator color={mau.nhan} style={{ marginTop: 60 }} /> : <ManTrong bieu="doi" tieuDe="Không tìm thấy đơn" />) : (
        <>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: do_.le, paddingBottom: 24, gap: do_.khe, width: '100%', maxWidth: 720, alignSelf: 'center' }}>
            <The style={{ gap: 4 }}>
              <Text style={chu.ten}>1. Hàng khách trả lại</Text>
              <Text style={[chu.chuThich, { marginBottom: 6 }]}>Chạm để chọn. Đây là hàng khách đang giữ sau các lần đổi trước.</Text>
              {ct.hien_tai.map((d) => {
                const chon = tra.has(d.id);
                return (
                  <Pressable key={d.id} testID={`tra-${d.ma}`} onPress={() => doiChon(d.id)} accessibilityRole="checkbox" accessibilityState={{ checked: chon }}
                    style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8, borderTopWidth: 1, borderTopColor: mau.ke }}>
                    <View style={{ width: 26, height: 26, borderRadius: 13, borderWidth: 2, borderColor: chon ? mau.nhan : mau.keDam, backgroundColor: chon ? mau.nhan : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
                      {chon ? <Bieu ten="tich" co={15} sac="#FFF" day={3} /> : null}
                    </View>
                    <AnhSP uri={d.hinh} co={44} bo={10} />
                    <View style={{ flex: 1 }}>
                      <Text numberOfLines={1} style={[chu.ten, { fontSize: 15 }]}>{d.ma}</Text>
                      <Text numberOfLines={1} style={chu.chuThich}>{d.ten}</Text>
                    </View>
                    <Text style={[chu.phu, chu.so, { color: mau.chu }]}>{tien(d.gia_niem_yet)}</Text>
                  </Pressable>
                );
              })}
            </The>

            <The style={{ gap: 10 }}>
              <Text style={chu.ten}>2. Hàng mới</Text>
              <ONhap testID="o-tim-moi" bieu="tim" placeholder="Tìm mã hoặc tên sản phẩm mới" value={q} onChangeText={setQ} autoCapitalize="none" autoCorrect={false} />
              {goiY.map((s) => (
                <Pressable key={s.b} testID={`moi-${s.m}`} onPress={() => { setMoi([...moi, s]); setQ(''); rung('vua'); }} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <AnhSP uri={s.h} co={40} bo={10} />
                  <View style={{ flex: 1 }}><Text numberOfLines={1} style={[chu.ten, { fontSize: 15 }]}>{s.m}</Text><Text numberOfLines={1} style={chu.chuThich}>{tien(s.gs ?? s.g)} · còn {Math.max(0, s.k)}</Text></View>
                  <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: mau.nhanNhat, alignItems: 'center', justifyContent: 'center' }}><Bieu ten="cong" co={18} sac={mau.nhan} day={2.4} /></View>
                </Pressable>
              ))}
              {q.trim() && goiY.length === 0 ? <Text style={chu.chuThich}>Không thấy trong danh mục cửa hàng.</Text> : null}
              {moi.length ? <Ke style={{ marginVertical: 0 }} /> : null}
              {moi.map((s, i) => (
                <View key={`${s.b}-${i}`} testID={`da-chon-${s.m}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <AnhSP uri={s.h} co={44} bo={10} />
                  <View style={{ flex: 1 }}>
                    <Text numberOfLines={1} style={[chu.ten, { fontSize: 15 }]}>{s.m}</Text>
                    <Text numberOfLines={1} style={chu.chuThich}>{s.t}</Text>
                  </View>
                  <Text style={[chu.phu, chu.so, { color: mau.chu }]}>{tien(s.gs ?? s.g)}</Text>
                  <Pressable onPress={() => setMoi(moi.filter((_, j) => j !== i))} hitSlop={10} accessibilityLabel={`Bỏ ${s.m}`}><Bieu ten="xoa" co={20} sac={mau.loi} /></Pressable>
                </View>
              ))}
            </The>

            {tinh && tra.size > 0 && moi.length > 0 ? (
              <The testID="the-tinh-doi" style={{ gap: 2 }}>
                <Text style={[chu.ten, { marginBottom: 4 }]}>3. Tính lại cả đơn</Text>
                <Dong trai={`Đơn sau khi đổi (${tinh.kq.ten.toLowerCase()})`} phai={tien(tinh.kq.tongTra)} />
                <Dong trai="Khách đã trả các lần trước" phai={tien(tinh.daTinh)} />
                <Ke />
                {tinh.thu > 0 ? <Dong trai="Khách bù thêm" phai={tien(tinh.thu)} dam sac={mau.nhan} /> : <Dong trai="Khách không phải bù" phai={tien(0)} dam />}
                {tinh.khongHoan > 0 ? <HuyHieu chu={`Hàng mới rẻ hơn ${tien(tinh.khongHoan)}: không hoàn tiền`} loai="canh" bieu="canhbao" /> : null}
                {tinh.thu > 0 ? (
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
                    {cauHinh.thanh_toan.map((k) => <Chip key={k} chu={tenHinhThuc(k)} chon={hinhThuc === k} onPress={() => setHinhThuc(k)} />)}
                  </View>
                ) : null}
                <Text style={[chu.chuThich, { marginTop: 8 }]}>Áp dụng chương trình của ngày mua {ngayThang(ct.ngay_goc)}, tính trên toàn bộ hàng khách giữ sau khi đổi.</Text>
              </The>
            ) : null}
          </ScrollView>
          <View style={{ paddingHorizontal: do_.le, paddingTop: 10, paddingBottom: Math.max(le.bottom, 12), backgroundColor: mau.the, borderTopWidth: 1, borderTopColor: mau.ke }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, width: '100%', maxWidth: 680, alignSelf: 'center' }}>
              <View style={{ flex: 1 }}>
                <Text style={chu.chuThich}>Thu thêm</Text>
                <Text testID="thu-them" style={chu.tongTien}>{tien(tinh && tra.size && moi.length ? tinh.thu : 0)}</Text>
              </View>
              <Nut testID="nut-xac-nhan-doi" chu="Xác nhận đổi" bieu="doi" onPress={xacNhan} dangChay={chay} tat={tra.size === 0 || moi.length === 0} />
            </View>
          </View>
        </>
      )}
    </KeyboardAvoidingView>
  );
}
