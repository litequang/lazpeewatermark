# LazPee Watermark v1.1.1

Chrome/Edge MV3, bảng bên phải như In Ơi, xử lý local-first. Chỉ tùy chỉnh bản nội bộ; vận đơn chính thức giữ nguyên.

Bản 1.1.1 bổ sung icon phiếu in + giọt watermark, PNG 16/24/32/48/128 px và biểu tượng trong header. Không thay đổi luồng xử lý hoặc quyền extension. SVG nguồn: assets/lazpee-watermark.svg.

## Cài và dùng

1. Giải nén ZIP, mở chrome://extensions, bật Developer mode, Load unpacked, chọn thư mục chứa manifest.json. Nếu cập nhật demo, chép đè thư mục đang cài và Reload; tắt bản trùng.
2. Pin và bấm icon LazPee Watermark để mở **side panel**. Bật tự nhận PDF. Sapo in hàng loạt như bình thường; native PDF viewer vẫn hiện ở phần chính của tab, LazPee nhận URL PDF hiện hành trong panel, không copy link, không redirect sang editor. Nếu panel không nhận được link (mẫu khác, download không mở tab), dán link/chọn PDF thủ công.
3. Mặc định X 3,5%, Y 92,6%, rộng 93%, cao 6%. Lưu riêng mỗi mẫu; nâng cấp từ demo đặt tọa độ này một lần và giữ nội dung đã nhập. Mẫu Shopee khác tắt mặc định nếu chưa bật. Mẫu lạ giữ nguyên.
4. **In vận đơn gốc:** mở PDF nguyên bản trong viewer. **In ngay bản nội bộ:** tạo bản nội bộ đã chỉnh và yêu cầu mở hộp thoại in Chrome trực tiếp từ panel, không mở tab PDF trung gian. Chọn đúng cỡ giấy, tỉ lệ 100%, tắt header/footer trình duyệt. Direct print render PNG lossless 300 DPI; tối đa 100 trang đồng khổ và 300 triệu pixel; lô lớn/khác khổ hoặc máy không hiện hộp thoại, dùng nút Mở PDF nội bộ (dự phòng) hoặc Tải PDF nội bộ rồi in native. Chưa kiểm thử máy in thật/Windows, không cam kết in im lặng. Không dùng bản nội bộ để bàn giao vận chuyển.
5. Thẻ QR riêng: tải QR ảnh vuông của shop, sửa lời mời liên hệ, tải hoặc in riêng 60×25 mm. Không thay QR của TikTok hoặc đè thẻ lên vận đơn; chỉ dùng tài liệu giới thiệu tại nơi sàn cho phép.

## Kiến trúc phiên bản hiện hành

Side Panel API `openPanelOnActionClick`, global panel cùng tab vận đơn. Dùng tab đang hoạt động trong đúng cửa sổ, URL S3 HTTPS đúng đường dẫn shipping_label; quan sát tabs.onUpdated / onActivated và đọc PDF trong extension, không chuyển trang hoặc gọi API tạo đơn. Đã loại bỏ rule redirect tự động của v1.0 để native viewer luôn giữ nguyên. Khi đổi sang tab không phải PDF Sapo, khóa lệnh in lô tự nhận cũ; khi mở tệp thủ công, tài liệu giữ theo lựa chọn của người dùng. Không log URL hoặc chứng từ, không đưa thông tin người mua hay ảnh QR lên repo.

