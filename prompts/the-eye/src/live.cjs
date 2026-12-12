const fs=require('node:fs'),{buildSync}=require('esbuild');
const read=f=>fs.readFileSync(f+'.js','utf8');
const parts=['core','wing','moth','vision','landing','water','crown','rain','field','ocean'];
const contents=parts.map(read).concat(read('render').split('window.resizeFilm=')[0],read('explore')).join('\n');
buildSync({stdin:{contents,resolveDir:process.cwd()},define:{LIVE_VIEW:'true'},format:'iife',bundle:true,outfile:'world.js',minify:true});
