import {names,other,side} from './coach.mjs'

// Motifs must be visible on the board. The opening label is intentionally
// absent: a different move order can reach exactly the same position.
export function readStructure(g){
 const at=(s,c,type='p')=>g.get(s)?.color===c&&g.get(s)?.type===type
 const w=(s,t)=>at(s,'w',t),b=(s,t)=>at(s,'b',t),free=s=>!g.get(s)
 const board=g.board().flat().filter(Boolean),pawns=board.filter(p=>p.type==='p')
 const file=(c,f)=>pawns.some(p=>p.color===c&&p.square[0]===f)
 const pair=(topic,white,black)=>({topic,w:white,b:black})
 const attacks=(s,t)=>!!g.get(s)&&g.attackers(t,g.get(s).color).includes(s)
 const french=b('e6')&&b('d5')
 const center=w('e4')&&w('d4')
 const kings=['w','b'].map(c=>board.find(p=>p.type==='k'&&p.color===c).square)
 const wings=kings.map(s=>'abc'.includes(s[0])?-1:'fgh'.includes(s[0])?1:0)
 const opposite=wings[0]*wings[1]===-1
 if(opposite&&board.filter(p=>p.type==='q').length===2){
  const chase=i=>{
   const target=kings[1-i],files=wings[1-i]<0?'a, b, c':'f, g, h'
   const front=pawns.filter(p=>p.color===(i?'b':'w')&&files.includes(p.square[0])).map(p=>p.square)
   return 'Vua đối thủ ở '+target+'. '+(front.length?'So sánh tốc độ mở đường bằng tốt '+front.join(', ')+' với thời gian cần để bảo vệ vua '+kings[i]+'.':'Tìm cột cho xe ở cánh đó, đồng thời kiểm tra nước chiếu về phía vua '+kings[i]+'.')
  }
  return pair('Hai vua ở hai cánh',chase(0),chase(1))
 }
 if(b('b4','b')&&w('c3','n')&&attacks('b4','c3')){
  const pinned=w('e1','k')&&free('d2')
  const key=attacks('c3','e4')&&w('e4')?'e4':'d5'
  return pair(pinned?'Tượng b4 ghim mã c3':'Tượng b4 ép mã c3',
   (pinned?'Mã c3 chưa thể rời chỗ vì vua e1 sẽ bị chiếu. ':'')+'Nếu Đen đổi trên c3, xem quân nào bắt lại và ai sẽ giữ '+key+'. Đôi tượng có giá trị hơn khi thế cờ mở.',
   'Tính cách Trắng bắt lại ở c3 trước khi đổi tượng. '+(w('b2')?'Nếu tốt b bắt vào, tìm cách ép các tốt trên cột c.':'Nếu Trắng bắt bằng quân, bạn có thực sự tạo được điểm yếu không?'))
 }
 if(w('g5','b')&&b('f6','n')&&attacks('g5','f6')&&free('e7')&&b('d8','q'))
  return pair('Mã f6 đứng trước hậu d8','Mã f6 che hậu. Tìm cách tăng áp lực lên mã bằng tốt hoặc quân khác trước khi quyết định đổi tượng.','Nếu mã f6 rời chỗ, tượng g5 nhìn thẳng tới hậu d8. So sánh che ở e7 với đưa hậu khỏi đường chéo.')
 if(w('b5','b')&&b('c6','n')&&attacks('b5','c6'))
  return pair('Tượng b5 nhắm mã c6',
   (b('e5')?'Mã c6 giữ e5. Đừng mặc định đổi mã xong là ăn được tốt. Tính nước phản công sau khi bạn bắt e5.':'Trước khi đổi, so sánh cấu trúc tốt sau từng cách Đen bắt lại ở c6.'),
   'Nếu Trắng đổi tượng lấy mã, hãy chọn cách bắt lại giúp mở đường cho quân khác.'+(b('e5')?' Kiểm tra xem e5 còn ai bảo vệ.':' Cân nhắc dùng đôi tượng khi trung tâm mở.'))
 if(w('c4','b')&&attacks('c4','f7')&&b('f7')&&w('g5','n')&&attacks('g5','f7'))
  return pair('Mã g5 và tượng c4 cùng đánh f7',
   'Tính phản đòn ở d5. Nếu đường tượng c4 bị chặn, mã g5 có còn đủ hỗ trợ để bắt f7 không?',
   'F7 chịu hai mũi tấn công. Kiểm tra cách ngắt đường chéo của tượng c4 kèm đuổi quân, rồi tính nước bắt của mã g5.')
 if(w('c4','b')&&w('d3')&&b('d6')&&w('e4')&&b('e5')&&w('c3'))
  return pair('Tốt c3 hỗ trợ bước tiến d4',
   'Tốt d3 đang đỡ e4. Nếu đẩy d4, tính xem sau các nước đổi tốt, tượng c4 còn gây sức ép lên f7 không.',
   'Theo dõi cả d4 lẫn f7. Trước khi chuyển mã sang cánh vua, tính xem Trắng có mở trung tâm với nhịp không.')
 if(w('e4')&&b('e5')&&w('f3','n')&&b('c6','n')&&(w('a4','b')||w('b3','b')||w('c2','b'))){
  if(w('b3','b')&&b('b5')&&w('c3'))return pair('Tượng b3 và tốt c3',
   'Tốt c3 vừa dọn c2 cho tượng rút, vừa chuẩn bị d4. Trước khi mở trung tâm, đếm lại số quân giữ e4.',
   'Kiểm tra liệu đuổi tượng b3 có thực sự giành thời gian khi c2 đã trống. Chuẩn bị áp lực lên e4 hoặc phản công ở cánh hậu.')
  return pair('Mã c6 đang giữ e5',
   (w('a4','b')?'Tượng a4 vẫn có thể đổi lấy mã c6. ':'')+'Tính xem phá trung tâm ở d4 có hiệu quả hơn việc lấy mã. Chú ý độ an toàn của tốt e4.',
   (b('b7')?'Trước khi dùng tốt b đuổi tượng, kiểm tra ô yếu trên cánh hậu. ':'')+'Tranh e4 để hạn chế Trắng tập trung vào e5. Nếu đổi ở trung tâm, xác định bên nào dùng cột e trước.')
 }
 if(w('c3','n')&&w('f3','n')&&b('c6','n')&&b('f6','n')&&w('e4')&&b('e5')&&w('d2')&&b('d7')&&w('f1','b'))
  return pair('Bốn mã đang tranh trung tâm',
   'Hai mã đỡ và công kích hai tốt e. Chọn cách phá đối xứng bằng tượng hoặc tốt d, rồi tính xem mã nào có thể bắt lại.',
   'Khi Trắng chuyển mã hoặc đẩy tốt d, kiểm tra lại e5. Tính nước phản công vào e4 trước khi lặp lại cách chơi của Trắng.')
 if(w('f4')&&w('e4')&&b('e5'))return pair('Tốt f4 thách thức e5',
  'Nếu Đen đổi tốt ở f4, tính cách phát triển kèm giành lại tốt. Kiểm tra đường h4–e1 trước khi đưa thêm quân lên đánh.',
  'So sánh bắt f4 với phản công ở d5. Nếu nhận tốt, đừng để việc giữ nó cản trở phát triển quân nhẹ.')
 if(w('e4')&&b('e5')&&w('f3','n')&&b('d6')&&w('d2'))
  return pair('Tốt d6 đang bảo vệ e5',
   'Muốn buộc tốt d6 rời chỗ, hãy tính một đợt đổi ở d4 hoặc e5. Đừng để e4 mất bảo vệ sau khi mã f3 đổi quân.',
   'Tốt d6 giữ e5 nhưng giới hạn tượng f8 nếu tượng còn ở nhà. Cân nhắc đổi tốt ở d4 để giải phóng quân.')
 if(w('e4')&&b('e5')&&w('f3','n')&&w('d2')&&!b('f6','n')&&w('f1','b'))
  return pair('Mã f3 nhắm tốt e5',
   'Xem quân nào đang giữ e5. Nếu chưa thể lấy tốt, thêm sức ép bằng một nước phát triển hoặc chuẩn bị tranh d4.',
   'So sánh giữ e5 bằng quân nhẹ với tạo sức ép lên e4. Kiểm tra đòn ghim trên cột e trước khi bắt tốt.')
 if(w('f4')&&w('e2')&&w('d2'))
  return pair('Tốt f4 kiểm soát e5',
   'Dùng e5 làm điểm tựa cho mã. Chọn cách đỡ tốt f4 mà vẫn phát triển được tượng và không mở đường chiếu tới vua.',
   'Tranh e5 trước khi mã trắng chiếm ô này. Kiểm tra xem đổi tốt trung tâm có làm lộ đường chéo về phía vua trắng không.')
 if(w('d4')&&w('c4')&&b('c5')&&!b('d5'))
  return pair('Tốt c5 đánh vào d4',
   'Đẩy d5 sẽ lấy thêm không gian. Nếu đổi ở c5, tính xem việc rời d4 có trao cho Đen quyền kiểm soát trung tâm không.',
   'Nếu Trắng khóa bằng d5, tìm cách công kích chân chuỗi. Nếu đổi ở c5, ưu tiên lấy lại tốt kèm đưa quân vào trận.')
 if(w('d4')&&b('f6','n')&&b('d7')&&w('e2')&&free('e4')&&w('c2')&&w('c1','b'))
  return pair('Mã f6 ngăn Trắng chiếm e4 dễ dàng',
   'So sánh tranh trung tâm từ c4 với chuẩn bị e4 bằng quân nhẹ. Chọn vị trí tượng c1 trước khi khép đường chéo.',
   'Mã f6 hỗ trợ tranh e4. Chờ cách bố trí tốt c của Trắng rồi chọn tranh d4 trực tiếp hay gây sức ép từ xa.')
 if(w('f3','n')&&w('e2')&&w('d2')&&w('c2')&&free('d4')&&free('e5'))
  return pair('Mã f3 cùng kiểm soát d4 và e5',
   'Bạn vẫn có thể chọn đẩy tốt d chiếm chỗ, hoặc tranh trung tâm từ cánh bằng tốt c. Xem đối thủ đặt tốt ở đâu trước khi quyết định.',
   'Đừng nhường cả trung tâm cho mã f3. Kiểm tra quân nào sẽ đỡ tốt trung tâm nếu bạn tiến vào ô mã đang kiểm soát.')
 if(w('e4')&&b('d5')&&b('e7')&&!b('c6')&&w('d2'))
  return pair('Hai tốt e4 và d5 tấn công nhau',
   'Nếu đổi ở d5, xem Đen sẽ dùng hậu hay mã để lấy lại. Tìm một nước vừa phát triển vừa nhắm quân đó.',
   'Xác định quân bắt lại ở d5. Nếu dùng hậu, dự tính ô rút khi Trắng đưa mã ra kèm đe dọa.')
 if(w('c4','b')&&b('f7')&&attacks('c4','f7')){
  const extra=g.attackers('f7','w').filter(s=>s!=='c4')
  return pair('Sức ép lên f7',
   extra.length?'Tượng c4 cùng quân ở '+extra.join(', ')+' nhắm f7. Tính cả nước bắt lại của vua và đòn chặn đường chéo trước khi thí quân.':'Tượng c4 đang ngắm f7. Muốn thêm quân tấn công, hãy tính xem Đen có thể chặn đường chéo bằng tốt d không.',
   'Tượng c4 nhìn tới f7.'+(extra.length?' Còn có sức ép từ '+extra.join(', ')+'.':'')+' So sánh tăng phòng thủ với chặn đường c4–f7 hoặc đổi tượng.')
 }
 if(w('d4')&&w('e5')&&french){
  return pair('Chuỗi d4–e5 đối đầu e6–d5',
   'Giữ d4 vì tốt này đỡ e5. '+(b('c5')?'Tốt c5 đã tấn công d4. Tính xem nên bắt lại bằng tốt hay quân nếu Đen đổi ở đó.':'Trước khi tấn công cánh vua, kiểm tra cách tăng bảo vệ d4 nếu tốt c của Đen tiến lên.'),
   (b('c5')?'Tốt c5 đang đánh vào chân chuỗi d4. Chỉ đổi khi bạn biết sẽ ép quân bắt lại bằng cách nào.':'Tìm cách công kích d4 để làm yếu cả e5.')+(b('c8','b')?' Tốt e6 đang hạn chế tượng c8.':''))
 }
 if(w('d5')&&w('e4')&&b('e5')&&b('d6')){
  const race=w('c4')&&free('c5'),blocked=b('f6','n')
  return pair('Trung tâm đã khóa ở d5 và e5',
   (race?'Tính lúc tiến tốt c4 để công kích d6.':'Tìm cách tăng sức ép lên d6 ở cánh hậu.')+' So sánh tốc độ đó với đợt tiến tốt cánh vua của Đen.',
   (blocked&&b('f7')?'Mã f6 đang chắn tốt f. Cân nhắc ô chuyển mã trước khi tính đòn phá ở f5.':'Tìm cách gây sức ép lên e4 từ cánh vua.')+' Đừng để Trắng mở cánh hậu trước khi bạn kịp tạo đối trọng.')
 }
 if(w('d4')&&b('d5')&&b('c6')&&!file('w','c')&&!file('b','e')){
  return pair('Cột c nửa mở cho Trắng',
   (file('w','b')?'Tốt b có thể tiến để gây sức ép lên c6 nếu được hỗ trợ.':'Dùng cột c để hướng xe vào c6.')+' So sánh với phá trung tâm khi Đen dồn quân sang giữ cánh hậu.',
   'Trắng có thể đánh vào c6. Tìm phản công trên cột e hoặc chuẩn bị giải phóng tốt c6 mà không bỏ rơi d5.')
 }
 if(w('d4')&&w('c4')&&b('d5')&&(b('c6')||b('e6'))){
  if(b('c6')&&b('e6'))return pair('Hai tốt c6 và e6 cùng đỡ d5',
   'Đổi trên d5 chưa chắc phá được trung tâm. Xem cách chuẩn bị e4 và kiểm tra liệu Đen có thể lấy c4 rồi giữ bằng tốt b.',
   'Hai tốt giữ d5 nhưng cũng chiếm chỗ của quân nhẹ. '+(b('c8','b')?'Chọn cách mở đường cho tượng c8 trước khi khóa thêm tốt.':'Tính lúc mở trung tâm để quân nhẹ có đường hoạt động.'))
  return pair('Tốt c4 và d5 có thể đổi nhau',
   'Nếu đổi c4 lấy d5, Đen có thể bắt lại bằng tốt '+(b('c6')?'c6':'e6')+'. Hãy xác định cột nào xe của bạn có thể dùng sau đó.',
   (b('c6')?'Tốt c6 đỡ d5. '+(b('c8','b')?'Cân nhắc đưa tượng c8 ra trước khi khép đường chéo.':'Tính bước tiến tiếp theo của tốt c nếu trung tâm mở.'):'Tốt e6 đỡ d5. Xem đổi tốt ở c4 có giúp giải phóng các quân phía sau hay giúp Trắng phát triển tượng.'))
 }
 if(w('d4')&&b('c4')&&!file('w','c'))
  return pair('Tốt đen đã tới c4',
   'So sánh lấy lại tốt c4 với mở rộng ở trung tâm. Đừng cho Đen đủ thời gian củng cố tốt này mà không phải trả giá.',
   'Đừng chỉ đếm tốt hơn ở c4. So sánh việc giữ tốt bằng quân khác với dùng thời gian đó để đánh vào d4.')
 if(w('f4','b')&&w('d4')&&(w('e3')||w('e2'))){
  return pair('Tượng f4 ở ngoài chuỗi tốt',
   'Tượng f4 đã hoạt động. '+(w('b2')?'Kiểm tra b2 khi Đen đưa hậu sang cánh hậu. ':'')+'Dùng các quân nhẹ phối hợp tranh e5, tránh đẩy tốt khi d4 thiếu bảo vệ.',
   (b('c5')?'Tốt c5 đang thách thức d4.':'Tìm cách đánh d4 bằng tốt c.')+(w('b2')?' Cân nhắc gây sức ép đồng thời lên b2 để buộc Trắng chia quân phòng thủ.':' Xem có thể đổi tượng f4 mà vẫn giữ trung tâm không.'))
 }
 if(w('d5')&&b('d6')&&!file('b','c')&&file('w','e')&&!b('e5'))return pair('Tốt d5 chặn bước tốt d6',
  'Tận dụng không gian phía sau d5 để chuẩn bị đánh vào d6. Kiểm tra đòn mở cánh hậu bằng tốt b trước khi dồn quân sang cánh vua.',
  'Tránh để d6 thành mục tiêu cố định. Tìm cách đổi tốt ở cánh hậu nhằm mở cột cho xe và giảm sức ép ở trung tâm.')
 if(w('c4')&&b('c5')&&!w('d4')&&!b('d5'))return pair('Hai tốt c đối xứng',
  'Tốt c4 khống chế d5. So sánh phá trung tâm ở d4 với giữ căng thẳng để bố trí quân nhằm vào d5.',
  'Tốt c5 hạn chế d4. Kiểm tra xem khi Trắng đẩy tốt d, đổi c5 có giúp mã Trắng vào trung tâm với nhịp không.')
 if(w('e4')&&b('f4')&&!file('w','f'))return pair('Cột f nửa mở cho Trắng',
  'Cân nhắc đưa xe lên cột f sau khi vua an toàn. So sánh việc lấy lại tốt f4 với mở đường cho quân nhẹ ở trung tâm.',
  'Trắng sẽ tìm cách dùng cột f. Cân nhắc trả tốt f4 để đổi bớt quân tấn công và đưa vua tới nơi an toàn.')
 if(b('d5','q')&&w('b1','n')&&free('c3'))
  return pair('Hậu đen đứng trên d5','Mã b1 có thể nhắm d5 từ c3. Kiểm tra xem phát triển mã có đồng thời buộc hậu đổi chỗ không.','Chuẩn bị ô lui cho hậu d5 nếu mã trắng lên c3. Ưu tiên ô không cản đường tượng hoặc mã.')
 if(b('c5')&&w('e4')&&w('c3'))return pair('Tốt c3 chuẩn bị tranh d4',
  'Sau khi đổi tốt ở d4, tốt c3 có thể hỗ trợ tái chiếm. Tính xem tốt d có trở thành mục tiêu nếu tiếp tục đổi tốt e.',
  'Trắng đã dành một nhịp cho c3 và chưa thể đưa mã b1 lên đó. Thử thách e4 trước khi Trắng xây xong trung tâm.')
 if(b('c5')&&w('e4')&&w('d2')){
  return pair('Tốt c5 của Đen khống chế d4',
   'Nếu đẩy d4, dự tính quân sẽ bắt lại sau khi tốt c5 đổi vào. Giữ tốt d ở nhà cũng cho phép bạn chuẩn bị chơi ở cánh vua.',
   'Tính xem đổi c5 lấy tốt d có cho bạn cột c hữu ích hay chỉ giúp mã Trắng vào d4. Luôn giữ một cách phản công ở trung tâm.')
 }
 if(!file('b','c')&&!file('w','d')&&w('e4')&&file('b','d')){
  if(w('c4'))return pair('Hai tốt c4 và e4 cùng giữ d5','Dùng quyền kiểm soát d5 để hạn chế Đen. Chú ý cả hai tốt c4 và e4 trước khi đổi quân nhẹ.','Tìm cách đổi một quân giữ d5 hoặc làm lung lay tốt c4. Tránh đẩy tốt d khi chưa đủ quân hỗ trợ.')
  if(b('g7','b')||b('g6'))return pair('Đường chéo g7–a1 và cột c',
   'Xem quân nào trên đường chéo g7–a1 sẽ chịu áp lực nếu trung tâm mở. So sánh đổi tượng ô đen với giữ quân tấn công.',
   'Phối hợp sức ép dọc cột c với đường chéo g7–a1.'+(b('f6','n')?' Mã f6 còn chắn đường chéo, hãy tính xem khi mã rời đi, mục tiêu nào sẽ lộ ra.':' Kiểm tra thời điểm đẩy tốt d để mở trung tâm.'))
  if(b('e5')&&free('d5')&&!b('e6'))return pair('Ô d5 thiếu tốt c và e đen kiểm soát',
   'Xem mã nào đi tới d5 được bảo vệ bởi tốt e4. Nếu Đen đổi mã, cân nhắc bắt lại bằng quân để giữ sức ép.',
   'Tốt e5 không còn kiểm soát d5. Hạn chế mã trắng vào đó bằng quân nhẹ hoặc chuẩn bị đẩy tốt d khi được hỗ trợ.')
  if(b('a6')&&b('d6')&&b('e7')&&free('e6')&&free('e5'))return pair('Tốt a6 giữ b5, tốt e đen chưa tiến',
   'Tính nơi đặt tượng c1 theo hai khả năng Đen tiến tốt e một hoặc hai ô. Nếu chọn nhập thành xa, chú ý tốc độ phản công ở cánh hậu.',
   'Tốt a6 hạn chế quân trắng tới b5. So sánh e6 để giữ d5 với e5 để giành không gian nhưng để lại điểm yếu trên d5.')
  return pair('Cột d cho Trắng, cột c cho Đen',
   'Trên cột d không còn tốt trắng. Tìm cách phối hợp xe và quân nhẹ để hạn chế tốt d của Đen tiến lên.',
   'Tận dụng cột c đã hết tốt đen để gây sức ép lên cánh hậu. Nếu Trắng phòng thủ ở đó, tính lúc đẩy tốt d phá trung tâm.')
 }
 if(center&&b('d5')&&b('e6')&&w('d2','n'))return pair('Mã d2 giữ e4',
  'Mã d2 giữ e4 mà vẫn chừa đường cho tốt c. Tính cách giải phóng tượng c1 trước khi đổi tốt giữa bàn.',
  'Mã d2 cản đường ra tự nhiên của tượng c1. Tranh thủ thách thức d4 trước khi mã chuyển chỗ.')
 if((w('e4')&&b('c6')&&(b('d5')||b('d7')))||(w('d4')&&w('e5')&&b('d5')))return null
 if(center&&b('d5')&&b('e6'))return pair('Áp lực của d5 lên e4',
  'Khi đẩy e5, d4 sẽ là chân chuỗi cần bảo vệ. Nếu đổi trên d5, tính quân nào sẽ kiểm soát cột e sau đó.',
  'Gây áp lực đồng thời lên e4 và d4. '+(b('c8','b')?'Chọn cách đưa tượng c8 ra khi tốt e6 còn chắn đường.':'Theo dõi khả năng Trắng đẩy e5 để lấy thêm không gian.'))
 if(b('e6')&&b('d7')&&w('e4'))return pair('Tốt e6 đỡ bước tiến tới d5',
  'Tính cách bạn muốn xử lý e4 khi Đen thách thức bằng tốt d. Đẩy, đổi và bảo vệ e4 sẽ để lại ba cấu trúc khác nhau.',
  'Dùng điểm tựa e6 để tranh d5. Chuẩn bị phương án công kích d4 nếu Trắng khóa trung tâm bằng e5.')
 if(w('d4')&&b('g7','b')&&b('g6')&&(!file('b','d')||b('d5')))
  return pair('Áp lực trên đường chéo g7–d4',
   'Đếm số quân giữ d4. Nếu tốt d tiến, kiểm tra đường chéo phía sau nó và khả năng tốt c đen tạo mục tiêu mới.',
   'Dùng tốt c và quân nhẹ để làm d4 khó giữ. '+(b('f6','n')?'Khi mã f6 rời chỗ, hãy kiểm tra cả đường chéo từ g7.':'Nếu còn quân chắn đường tượng g7, tính cách giải phóng nó kèm đe dọa.'))
 if(center&&((b('g6')||b('g7','b'))&&!b('d5')||b('d6')&&!b('e5')))return pair('Trắng chiếm d4 và e4',
  'Đặt quân hỗ trợ hai tốt trước khi tiến tiếp. Nếu một tốt bị đổi, kiểm tra xem tốt còn lại có bị cô lập hay bị ghim không.',
  'Tấn công d4 bằng tốt c hoặc tốt e khi quân của bạn đã đủ lực. Nếu Trắng đẩy d5, xem cánh nào còn đường phản công.')
 if(w('d4')&&b('d5')&&!file('b','e')&&!file('w','e'))return pair('Cột e đã mở',
  'So sánh đưa xe vào cột e trước với dùng tốt c để phá thế đối xứng ở d5. Tìm ô xâm nhập thay vì chỉ đổi xe.',
  'Kiểm soát đường vào trên cột e và chuẩn bị đối phó khi Trắng tấn công d5 từ cánh. Tìm thời điểm phản công vào d4.')
 if(w('d4')&&w('c4')&&b('d5')&&w('e2')&&!b('c6')&&!b('e6'))
  return pair('Tốt c4 đặt câu hỏi cho d5',
   'Nếu Đen bắt c4, cân nhắc dùng khoảng trống ở trung tâm để phát triển quân rồi mới lấy lại tốt.',
   'So sánh củng cố d5 với nhận tốt c4. Nếu bắt c4, cần dự tính cách kiềm chế hai tốt trung tâm của Trắng.')
 if(w('e4')&&b('e5')&&w('f3','n')&&b('f6','n')&&w('d2')&&b('d7'))return pair('Hai mã cùng tấn công tốt e',
  'Mã f3 nhắm e5 nhưng e4 cũng bị mã f6 nhắm tới. Tính thứ tự bắt và các nước chiếu trên cột e trước khi đổi.',
  'So sánh phản công e4 với bảo vệ e5. Đặc biệt để ý đòn ghim trên cột e sau khi hai mã bắt tốt.')
 if(w('c4')&&b('e5')&&w('d2'))return pair('Tốt c4 và e5 cùng nhắm d5',
  'Dùng mã hoặc tượng phối hợp với tốt c4 để làm d5 khó phá. Tính cách bắt lại nếu Đen tiến tốt d.',
  'Chuẩn bị đủ quân giữ d5 trước khi mở trung tâm. Chú ý việc tốt c4 có thể đổi vào để mở cột c.')
 if(w('d4')&&b('f5')&&w('e2'))return pair('Tốt f5 kiềm chế e4',
  'Chuẩn bị tranh e4 bằng quân nhẹ. Trước khi mở trung tâm, kiểm tra đường chéo a2–g8 sau khi tốt f đen tiến.',
  'Dùng f5 làm điểm tựa cho quân ở e4. Kiểm tra các ô quanh vua trước khi tiếp tục đẩy tốt cánh vua.')
 if(w('e4')&&b('f6','n')&&b('e7')&&b('d7'))return pair('Mã f6 công kích tốt e4',
  'So sánh bảo vệ e4 với đẩy tốt đuổi mã. Đừng dùng thêm một nhịp tiến tốt nếu quân phía sau chưa theo kịp.',
  'Nếu Trắng đẩy e5, chọn ô lui cho mã để còn có thể đánh vào chân chuỗi tốt sau này.')
 // For uncommon lines find concrete relationships even after the opening
 // has transposed or a player has moved away from the book.
 for(const p of board.filter(p=>p.type==='b'&&['g2','b2','g7','b7'].includes(p.square))){
  const s=p.square,otherEnd=({b2:'h8',b7:'h1',g2:'a8',g7:'a1'})[s]
  const target=board.filter(q=>q.color!==p.color&&attacks(s,q.square)).sort((a,b)=>'prnbqk'.indexOf(b.type)-'prnbqk'.indexOf(a.type))[0]
  const blocked=({b2:'c3',b7:'c6',g2:'f3',g7:'f6'})[s]
  const goal=target?'Tượng '+s+' nhắm '+names[target.type]+' '+target.square+'. Tìm quân thứ hai có thể tăng sức ép mà không chắn đường tượng.':g.get(blocked)?.color===p.color?'Quân ở '+blocked+' chắn đường dài của tượng '+s+'. Tính xem khi quân đó rời đi, mục tiêu nào sẽ lộ ra.':'Dùng đường chéo '+s+'–'+otherEnd+' để hỗ trợ mở trung tâm. Kiểm tra mọi nước đổi tốt có thể cản đường tượng.'
  const response='Kiểm tra các quân nằm trên đường chéo '+s+'–'+otherEnd+' trước khi mở trung tâm. So sánh chắn bằng tốt với tìm cách đổi tượng '+s+'.'
  return pair('Đường chéo của tượng '+s,...(p.color==='w'?[goal,response]:[response,goal]))
 }
 const advanced=board.find(p=>p.type==='q'&&!['d1','d8'].includes(p.square))
 if(advanced){
  const text='Hậu đã ra '+advanced.square+'. Tìm ô lui tránh cản đường mã và tượng nếu đối thủ phát triển quân kèm đuổi hậu.'
  const reply='Tìm cách phát triển quân kèm đe dọa hậu '+advanced.square+'. Không nên đuổi thêm nếu bạn cũng phải đi cùng một quân nhiều lần.'
  return pair('Hậu '+side(advanced.color)+' ở '+advanced.square,...(advanced.color==='w'?[text,reply]:[reply,text]))
 }
 return null
}

