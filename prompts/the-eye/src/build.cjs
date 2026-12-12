const fs=require('fs'),{buildSync}=require('esbuild');
const parts=['core','wing','moth','vision','landing','water','crown','rain','field','ocean','render'];
const glsl='';
const code=buildSync({stdin:{contents:glsl+parts.map(s=>fs.readFileSync(s+'.js','utf8')).join('\n'),resolveDir:process.cwd()},format:'esm',bundle:true,write:false,minify:true}).outputFiles[0].text;
fs.writeFileSync('index.html','<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>The Eye · Three.js</title><style>*{margin:0}body{background:#010309;color:#f5d6a5;font:14px system-ui;display:grid;place-items:center;height:100dvh;overflow:hidden}canvas{display:block;width:min(100vw,177.7778vh);height:auto}button{position:absolute;bottom:3%;background:#102028c9;border-radius:26px;padding:12px 19px;border:1px solid #fff4;color:#fff;cursor:pointer}</style><body><span id="status">The Eye</span><script type=module>'+code+'</script></body></html>');
