// Bảo mật (quản trị): cảnh báo bất thường, máy bán hàng, bán kính từng cửa hàng, tài khoản nhân viên
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, View } from 'react-native';
import { Redirect, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { bao, baoLoi, goiPos, usePhien } from '@/lib/kho';
import { layViTri } from '@/thiet-bi/vi-tri';
import { khoangCach, lucGon, so, tien } from '@/lib/dinh-dang';
import { Text } from '@/ui/Chu';
import { Bieu } from '@/ui/Bieu';
import { Chip, HuyHieu, ManTrong, Nut, ONhap, The, TieuDeMan } from '@/ui/co-ban';
import { chu, do_, mau } from '@/ui/mau';
import { NenHao } from '@/ui/NenHao';
import { AnhNguoi } from '@/ui/VaoBan';

type Muc = 'CANH_BAO' | 'THIET_BI' | 'CUA_HANG' | 'NHAN_VIEN';
const MUC: { k: Muc; t: string }[] = [{ k: 'CANH_BAO', t: 'Cảnh báo' }, { k: 'THIET_BI', t: 'Máy' }, { k: 'CUA_HANG', t: 'Cửa hàng' }, { k: 'NHAN_VIEN', t: 'Nhân viên' }];
// [tên việc, mức, biểu tượng]
const VIEC: Record<string, [string, string, string]> = {
  BM_NGOAI_VUNG: ['Mở app ngoài khu vực cửa hàng', 'canh', 'vitri'], BM_GIA_LAP: ['Dùng phần mềm giả vị trí', 'loi', 'canhbao'], BM_NHAY_VI_TRI: ['Vị trí nhảy xa bất thường', 'loi', 'canhbao'],
  BM_CHO_DUYET: ['Máy mới chờ duyệt', 'vang', 'may'], BM_THIET_BI_MOI: ['Máy mới được duyệt tại cửa hàng', 'tot', 'may'], BM_MAY_GIA: ['Máy giả mạo máy đã duyệt', 'loi', 'canhbao'],
  BM_SAI_MAT_KHAU: ['Nhập sai mật khẩu nhiều lần', 'loi', 'khoa'], BM_SAI_PIN: ['Nhập sai PIN nhiều lần', 'loi', 'khoa'], BM_TAO_PIN: ['Tạo mã PIN', 'nhan', 'khoa'], BM_DOI_PIN: ['Đổi mã PIN', 'nhan', 'khoa'],
  BM_LECH_TIEN: ['Khép ca lệch tiền', 'canh', 'tien'], BM_HUY_DON: ['Hủy đơn', 'canh', 'hoadon'], BM_DON_MAT_MANG: ['Đơn lập lúc mất mạng', 'nhan', 'mang'],
};
const NEN: Record<string, [string, string]> = { loi: [mau.loi, mau.loiNhat], canh: [mau.canh, mau.canhNhat], vang: [mau.vangDam, mau.vangNhat], tot: [mau.tot, mau.totNhat], nhan: [mau.nhan, mau.nhanNhat] };
function chiTiet(x: any): string {
  const c = x.ct || {}; const ra: string[] = [];
  if (x.viec === 'BM_LECH_TIEN') ra.push(`máy ${tien(c.may)}, đếm ${tien(c.dem)}`, c.ly_do);
  if (x.viec === 'BM_HUY_DON') ra.push(`${c.ma_don} · ${tien(c.tong_tra)}`, c.ly_do);
  if (x.viec === 'BM_DON_MAT_MANG') ra.push(`${c.ma_don} · ${tien(c.tong_tra)}`);
  if (x.viec === 'BM_NHAY_VI_TRI') ra.push(`${khoangCach(c.met)} trong ${c.giay < 90 ? `${c.giay} giây` : `${Math.round(c.giay / 60)} phút`}`);
  else if (c.cach_m != null && !['BM_THIET_BI_MOI', 'BM_DON_MAT_MANG'].includes(x.viec)) ra.push(`cách cửa hàng ${khoangCach(Number(c.cach_m))}`);
  if (c.may && x.viec !== 'BM_LECH_TIEN') ra.push(c.may); if (c.ten) ra.push(c.ten);
  return ra.filter(Boolean).join(' · ');
}

function TheCuaHang({ c, chung, xong }: { c: any; chung: number; xong: () => void }) {
  const [mo, setMo] = useState(false); const [bk, setBk] = useState(c.ban_kinh ? String(c.ban_kinh) : ''); const [diem, setDiem] = useState(''); const [chay, setChay] = useState(false);
  const luu = async (dl: any, tb: string) => { setChay(true); try { await goiPos('pos_bm_ghi', { p_viec: 'CH_SUA', p_dl: { ma_ch: c.ma_ch, ...dl } }); bao(tb, 'tot'); setMo(false); setDiem(''); xong(); } catch (e) { baoLoi(e); } finally { setChay(false); } };
  const luuBk = () => luu({ ban_kinh: bk ? parseInt(bk, 10) : null }, 'Đã lưu bán kính');
  const luuDiem = () => {
    const d = diem.trim(); const m = /^(-?\d+\.\d+)[,\s]+(-?\d+\.\d+)$/.exec(d);
    if (m) luu({ lat: parseFloat(m[1]), lng: parseFloat(m[2]) }, 'Đã đặt điểm bán'); else if (/^[A-Z]{2,6}\d{2,5}$/i.test(d)) luu({ theo_ch: d.toUpperCase() }, `Đã đặt điểm bán tại ${d.toUpperCase()}`); else bao('Dán tọa độ dạng 9.18105, 105.15793 hoặc mã cửa hàng', 'loi');
  };
  const taiDay = async () => { setChay(true); try { const v = await layViTri(); if (v.sai_so > 100) { bao(`Sai số ${khoangCach(v.sai_so)}, ra chỗ thoáng rồi thử lại`, 'loi'); return; } await luu({ lat: v.lat, lng: v.lng }, 'Đã đặt điểm bán theo vị trí đang đứng'); } catch { bao('Không lấy được vị trí của máy', 'loi'); } finally { setChay(false); } };
  return (
    <The testID={`bm-ch-${c.ma_ch}`} onPress={mo ? undefined : () => setMo(true)} style={{ gap: 10, padding: 14 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View style={{ flex: 1 }}><Text numberOfLines={1} style={[chu.ten, { fontSize: 15 }]}>{c.ten}</Text><Text numberOfLines={1} style={chu.chuThich}>{c.ma_ch} · {so(c.so_may)} máy</Text></View>
        {c.lat == null ? <HuyHieu chu="Chưa có điểm bán" loai="loi" /> : <HuyHieu chu={khoangCach(c.ban_kinh || chung)} loai={c.ban_kinh ? 'nhan' : 'xam'} bieu="vitri" />}
      </View>
      {mo ? (
        <View style={{ gap: 10 }}>
          <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-end' }}>
            <ONhap testID="o-ban-kinh" khung={{ flex: 1 }} nhan="Bán kính riêng (mét), để trống là theo mức chung" keyboardType="number-pad" placeholder={String(chung)} value={bk} onChangeText={(t) => setBk(t.replace(/\D/g, '').slice(0, 4))} />
          </View>
          <Nut testID="nut-luu-bk" chu="Lưu bán kính" nho onPress={luuBk} dangChay={chay} />
          <ONhap testID="o-diem" nhan={`Điểm bán${c.lat != null ? ` hiện tại ${Number(c.lat).toFixed(5)}, ${Number(c.lng).toFixed(5)}` : ''}`} placeholder="Dán tọa độ, hoặc mã cửa hàng" autoCapitalize="characters" value={diem} onChangeText={setDiem} />
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Nut chu="Đặt điểm này" kieu="phu" nho onPress={luuDiem} tat={!diem.trim() || chay} style={{ flex: 1 }} />
            <Nut chu="Chỗ đang đứng" kieu="phu" nho onPress={taiDay} tat={chay} style={{ flex: 1 }} />
          </View>
          <Nut chu="Thu gọn" kieu="mo" nho onPress={() => setMo(false)} />
        </View>
      ) : null}
    </The>
  );
}

export default function BaoMat() {
  const router = useRouter(); const le = useSafeAreaInsets(); const token = usePhien((s) => s.token); const nguoi = usePhien((s) => s.nguoi); const bm = usePhien((s) => s.cauHinh.bao_mat);
  const [muc, setMuc] = useState<Muc>('CANH_BAO'); const [q, setQ] = useState(''); const [dl, setDl] = useState<any>(null); const [tai, setTai] = useState(false); const [ban, setBan] = useState(''); const [bkChung, setBkChung] = useState(''); const lan = useRef(0);
  const nap = useCallback(async (m: Muc, tim: string) => {
    const l = ++lan.current; setTai(true);
    try { const r = await goiPos<any>('pos_bm_doc', { p_muc: m, p_q: tim || null }); if (l === lan.current) setDl({ muc: m, r }); } catch (e) { baoLoi(e); } finally { if (l === lan.current) setTai(false); }
  }, []);
  useEffect(() => { if (!nguoi?.quan_tri) return; const h = setTimeout(() => nap(muc, q.trim()), q ? 350 : 0); return () => clearTimeout(h); }, [muc, q, nap, nguoi?.quan_tri]);
  if (!token || (nguoi && !nguoi.quan_tri)) return <Redirect href="/" />;
  const ghi = async (viec: string, d: any, khoa: string, tb: string) => { setBan(khoa); try { await goiPos('pos_bm_ghi', { p_viec: viec, p_dl: d }); bao(tb, 'tot'); await nap(muc, q.trim()); } catch (e) { baoLoi(e); } finally { setBan(''); } };
  const luuChung = async () => { await ghi('CAU_HINH', { ban_kinh: parseInt(bkChung, 10) }, 'chung', 'Đã đổi bán kính chung'); setBkChung(''); usePhien.getState().napKhoiDong().catch(() => {}); };
  const r = dl?.muc === muc ? dl.r : null; const ds: any[] = muc === 'CANH_BAO' ? r?.ds || [] : r || [];
  return (
    <View style={{ flex: 1, backgroundColor: mau.nen }}>
      <NenHao kieu="nhan" />
      <TieuDeMan tieuDe="Bảo mật" phu="Chỉ quản trị thấy mục này" quayLai={() => (router.canGoBack() ? router.back() : router.replace('/tai-khoan'))} />
      <View style={{ height: 52 }}><ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: do_.le, paddingVertical: 8 }}>
        {MUC.map((m) => <Chip key={m.k} testID={`bm-${m.k}`} chu={m.t} chon={muc === m.k} onPress={() => { setMuc(m.k); setQ(''); }} />)}
      </ScrollView></View>
      <ScrollView keyboardShouldPersistTaps="handled" refreshControl={<RefreshControl refreshing={tai} onRefresh={() => nap(muc, q.trim())} tintColor={mau.nhan} />}
        contentContainerStyle={{ paddingHorizontal: do_.le, paddingBottom: le.bottom + 32, gap: do_.khe, width: '100%', maxWidth: 760, alignSelf: 'center' }}>
        {muc !== 'CANH_BAO' ? <ONhap testID="o-bm-tim" bieu="tim" placeholder={muc === 'NHAN_VIEN' ? 'Tìm tên, mã nhân viên, cửa hàng' : 'Tìm mã, tên cửa hàng'} value={q} onChangeText={setQ} autoCorrect={false} /> : null}
        {!r ? <ActivityIndicator color={mau.nhan} style={{ marginTop: 50 }} /> : null}

        {r && muc === 'CANH_BAO' ? (
          <View style={{ flexDirection: 'row', gap: 10 }}>
            {[{ n: r.dang_ban, t: 'cửa hàng đang bán', s: mau.nhan, k: null }, { n: r.cho_duyet, t: 'máy chờ duyệt', s: r.cho_duyet ? mau.vangDam : mau.chu, k: 'THIET_BI' as Muc }, { n: r.so_7, t: 'cảnh báo 7 ngày', s: r.so_7 ? mau.loi : mau.chu, k: null }].map((x) => (
              <The key={x.t} onPress={x.k ? () => setMuc(x.k as Muc) : undefined} style={{ flex: 1, padding: 12 }}><Text style={[chu.tieuDe, chu.so, { color: x.s }]}>{so(x.n)}</Text><Text style={[chu.chuThich, { fontSize: 12, lineHeight: 16 }]}>{x.t}</Text></The>
            ))}
          </View>
        ) : null}
        {r && muc === 'CANH_BAO' ? (ds.length ? <The style={{ paddingVertical: 4 }}>{ds.map((x, i) => {
          const v = VIEC[x.viec] || [x.viec, 'nhan', 'khien']; const [sac, nen] = NEN[v[1]] || NEN.nhan; const ct = chiTiet(x);
          return (
            <View key={x.id} testID={`cb-${x.viec}`} style={{ flexDirection: 'row', gap: 12, paddingVertical: 12, borderTopWidth: i ? 1 : 0, borderTopColor: mau.ke }}>
              <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: nen, alignItems: 'center', justifyContent: 'center' }}><Bieu ten={v[2]} co={18} sac={sac} day={2} /></View>
              <View style={{ flex: 1, gap: 1 }}>
                <View style={{ flexDirection: 'row', gap: 8 }}><Text style={[chu.ten, { fontSize: 15, lineHeight: 20, flex: 1 }]}>{v[0]}</Text><Text style={[chu.chuThich, chu.so]}>{lucGon(x.luc)}</Text></View>
                <Text numberOfLines={1} style={chu.chuThich}>{[x.ten || x.nguoi, x.ten_ch].filter((a: string, j: number, m: string[]) => a && m.indexOf(a) === j).join(' · ')}</Text>
                {ct ? <Text style={chu.chuThich}>{ct}</Text> : null}
              </View>
            </View>
          );
        })}</The> : <ManTrong bieu="khien" tieuDe="Chưa có gì bất thường" moTa="Mở app ngoài cửa hàng, giả vị trí, nhập sai mật khẩu, lệch tiền, hủy đơn sẽ hiện ở đây." />) : null}

        {r && muc === 'THIET_BI' && !q ? (
          <The style={{ gap: 10, padding: 14 }}>
            <Text style={chu.ten}>Số máy mỗi cửa hàng</Text>
            <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
              {[1, 2, 3, 0].map((n) => <Chip key={n} testID={`so-may-${n}`} chu={n ? String(n) : 'Chờ duyệt hết'} chon={bm.thiet_bi_ch === n} onPress={async () => { await ghi('CAU_HINH', { thiet_bi_ch: n }, 'may', n ? `Mỗi cửa hàng dùng ${n} máy` : 'Mọi máy mới đều phải chờ duyệt'); usePhien.getState().napKhoiDong().catch(() => {}); }} />)}
            </View>
            <Text style={chu.chuThich}>Máy đầu tiên đăng nhập tại cửa hàng được giữ chỗ, máy khác bị chặn. Duyệt máy mới thì máy cũ tự ngắt. Mất máy thì khóa máy cũ, máy mới tự vào được.</Text>
          </The>
        ) : null}
        {r && muc === 'THIET_BI' ? (ds.length ? ds.map((x) => { const k = x.id + x.tai_khoan; return (
          <The key={k} testID={`tb-${x.tai_khoan}`} style={{ gap: 10, padding: 14 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: x.trang_thai === 'KHOA' ? mau.loiNhat : x.trang_thai === 'CHO' ? mau.vangNhat : mau.nhanNhat, alignItems: 'center', justifyContent: 'center' }}><Bieu ten="may" co={20} sac={x.trang_thai === 'KHOA' ? mau.loi : x.trang_thai === 'CHO' ? mau.vangDam : mau.nhan} /></View>
              <View style={{ flex: 1 }}><Text numberOfLines={1} style={[chu.ten, { fontSize: 15 }]}>{x.ten || 'Máy'}</Text><Text numberOfLines={1} style={chu.chuThich}>{x.tai_khoan}{x.ten_tk ? ` · ${x.ten_tk}` : ''}</Text>{x.lan_cuoi ? <Text numberOfLines={1} style={chu.chuThich}>Dùng lúc {lucGon(x.lan_cuoi)}</Text> : null}</View>
              <HuyHieu chu={x.trang_thai === 'CHO' ? 'Chờ duyệt' : x.trang_thai === 'KHOA' ? 'Đã khóa' : x.mien_vi_tri ? 'Miễn vị trí' : 'Đang dùng'} loai={x.trang_thai === 'CHO' ? 'vang' : x.trang_thai === 'KHOA' ? 'loi' : 'tot'} />
            </View>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {x.trang_thai !== 'DUYET' ? <Nut testID="nut-tb-duyet" chu={x.trang_thai === 'KHOA' ? 'Mở khóa' : 'Duyệt máy'} nho dangChay={ban === k} onPress={() => ghi('TB_DUYET', { id: x.id, tai_khoan: x.tai_khoan }, k, 'Đã duyệt máy')} style={{ flex: 1 }} /> : !/^(CH|DB|DOISALE)\d/.test(x.tai_khoan) ? null : <Nut chu={x.mien_vi_tri ? 'Bỏ miễn vị trí' : 'Miễn vị trí'} kieu="phu" nho dangChay={ban === k} onPress={() => ghi('TB_MIEN', { id: x.id, tai_khoan: x.tai_khoan, gia_tri: !x.mien_vi_tri }, k, x.mien_vi_tri ? 'Máy phải xác nhận vị trí' : 'Máy cố định không cần vị trí')} style={{ flex: 1 }} />}
              {x.trang_thai !== 'KHOA' ? <Nut testID="nut-tb-khoa" chu="Khóa máy" kieu="nguy" nho dangChay={ban === k} onPress={() => ghi('TB_KHOA', { id: x.id, tai_khoan: x.tai_khoan }, k, 'Đã khóa máy, phiên bị ngắt ngay')} style={{ flex: 1 }} /> : null}
            </View>
          </The>
        ); }) : <ManTrong bieu="may" tieuDe="Chưa có máy nào" moTa="Máy đăng nhập lần đầu tại cửa hàng sẽ tự hiện ở đây." />) : null}

        {r && muc === 'CUA_HANG' ? <>
          <The style={{ gap: 10, padding: 14 }}>
            <Text style={chu.ten}>Bán kính chung: {khoangCach(bm.ban_kinh)}</Text>
            <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
              <ONhap testID="o-bk-chung" khung={{ flex: 1 }} placeholder="Số mét mới" keyboardType="number-pad" value={bkChung} onChangeText={(t) => setBkChung(t.replace(/\D/g, '').slice(0, 4))} />
              <Nut testID="nut-bk-chung" chu="Áp dụng" nho onPress={luuChung} dangChay={ban === 'chung'} tat={!bkChung} />
            </View>
            <Text style={chu.chuThich}>Áp cho mọi cửa hàng chưa đặt bán kính riêng.</Text>
          </The>
          {ds.map((c) => <TheCuaHang key={c.ma_ch} c={c} chung={bm.ban_kinh} xong={() => nap(muc, q.trim())} />)}
        </> : null}

        {r && muc === 'NHAN_VIEN' ? (ds.length ? ds.map((x) => (
          <The key={x.ma} testID={`bm-nv-${x.ma}`} style={{ gap: 10, padding: 14 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <AnhNguoi ten={x.ten} co={40} />
              <View style={{ flex: 1 }}><Text numberOfLines={1} style={[chu.ten, { fontSize: 15 }]}>{x.ten}</Text><Text numberOfLines={1} style={chu.chuThich}>{x.ma} · {x.ten_ch || x.ma_ch || 'chưa có cửa hàng'}</Text></View>
              <HuyHieu chu={x.khoa ? 'Đã khóa' : x.co_pin ? 'Đã có PIN' : 'Chưa tạo PIN'} loai={x.khoa ? 'loi' : x.co_pin ? 'tot' : 'xam'} />
            </View>
            {x.co_pin ? <View style={{ flexDirection: 'row', gap: 8 }}>
              <Nut chu="Cấp lại PIN" kieu="phu" nho dangChay={ban === x.ma} onPress={() => ghi('PIN_XOA', { ma: x.ma }, x.ma, `${x.ten} sẽ tạo PIN mới tại cửa hàng`)} style={{ flex: 1 }} />
              <Nut chu={x.khoa ? 'Mở khóa' : 'Khóa'} kieu={x.khoa ? 'chinh' : 'nguy'} nho dangChay={ban === x.ma} onPress={() => ghi('NV_KHOA', { ma: x.ma, gia_tri: !x.khoa }, x.ma, x.khoa ? 'Đã mở khóa' : 'Đã khóa tài khoản')} style={{ flex: 1 }} />
            </View> : null}
          </The>
        )) : <ManTrong bieu="nguoi" tieuDe="Không thấy nhân viên" />) : null}
      </ScrollView>
    </View>
  );
}
