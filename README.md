# LazPee Watermark v1.2.9

Chrome/Edge MV3 side panel local-first. Phiếu nội bộ tùy chỉnh và thẻ QR riêng; vận đơn giao hàng luôn dùng PDF gốc.

**V1.2.9:** nội dung và màu nền dùng chung cho cả ba mẫu; nội dung mới được đồng bộ một lần khi nâng cấp. Các tọa độ và nút bật/tắt vẫn độc lập. Font LazPee Wide Bold (subset Latin/Vietnamese từ Encode Sans Expanded, OFL) đóng gói cục bộ, mỗi dòng tự chọn kích cỡ tự nhiên, không kéo giãn ngang.

**V1.2.8:** bật mặc định cả hai mẫu Shopee theo yêu cầu; cập nhật mẫu Shopee khác đã tắt ở v1.2.7 một lần khi nâng cấp. Bản chỉnh nội bộ có thể che chỉ dẫn giao hàng/đồng kiểm/chuyển hoàn trong vùng footer, dùng PDF gốc để giao hàng. Lô có nhiều mẫu đã nhận diện tự áp dụng các trang bật mẫu; trang mẫu tắt giữ nguyên. Báo số trang chỉnh và giữ nguyên, không thay đổi thứ tự. Nếu còn trang chưa nhận diện hoặc vùng QR TikTok không khớp, giữ PDF gốc.

**V1.2.7:** footer mặc định hai dòng, nền đen chữ trắng, chữ đậm tự căn theo chiều ngang từng dòng. Chọn nền trắng chữ đen trong Cài đặt; cấu hình riêng từng mẫu. Mẫu tùy chỉnh cũ được giữ, mẫu chung cũ được cập nhật. Nút Mặc định khôi phục nội dung và màu mới. QR giữ nền trắng để dễ quét. Cảnh báo nội bộ chỉ ở giao diện và tên tài liệu.

## Cài và sử dụng

**QR TikTok nội bộ:** vào Thẻ QR, nhập link TikTok công khai chính chủ dạng hồ sơ trực tiếp `https://www.tiktok.com/@shop` hoặc link shop trực tiếp (không nhập URL ngoài sàn, link rút gọn, ảnh QR tùy ý hoặc tham số chuyển hướng). Lưu link, kiểm tra đúng shop, rồi bật nút QR TikTok nội bộ ngay tab In. Chỉ bản nội bộ thay khối quảng cáo khi khớp chính xác 4 anchor chữ và kích thước mẫu; không in thêm dòng đánh dấu nội bộ vào khối QR. Không chèn vào mã vận chuyển hay dữ liệu đơn; Shopee không thay đổi. Nếu mẫu QR không nhận ra, tự áp dụng giữ PDF gốc. Vận đơn giao hàng phải dùng PDF gốc vì quy định sàn hạn chế QR do shop bổ sung. Có thể khôi phục gốc trong cùng tab.

Kiểm thử riêng tư 7/7 trang mẫu TikTok khớp đúng 4 anchor, so sánh pixel chỉ thay hai vùng cấu hình (footer và khối quảng cáo nội bộ), QR đọc được khi render PDF kỹ thuật số 203/300 DPI. Chưa thử giấy/máy quét thật. Không đưa PDF mẫu hoặc thông tin khách/QR shop vào repo. QR generator đóng gói cục bộ (MIT).

