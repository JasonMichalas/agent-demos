// Run from the source directory once all takes are complete. No re-encode at
// assembly. Correct H.264 VUI and MP4 colr independently on both versions.
const fs=require('node:fs'),path=require('node:path');
const {execFileSync:exec}=require('node:child_process');
const [src='takes',dest='film',sound='score.m4a']=process.argv.slice(2);
fs.mkdirSync(dest,{recursive:true});
const tags=['-colorspace','bt709','-color_range','tv','-color_trc','bt709','-color_primaries','bt709'];
const flags=['-nostdin','-hide_banner','-v','error','-n'];
const link=part=>path.join(dest,part);
const ff=(args)=>exec('ffmpeg',[...flags,...args],{stdio:'inherit'});
const master=link('THE_EYE_4K.mp4');
function verify(name,w,h=w*9/16){
 const [v,a]=JSON.parse(exec('ffprobe',['-v','error','-show_streams','-of','json',name])).streams;
 if(v.width!==w||v.height!==h||v.nb_frames!=='2700'||v.avg_frame_rate!=='30/1'||v.color_range!=='tv'||v.color_space!=='bt709'||v.color_transfer!=='bt709'||v.color_primaries!=='bt709'||a.codec_name!=='aac'||a.channels!==2||a.sample_rate!=='48000'||Math.abs(a.duration-90)>.024)throw Error('Check stream '+name);
 console.log(name,v.width,v.height,v.nb_frames,v.profile,v.bit_rate,v.color_space,a.duration,a.bit_rate)
}
for(let [ending,name] of [['.mp4',master],['.clean.mp4',link('THE_EYE_Clean_4K.mp4')],['.scope.mp4',link('THE_EYE_Ultrawide_5120.mp4')]]){
 const scope=ending==='.scope.mp4';const entries=[];
 for(let n=0;n<2700;n+=120){
   const key=n.toString().padStart(4,'0');
   if(+fs.readFileSync(path.join(src,key+'.ok'),'utf8')!==Math.min(120,2700-n))throw Error('Short batch '+key);
   entries.push("file '"+key+ending+"'");
 }
 const index=path.join(src,'timeline'+ending+'.txt');
 fs.writeFileSync(index,entries.join('\n')+'\n');
 if(!fs.existsSync(name))ff(['-f','concat','-safe','0','-i',index,'-i',sound,'-map','0:v','-map','1:a','-c','copy',...(scope?['-tag:v','hvc1']:[]),'-bsf:v',(scope?'hevc':'h264')+'_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1:video_full_range_flag=0',...tags,'-metadata','title=THE EYE','-movflags','+faststart+write_colr',name]);
 verify(name,scope?5120:3840,2160)
}
const hd=link('THE_EYE_Wide_1080p.mp4');
if(!fs.existsSync(hd))ff(['-hwaccel','cuda','-hwaccel_output_format','cuda','-i',link('THE_EYE_Ultrawide_5120.mp4'),'-vf','scale_cuda=2560:1080:interp_algo=lanczos:format=nv12','-c:v','h264_nvenc','-preset','p7','-tune','hq','-rc','vbr','-cq','15','-b:v','11M','-maxrate','18M','-bufsize','30M','-profile:v','high','-level','5.1','-g','60','-multipass','fullres','-spatial-aq','1','-temporal-aq','1',...tags,'-bsf:v','h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1:video_full_range_flag=0','-c:a','copy','-movflags','+faststart+write_colr',hd]);
verify(hd,2560,1080)

