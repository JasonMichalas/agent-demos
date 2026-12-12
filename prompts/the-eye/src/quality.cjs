// Matched low-bitrate simulations. These files are transient, never deliverables.
const fs=require('node:fs'),path=require('node:path'),{execFileSync:exec}=require('node:child_process');
const [dir='film',tmp='audit']=process.argv.slice(2);
fs.mkdirSync(tmp,{recursive:true});
const ff=args=>exec('ffmpeg',['-y','-v','error','-nostdin',...args],{stdio:'inherit'});
const tag=['-color_range','tv','-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709'];
const stress=[[720,2500],[360,530],[400,730],[1080,5000]];
const use=[.81,3.8,7.23,14.68,19.,23.49,26.06,36.57,42.,46.07,52.07,58.17,62.63,68.21,78.55,82.33,88.82];
for(let type of ['Clean_','']){
 const src=path.join(dir,'THE_EYE_'+type+'4K.mp4');
 const select=use.map(t=>'between(n,'+Math.round(30*t)+','+(Math.round(30*t)+32)+')').join('+');
 const graph="[0:v]select='"+select+"',setpts=N/(30*TB),hwdownload,format=nv12,split=4"+stress.map((_,j)=>"[src"+j+"]").join('')+";"+stress.map(([size],j)=>"[src"+j+"]scale="+(size===400?712:size*16/9)+":"+size+":flags=bicubic,setsar=1,format=yuv420p[s"+j+"]").join(';');
 const args=['-hwaccel','cuda','-hwaccel_output_format','cuda','-i',src,'-filter_complex_threads','5','-filter_complex',graph];
 stress.forEach(([size,rate],j)=>{
   args.push('-map','[s'+j+']','-an','-c:v','libx264','-preset','veryfast','-threads','4','-b:v',rate+'k','-maxrate',rate+'k','-bufsize',rate*2+'k','-g','60','-keyint_min','60','-sc_threshold','0','-pix_fmt','yuv420p',...tag,path.join(tmp,(type||'Grade_')+size+'.mp4'))
 });
 ff(args);
 console.log('Compression tests ready for',src)

}
