let promptEvent
let state='loading'
const status={loading:'Đang lưu…',ready:'Đã lưu offline',error:'Chưa lưu offline',update:'Có bản mới'}
const installed=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone
export function offlineLabel(){
 return '<span id="offline" data-state="'+state+'">'+status[state]+'</span>'
}
function setState(next){
 state=next
 const label=document.getElementById('offline')
 if(label)label.outerHTML=offlineLabel()
}
export async function registerOffline(){
 if(!('serviceWorker' in navigator)){setState('error');return}
 try{
  const reg=await navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'})
  function watch(){
   const worker=reg.installing
   if(!worker)return
   worker.addEventListener('statechange',()=>{
    if(worker.state==='redundant'&&!reg.active)setState('error')
    if(worker.state==='installed'&&reg.active)setState('update')
   })
  }
  watch()
  reg.addEventListener('updatefound',watch)
  const active=(await navigator.serviceWorker.ready).active
  const channel=new MessageChannel()
  channel.port1.onmessage=e=>{
   setState(!e.data?'error':reg.waiting?'update':'ready')
   channel.port1.close()
  }
  active.postMessage('check',[channel.port2])
 }catch{setState('error')}
}
export function initWeb(){
 window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();promptEvent=e})
 window.addEventListener('appinstalled',()=>{promptEvent=null;document.querySelector('[data-a=install]')?.remove()})
 window.addEventListener('online',()=>{if(state==='error')registerOffline()})
 registerOffline()
}
export function installation(btn){
 const info={
  loading:'Chờ tải đủ bàn cờ, bài học và Stockfish trước khi ngắt mạng.',
  ready:'Đã lưu bàn cờ, bài học và Stockfish trên thiết bị này. Bạn có thể chơi khi mất mạng.',
  error:'Hãy kết nối mạng, kiểm tra dung lượng và mở lại trang trong Safari hoặc Chrome để lưu ngoại tuyến.',
  update:'Đóng các cửa sổ Cờ Nhỏ rồi mở lại để dùng bản mới. Bản hiện tại vẫn chơi được ngoại tuyến.'
 }
 return '<p class="installStatus">'+status[state]+'</p><p>'+info[state]+'</p>'+
  (installed()?'':(promptEvent?btn('install','Cài Cờ Nhỏ',null,'Cài Cờ Nhỏ','primary wide'):'')+
  '<h4>iPhone và iPad</h4><p>Trong Safari, chọn Chia sẻ → Thêm vào Màn hình chính. Bật Mở dưới dạng ứng dụng web nếu có.</p>'+
  '<h4>Android</h4><p>Mở bằng Chrome, vào menu ⋮ → Thêm vào màn hình chính → Cài đặt.</p>'+
  '<p>Mở biểu tượng vừa cài khi còn mạng và chờ báo <b>Đã lưu offline</b>.</p>')+
  '<p>Lịch sử được lưu trên thiết bị. Xóa dữ liệu trang có thể làm mất các ván đã lưu.</p>'+
  '<a class="sourceLink" href="https://github.com/HoangDuong-DH/co-nho" target="_blank" rel="noopener">Mã nguồn và giấy phép</a>'
}
export async function install(){
 const event=promptEvent
 promptEvent=null
 if(event)await event.prompt()
}