// Choose an unresolved task for each side instead of repeating a family
// description when the game no longer matches a named formation.
export function localTask(g,c,example=[]){
 const all=g.board().flat().filter(Boolean),us=all.filter(p=>p.color===c),opp=other(c)
 const home=c==='w'?'1':'8'
 const rights=g.getCastlingRights(c)
 const pressure=us.filter(p=>p.type!=='k'&&g.isAttacked(p.square,opp))
 const loose=pressure.find(p=>!g.isAttacked(p.square,c))
 if(loose)return 'Kiểm tra '+names[loose.type]+' '+loose.square+' đang bị nhắm tới từ '+g.attackers(loose.square,opp).join(', ')+'. So sánh thêm bảo vệ với rút quân hoặc tạo đe dọa mạnh hơn.'
 const tension=us.find(p=>p.type==='p'&&'cdef'.includes(p.square[0])&&g.attackers(p.square,opp).some(s=>g.get(s).type==='p'))
 if(tension){
  const s=tension.square
  const support=g.attackers(s,c)
  return 'Tốt '+s+' chịu sức ép từ '+g.attackers(s,opp).join(', ')+'. So sánh đổi ngay với giữ căng thẳng. '+(support.length?'Nếu bị đổi, xem quân ở '+support.join(', ')+' có thể bắt lại mà không rời nhiệm vụ khác không.':'Tính xem có cần thêm quân bảo vệ không.')
 }
 // Tie a quiet plan to the most relevant decision in the current continuation.
 const start=example[0]?.move.color===c?0:1
 const step=example[start],next=example[start+1],again=example[start+2]
 if(step){
  const intro=start?'Nếu '+side(opp)+' đi '+example[0].move.san+', xem xét ':'Cân nhắc '
  if(next&&again){
   return intro+step.move.san+'. '+step.reason+' Nếu gặp '+next.move.san+', bạn có thể đáp '+again.move.san+'.'
  }
  return intro+step.move.san+'. '+step.reason+(next?' Kiểm tra đòn đáp '+next.move.san+' trước khi quyết định.':'')
 }
 const pieces=us.filter(p=>'nb'.includes(p.type)&&p.square[1]===home)
 const slow=pieces.find(p=>p.type==='b')||pieces[0]
 if(slow){
  const s=slow.square
  const files=s[0]==='f'?'eg':'bd'
  const blockers=us.filter(p=>p.type==='p'&&p.square[1]===(c==='w'?'2':'7')&&files.includes(p.square[0]))
  if(slow.type==='b'&&'cf'.includes(s[0])&&blockers.length===2)return 'Tượng '+s+' bị hai tốt '+blockers.map(p=>p.square).join(' và ')+' chặn. Chọn đường mở cho tượng đồng thời hỗ trợ vùng trung tâm đang tranh chấp.'
  return 'Tìm ô triển khai cho '+names[slow.type]+' '+s+' có thể '+(pressure.length?'hỗ trợ '+names[pressure[0].type]+' '+pressure[0].square:'kiểm soát thêm các ô giữa bàn')+'. Xem quân đó có đang bảo vệ ô nào quan trọng trước khi rời chỗ.'
 }
 if(rights.k||rights.q)return 'Vua còn quyền nhập thành. Xem phía nào ít đường tấn công hơn trước khi mở các cột giữa bàn.'
 const doubled=us.find(p=>p.type==='p'&&us.some(q=>q!==p&&q.type==='p'&&q.square[0]===p.square[0]))
 if(doubled)return 'Tốt chồng trên cột '+doubled.square[0]+' có thể khó bảo vệ. Tìm cơ hội đổi bớt một tốt để mở cột cho xe.'
 const rook=us.find(p=>p.type==='r')
 if(rook)return 'Xe '+rook.square+' cần một đường vào. So sánh mở cột bằng đổi tốt với chuyển xe sang cột đã thoáng.'
 const p=us.find(q=>q.type!=='k')
 return p?'Xem '+names[p.type]+' '+p.square+' có thể đổi nhiệm vụ để hỗ trợ vua và kiểm soát ô tiến tốt nào.':'Tìm đường an toàn cho vua và đếm ô thoát.'
}
