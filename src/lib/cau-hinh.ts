// Kết nối máy chủ. Khóa dưới đây là khóa CÔNG KHAI (anon) của dự án Supabase "hanghoa" — cùng khóa app Đề nghị hàng hóa đang dùng.
// Mọi bảng POS đều khóa; app chỉ gọi được các hàm pos_* và mỗi hàm tự kiểm tra phiên đăng nhập.
export const PHIEN_BAN = '0.1.0';
export const MAY_CHU: string = process.env.EXPO_PUBLIC_MAY_CHU || 'https://yocddobdziclxseotekx.supabase.co';
export const KHOA_CONG_KHAI: string = process.env.EXPO_PUBLIC_KHOA || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InlvY2Rkb2JkemljbHhzZW90ZWt4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODM4NzQ1ODcsImV4cCI6MjA5OTQ1MDU4N30.PhGrJPbD9pyTT8UQOFsIFOCcu7r8WGF3bgkMFVj_9ks';
