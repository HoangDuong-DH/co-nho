import {themeFor} from './themes.mjs'
import {familyPlans} from './familyPlans.mjs'
import {Chess} from 'chess.js'
import {play} from './engine.mjs'
import {side,label,explain,names} from './coach.mjs'
// Themes describe the opening, not a prediction about the current position.
const zukertort=[
 'Mã f3 kiểm soát d4 và e5. Trắng có thể chờ Đen đi rồi mới chọn cách đưa tốt vào trung tâm.',
 'Nếu Đen đẩy tốt lên d5, Trắng có thể đi d4 để giữ trung tâm hoặc c4 để tấn công tốt d5. Một cách khác là đi g3 rồi đưa tượng lên g2.',
 'Đen có thể đi d5 để chiếm trung tâm hoặc đưa mã lên f6 để kiểm soát e4 và d5. Nếu đẩy e5 ngay ở nước đầu, Đen có thể mất tốt vì mã f3 bắt được nó.'
]
const families=[
 [/^Zukertort (Opening|Defense)/,...zukertort],
 [/^Sicilian Defense/,'Đen dùng tốt c5 tranh ô d4 từ cánh hậu, khiến Trắng khó lập bộ đôi tốt e4 và d4.',
 'Trắng thường đi mã f3 rồi đẩy d4. Sau khi đổi tốt, Trắng có thể đưa mã tới d4 và phát triển nhanh.',
 'Đen có thể đổi tốt c5 lấy tốt d4, rồi đưa xe ra cột c để gây áp lực bên cánh hậu.'],
 [/^French Defense/,'Đen đi e6 để chuẩn bị d5, tấn công tốt e4 và buộc Trắng quyết định đổi hay đẩy tốt.',
 'Nếu đi e5 để lấy không gian, Trắng cần bảo vệ tốt d4 vì đó là chỗ dựa của tốt e5.',
 'Đen thường dùng c5 để đánh vào d4. Cần tìm đường đưa tượng c8 ra vì tốt e6 chắn đường chéo.'],
 [/^Caro-Kann Defense/,'Đen dùng tốt c6 hỗ trợ d5 để tranh e4, đồng thời giữ đường ra cho tượng c8.',
 'Trắng có thể đi d4 và chọn đẩy e5 lấy không gian hoặc đổi tốt ở d5 để mở thế cờ.',
 'Đen thường muốn phát triển tượng c8 trước khi đi e6 để tránh tự nhốt tượng.'],
 [/^(Ruy Lopez|Spanish Game)/,'Tượng b5 gây sức ép lên mã c6 đang bảo vệ tốt e5, khiến Đen phải tính cách giữ trung tâm.',
 'Trắng thường nhập thành, đưa xe lên e1 và chuẩn bị c3, d4. Đổi tượng lấy mã chưa chắc giúp thắng tốt e5.',
 'Đen có thể đi a6 hỏi ý định của tượng, rồi đưa mã lên f6 gây sức ép ngược lên e4.'],
 [/^Italian Game/,'Tượng c4 nhắm vào f7, điểm yếu gần vua đen lúc đầu ván. Trắng cũng dọn đường nhập thành gần.',
 'Trắng có thể nhập thành rồi chuẩn bị c3 và d4. Khi chưa đủ quân hỗ trợ, tránh vội thí tượng ở f7.',
 'Đen cần giữ f7, nhanh chóng đưa quân ra và tìm cơ hội đi d5 để đuổi tượng c4.'],
 [/^Scotch Game/,'Trắng đẩy d4 sớm để đổi tốt e5 của Đen và mở đường cho các quân phía sau.',
 'Sau khi Đen bắt d4, Trắng có thể dùng mã bắt lại để đặt mã ở trung tâm.',
 'Đen nên phát triển nhanh, gây sức ép lên mã d4 hoặc tốt e4 và chú ý an toàn vua.'],
 [/^Queen.s Gambit/,'Trắng dùng tốt c4 thách thức tốt d5 của Đen để giành thêm quyền kiểm soát trung tâm.',
 'Nếu Đen bắt c4, Trắng có thể phát triển quân, chuẩn bị e4 và tìm cách lấy lại tốt bằng tượng.',
 'Đen có thể giữ d5 bằng e6 hoặc c6. Nếu nhận tốt c4, cố giữ tốt bằng mọi giá dễ làm chậm phát triển quân.'],
 [/London System/,'Trắng đưa tượng ra f4 trước khi đi e3 để tượng không bị kẹt sau hàng tốt.',
 'Trắng thường củng cố d4 bằng e3 và c3, phát triển mã f3 và chuẩn bị nhập thành.',
 'Đen có thể dùng c5 tấn công d4 và cân nhắc hậu b6 để gây sức ép lên b2.'],
 [/^King.s Indian Defense/,'Đen cho Trắng chiếm trung tâm bằng tốt rồi tìm cách đánh vào đó bằng tượng g7 và các nước phá tốt.',
 'Trắng cần củng cố trung tâm và theo dõi phản công bên cánh vua nếu đã đẩy tốt d5.',
 'Đen thường đưa tượng lên g7, nhập thành rồi chọn e5 hoặc c5 để thách thức tốt d4.'],
 [/^English Opening/,'Trắng dùng tốt c4 kiểm soát d5 từ bên cánh, giữ tốt d và e để chọn cấu trúc trung tâm sau.',
 'Trắng có thể đưa mã lên c3 và tượng lên g2 để tăng sức ép lên d5.',
 'Đen có thể đi e5 để giữ d4 hoặc c5 để kiểm soát d4 từ cánh hậu.'],
 [/^Réti Opening/,'Sau mã f3, Trắng dùng tốt c4 thách thức trung tâm của Đen thay vì sớm cố định tốt d.',
 'Trắng thường chuẩn bị g3, tượng g2 và nhập thành để gây sức ép từ xa.',
 'Đen có thể giữ d5 bằng c6 hoặc e6 và phát triển các quân nhẹ.'],
 [/^King.s Pawn Game/,'Tốt e4 chiếm trung tâm, khống chế d5 và mở đường cho tượng f1 cùng hậu d1.',
 'Trắng muốn phát triển mã, tượng, nhập thành và tìm thời điểm thuận lợi để đi d4.',
 'Đen có thể tranh trung tâm trực tiếp bằng e5 hoặc kiểm soát d4 từ cánh bằng c5.'],
 [/^Queen.s Pawn Game/,'Tốt d4 chiếm trung tâm, khống chế e5 và mở đường cho tượng c1.',
 'Trắng có thể dùng mã f3 hỗ trợ d4 hoặc đẩy c4 để thách thức tốt d5.',
 'Đen có thể đi d5 giữ trung tâm hoặc đưa mã lên f6 để hạn chế e4.']
]
const first={
 Nf3:zukertort[0],
 Nc3:'Mã c3 kiểm soát d5 và hỗ trợ e4, nhưng cũng chắn đường tiến của tốt c2.',
 Nh3:'Mã h3 có thể chuyển sang f4 để nhắm d5 và e6. Ở rìa bàn cờ, mã có ít ô đi hơn ở f3.',
 Na3:'Mã a3 có thể chuyển sang c4 để gây sức ép lên d6 và e5, nhưng phải mất thêm một lượt.',
 a3:'Tốt a3 ngăn đối thủ đặt quân ở b4 và có thể hỗ trợ b4. Trắng vẫn cần tranh trung tâm.',
 a4:'Tốt a4 giành không gian cánh hậu và kiểm soát b5, nhưng chưa giúp phát triển mã hay tượng.',
 b3:'Trắng mở đường đưa tượng lên b2, từ đó nhắm d4 và e5 trên đường chéo dài.',
 b4:'Tốt b4 giành không gian cánh hậu, kiểm soát c5 và mở đường cho tượng b2. Cần chú ý bảo vệ tốt b4.',
 c3:'Tốt c3 chuẩn bị đẩy d4 có bảo vệ, nhưng tạm chiếm ô phát triển tự nhiên của mã b1.',
 c4:'Tốt c4 kiểm soát d5 mà chưa buộc Trắng phải đẩy tốt d hoặc e.',
 d3:'Tốt d3 hỗ trợ e4 và mở đường cho tượng c1, giúp Trắng chuẩn bị tranh trung tâm.',
 d4:'Tốt d4 chiếm trung tâm, kiểm soát e5 và mở đường cho tượng c1.',
 e3:'Tốt e3 mở đường cho tượng f1 và hỗ trợ d4, nhưng hạn chế đường ra của tượng c1.',
 e4:'Tốt e4 chiếm trung tâm, kiểm soát d5 và mở đường cho tượng f1 cùng hậu d1.',
 f3:'Tốt f3 hỗ trợ e4 nhưng chiếm ô tự nhiên của mã g1 và làm yếu đường chéo dẫn tới vua.',
 f4:'Tốt f4 kiểm soát e5 và giành không gian cánh vua, đổi lại vua trắng dễ bị tấn công hơn.',
 g3:'Trắng chuẩn bị đưa tượng lên g2 để kiểm soát trung tâm từ xa và dọn đường nhập thành gần.',
 g4:'Tốt g4 kiểm soát f5 và giành không gian bên cánh vua, nhưng làm yếu hàng tốt bảo vệ vua.',
 h3:'Tốt h3 ngăn quân đen tới g4. Trắng dành một lượt cho cánh vua trong khi trung tâm còn trống.',
 h4:'Tốt h4 giành không gian bên cánh vua và hỗ trợ g5, nhưng làm yếu nơi vua thường nhập thành.'
}
export function openingPlan(name,moves){
 const family=families.find(([pattern])=>pattern.test(name))
 const goal=themeFor(name)||family?.[1]||first[moves[0]]
 const plans=familyPlans(name)
 const white=plans?.white||family?.[2],black=plans?.black||family?.[3]
 return {goal,white,black,scope:'Mục đích khai cuộc'}
}

