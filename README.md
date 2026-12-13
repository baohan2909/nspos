# NS POS — ứng dụng bán hàng Nón Sơn

Một bộ mã nguồn chạy ba nơi: **bản web** (mở bằng Safari/Chrome, thêm được vào màn hình chính), **Android** và **iPhone**.
Phiên bản: 0.2.0 (giao diện kính lỏng kiểu iOS 27) · Expo SDK 58 · React Native 0.88 · TypeScript.

## Đã có trong bản 0.1.0

| Chức năng | Ghi chú |
|---|---|
| Đăng nhập | Dùng chung tài khoản của app Đề nghị hàng hóa. Tài khoản cửa hàng bị khóa vào cửa hàng của mình; quản trị chọn cửa hàng. |
| Bán hàng | Lưới sản phẩm có ảnh, gộp theo mẫu, chạm cỡ để thêm; tìm theo mã, tên, mã vạch; lọc Mũ bảo hiểm / Nón vải / Giảm giá / Phụ kiện. |
| Khuyến mãi tự áp | Khách thân thiết mua 1 giảm 10%; từ 2 sản phẩm giảm 20%; mua 2 tặng 1 (quà đắt hơn thì bù chênh). App tự chọn cách khách trả ít nhất và giải thích cách tính. Chuyển nguyên từ tab Chương trình của app chấm công. |
| Quét mã | Camera quét liên tục; có ô gõ mã khi mã mờ. |
| Nói để lên đơn | “MC037A đen 1 cỡ L số lượng 2”. Chỉ nhận mã có thật trong danh mục; còn nhiều lựa chọn thì hỏi lại. |
| Chiết khấu đặc biệt | Cửa hàng gửi yêu cầu, phòng Camera duyệt/từ chối ngay trên app; phê duyệt gắn với đúng giỏ hàng, hết hạn sau 10 phút, dùng một lần. |
| Đổi hàng | Tìm đơn cũ theo mã đơn hoặc số điện thoại ở mọi cửa hàng; tính lại cả đơn theo chương trình của ngày mua; rẻ hơn không hoàn tiền. |
| Tồn kho | Tra tồn cửa hàng mình và các cửa hàng khác còn hàng, gần xếp trước. |
| Mất mạng | Đơn tạo lúc mất mạng được giữ trong máy, tự gửi lại, không ghi trùng. |
| Báo cáo | Doanh thu, số đơn, sản phẩm bán theo hôm nay / 7 ngày / 30 ngày, luôn kèm trung bình mỗi ngày. |

Chưa có: đẩy đơn sang Odoo (chờ API của phòng IT, đơn đang xếp hàng chờ sẵn), thông báo đẩy, bản iPhone cài từ App Store (chờ tài khoản Apple).

## Cấu trúc

```
src/app/            các màn hình (đường dẫn = tên tệp)
  (tabs)/           Bán hàng · Đơn hàng · Tồn kho · Tài khoản
  gio-hang  quet  noi  hoan-tat  duyet  san-pham/[barcode]  don/[id]  doi-hang/[id]
src/lib/            khuyen-mai (bộ máy khuyến mãi)  giong-noi (hiểu câu nói)  kho (trạng thái)  api  dinh-dang
src/ui/             màu, chữ, biểu tượng, thành phần dùng chung
src/thiet-bi/       phần khác nhau giữa web và điện thoại (camera, micro)
scripts/            kiểm tra tự động
```

Máy chủ: dự án Supabase `hanghoa`, lược đồ `pos` (không lộ ra ngoài). App chỉ gọi các hàm `public.pos_*`; mỗi hàm tự kiểm tra phiên đăng nhập.
Tệp SQL **không** nằm trong kho mã này.

## Lệnh thường dùng

```bash
npm ci                 # cài thư viện
npm run kiem           # kiểm tra kiểu + bộ máy khuyến mãi + hiểu câu nói
npm run web            # chạy thử bản web trên máy
npm run dung-web       # dựng bản web vào thư mục dist
```

So bộ máy khuyến mãi với hàm gốc của app chấm công (3.000 giỏ ngẫu nhiên):

```bash
npx tsx scripts/kiem-km.ts <đường dẫn>/chamcong/js/admin/02-khuyenmai-checklist-suco.js
```

## Phát hành

- **Bản web**: mỗi lần đẩy mã lên nhánh `main`, GitHub tự dựng và đưa lên GitHub Pages (`.github/workflows/web.yml`).
  Cần bật một lần: Settings → Pages → Source = GitHub Actions.
- **Android**: tab Actions → “Dựng tệp cài Android (APK)” → Run workflow, hoặc gắn nhãn `v0.1.0`. Tệp APK nằm ở mục Artifacts của lần chạy.
- **iPhone**: cần tài khoản Apple Developer của công ty → TestFlight → phân phối Unlisted. Trước khi có, nhân viên dùng bản web thêm vào màn hình chính.

## Đổi cấu hình không cần sửa mã

Bảng `pos.cau_hinh` trên Supabase: chương trình khuyến mãi (`chuong_trinh`), hình thức thanh toán (`thanh_toan`),
lý do và thời hạn chiết khấu (`chiet_khau`), hạn đổi hàng (`doi_hang`).
Bảng `pos.quyen`: cấp quyền `DUYET_CK` cho tài khoản phòng Camera (tài khoản quản trị mặc định đã có quyền).
