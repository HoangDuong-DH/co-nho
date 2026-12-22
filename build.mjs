import fs from 'node:fs'
import {indexBook} from './src/repertoire.mjs'
import {gradeNodes} from './src/engine.mjs'
import {build} from 'esbuild'
import sharp from 'sharp'
import toIco from 'png-to-ico'
import {createHash} from 'node:crypto'
const web=process.argv.includes('--web')
const dir=web?'docs/':'dist/app/'
const licenseDir=web?'docs/licenses/':'dist/licenses/'
fs.mkdirSync(dir,{recursive:true})
fs.mkdirSync(licenseDir,{recursive:true})
const cp=(s,t)=>{
 if(!fs.existsSync(t)||!fs.readFileSync(s).equals(fs.readFileSync(t)))fs.copyFileSync(s,t)
}
for(const f of ['brand.svg','style.css','layout.css']) cp('src/'+f,dir+f)
const html=fs.readFileSync('src/index.html','utf8')
fs.writeFileSync(dir+'index.html',web?html.replace('<html lang="vi">','<html lang="vi" class="web">').replace('</head>',`<meta name="theme-color" content="#13191e">
<link rel="manifest" href="./manifest.webmanifest">
<link rel="apple-touch-icon" href="./touch.png">
<meta name="description" content="Chơi cờ với Stockfish, học khai cuộc và luyện lại nước sai bằng tiếng Việt, kể cả khi ngoại tuyến.">
</head>`):html)
for(const ext of ['js','wasm']) {
 const f='stockfish-19-lite-single.'+ext
 cp('node_modules/stockfish/bin/'+f,dir+f)
}
cp('node_modules/@lichess-org/chessground/assets/chessground.cburnett.css',dir+'pieces.css')
for(const w of [400,500,600,700])for(const set of ['vietnamese','latin']){
 cp('node_modules/@fontsource/be-vietnam-pro/files/be-vietnam-pro-'+set+'-'+w+'-normal.woff2',dir+set+w+'.woff2')
}
for(const [name,path] of Object.entries({Stockfish:'stockfish/Copying.txt',ChessJS:'chess.js/LICENSE',Chessground:'@lichess-org/chessground/LICENSE',Lucide:'lucide/LICENSE',BeVietnamPro:'@fontsource/be-vietnam-pro/LICENSE'}))
 cp('node_modules/'+path,licenseDir+name+'.txt')
if(!web){
for(const file of ['LICENSE','NOTICE'])cp('vendor/web/'+file+'.txt','dist/licenses/WebView2-'+file+'.txt')
for(const file of ['Core','WinForms']){
 const dll='Microsoft.Web.WebView2.'+file+'.dll'
 cp('vendor/web/lib/net462/'+dll,'dist/'+dll)
}
cp('vendor/web/runtimes/win-x64/native/WebView2Loader.dll','dist/WebView2Loader.dll')
const images=await Promise.all([16,32,48,64,128,256].map(i=>sharp('src/brand.svg').resize(i).png().toBuffer()))
fs.writeFileSync('dist/brand.ico',await toIco(images))
}
const lines={}
const replies=JSON.parse(fs.readFileSync('vendor/replies.json','utf8'))
for(const f of 'abcde'){
 for(const line of fs.readFileSync('vendor/'+f+'.tsv','utf8').trim().split(/\r?\n/).slice(1)){
 const [eco,name,pgn]=line.split('\t')
 const key=pgn.replace(/\d+\. */g,'').trim()
 if(!replies[key])throw Error('Run node prepare-lines.mjs for '+key)
 lines[key]=[eco,name,...replies[key]]
 }
}
console.log(Object.keys(lines).length,'opening lines')
const grades=JSON.parse(fs.readFileSync('vendor/grades.json','utf8'))
const binary=createHash('sha256')
for(const ext of ['js','wasm'])binary.update(fs.readFileSync(dir+'stockfish-19-lite-single.'+ext))
if(grades.hash!==binary.digest('hex')||grades.nodes!==gradeNodes)throw Error('Engine changed. Run node prepare-grades.mjs to refresh the offline evaluations.')
console.log(Object.keys(grades.table).length,'precalculated grades')
await build({entryPoints:['src/app.js'],bundle:true,outfile:dir+'app.js',target:['chrome110','safari16.4'],minify:true,define:{BOOK:JSON.stringify(lines),POSITIONS:JSON.stringify(indexBook(lines)),GRADES:JSON.stringify(grades.table),WEB:String(web)}})
if(web){
 cp('src/manifest.webmanifest',dir+'manifest.webmanifest')
 fs.writeFileSync(dir+'.nojekyll','')
 for(const [size,file] of [[180,'touch'],[192,'icon-192'],[512,'icon-512']]){
  const inset=Math.round(size*.115)
  const knight=await sharp('src/brand.svg',{density:720}).resize(size-2*inset).png().toBuffer()
  await sharp({create:{width:size,height:size,channels:3,background:'#79e1bb'}})
   .composite([{input:knight,top:inset,left:inset}]).png().toFile(dir+file+'.png')
 }
 const files=fs.readdirSync(dir).filter(f=>!['sw.js','.nojekyll','licenses'].includes(f))
 for(const f of fs.readdirSync(licenseDir))files.push('licenses/'+f)
 const sw=fs.readFileSync('src/sw.js','utf8')
 const version=createHash('sha256').update(sw)
 for(const f of files.sort())version.update(f).update(fs.readFileSync(dir+f))
 fs.writeFileSync(dir+'sw.js',sw.replace('__VERSION__',version.digest('hex').slice(0,16)).replace('__FILES__',JSON.stringify(files)))
}