1. Giải nén ZIP, vào chrome://extensions, bật Developer mode, Load unpacked; nếu đang dùng 1.1.x thì chép đè thư mục đang cài rồi Reload để giữ cấu hình.
2. Mở side panel LazPee, Sapo in hàng loạt như bình thường. Extension tự nhận PDF đang mở. Tab **In** mặc định chỉ có số trang/phân loại và thao tác nhanh. Tab **Cài đặt** chứa tự nhận, nguồn PDF thủ công, nội dung, tọa độ và preview. Tab **Thẻ QR** dùng để tạo thẻ riêng.
3. Bấm **Áp dụng trong tab PDF** khi đang ở đúng tab Sapo, xác nhận bản nội bộ. Extension tạo bản sao PDF cục bộ và mở trình xem PDF nội bộ ngay trong tab hiện tại (trang viewer.html của extension chứa iframe PDF native); dùng thanh công cụ PDF Chrome trong viewer, không cần mở tab khác. Địa chỉ sẽ là trang xem của extension, không giả mạo URL Sapo. Nếu viewer nhúng không hiện nút in thì dùng liên kết Mở PDF nội bộ trên thanh đầu trang. Có thể bật/tắt Tự áp dụng trực tiếp trên tab In hoặc trong Cài đặt (đồng bộ trạng thái) (mặc định tắt, cần xác nhận lần bật). Bật tự áp dụng sẽ kiểm tra cả lô PDF đang mở, các lô mới và lô sau khi lưu mẫu; đồng thời tự bật nhận diện nếu đang tắt. Chỉ tự áp dụng nếu toàn bộ trang nhận diện, cấu hình đã lưu và ít nhất một trang bật mẫu. Các trang đã nhận diện nhưng mẫu đang tắt không bị chỉnh. Màn hình báo số trang đã chỉnh/giữ nguyên. Gặp trang chưa nhận diện hoặc không có trang bật mẫu thì giữ PDF gốc. Khôi phục xong không tự áp lại đúng link đó trong tab. Không tự gửi lệnh in. Cảnh báo nội bộ chỉ ở giao diện, tên tài liệu PDF riêng, không in thêm nhãn trên mẫu; không dùng bản chỉnh để bàn giao vận chuyển.
4. **Khôi phục PDF gốc** đưa đúng tab về link gốc ban đầu. Cũng có thể dùng Back nếu đóng panel. Không sửa file trên S3, không thay dữ liệu đơn. Nếu thiết bị không hỗ trợ PDF viewer nhúng, dùng Mở PDF nội bộ hoặc Tải PDF nội bộ. Nút in trong iframe ở bản trước có thể không chạy trên Windows, không còn là thao tác chính của panel.
5. Mặc định X 3,5%, Y 92,6%, rộng 93%, cao 6%. Cả hai mẫu Shopee bật mặc định; tọa độ và bật/tắt riêng từng mẫu. Nội dung và màu nền dùng chung. Mẫu chưa nhận dạng giữ nguyên. Thẻ QR 60×25 mm xuất riêng, không đè vào mã QR/mã vận chuyển của sàn.

## An toàn và vận hành

Kiểm tra URL HTTPS/host S3/path shipping_label, và kiểm tra lại đúng tab hoạt động trước/sau dựng bản sao, không áp dụng vào tab khác hoặc lô cũ. URL gốc và blob lưu tạm trong chrome.storage.session theo tab ID, xóa khi khôi phục/đóng tab; không lưu PDF, ảnh khách hoặc ID vào log/repo. Blob chỉ sống trong phiên tạo; viewer xác nhận đúng tab bằng message nội bộ có ID/URL chính xác, không cần quyền đọc toàn bộ lịch sử tab. Back hoặc nút Khôi phục trở lại link gốc. Tắt tự nhận vẫn có thể mở file/link thủ công. Không gọi API tạo vận đơn, không redirect tự động, không thay PDF viewer hệ thống.

PDF.js thử các anchor text trên 86 trang Sapo trước đó: TikTok 7/7; Shopee 79/79 (64 mẫu dịch vụ, 15 mẫu khác). [Quy định TikTok](https://seller-vn.tiktok.com/university/essay?knowledge_id=6837773789824770), [Shopee](https://help.shopee.vn/portal/4/article/77250). Logo/chữ/QR liên hệ ngoài sàn không đưa lên vận đơn giao hàng; dùng bản nội bộ hoặc thẻ riêng ở nơi được phép.

## Build

```sh
npm ci
npm test
npm run build
npm run test:browser
```

ZIP: `dist/LazPeeWatermark-1.2.9.zip`. CI mô phỏng hai tab nguồn bằng Chrome for Testing MV3, xác minh tab In mặc định, chuyển tab cài đặt, link nguồn, mở viewer cục bộ trong cùng tab, khôi phục và khóa lô cũ; không có tài liệu thật. Chưa nghiệm thu máy in/Chrome Windows. Icon vector nguồn ở assets/lazpee-watermark.svg.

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