Nhận diện từng trang bằng text anchor: 7/7 TikTok và 79/79 Shopee trong hai mẫu trước đó (64 mẫu dịch vụ, 15 mẫu khác). Không dựa vào prefix URL hoặc nhầm nhãn theo trang đầu. Bản nội bộ có dòng KHÔNG DÁN KIỆN; xuất PDF giữ nguyên kích thước, chỉ phủ vùng cấu hình. [Quy định TikTok](https://seller-vn.tiktok.com/university/essay?knowledge_id=6837773789824770), [Shopee](https://help.shopee.vn/portal/4/article/77250).

## Build

```sh
npm ci
npm test
npm run build
npm run test:browser
```

ZIP: `dist/LazPeeWatermark-1.1.1.zip`. CI kiểm thử Chrome MV3 thực với nguồn giả lập: cấu hình side panel, nhận PDF tab hiện hành, giữ URL, khóa lô cũ, editor và callback in (stub hộp thoại OS). Kiểm thử khổ PDF, preview, QR card riêng. Cần nghiệm thu side panel và hộp thoại in thực trên Chrome Windows, so sánh/quét mã in nhiệt với PDF gốc trước khi sử dụng. Không sao lưu dữ liệu thật vào CI.

## Lịch sử khảo sát

# LazPee Watermark

Demo 0.1.0 — 24/12/2026. Có editor Chrome MV3; chưa kiểm thử tự bắt link trên PC thật hoặc tích hợp trực tiếp luồng Sapo.

## Cài và dùng Demo 0.1.0

1. Giải nén ZIP build, mở chrome://extensions, bật Developer mode, Load unpacked, chọn thư mục chứa manifest.json.
2. Mở PDF Sapo và bấm biểu tượng extension (thử nghiệm lấy URL tab hiện tại), hoặc dán URL hợp lệ/chọn PDF từ máy.
3. Chọn trang bằng nút mũi tên, xem mẫu phân loại, kéo vùng footer và nhập nội dung nhiều dòng. Tùy chỉnh % X/Y/rộng/cao; lưu preset cục bộ riêng mỗi layout. Shopee mẫu khác tắt mặc định.
4. Bật/tắt xem trước, xuất bản PDF nội bộ với nhãn cảnh báo; nút In/mở PDF gốc mở đúng bytes ban đầu. Không dùng PDF nội bộ đã che footer để giao hàng.

Build: `npm ci` → `npm test` → `npm run build`. ZIP tại `dist/LazPeeWatermark-0.1.0-Demo.zip`. Bản phân phối chứa thư viện đóng gói và license, không có PDF mẫu hoặc thông tin người mua, máy chủ, token.

Kiểm thử: PDF.js thực đọc được 7/7 trang TikTok, 79/79 Shopee (64 dịch vụ, 15 khác). Chromium local editor: đọc file, lưu preset, bật/tắt preview, xuất PDF và giữ số trang/kích thước. So sánh pixel 7 trang TikTok: thay đổi chỉ ở vùng footer đã cấu hình. Chưa chạy kiểm thử extension trực tiếp trên Chrome Windows, chưa xác nhận bắt link tự động và chưa nghiệm thu máy in. GitHub CI dùng fixture giả lập, không truy cập PDF thật.

## Cập nhật khảo sát: in hàng loạt từ Sapo

Luồng thực tế dùng Sapo để sinh tài liệu in của nhiều đơn, không cần truy cập Seller Center từng sàn. Hai mẫu đã kiểm tra là PDF trên Amazon S3, đọc trực tiếp được từ URL do người bán cung cấp. TikTok có 7 trang (298 × 420 pt); Shopee có 79 trang (297,12 × 419,04 pt), đều gần A6 và gồm ảnh + text. Không cần dựng lại PDF. Không lưu URL đầy đủ, ID shop, mã đơn hoặc dữ liệu khách trong repo.

Hướng ưu tiên: adapter Sapo cho nút in hiện có. Nhận URL PDF được Sapo trả cho chính thao tác in hiện tại; kiểm tra HTTPS, host chính xác và đường dẫn thuộc bucket `sapo-sale-channels/shopee/<id>/shipping_label/<tệp>.pdf` (cả hai mẫu có cùng prefix `shopee`, không phải dấu hiệu phân loại sàn); nhận dữ liệu PDF bằng extension page/service worker có host permission hẹp, kiểm định magic bytes, giới hạn dung lượng, không truy cập URL bất kỳ, không đoán ID hay liệt kê bucket. Giữ URL và PDF trong bộ nhớ phiên, không log. R1 có thể dùng nút mở PDF hiện tại / nhập URL được người bán cung cấp, R2 thử tự nhận link khi Sapo mở tab in hoặc tải file; chỉ bật tự động khi đã xác minh hành vi đó. Không gọi lại API tạo nhãn, không chỉnh dữ liệu S3 và không thay viewer cho toàn bộ PDF. Cả hai link đã được đọc; hành vi tự bắt link từ Sapo vẫn chưa kiểm thử trực tiếp.

### Nhận diện từng trang, không dùng tên đường dẫn

Khảo sát đọc text với PyMuPDF trên 86 trang thật, không đưa dữ liệu khách lên Git. Quy tắc thăm dò riêng hai lô:
- TikTok: từ khóa TikTok trong nội dung + cả Order ID và Package ID ở 15% cuối trang (7/7).
- Shopee: Mã vận đơn ở vùng đầu 17% trang + Mã đơn hàng trong nội dung, không có cặp ID TikTok ở chân trang (79/79). Chỉ 15/79 trang có từ Shopee đọc được dưới dạng text.
- Hình logo phía trên bên trái có một mẫu lặp lại ở TikTok, hai mẫu khác nhau ở Shopee; bố cục ảnh Shopee có bốn biến thể. Dùng mẫu hình/logo và vị trí anchor để xác nhận trước khi áp dụng preset. PDF.js trong demo đã kiểm thử extraction trên 86 trang; chuẩn hóa dấu/khoảng trắng. Demo hiện phân loại theo anchor text, chưa xác nhận logo bằng ảnh. Chỉ OCR cục bộ vùng logo khi cần; không OCR toàn bộ nếu có lớp text. Không suy từ trang đầu cho cả lô, từ sản phẩm/khách chứa tên sàn, kích thước hay ID file. Không nhận ra hoặc xung đột: giữ nguyên, yêu cầu xác nhận. Kết quả 86/86 trên hai file không phải bảo đảm mọi layout tương lai.

### Footer tùy chỉnh

Ảnh mẫu TikTok có dải chân trang riêng chứa logo và hai ID (Order ID, Package ID). Không xóa/che dải này. Có khoảng trống biến thiên giữa phần danh sách hàng và chân trang ở mẫu một sản phẩm, nhưng cần kiểm tra từng trang có nhiều sản phẩm và vùng cấm trước khi cân nhắc chèn thông tin liên quan đơn hàng được phép. Vùng trống không đồng nghĩa được quảng cáo; giữ nguyên phiếu gửi hãng, dùng bản nội bộ cho logo/website/liên hệ ngoài sàn.

Ảnh Shopee đánh dấu phần hotline đơn vị vận chuyển và mô tả dịch vụ ở sát cạnh dưới. Khảo sát 79 trang cho thấy 64 trang có hotline/dịch vụ ở 10% cuối, 15 trang không có, và vùng cuối còn có ghi chú giao hàng/đồng kiểm/chuyển hoàn ở nhiều trang. Do đó không thể cắt hoặc tô trắng cùng một dải theo phần trăm cho tất cả trang. Nếu cần bản nội bộ thay footer, tạo lớp phủ chỉ vùng đúng template đã duyệt (không xóa ảnh/text khác), ghi rõ bản nội bộ, giữ bản gốc nguyên vẹn. Không che mã vận đơn, thông tin gói, COD, địa chỉ, đồng kiểm hay thông tin giao/hoàn hàng trên nhãn chính thức. Demo hỗ trợ nhập chữ nhiều dòng, tự căn chữ, và chỉnh vùng footer trên bản nội bộ; cài đặt shop được lưu trên máy, không đưa nội dung shop thật lên repo.

## Mục tiêu

Thêm chữ hoặc hình vào bản in chứng từ đơn hàng Shopee và TikTok Shop theo mẫu đã lưu. Tập trung vào thao tác in nhanh, xử lý trên máy người bán, không sửa dữ liệu đơn hàng và không cần backend.

### Hai chế độ tài liệu

- **Phiếu nội bộ / phiếu đóng gói:** được thiết kế để nhân viên phân loại, kiểm hàng, nhận biết shop, SKU hoặc lô. Có thể tùy chỉnh watermark và xem trước.
- **Nhãn vận chuyển chính thức (AWB):** giữ nguyên mặc định. Chỉ cân nhắc thông tin bổ sung liên quan trực tiếp đến đơn hàng khi quy định sàn và hãng vận chuyển cho phép, đã xác định được vùng an toàn và đã nghiệm thu scan. Không thêm website, QR quảng cáo hoặc liên hệ ngoài sàn lên nhãn TikTok. Không đè mã vạch (kể cả khoảng trắng hai bên), mã vận đơn, địa chỉ, COD, thông tin phân tuyến hay thông tin bắt buộc. Nếu watermark dùng cho thương hiệu/quảng cáo, ưu tiên tài liệu nội bộ, không sửa nhãn giao hãng vận chuyển.

Tham chiếu: [TikTok Shop — quy định vận chuyển, mục 3.3](https://seller-vn.tiktok.com/university/essay?knowledge_id=6837773789824770), [Shopee — chính sách vận chuyển](https://help.shopee.vn/portal/4/article/77250). Không coi vùng trống là bằng chứng tự động rằng sàn cho phép chèn.

## Kiến trúc đề xuất

Chrome/Edge extension Manifest V3 độc lập, không bắt buộc cài LazPee Pro:

1. **Nguồn đầu vào:** MVP nhận PDF do người bán tải từ luồng in hiện có (TikTok có tải PDF trong lịch sử in). Sau khi kiểm tra luồng Sapo thật, bổ sung adapter nhận đúng URL/PDF/blob từ thao tác in do người bán khởi tạo; không gọi lại API tạo vận đơn hay cập nhật đơn, không giả lập kết quả in.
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
- R2: adapter Sapo (Shopee rồi TikTok), thu tài liệu sẵn có từ luồng in; luôn có fallback bản gốc và không làm thay đổi trạng thái đơn.
- Test: 1 / 50 / 100 chứng từ, A6 / 100×150 / A4 (nếu mẫu thật hỗ trợ), trang xoay, nhiều layout, trang không nhận ra, nhiều shop, hủy in và in lại. So sánh pixel vùng mã với bản gốc, đọc mã trên PDF trước/sau và quét bằng thiết bị thật trên giấy in nhiệt 203/300 DPI nếu máy hỗ trợ. Giữ số lượng trang/thứ tự và không chèn trùng khi in lại. Mẫu lạ hoặc không đạt kiểm tra: in gốc hoặc dừng để người dùng chọn.
- Chỉ dùng dữ liệu giả lập trong repo và CI. Nghiệm thu thật trên từng sàn vẫn là bước riêng.

## Tài liệu kỹ thuật

- [TikTok Shop — trang nhãn vận chuyển, lịch sử in PDF](https://seller-vn.tiktok.com/university/essay?knowledge_id=2981715984320257)
- [Chrome MV3 — thay blocking web request listeners](https://developer.chrome.com/docs/extensions/develop/migrate/blocking-web-requests)
- [pdf-lib](https://pdf-lib.js.org/)
- [PDF.js](https://mozilla.github.io/pdf.js/)