export function makeLesson(key,entry){
 const [code,name,base,uciLine]=entry
 const moves=key.split(' '), game=new Chess()
 const line=moves.map(s=>game.move(s,{strict:true}))
 if(!Number.isInteger(base)||base<0||base>line.length)throw Error('Invalid pivot '+key)
 const fork=base<line.length
 const g=new Chess(base===0?line[0].before:line[base-1].after)
 const reply=uciLine.map(s=>{
  const m=play(g,s)
  if(!m)throw Error('Invalid example '+key+' '+s)
  return m
 })
 if(reply.length<2||fork&&line[base].san===reply[0].san)throw Error('Bad branch '+key)
 const last=line.at(-1)
 const plan=openingPlan(name,moves)
 const lead=label(last).toLowerCase()
 const detail=side(last.color)+' đi '+lead+'. '+explain(last)
 return {key,code,name,base,plan,line,reply,fork,detail}
}

// Separate what the opponent might try from the move the learner can actually make.
export function responseFor(lesson,color){
 const {reply,line,fork,base}=lesson
 const i=reply[0].color===color?0:1
 const mine=reply[i],next=reply[i+1],again=reply[i+2]
 const prior=i?reply[0]:line[base-1]
 const lead=i?'Nếu '+side(prior.color)+' đi '+label(prior).toLowerCase()+'…':
  fork?'Đổi nước trước khi rơi vào bẫy':prior?'Sau khi '+side(prior.color)+' đi '+prior.san:'Đến lượt bạn'
 const cause=explain(mine)
 const warning=next?(next.san.includes('#')?'Chiếu hết':next.san.includes('+')?'Đề phòng nước chiếu':next.captured?'Đối thủ có thể bắt '+names[next.captured]:'Đối thủ có thể đáp'):''
 return {i,lead,prior,mine,cause,next,again,warning}
}
