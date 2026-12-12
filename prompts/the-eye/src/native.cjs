// Use a temporary private Chrome render profile to spool the planar BT.709 frames, then
// feed the uncompressed footage to three independent hardware encodes.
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
 if(size!==len*33177600)throw Error('Missing bytes '+size);
 const args=['-nostdin','-v','error','-y','-f','rawvideo','-pix_fmt','yuv420p','-s','5120x2160','-r','60','-i','concat:'+files.map(x=>x.replaceAll('\\','/')).join('|')];
 for(let k=0;k<2;k++){
   let opts=k?['-rc','constqp','-qp','13']:['-rc','cbr','-b:v','50M','-maxrate','50M','-bufsize','90M','-multipass','fullres','-spatial-aq','1','-temporal-aq','1'];
   args.push('-an','-vf','select=eq(mod(n\\,2)\\,'+k+'),crop=3840:2160:640:0,setpts=N/(30*TB)','-r','30','-c:v','h264_nvenc','-preset','p6','-bf','3','-profile:v','high','-level','5.1','-g','60',...opts,'-color_range','tv','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',f+(k?'.clean.mp4':'.mp4'))
 }
 args.push('-an','-vf','select=eq(mod(n\\,2)\\,0),setpts=N/(30*TB)','-r','30','-c:v','hevc_nvenc','-preset','p6','-bf','3','-tag:v','hvc1','-g','60','-rc','vbr','-cq','15','-b:v','68M','-maxrate','88M','-bufsize','136M','-spatial-aq','1','-temporal-aq','1','-color_range','tv','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',f+'.scope.mp4');
 const ff=spawn('ffmpeg',args,{stdio:['ignore','ignore','inherit'],windowsHide:true});
 await new Promise((resolve,reject)=>ff.on('exit',x=>x?reject(Error('encoder status '+x)):resolve()));
 for(let suffix of ['.mp4','.clean.mp4','.scope.mp4']){
  const count=Number(execFileSync('ffprobe',['-v','error','-show_entries','stream=nb_frames','-of','csv=p=0',f+suffix]));
  if(count!==len)throw Error('Lost frames '+count);
 }
 await Promise.all(dl.map(d=>d.delete()));
 fs.writeFileSync(f+'.ok',String(len));
}
(async()=>{
 const profile=fs.mkdtempSync(path.join(temp,'take-'));
 const b=await chromium.launchPersistentContext(profile,{channel:'chrome',downloadsPath:temp,args:['--enable-gpu','--force_high_performance_gpu','--ignore-gpu-blocklist','--disable-gpu-watchdog','--disable-background-timer-throttling','--disable-backgrounding-occluded-windows','--disable-renderer-backgrounding']});
 let dirty=false;
 try{
  const p=await b.newPage();
  const doc=fs.readFileSync('index.html');
  await p.route('http://localhost:8091/**',r=>r.fulfill({contentType:'text/html',body:doc}));
  p.on('pageerror',err=>{dirty=true;console.error(err)});
  p.on('console',m=>{if(m.type()==='error')dirty=true;if(!m.text().includes('X4000'))console.log(m.text().slice(0,1000))});
  await p.goto('http://localhost:8091/?render');
  await p.waitForFunction(()=>window.renderFrame,{}, {timeout:30000});
  const now=Date.now();
  await p.evaluate(s=>{window.samples=s;resizeFilm(5120,2160)},samples);
  let prev=Promise.resolve(),last=0;
  for(let n=start;n<end;n+=120){
    const len=Math.min(120,end-n),id=n.toString().padStart(4,'0'),f=path.join(dir,id);
    if(fs.existsSync(f+'.ok')&&+fs.readFileSync(f+'.ok','utf8')===len)continue;
    const cache=path.join(profile,'Default','File System');
    const before=new Set(fs.existsSync(cache)?fs.readdirSync(cache,{recursive:true}):[]);
    await p.evaluate(async ({n,len})=>{
       const root=await navigator.storage.getDirectory();
       const file=await root.getFileHandle('take'+n+'.yuv',{create:true});
       const stream=await file.createWritable();
       for(let j=n;j<n+len;j++){
         for(let k=0;k<2;k++){
           const frame=window.capture420(j,!!k);
           await stream.write(frame);
         }
         if((j+1)%30===0)console.log('Frame '+(j+1));
       }
       await stream.close();
    },{n,len});
    if(dirty)throw Error('WebGL diagnostic');
    let fresh=fs.readdirSync(cache,{recursive:true}).filter(x=>!before.has(x)&&fs.statSync(path.join(cache,x)).size===33177600*len);
    if(fresh.length!==1)throw Error('Expected one new raw take');
    const dl=[{path:()=>path.join(cache,fresh[0]),delete:()=>p.evaluate(async n=>(await navigator.storage.getDirectory()).removeEntry('take'+n+'.yuv'),n)}];
    console.log('Elapsed',Math.round((Date.now()-now)/100)/10);
    await prev;
    prev=encode(f,dl,len).then(()=>console.log('Verified',id,len)).catch(e=>{console.error(e);dirty=true});
  }
  await prev;if(dirty)throw Error('Check diagnostics');
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
