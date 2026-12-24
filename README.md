# LazPee Watermark

Đề xuất kỹ thuật — 24/12/2026. Chưa có extension hoặc tích hợp Seller Center đã kiểm thử.

## Mục tiêu

Thêm chữ hoặc hình vào bản in chứng từ đơn hàng Shopee và TikTok Shop theo mẫu đã lưu. Tập trung vào thao tác in nhanh, xử lý trên máy người bán, không sửa dữ liệu đơn hàng và không cần backend.

### Hai chế độ tài liệu

- **Phiếu nội bộ / phiếu đóng gói:** được thiết kế để nhân viên phân loại, kiểm hàng, nhận biết shop, SKU hoặc lô. Có thể tùy chỉnh watermark và xem trước.
- **Nhãn vận chuyển chính thức (AWB):** giữ nguyên mặc định. Chỉ cân nhắc thông tin bổ sung liên quan trực tiếp đến đơn hàng khi quy định sàn và hãng vận chuyển cho phép, đã xác định được vùng an toàn và đã nghiệm thu scan. Không thêm website, QR quảng cáo hoặc liên hệ ngoài sàn lên nhãn TikTok. Không đè mã vạch (kể cả khoảng trắng hai bên), mã vận đơn, địa chỉ, COD, thông tin phân tuyến hay thông tin bắt buộc. Nếu watermark dùng cho thương hiệu/quảng cáo, ưu tiên tài liệu nội bộ, không sửa nhãn giao hãng vận chuyển.

Tham chiếu: [TikTok Shop — quy định vận chuyển, mục 3.3](https://seller-vn.tiktok.com/university/essay?knowledge_id=6837773789824770), [Shopee — chính sách vận chuyển](https://help.shopee.vn/portal/4/article/77250). Không coi vùng trống là bằng chứng tự động rằng sàn cho phép chèn.

## Kiến trúc đề xuất

Chrome/Edge extension Manifest V3 độc lập, không bắt buộc cài LazPee Pro:

1. **Nguồn đầu vào:** MVP nhận PDF do người bán tải từ luồng in hiện có (TikTok có tải PDF trong lịch sử in). Sau khi kiểm tra hai sàn thật, bổ sung adapter nhận đúng HTML/PDF/blob từ thao tác in do người bán khởi tạo; không gọi lại API tạo vận đơn hay cập nhật đơn, không giả lập kết quả in.
2. **Nhận diện:** nền tảng, loại chứng từ, kích thước, chiều giấy, mẫu theo hãng vận chuyển, vùng dữ liệu bắt buộc. Không suy đoán rằng mọi trang A6/100×150 mm có cùng bố cục. Mẫu lạ hoặc không chắc chắn: không chèn, giữ bản gốc.
3. **PDF engine:** dùng pdf-lib (đóng gói nội bộ) để chèn text/font Unicode được cấp phép hoặc PNG trong suốt trực tiếp vào PDF; dùng PDF.js đóng gói nội bộ để xem trước, không raster hóa toàn trang khi xuất PDF. Duy trì số trang, thứ tự, kích thước thực, CropBox, góc xoay; phân biệt trang và từng nhãn trên A4; tọa độ chuẩn hóa theo vùng nhãn, quy đổi mm → point. Không chỉnh file gốc.
4. **HTML engine (nếu một sàn in HTML):** chèn lớp riêng trong vùng in, CSS @media print / @page, không chèn vào mã vạch hay chỉnh DOM dữ liệu gốc. Chỉ dùng sau khi xác minh đường dẫn in thực.
5. **Preview & print:** bản gốc / bản nội bộ có watermark; bật tắt theo profile, cảnh báo trang bỏ qua, mở hộp thoại in bình thường; nút quay về in gốc. Không tự gửi lệnh in hoặc đánh dấu trạng thái đơn.
6. **Lưu cục bộ:** chỉ lưu cấu hình, hình watermark và template do người dùng tạo; chứng từ xử lý trong bộ nhớ, xóa khi đóng phiên. Không ghi thông tin khách hàng, token, URL tải có chữ ký vào log, repo hay gửi mạng. Chỉ xin quyền host cần thiết cho adapter đã xác minh.

Không dựa vào webRequest để thay trực tiếp thân phản hồi PDF: MV3 hạn chế blocking listeners; chỉ quan sát/can thiệp có phạm vi hẹp vào luồng tài liệu do người dùng yêu cầu. Không thay PDF viewer toàn trình duyệt mặc định. Phương án máy in ảo Windows chỉ xem xét nếu hai luồng trình duyệt không xử lý được (chi phí triển khai/bảo trì lớn hơn).

## Giao diện đề xuất

- Mẫu theo sàn + shop (phân biệt tài liệu nội bộ/nhãn vận chuyển).
- Chữ, logo PNG, kích thước mm, kéo/thả vị trí, góc xoay, độ đậm/opacity, ảnh xem trước trắng đen.
- Lưu preset; chọn áp dụng cho một trang hoặc cả lô; có preview và nút in gốc.
- Vùng cấm chèn hiển thị trực quan. Kiểm tra cả hộp bao watermark khi xoay. Không tự tính vùng in an toàn chỉ theo khoảng trắng hoặc OCR.
- Tờ in nhiệt: thử bản thực ở đúng DPI và tỉ lệ 100%, không mặc định độ mờ sẽ bảo đảm đọc mã.

## Lộ trình và tiêu chí nghiệm thu

- R0: xem mẫu PDF thật đã ẩn thông tin nhận dạng; xác nhận watermark dùng nội bộ hay dán kiện, kích thước giấy, nội dung cần chèn; khảo sát luồng in lẻ/in hàng loạt và các hãng.
- R1: editor offline, PDF giả lập, preset local, xem trước/in hoặc tải PDF mới; giữ file gốc.
- R2: adapter Shopee rồi TikTok, thu tài liệu sẵn có từ luồng in; luôn có fallback bản gốc và không làm thay đổi trạng thái đơn.
- Test: 1 / 50 / 100 chứng từ, A6 / 100×150 / A4 (nếu mẫu thật hỗ trợ), trang xoay, nhiều layout, trang không nhận ra, nhiều shop, hủy in và in lại. So sánh pixel vùng mã với bản gốc, đọc mã trên PDF trước/sau và quét bằng thiết bị thật trên giấy in nhiệt 203/300 DPI nếu máy hỗ trợ. Giữ số lượng trang/thứ tự và không chèn trùng khi in lại. Mẫu lạ hoặc không đạt kiểm tra: in gốc hoặc dừng để người dùng chọn.
- Chỉ dùng dữ liệu giả lập trong repo và CI. Nghiệm thu thật trên từng sàn vẫn là bước riêng.

## Tài liệu kỹ thuật

- [TikTok Shop — trang nhãn vận chuyển, lịch sử in PDF](https://seller-vn.tiktok.com/university/essay?knowledge_id=2981715984320257)
- [Chrome MV3 — thay blocking web request listeners](https://developer.chrome.com/docs/extensions/develop/migrate/blocking-web-requests)
- [pdf-lib](https://pdf-lib.js.org/)
- [PDF.js](https://mozilla.github.io/pdf.js/)
