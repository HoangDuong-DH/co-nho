# Cờ Nhỏ

[Mở Cờ Nhỏ trên điện thoại hoặc máy tính](https://hoangduong-dh.github.io/co-nho/)

Chơi với Stockfish, xem giải thích tiếng Việt, học khai cuộc và tập lại các thế đã từng đi sai. Ứng dụng tính trực tiếp trên thiết bị và không yêu cầu đăng nhập.

## Cài trên điện thoại

1. Mở đường dẫn trên khi có mạng. Dùng trình duyệt chính của máy nếu đang ở trong ứng dụng nhắn tin.
2. **Android** mở menu ⋮ của Chrome và chọn **Thêm vào màn hình chính** hoặc **Cài đặt ứng dụng**. **iPhone/iPad** dùng Safari, bấm **Chia sẻ → Thêm vào Màn hình chính** và bật **Mở dưới dạng ứng dụng web** nếu có.
3. Mở biểu tượng Cờ Nhỏ vừa cài khi còn mạng. Đợi dòng **Đã lưu offline** rồi thử bật chế độ máy bay và mở lại. Chạm dòng trạng thái để xem hướng dẫn. Nếu trình duyệt dọn dữ liệu trang, hãy mở lại khi có mạng để tải lại bộ cờ.

**Chơi** bằng cách chạm quân rồi chạm ô đích, hoặc kéo thả. Chạm mũi tên cạnh HLV để thu gọn. Trong **Luyện tập**, chọn khai cuộc, bài chiến thuật hoặc luyện lại lỗi. **Phân tích → Tính trước** cho phép kéo quân hay chạm hai ô, thử nhiều nước và bật Tự đáp. **Phân tích → Vẽ trên bàn** cho phép kéo để vẽ và chạm để khoanh ô. Vào **Bản đồ kiểm soát** để chạm ô cần quan sát. **Lịch sử** lưu các ván đã chơi trên thiết bị.

## Tiết kiệm pin khi chơi lâu

Mở **☰ → Tùy chỉnh → Tiết kiệm pin**. Chế độ này bật sẵn trên bản web khi thiết bị có cảm ứng. Ứng dụng ghi nhớ lựa chọn trên thiết bị. Khi bật, Stockfish nghỉ giữa các thế cần chấm liên tiếp trong ván, khi tổng kết và khi rà soát các bài luyện. Máy đi và gợi ý bạn bấm được ưu tiên. Tổng kết một ván dài có thể mất thêm thời gian.

Mỗi cửa sổ chỉ dùng một phiên Stockfish. Khi chuyển ứng dụng hoặc khóa màn hình và trình duyệt báo trang đã ẩn, Cờ Nhỏ dừng phiên đó. Lúc quay lại, ứng dụng tiếp tục chấm những thế còn thiếu. Sau 30 giây không có việc, Stockfish được giải phóng khỏi bộ nhớ.

Chấm nhanh vẫn dùng mức 40.000 nút mỗi thế. Ứng dụng có sẵn kết quả từ cùng bản Stockfish cho 1.034 thế khai cuộc và chỉ dùng khi chuỗi nước trùng khớp. Phân tích chi tiết của HLV vẫn xét hai phương án ở mức mạnh nhất với thời gian tìm kiếm như trước. Kết quả là ước tính của máy, có thể thay đổi theo thế cờ và tốc độ thiết bị.

## Luyện theo hệ trong cả ván

Mở **Luyện tập → Luyện theo hệ · Cả ván** trên điện thoại hoặc **Học cờ → Luyện theo hệ · Cả ván** trên Windows. Mặc định bạn cầm Đen tập Caro–Kann. Máy đi 1.e4, bạn tự đi 1…c6. Chọn **Linh hoạt theo lịch sử** để gặp nhiều cách đáp. Bạn cũng có thể chọn một nhánh cụ thể như Tiến tốt, Đổi tốt, Panov hoặc Hai mã.

- Chạm tên hệ để tìm một khai cuộc khác bằng tên, mã ECO hoặc chuỗi nước. Trong **Ghi chuỗi nước riêng**, nhập cả hai bên từ đầu ván, ví dụ `1. e4 c6 2. d4 d5 3. e5 Bf5`, hoặc lấy từ ván đang chơi. Giới hạn 40 lượt đi, mỗi bên đi một lần tính là một lượt. **Lưu hệ** ghi nhớ màu quân và biến thể trên thiết bị.
- Bạn luôn tự đi quân của mình. Máy cố gắng dẫn vào nhánh đã chọn. Nếu thứ tự đi khác nhưng trở về cùng vị trí, hai bên có thể tiếp tục trong sách. Hết nước theo sách, Stockfish chơi đến hết ván ở cấp đã chọn. Nước khác sách vẫn được giữ và chấm theo thế cờ. Đổi màu giữa ván sẽ ngừng theo dõi hệ cho ván đó.
- Ở **Tự đánh**, mở **Kế hoạch** khi cần xem ý đồ hoặc lời nhắc về thế từng vấp. **Có HLV** mở sẵn phần này. Gợi ý ghi **Theo hệ** là nước dẫn vào chuỗi bạn chọn, có thể khác nước mạnh nhất của Stockfish. Phần chấm lỗi luôn so với đánh giá tự do của máy.
- **Hệ & tiến độ** thống kê các ván đã lưu của chế độ này theo màu và vị trí thực sự đạt tới. Kết quả thắng, hòa, thua chỉ tính ván đã kết thúc. Độ chính xác, lỗi theo giai đoạn và lỗi lặp dựa trên các ván đã chấm, kể cả ván dở. Giai đoạn được ước tính từ số lượt và lượng quân còn lại. Mở **Xem tiến bộ → Luyện lỗi** để ôn riêng các ván này theo lịch ôn hiện có.
- Khi có nhiều nước đáp trong sách, máy cân nhắc số nhánh tiếp theo, các lần bạn đã gặp nước đó và lỗi trong vài lượt sau đó ở tối đa 24 ván gần nhất có cùng thế. Hệ thống thay đổi tần suất bằng lịch sử trên thiết bị. Các kế hoạch là gợi ý theo cấu trúc quân và tình huống, không bảo đảm một cách chơi luôn đúng.

## Đọc thế cờ cùng HLV

Mở **Kế hoạch → Xem trên bàn** để hiện hai nước liên tiếp. Đọc theo số trên mũi tên. Xanh dương là bạn, đỏ là đối thủ. Mũi tên thứ hai là cách đáp sau nước đầu. Dùng hai nút mũi tên dưới bàn để xem từng bước. Bấm **Tắt** hoặc **Esc** để trở về. Trong nhánh phụ, chọn **Xem nhánh này trên bàn** để so sánh. Trong bài luyện đúng chuỗi, mở minh họa được tính là dùng gợi ý.

Ô vàng nét đứt là ô trống đáng chú ý trong phần sân của một bên, đang chịu sức ép và thiếu tốt bảo vệ. HLV chọn tối đa hai ô cho mỗi bên. Vòng cam đánh dấu quân đang bị nhắm, kể cả quân có thể được bảo vệ. Mở **Vì sao các ô này được đánh dấu?** để xem quân nào tạo sức ép. Đánh dấu thay đổi theo từng bước ví dụ và không ghi vào ván thật hay nét vẽ cá nhân.

Trong **Thư viện khai cuộc**, chọn một biến và đổi giữa **Trắng** và **Đen**. Phần mục đích nói về ý đồ ban đầu. Khung xanh đọc thế ở cuối biến và phân biệt kế hoạch của bạn với cách bên kia có thể chống lại. Với biến kết thúc bằng chiếu hết, phần ứng phó bắt đầu từ lúc bên thua còn có thể tránh bẫy.

Khi chơi hoặc xem lại ván, mở **Kế hoạch của Trắng** hoặc **Kế hoạch của Đen** để xem thế hiện tại. HLV nhận diện các mối đe dọa, cấu trúc tốt, quân bị ghim, đường mở và vị trí hai vua. Xoay bàn chỉ đổi hướng nhìn. Khi luyện từng nước, bấm **Gợi ý** để xem chuỗi mẫu mà không phải rời bài.

Mở **Ví dụ** để xem từng nước và lý do. Nếu sách có cách đáp khác cho đối thủ và còn nước tiếp theo cho bạn, mở dòng **Nếu…** để so sánh. Đây là nhánh minh họa, không có nghĩa đó là nước mạnh thứ hai. Khi vị trí thay đổi, ứng dụng kiểm tra lại bên tới lượt, vị trí quân, quyền nhập thành và khả năng bắt tốt qua đường. Các kế hoạch và cảnh báo là gợi ý để tính tiếp. Stockfish tính trực tiếp trên máy để chấm nước.

Có thể đối chiếu ý tưởng của [Sicilian Najdorf](https://lichess.org/opening/Sicilian_Defense_Najdorf_Variation), [Phòng thủ Pháp](https://www.chess.com/openings/French-Defense), [Phòng thủ Ấn Độ cánh vua](https://www.chess.com/openings/kings-indian-defense) và [cấu trúc tốt Carlsbad](https://www.chess.com/terms/carlsbad-pawn-structure-chess). Ứng dụng chạy ngoại tuyến, không tải các trang này khi chơi.

## Chuyển dữ liệu riêng

Vào **☰ → Tùy chỉnh → Chuyển dữ liệu → Xuất tệp**. Chuyển tệp JSON sang máy kia rồi chọn **Nhập tệp**. Thao tác này chuyển các ván đã lưu, phân tích, hệ khai cuộc đã lưu, tiến độ luyện lỗi và bài đã giải. Khi trùng ván, ứng dụng ưu tiên bản phân tích cập nhật gần hơn. Ván đang chơi vẫn giữ nguyên. Hãy sao lưu trước khi xóa dữ liệu trình duyệt. Không tải tệp này lên kho công khai.

## Mở ứng dụng Windows

Trên Windows x64, mở `dist\CoNho.exe` hoặc giải nén bản ZIP và chạy `CoNho.exe`. Giữ thư mục app, các DLL và brand.ico cạnh tệp exe. Máy cần Microsoft Edge WebView2 Runtime và .NET Framework 4.6.2 trở lên. Chơi và phân tích ngoại tuyến, không cần tài khoản hay API.

Kéo thanh tiêu đề để đặt cửa sổ ở góc màn hình. Biểu tượng ghim bật hoặc tắt chế độ luôn trên cùng. Bấm nút hình cửa sổ cạnh nút ẩn nhanh để thu gọn hoặc mở rộng. Menu **☰** chứa Xoay bàn, Tạm dừng, Bản đồ kiểm soát, Lịch sử ván và Tùy chỉnh.

## Phím tắt

Bạn có thể chơi hoàn toàn bằng chuột. Bốn nhóm phím dưới đây được bật sẵn.

| Phím | Tác dụng |
|---|---|
| F8 | Ẩn và tạm dừng, bấm lại để hiện. Dùng được khi đang ở ứng dụng khác. |
| Esc | Hủy nét đang kéo hoặc đóng hộp thoại. Khi đang tính trước, trở về bàn gốc. Cũng dùng để thoát chế độ tẩy, đóng Bản đồ hoặc bỏ chọn quân. |
| Ctrl+Z | Trong Tính trước, dùng như nút Lùi. Khi bật Tẩy nét, hoàn tác thao tác vẽ hoặc tẩy. Khi chơi bình thường, đi lại một nước. |
| ← và → | Lùi hoặc tiến trên bàn thử. Khi xem lại ván hoặc một biến minh họa, chuyển từng nước. |

**Tùy chỉnh → Phím tắt chữ cái** mặc định tắt để tránh bấm nhầm. Nếu bật, có thể dùng **T** cho Kiểm soát khi rê chuột, **G** để xin gợi ý, **R** để xoay bàn, **C** để xóa nét vẽ, **M** để thu gọn hoặc mở rộng và **N** để mở hộp thoại ván mới. Các phím này chỉ hoạt động trong Cờ Nhỏ, khi có nút tương ứng và không mở hộp thoại. Ứng dụng nhớ lựa chọn sau khi đóng.

Nếu F8 đã được dùng, ứng dụng thử đăng ký Ctrl+Alt+H. Phím toàn hệ thống đang dùng xuất hiện trên thanh đầu ở chế độ đầy đủ. Nếu không đăng ký được phím, bấm nút hình mắt để ẩn và bấm biểu tượng ở khay hệ thống để hiện, hoặc chạy lại CoNho.exe. Ẩn giữ tiến trình đang chạy và còn biểu tượng khay. Dấu X hoặc lệnh Thoát ở khay đóng ứng dụng. Không có thay đổi cài đặt khởi động Windows.

## Vẽ đường và xem vùng kiểm soát

Bấm **Kiểm soát** trên thanh đầu một lần. Ở cửa sổ nhỏ, bấm biểu tượng tâm ngắm. Khi nút sáng, rê chuột lên một ô để xem quân nào đang tấn công hoặc bảo vệ ô đó. Mũi tên **xanh dương là quân bạn**, **đỏ là quân đối thủ**, kể cả khi cầm Đen hay xoay bàn. Với ô trống, các đường này cho biết quân nào kiểm soát ô đó trong thế hiện tại.

Rê sang ô khác để đổi mục tiêu, rời bàn để ẩn các đường tự động. Bạn vẫn có thể bấm chọn quân rồi bấm ô đích, hoặc kéo thả như bình thường. Nút vẫn bật qua các lượt đi và lần mở ứng dụng sau. Bấm lại khi muốn tắt. Thao tác rê chuột không gọi gợi ý của Stockfish và không tính là xin gợi ý trong bài luyện.

### Tính trước nhiều nước

Chọn **Tính trước** bên cạnh Kiểm soát. Ở cửa sổ nhỏ, bấm biểu tượng đường nối ba điểm. Viền vàng cho biết bạn đang ở bàn thử. Bàn này bắt đầu từ thế đang xem, kể cả khi đang học khai cuộc hoặc xem lại một nước trong ván cũ.

Muốn tập liên tục, bật **Tự đáp** ở đầu bảng Tính trước hoặc trên cùng bên trái cửa sổ nhỏ. Sau mỗi nước hợp lệ bạn vừa vẽ cho bên mình, Stockfish đi đúng một nước mạnh nhất tìm được ở cấp tối đa rồi chờ bạn đi tiếp. Chẳng hạn, bạn vẽ **e2 → e4**. Nếu máy đi **e7 → e5**, bạn thử **g1 → f3** và máy lại tự đáp. Khi muốn xem lại cả chuỗi, bấm **HLV phân tích**.

Công tắc ban đầu tắt. Ứng dụng nhớ lựa chọn cho lần sau. Khi đến lượt đối thủ và máy đang chờ bạn, nút **Máy đáp** xuất hiện ở giữa thanh dưới bàn. Bấm để máy đi một nước hoặc tự vẽ nước đối thủ. Cùng vị trí đó sẽ hiện **Lượt bạn** hoặc **Đang tính…** khi cần. Tắt **Tự đáp** khi máy đang tự tính để dừng ngay. Máy chỉ tự đi sau khi bạn vẽ nước mới cho bên mình.

**Thử phương án khác.** Khi bật **Tự đáp** và máy đã đáp nước của bạn, bấm **Lùi** một lần để trở về ngay trước nước bạn vừa vẽ. Ví dụ, sau **1. e4 e5 2. Nf3 Nc6**, bạn sẽ về sau **1. e4 e5** để thử **2. Bc4**. **Ctrl+Z** và **←** cũng làm như vậy. Nếu máy còn đang tính, Lùi dừng máy và rút nước vừa vẽ. Khi tự vẽ nước đối thủ hoặc tắt **Tự đáp**, bạn lùi từng nước. **Tiến** luôn đi từng nước.

1. **Kéo chuột phải** từ một quân của bên đến lượt tới ô hợp lệ. Quân sẽ đến ô mới trên bàn thử.
2. Khi **Tự đáp** tắt, bạn có thể tự vẽ cả hai bên hoặc bấm **Máy đáp** từng lần khi tới lượt đối thủ. Độ khó của ván thật không ảnh hưởng đến sức chơi của máy trên bàn thử.
3. Mũi tên được đánh số theo thứ tự. Màu xanh dương là bạn, đỏ là đối thủ. Khi bật **Kiểm soát**, rê chuột để kiểm tra các ô bị nhắm trong thế vừa thử. Tắt **Hiện cả chuỗi mũi tên** để chỉ xem mũi tên cuối. Trong cửa sổ nhỏ, dùng nút hình các lớp.
4. Cụm bên trái dưới bàn gồm nút mũi tên vòng để về đầu chuỗi, **‹** để lùi và **›** để tiến. Bạn cũng có thể chọn một dòng bên phải. Sau khi lùi, vẽ nước mới hoặc yêu cầu máy đáp sẽ thay phần còn lại của chuỗi.
5. Chọn **Về ván**, **Về bài** hoặc nhấn **Esc** để bỏ chuỗi thử và tiếp tục ván hoặc bài tập ban đầu. Nét vẽ tay cũ sẽ hiện lại. Muốn tạm ẩn mà vẫn giữ chuỗi thử, dùng **F8**.

Nước thử tuân theo luật chiếu, bắt quân, nhập thành, bắt qua đường và phong cấp. Khi chiếu hết hoặc hòa, có thể lùi để thử phương án khác. Các nước này không được ghi vào lịch sử ván, tính vào độ chính xác của ván thật hay tính là câu trả lời trong bài luyện.

### Nhờ HLV kiểm tra chuỗi đã vẽ

Thử ít nhất một nước rồi bấm **HLV phân tích** dưới danh sách nước thử. Ở cửa sổ nhỏ, bấm **HLV** dưới bàn. Stockfish kiểm tra từ vị trí bắt đầu đến bước bạn đang xem. Nếu đã lùi, phần chuỗi phía sau chưa được tính. Bấm **Tiến** tới cuối trước khi phân tích nếu muốn kiểm tra hết.

- **Đọc kết quả.** HLV ưu tiên mở phản đòn nguy hiểm bạn bỏ sót. Chọn từng bước ở đầu báo cáo để xem lại, nhất là các bước có tam giác cảnh báo. Điểm dương có lợi cho màu quân bạn cầm, kể cả khi xoay bàn. Điểm âm có lợi cho đối thủ. Một điểm xấp xỉ giá trị một tốt.
- **Xem nước máy.** Biểu tượng rô-bốt đánh dấu các bước do Stockfish đi. Chọn bước đó để xem lý do và cách đỡ nếu còn nước đi. HLV chỉ chấm khả năng dự đoán của bạn ở những nước đối thủ bạn tự vẽ.
- **So sánh.** Chọn **Bạn dự tính** rồi **Phản đòn mạnh hơn** để xem hai cách đáp từ cùng một thế cờ. Với nước của mình, so sánh **Bạn đi** và **HLV đề xuất**. **Đầu biến**, **Trước** và **Sau** cho phép kiểm tra từng bước. Các bước của nhánh đã vẽ theo đúng chuỗi của bạn. Nhánh Stockfish là một cách tiếp diễn máy tìm thấy.
- **Kiểm tra cách đỡ.** Nếu còn cách đáp trong biến của máy, chọn **Cách đỡ**. Khi phải sửa từ nước trước, dùng **Xem cách tránh**. Nếu chuỗi dừng ngay sau nước của bạn, chọn **Đáp tiếp** để xem đối thủ có thể đi gì. HLV không tính đây là nước đoán sai.
- **Tiếp tục thử.** **Về chuỗi** giữ nguyên những gì đã vẽ. **Thử từ đây** quay về ngay trước bước đang phân tích. Vẽ một nước khác sẽ thay phần tiếp theo như bình thường. Trên cửa sổ nhỏ, dùng **Xem bàn** và **HLV** để chuyển qua lại.

Ví dụ, sau **1. f3 e5 2. g4** bạn dự tính Đen sẽ chơi **Nc6**. HLV có thể chỉ ra **Qh4#** chiếu hết ngay dọc đường chéo h4 → g3 → f2 → e1 và cho xem cách tránh từ lượt trước.

Stockfish chạy ngoại tuyến, chỉ phân tích chuỗi khi bạn yêu cầu. Đánh giá có thể thay đổi khi tính sâu hơn. Với điểm thông thường, HLV chỉ đánh dấu phương án mạnh hơn khi chênh lệch ít nhất nửa điểm. Các đòn chiếu hết được xét riêng. Dùng **F8** giữa lúc phân tích sẽ ngừng tính và giữ chuỗi thử. Bấm **Thử lại** khi mở lại cửa sổ.

### Vẽ nước đi và khoanh ô trên bàn thường

1. **Giữ chuột phải** trên một quân của bạn hoặc đối thủ. Vòng tròn nhỏ đánh dấu ô đi tới, vòng lớn đánh dấu nước bắt quân. Kéo tới đích rồi thả để vẽ. Quân cờ vẫn đứng yên.
2. Mũi tên chỉ được vẽ từ quân cờ đến ô hợp lệ trong thế hiện tại. Để hủy, kéo về ô ban đầu, thả ra ngoài bàn, thả ở ô sai hoặc nhấn **Esc**. Bạn vẫn có thể **bấm phải** để khoanh bất kỳ ô nào, kể cả ô trống.
3. Màu xanh dương dành cho quân bạn, đỏ dành cho đối thủ, vàng dành cho ô trống. Giữ **Shift** khi bắt đầu vẽ để chọn đỏ hoặc **Ctrl** để chọn xanh. Đổi màu vẫn phải theo đúng luật.

Tốt chỉ bắt chéo, kể cả bắt qua đường hợp lệ. Vẽ đến hàng phong cấp sẽ tạo một mũi tên, không mở hộp chọn quân. Để vẽ nhập thành, kéo từ vua đến ô đích của vua. Xe, tượng và hậu dừng ở quân chắn đầu tiên. Mã đi chữ L và có thể nhảy qua quân khác. Các nước khiến vua bên mình bị chiếu đều bị loại.

Nếu vẽ từ quân của bên chưa đến lượt, ứng dụng giả sử bên đó được đi ngay như trong **Đường đi**. Không thể giả định đổi lượt khi một bên đang bị chiếu. Khi đó chỉ bên bị chiếu mới vẽ được các nước giải chiếu. **Kiểm soát** vẫn hiển thị cả ô được bảo vệ và đường của quân bị ghim nên có thể khác các ô đi được.

Các mũi tên chung đoạn được tách sang hai bên. Khi nét vẽ trùng với đường kiểm soát hoặc gợi ý, bàn ưu tiên nét vẽ tay. Phần đường chữ L đi qua quân khác được làm mờ.

### Tẩy và khôi phục nét

- **Xóa nhanh một nét** bằng cách vẽ lại cùng đường, cùng màu hoặc bấm phải lần nữa trên ô đã khoanh.
- **Tẩy nét** trên thanh đầu mở công cụ chỉnh sửa. Trong cửa sổ nhỏ, chọn biểu tượng cục tẩy. Rê chuột để nét cần xóa đổi sang màu cam, kiểm tra tọa độ ngay dưới bàn rồi bấm trái. Với hai nét cắt nhau, chọn phần riêng của nét cần xóa. Các đường tự động tạm ẩn và bấm trái sẽ không đi quân.
- **Hoàn tác** và **Làm lại** dưới bàn chỉ tác động đến nét vẽ. **Xóa hết** có thể được hoàn tác một lần để lấy lại cả nhóm nét. Sau khi xóa hết, bạn vẫn có thể mở lại tẩy để khôi phục. Bấm **Xong** hoặc **Esc** để tiếp tục chơi.
- Nét vẽ và tối đa 100 thao tác gần nhất được giữ khi xoay bàn hoặc thu gọn cửa sổ. Khi đổi thế cờ, đổi bên, chuyển ván hoặc đổi bài, ứng dụng xóa các nét và lịch sử chỉnh sửa. Nét vẽ không lưu vào ván.

### Bản đồ và đường đi

Để dừng thao tác đi quân và phân tích chi tiết, mở **☰ → Bản đồ kiểm soát**. Bấm **Trở về** hoặc **Esc** để tiếp tục chơi. Lựa chọn Kiểm soát trước đó vẫn được giữ.

- **Bản đồ** hiển thị vạch màu dưới các ô được kiểm soát. Hai vạch trên một ô nghĩa là cả hai bên cùng nhắm tới ô đó. Rê chuột qua một ô để xem các đường tấn công và bảo vệ. Bấm để giữ, bấm lại để bỏ chọn. Bấm tên một bên để lọc rồi bấm lại để xem cả hai.
- **Đường đi** cho xem các ô một quân có thể tới. Chọn quân của bạn hoặc đối thủ rồi rê qua từng đích. Viền cam báo rằng quân vừa đi có thể bị bắt ngay. Mũi tên ngược phía cho thấy quân nào có thể bắt sau nước giả định. Dấu × trong danh sách là nước bắt quân. Với xe, tượng và hậu, các vòng tròn trên cùng một mũi tên là các đích khác nhau. Nếu bạn chọn quân của bên chưa đến lượt, ứng dụng giả định bên đó được đi ngay, không cho bắt qua đường và không giả định đổi lượt khi một vua đang bị chiếu.
- **Đe dọa** vẽ các đường nhắm trực tiếp vào quân của bên kia. Chọn quân bất kỳ để xem riêng các đường từ nó và hướng tới nó. Tốt kiểm soát ô chéo. Quân bị ghim vẫn có thể kiểm soát ô dù không được di chuyển tới đó. Muốn biết một quân có thể bắt hợp lệ hay không, hãy kiểm tra trong **Đường đi**.

Ví dụ, nếu Trắng có hậu h5 và tượng c4 cùng nhắm tốt f7, chọn f7 trên bản đồ để thấy cả hai đường tấn công cùng các quân bảo vệ tốt. Sau đó chuyển sang **Đường đi**, chọn hậu h5 rồi rê tới f7 để xem quân nào có thể bắt hậu tại đó.

## Tập chơi

**Tự đánh** là mặc định cho bản mới. Khi nâng cấp, chế độ gợi ý tự động và xem trước của bản cũ được tắt. Ván thật, màu quân và cấp độ được giữ nguyên. Sau mỗi lượt, ứng dụng chỉ chấm các nước đã đi và cho biết bên nào đang có ưu thế. Bấm một dòng để chủ động phân tích. Bấm **Gợi ý** một lần để nhận câu hỏi gợi mở, lần thứ hai để xem nước đề xuất và mũi tên. Đi nước tiếp theo sẽ đóng gợi ý. Chọn **Có HLV** để trở lại hướng dẫn tự động. Tắt **Tùy chỉnh → Chấm khi tự đánh** nếu muốn ẩn cả điểm lẫn nhãn.

Trong chế độ Tự đánh, thanh ưu thế và điểm dưới mỗi nhãn luôn lấy góc nhìn Trắng, kể cả khi xoay bàn. Dấu cộng nghiêng về Trắng, dấu trừ nghiêng về Đen. M1 là có thể chiếu hết trong một nước. Nhãn ★ là lựa chọn đầu của Stockfish hoặc chiếu hết, ✓ là rất tốt hoặc tốt, ?! là chưa tối ưu, ? là sai lầm, ?? là sai lầm lớn hoặc để lộ chiếu hết. Điểm chấm nhanh dùng Stockfish 19 Lite với 40.000 nút tìm kiếm và ngưỡng riêng của ứng dụng. Bấm vào nước để xem phân tích chi tiết có thể cho kết quả khác do thời gian tìm kiếm khác nhau.

**Đổi màu quân** ngay cạnh chữ **Bạn** trên bàn cờ. Chọn **Đen** để máy đi trước. Nếu ván đã bắt đầu, chọn **Đổi bên trong ván này** để giữ thế cờ, hoặc chọn **Ván mới** để chơi lại từ đầu. Ở cửa sổ nhỏ, bấm tên màu quân trên thanh tiêu đề. Nút Xoay chỉ đổi góc nhìn.

**Có HLV** tách nước máy đã đi, cảnh báo nếu có và nước đề xuất cho bạn. Chọn **Chỉ trên bàn** để xem mũi tên hoặc **Xem tiếp** để bước qua tình huống giả định. Mở **Giải thích thêm** để đọc lý do chi tiết. Phần điểm số nằm trong mục có thể mở khi xem lại hoặc thử nước.

1. Chọn **Ván mới**, màu quân và một trong 8 cấp. Cấp 1–4 có thêm nước ngẫu nhiên ngoài lựa chọn của Stockfish. Cấp 5–8 dùng mức kỹ năng và thời gian tính tăng dần. Đây là cấp nội bộ, không quy đổi Elo.
2. Mở **Học cờ** để đọc luật và chơi 11 bài nhỏ. Ván đang chơi vẫn giữ nguyên. Nhấn **Gợi ý** trong bài để xem mũi tên chỉ nước cần thực hiện. Bài có mục tiêu cụ thể nên có thể có nước khác hợp lệ nhưng không đúng bài.
3. Bật **Xem trước khi đi** ở đáy bảng HLV. Bấm quân rồi bấm đích, hoặc kéo thả. Đọc mục đích, phản đòn và phương án khác. **Thử lại** trả về vị trí gốc. **Đi nước này** mới đưa nước vào ván. Khi thu nhỏ, thao tác thử nước mở rộng cửa sổ để đọc.
4. Chọn một biến và dùng mũi tên lùi, tiến để xem từng bước. Mũi tên vàng là gợi ý, xanh là nước đang xem. Dùng **Trở lại phân tích** để trở về.
5. Sau lượt máy, xem cảnh báo nguy cơ nếu có. Chú ý phân biệt phản đòn dự kiến với nước máy thực sự đi. Trong **Nước đi**, chọn bất kỳ nước của cả hai bên để xem lại và phân tích. Có thể chép PGN trước khi bắt đầu ván khác.
6. HLV và Nước đi hiển thị tên khai cuộc và mục đích chính. Bấm thẻ để xem cách đáp theo màu quân bạn đang cầm.

## Tổng kết ván và sửa lỗi

Khi có kết quả thắng, thua hoặc hòa, mở **Tổng kết**. Ở cửa sổ nhỏ, bấm **Tổng kết** dưới bàn cờ để mở rộng. Stockfish tận dụng các vị trí đã chấm và tính tiếp những vị trí còn thiếu, kể cả khi bạn đã tắt chấm trong lúc chơi. Ẩn hoặc tạm dừng sẽ ngắt phân tích. Hiện lại để tiếp tục.

1. Bảng mở ở màu quân bạn cầm. Chọn **Trắng** hoặc **Đen** để xem riêng các nước chưa tối ưu, sai lầm và lỗi lớn của bên đó. Mở **Diễn biến ưu thế** để xem bên nào có lợi qua từng lượt.
2. Bấm **Thử lại** cạnh một lỗi hoặc **Luyện lại** để lần lượt sửa các lỗi. Bàn cờ trở về thời điểm ngay trước nước sai. Bạn có thể thử mà chưa xem đáp án. Chỉ bấm **Gợi ý** nếu cần.
3. Khi bạn đi, HLV chấm nước mới. Nước tốt nhất, nước chiếu hết và các lựa chọn khác đủ tốt đều được chấp nhận. Nếu vẫn sai, bấm **Đi lại** để thử tiếp. Dấu ✓ cho biết bạn đã sửa được lỗi. **Lỗi tiếp** chuyển sang một vị trí chưa sửa.
4. Chọn **Vì sao?** để xem giải thích ngay. Dùng **Xem trên bàn** trong từng thẻ để so sánh nước cũ và phương án đề xuất. Nút **Trước**, **Sau** hoặc hai phím mũi tên cho xem từng bước trong biến minh họa. Phản đòn Stockfish tìm được có thể khác nước đối thủ đã chọn trong ván.
5. **Tổng kết** đưa bạn về kết quả gốc. Các nước luyện lại không thay đổi ván, độ chính xác ban đầu hay PGN. **Xem từ đầu** phát lại ván thật từng nước. **Lùi nước** sau khi ván hiện tại kết thúc cho phép chơi tiếp từ một vị trí trước đó. Kết quả ban đầu vẫn có trong lịch sử.

Độ chính xác là ước tính riêng của Cờ Nhỏ, có thể khác Chess.com. Đây là trung bình điểm từng nước theo màu quân, không phải xác suất thắng. Nước đầu bảng của Stockfish hoặc nước chiếu hết được 100 điểm. Các nước khác giảm theo phần lợi thế đã mất, với mức giảm nhẹ hơn khi một bên đã hơn rất xa. Nước bỏ lỡ đòn chiếu hết và nước để lộ chiếu hết có mức phạt tối thiểu. Kết quả chỉ xuất hiện sau khi chấm đủ các vị trí.

## Lịch sử ván

Bấm **Lịch sử ván** trên thanh đầu. Nếu đang ở cửa sổ nhỏ, bấm nút mở rộng cạnh nút ẩn nhanh. Ván mới nhất nằm trên cùng. Bạn có thể tìm theo ngày, mã hoặc tên khai cuộc, màu quân và cấp độ, hoặc lọc theo kết quả. **Cần sửa** liệt kê những ván đã phân tích mà màu quân bạn cầm còn lỗi chưa sửa.

- Ứng dụng tự lưu khi ván kết thúc. Nếu bấm bắt đầu ván mới khi ván trước đã có nước đi, ván trước được ghi là **Dở dang**. Các bài tập, nước thử và việc xem lại không tạo thêm ván.
- Chọn một ván để xem **Tổng kết**, **Nước đi** hoặc **Xem từ đầu**. Nếu lần trước chưa kịp chấm xong, Stockfish sẽ phân tích khi bạn mở ván đó. Bấm **Thử lại** để tự sửa lỗi trên bàn cờ. Mỗi ván lưu kết quả phân tích và tiến độ riêng.
- Bấm **Ván hiện tại** để trở lại bàn đang chơi, hoặc **Ván khác** để chọn tiếp. Mở ván cũ không thay thế ván hiện tại. Dùng **Chép PGN** nếu muốn lưu biên bản ở nơi khác.
- Lần đầu nâng cấp, ứng dụng có thể đưa ván đã kết thúc còn trên máy vào lịch sử với thời điểm ghi nhận khi nâng cấp. Những ván bị bản cũ ghi đè từ trước không thể khôi phục.

## Luyện lỗi ngẫu nhiên

Mở **Học cờ** hoặc **Lịch sử ván**, chọn **Luyện lỗi ngẫu nhiên**. Chế độ này lấy lỗi của bạn từ toàn bộ các ván đã lưu, kể cả ván dở dang. Bộ lọc trong danh sách lịch sử không giới hạn lượt tập.

1. Stockfish dùng lại kết quả có sẵn và tự chấm các ván còn thiếu. Chờ chấm xong rồi bấm **Bắt đầu** để lấy đủ các ván, hoặc chọn **Tập ngay** với các thế đã có. Có thể chấm tiếp sau lượt tập.
2. **Hôm nay** trộn các lỗi chưa sửa với những thế đã đến hạn ôn. Chọn **Chưa sửa** để tập trung sửa lỗi hoặc **Đến hạn** để kiểm tra trí nhớ. Nếu cùng thế xuất hiện trong nhiều ván, ứng dụng chọn một ván làm nguồn cho mỗi lượt tập và lưu tiến độ riêng cho ván đó.
3. Bàn cờ xoay theo màu quân của bạn. Mỗi lần thế cờ xuất hiện, hãy thử tự đi ngay từ đầu. Mỗi lần xuất hiện chỉ được tính một lần. Khi bạn tự giải đúng **3 lần liên tiếp** ở ba lần gặp riêng biệt, thế đó mới được đánh dấu **Đã sửa**. Thanh tiến độ trên bảng HLV hiển thị chuỗi riêng của từng thế.
4. Đi sai, bấm **Gợi ý** hay mở **Vì sao sai?** sẽ đưa chuỗi về 0. Bạn vẫn có thể bấm **Đi lại** để tập ngay với HLV. Việc đi lại cùng lần gặp không làm tăng chuỗi. Chọn **Thế tiếp** để tiếp tục. Thế vừa mắc lỗi sẽ quay lại sau 3 thế khác. Nếu còn ít hơn 3 thế, bạn sẽ gặp lại sớm hơn. Khi chỉ còn một thế, bấm **Kết quả** rồi **Tập tiếp** để ôn tiếp ở lượt mới.
5. **Bỏ qua** khi chưa thử sẽ giữ nguyên chuỗi và để thế đó cho lượt tập sau. Cuối lượt, xem số thế đã sửa và chọn **Tập tiếp** để ôn những thế còn thiếu. **Trở về** đưa bạn về màn hình trước khi tập. Tiến độ của từng thế vẫn được lưu khi thoát ứng dụng. Điểm và các nước đi của ván gốc vẫn giữ nguyên.

### Lịch ôn trí nhớ

Sau khi sửa xong một thế, bạn sẽ gặp lại thế đó sau **1 ngày**. Tự giải đúng ở lần ôn đầu tiên sẽ hẹn lần tiếp theo sau **3 ngày**. Từ lần ôn sau đó, mỗi lần tự giải đúng sẽ hẹn lại sau **7 ngày**. Mỗi mốc được tính từ lúc bạn thực sự giải đúng, mỗi ngày tương ứng 24 giờ. Ví dụ, nếu sửa xong vào sáng thứ Hai và ôn đúng giờ, bạn sẽ gặp lại thế đó vào sáng thứ Ba, thứ Sáu và các thứ Sáu tiếp theo.

- Xem **Lần ôn kế tiếp** trong màn hình luyện lỗi. Mở ứng dụng muộn vẫn thấy các thế quá hạn. **Bỏ qua** giữ nguyên lịch để bạn có thể ôn sau. Ứng dụng không gửi thông báo ra ngoài cửa sổ chơi cờ.
- Trong bài **Ôn trí nhớ**, đi sai, dùng gợi ý hoặc xem lời giải sẽ xóa mốc ôn cũ, đặt lại 0/3 và đưa thế đó vào **Chưa sửa**. Khi bạn tự giải đúng 3 lần liên tiếp ở những lần gặp riêng biệt, lịch sẽ bắt đầu lại từ 1 ngày.
- Các lỗi đã đánh dấu sửa ở bản cũ nhưng chưa có lịch được đưa vào **Đến hạn** ngay lần đầu. Nếu tự giải đúng, lần ôn tiếp theo sẽ là 1 ngày sau. Khi có chuỗi đang luyện dở, thử lại riêng trong tổng kết ván sẽ giữ nguyên chuỗi đó.

Với ván mới, ứng dụng ghi nhận từng nước người chơi thực hiện kể cả khi đổi bên giữa ván. Các ván lưu bằng phiên bản cũ chỉ có thông tin màu quân sau cùng, nên ứng dụng lấy lỗi theo màu đó.

## Luyện khai cuộc

Chọn **Học cờ → Luyện khai cuộc**, nhập tên tiếng Anh, mã ECO hoặc chuỗi nước đi rồi chọn biến. Đường này ẩn đáp án trong kết quả tìm kiếm. Nếu đang xem một thẻ khai cuộc trong HLV hoặc thư viện, bấm **Luyện tập** ngay trên thẻ.

1. Chọn **Trắng** hoặc **Đen**. Máy tự đi mỗi khi tới lượt của bên kia. Bài tập sử dụng bàn cờ riêng và không ghi nước luyện tập vào ván đang chơi.
2. **Từ đầu** bắt đầu ở vị trí xuất phát. Máy theo đúng chuỗi gốc, rồi chuyển sang đoạn đối phó ngắn do Stockfish tính sẵn. **Tập đối phó** bỏ qua phần mở đầu và đặt sẵn vị trí. Trong hai biến chiếu hết, bên tấn công tập kết thúc ván và bên phòng thủ tập đổi nước để tránh bẫy.
3. Bấm **Gợi ý** để xem mũi tên và lý do. Nếu đi khác mẫu, bàn cờ tự giữ nguyên vị trí trước đó. HLV giải thích nước mẫu, so sánh hai nước bằng Stockfish và cho biết một cách phản công. Có thể đi lại ngay hoặc bấm **Chỉ cách đi lại**. Nước hợp lệ khác biến có thể vẫn là lựa chọn tốt, nhưng cần đi đúng chuỗi để hoàn thành bài. So sánh ngắn của máy chỉ mang tính tham khảo.
4. **Đi lại** hoặc **Ctrl+Z** lùi về lượt của bạn. **Đổi bên** bắt đầu lại bài với màu kia sau khi xác nhận. **Về ván** thoát luyện tập. Dùng F8 để tạm ẩn và giữ nguyên bài.
5. Kết quả đếm số vị trí đã đi đúng ngay lần đầu và không xem gợi ý. Chọn **Ôn từ chỗ sai đầu tiên** để tiếp tục luyện từ đó. Khi đóng hẳn ứng dụng, bài đang tập và kết quả tạm thời không được lưu.

Kiểm tra logic bằng `node tests/practice.mjs` với 3.865 biến × 2 màu × 2 cách bắt đầu. Kịch bản `node tests/ui.mjs` kiểm tra các thao tác tương tác, đi sai, xem hướng dẫn, đổi bên, tập lại và quay về ván thật.

## Thư viện khai cuộc

Mở **Học cờ → Thư viện khai cuộc**. Tìm theo mã ECO như B90, tên tiếng Anh như Najdorf hoặc nước đi như e4 c5. 3.865 chuỗi nước trong 149 nhóm có thể trùng tên, nên hãy xem cả thứ tự nước khi chọn biến. Ứng dụng nhận diện theo chuỗi nước đã đi, chưa gộp các thứ tự khác nhau dẫn tới cùng thế.

- Mỗi thẻ nêu ý đồ chung và, với chuỗi dài hơn một lượt, giải thích nước nhận diện biến. Các biến cùng họ có thể chung mục tiêu. Lời giải thích kết hợp nội dung theo nhóm với phân tích quân và ô của thế cụ thể.
- **Trắng / Đen** đổi góc học. Màu mặc định là bên bạn cầm. Chọn màu khác trong bài chỉ thay đổi ví dụ và góc nhìn, không đổi màu trong ván thật.
- **Ví dụ từng nước** phát lại chuỗi gốc Lichess. Dùng Trước, Sau, phím mũi tên hoặc bấm một nước trong danh sách. Mốc Stockfish đánh dấu phần tiếp diễn do máy tính.
- **Cách đối phó** nhảy tới nước của bên bạn chọn. Nếu đối phương đi trước, màn hình giải thích giả định cụ thể để bạn biết khi nào dùng nước đáp. Bấm Trước để kiểm tra nước của đối phương và Sau để xem phản ứng dự kiến. Với hai chuỗi chiếu hết, xem ví dụ để hiểu bẫy và mở cách đối phó để tìm chỗ đổi nước trước khi bị chiếu hết.
- **Ý đồ & đối phó** mở lại thẻ. **Trở lại** rời bài minh họa. Ván thật không thay đổi. Nếu ván đã rẽ sang thế khác, dùng Gợi ý để tính nước ở vị trí hiện tại.

Các nhánh đáp là ví dụ ngắn được tính sẵn bằng Stockfish 19 Lite ngoại tuyến, ngân sách 30.000 nút mỗi lượt tìm. Chúng không phải đáp án duy nhất hay khuyến nghị bắt buộc. Dữ liệu trong vendor/replies.json. Dùng `node tests/book.mjs` để kiểm tra toàn bộ chuỗi và đáp án hai màu. Dùng `node prepare-lines.mjs --all` nếu muốn tính lại, sau đó dựng lại ứng dụng.

## Cách đọc kết quả

Riêng khi xem phân tích chi tiết một nước hoặc thử nước, điểm trước/sau lấy góc nhìn của bên vừa đi như ghi trong bảng. 1,00 tương đương khoảng một tốt, không phải cam kết thắng quân. Giá trị vật chất trong biến là tổng giá trị quân bắt và phong cấp, không tính lợi thế thế trận. Đánh giá, nhãn nước và các biến có thể thay đổi nếu cho engine tính lâu hơn.

Stockfish 19 Lite một luồng chạy trong Web Worker. Khi xem trước, ứng dụng so sánh lựa chọn hàng đầu trước khi đi với phản ứng của đối thủ sau khi đi. Phần giải thích bằng tiếng Việt do quy tắc trên bàn cờ sinh ra dựa vào kiểm soát ô, bắt lại, an toàn vua, phát triển quân, phương án của engine và các bài học viết sẵn. Cảnh báo quét đòn chiếu hết một nước và một số nước bắt có lợi nếu đối thủ được đi ngay, bỏ qua quyền bắt qua đường giả định. Không phải mọi đe dọa dài hạn đều được nhận ra. Một quân không được bảo vệ cũng có thể là đòn thí có chủ đích.

Ván hiện tại, lịch sử, phân tích, tiến độ sửa lỗi, bài đã giải và tùy chỉnh được lưu cục bộ trong hồ sơ WebView2 ở %LOCALAPPDATA%\CoNho. Không có đồng bộ trực tuyến. Xóa hồ sơ sẽ làm mất dữ liệu. Ứng dụng không lưu nước thử, biến đang xem hay bài chưa xong. Ván hòa tự động theo chess.js, gồm lặp thế ba lần và luật 50 nước.

## Mã nguồn và dựng lại

Sau khi thay tệp Stockfish hoặc mức chấm nhanh, chạy `node prepare-grades.mjs` để cập nhật `vendor/grades.json`. Bản dựng kiểm tra mã băm của hai tệp JS và WASM cùng số nút tìm kiếm. Dùng `npm run bench:engine` để so sánh 13 thế Caro–Kann với từng phiên chạy mới, và `node tests/engine-mobile.mjs` để thử giao diện cảm ứng bằng Edge cục bộ. Các phép thử này không đo nhiệt độ hay điện năng trên điện thoại thật.

Với Node.js 24, chạy `npm ci` rồi `npm run web` để dựng trang tĩnh vào `docs/`. GitHub Pages phát hành thư mục này từ nhánh `main`. Cần dùng HTTPS hoặc localhost để thử bộ nhớ ngoại tuyến. Sau khi sửa mã nguồn, dựng lại để danh sách tệp lưu ngoại tuyến được cập nhật. Dùng `npm run test:web` trên máy có Microsoft Edge để kiểm thử bản cục bộ, hoặc `node tests/web.mjs --published` để kiểm thử bản công khai.

Trong thư mục mã nguồn có Node.js 24 và npm, chạy `npm ci`, tải Microsoft.Web.WebView2 1.0.3967.48 từ https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/1.0.3967.48/microsoft.web.webview2.1.0.3967.48.nupkg và giải nén vào vendor/web nếu chưa có. Dùng PowerShell chạy `.\build.ps1`. Dữ liệu a.tsv đến e.tsv nằm trong vendor, lấy từ https://github.com/lichess-org/chess-openings . Dùng `npm test` kiểm tra luật, bài tập và cảnh báo. `node tests/ui.mjs` kiểm tra giao diện bằng Edge cục bộ. Tham số `--smoke` chạy thử WebView2 trên hồ sơ thử nghiệm, ghi dist/smoke.txt và tự đóng.

Mã ứng dụng phát hành theo GPL-3.0-only, xem [LICENSE](LICENSE) cho toàn văn GPLv3. Xem [giấy phép thành phần web](docs/licenses/) và [mã nguồn Stockfish.js](https://github.com/nmrugg/stockfish.js) của gói stockfish 19.0.2. Bản Windows có thêm tệp giấy phép trong thư mục licenses.

- Stockfish và Stockfish.js 19 Lite single, gói npm stockfish 19.0.2, GPLv3. https://github.com/official-stockfish/Stockfish và https://github.com/nmrugg/stockfish.js
- chess.js 1.4.0, BSD-2-Clause. https://github.com/jhlywa/chess.js
- Lichess chess-openings, CC0. https://github.com/lichess-org/chess-openings
- Hình quân cờ Cburnett của Colin M.L. Burnett qua @lichess-org/chessground, GPL v3. https://github.com/lichess-org/chessground
- Biểu tượng Lucide, ISC và MIT. https://github.com/lucide-icons/lucide
- Be Vietnam Pro qua Fontsource, SIL Open Font License. https://fontsource.org/fonts/be-vietnam-pro
- Microsoft Edge WebView2 SDK. Xem WebView2-LICENSE.txt và WebView2-NOTICE.txt.
