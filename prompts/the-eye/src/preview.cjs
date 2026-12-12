require('./build.cjs');
const {chromium}=require('playwright-core'),fs=require('fs'),{pathToFileURL}=require('url'),path=require('path');
(async()=>{
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--force_high_performance_gpu','--ignore-gpu-blocklist','--disable-gpu-watchdog']});
try {
 const p=await browser.newPage(); p.on('pageerror',console.error);
 p.on('console',m=>{if(!m.text().includes('X4000'))console.log(m.text().slice(0,2000))});
 await p.goto(pathToFileURL(path.resolve('index.html')).href+'?render');
 await p.waitForFunction(()=>window.renderFrame,{}, {timeout:30000});
 const w=+(process.argv[2]||960),ts=process.argv[3].split(',').map(Number),s=+(process.argv[4]||1);
 await p.evaluate(w=>resizeFilm(w,Math.round(w*27/64)),w);
 fs.mkdirSync('qa',{recursive:true});
 for(let t of ts){
  let start=Date.now();
  let img=await p.evaluate(({t,s})=>{renderFrame(t,s);return document.querySelector('canvas').toDataURL('image/jpeg',.965).split(',')[1]},{t,s});
  fs.writeFileSync('qa/'+t+'.jpg',Buffer.from(img,'base64'));
  console.log(t,Date.now()-start)
 }
}finally{await browser.close()}})()
