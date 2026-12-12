// Native 4K. Transfer planar BT.709 frames through an in-process blob, then
// feed the uncompressed footage to two independent hardware encodes.
const fs=require('node:fs'),path=require('node:path'),{spawn,execFileSync}=require('node:child_process');
const {chromium}=require('playwright-core'),{pathToFileURL}=require('node:url');
require('./build.cjs');
const dir=process.argv[2]||'takes',start=+(process.argv[3]||0),end=+(process.argv[4]||2700);
const samples=+(process.argv[5]||4);
fs.mkdirSync(dir,{recursive:true});
const temp=path.resolve(dir,'spool');fs.mkdirSync(temp,{recursive:true});
async function encode(f,dl,len){
 const files=await Promise.all(dl.map(d=>d.path()));
 const size=files.map(x=>fs.statSync(x).size).reduce((a,b)=>a+b,0);
 if(size!==len*24883200)throw Error('Missing bytes '+size);
 const args=['-nostdin','-v','error','-y','-f','rawvideo','-pix_fmt','yuv420p','-s','3840x2160','-r','60','-i','concat:'+files.map(x=>x.replaceAll('\\','/')).join('|')];
 for(let k=0;k<2;k++){
   let opts=k?['-rc','constqp','-qp','13']:['-rc','cbr','-b:v','50M','-maxrate','50M','-bufsize','90M','-multipass','fullres','-spatial-aq','1','-temporal-aq','1'];
   args.push('-an','-vf','select=eq(mod(n\\,2)\\,'+k+'),setpts=N/(30*TB)','-r','30','-c:v','h264_nvenc','-preset','p6','-bf','3','-profile:v','high','-level','5.1','-g','60',...opts,'-color_range','tv','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',f+(k?'.clean.mp4':'.mp4'))
 }
 const ff=spawn('ffmpeg',args,{stdio:['ignore','ignore','inherit'],windowsHide:true});
 await new Promise((resolve,reject)=>ff.on('exit',x=>x?reject(Error('encoder status '+x)):resolve()));
 for(let suffix of ['.mp4','.clean.mp4']){
  const count=Number(execFileSync('ffprobe',['-v','error','-show_entries','stream=nb_frames','-of','csv=p=0',f+suffix]));
  if(count!==len)throw Error('Lost frames '+count);
 }
 await Promise.all(dl.map(d=>d.delete()));
 fs.writeFileSync(f+'.ok',String(len));
}
(async()=>{
 const b=await chromium.launch({channel:'chrome',downloadsPath:temp,args:['--enable-gpu','--force_high_performance_gpu','--ignore-gpu-blocklist','--disable-gpu-watchdog','--disable-background-timer-throttling','--disable-backgrounding-occluded-windows','--disable-renderer-backgrounding']});
 let dirty=false;
 try{
  const p=await b.newPage({acceptDownloads:true});
  p.on('pageerror',err=>{dirty=true;console.error(err)});
  p.on('console',m=>{if(m.type()==='error')dirty=true;if(!m.text().includes('X4000'))console.log(m.text().slice(0,1000))});
  await p.goto(pathToFileURL(path.resolve('index.html')).href+'?render');
  await p.waitForFunction(()=>window.renderFrame,{}, {timeout:30000});
  const now=Date.now();
  await p.evaluate(s=>{window.samples=s;resizeFilm(3840,2160)},samples);
  let prev=Promise.resolve();
  for(let n=start;n<end;n+=120){
    const len=Math.min(120,end-n),id=n.toString().padStart(4,'0'),f=path.join(dir,id);
    if(fs.existsSync(f+'.ok')&&+fs.readFileSync(f+'.ok','utf8')===len)continue;
    let dl=[];
    for(let i=n;i<n+len;i+=15){
      const event=p.waitForEvent('download',{timeout:125000});
      const src=await p.evaluate(({i,limit})=>{
        const parts=[];
        for(let j=i;j<limit;j++)for(let k=0;k<2;k++)parts.push(new Blob([window.capture420(j,!!k)]));
        const el=document.createElement('a');el.download='group'+i+'.yuv';
        el.href=URL.createObjectURL(new Blob(parts,{type:'application/octet-stream'}));
        el.id='save';el.textContent='Export raw sequence';el.style='position:absolute;top:10px;left:8px;z-index:20;background:white;color:black';document.body.appendChild(el);
        return el.href;
      },{i,limit:Math.min(i+15,n+len)});
      await p.click('#save');
      const item=await event;
      dl.push(item);await item.path();await p.evaluate(src=>{URL.revokeObjectURL(src);document.querySelector("#save").remove()},src);
      if(dirty)throw Error('WebGL diagnostic');
      if(i%30===0)console.log(i,'elapsed',Math.round((Date.now()-now)/100)/10)
    }
    await prev;
    prev=encode(f,dl,len).then(()=>console.log('Verified',id,len)).catch(e=>{console.error(e);dirty=true});
  }
  await prev;if(dirty)throw Error('Check diagnostics');
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
