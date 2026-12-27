const esbuild=require('esbuild'),fs=require('fs');
process.chdir(__dirname);
fs.mkdirSync('docs',{recursive:true});
const js=esbuild.buildSync({entryPoints:['src/index.js'],bundle:true,minify:true,legalComments:'inline',target:'es2021',write:false,loader:{'.jpg':'dataurl','.png':'dataurl','.webp':'dataurl'},define:{__QA__:process.argv.includes('--qa')?'true':'false'}}).outputFiles[0].text;
const license=fs.readFileSync(require('path').join(require('path').dirname(require.resolve('three')),'../LICENSE'),'utf8');
let html=fs.readFileSync('src/index.html','utf8').replace('/*BUNDLE*/',()=>js.replace(/<\/script/gi,'<\\/script')).replace('</body>','<!-- Three.js\n'+license+'-->\n</body>');
fs.writeFileSync(process.argv.includes('--qa')?'qa.html':'docs/index.html',html);
console.log('Built',Buffer.byteLength(html),'bytes')
