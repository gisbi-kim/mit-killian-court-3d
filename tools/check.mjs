import {readFileSync,readdirSync,statSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import * as T from 'three';

process.chdir(fileURLToPath(new URL('../',import.meta.url)));
const read=path=>readFileSync(path);
const sha=data=>createHash('sha256').update(data).digest('hex');
const manifest=read('SHA256SUMS').toString().trim().split(/\r?\n/).map(row=>row.split('  '));
for(const [hash,name] of manifest) assert.equal(sha(read(name)),hash,name);
const names=manifest.map(([,name])=>name);
const walk=path=>readdirSync(path).flatMap(n=>{
 const f=path+'/'+n;
 return statSync(f).isDirectory()?walk(f):[f];
});
for(const folder of ['assets','docs','reference']){
 assert.deepEqual(walk(folder).sort(),names.filter(n=>n.startsWith(folder+'/')).sort(),folder);
}
const html=read('docs/index.html').toString();
const images=[...html.matchAll(/data:image\/(?:jpeg|png);base64,([A-Za-z0-9+/=]+)/g)]
  .map(m=>sha(Buffer.from(m[1],'base64')));
const assets=names.filter(n=>n.startsWith('assets/'));
assert.equal(images.length,5);
assert.equal(html.split(';base64,').length-1,5);
assert.deepEqual(images.sort(),assets.map(n=>sha(read(n))).sort());
assert(!html.includes('window.qa=')&&!html.includes('/*BUNDLE*/'));
assert(!/<script\b[^>]*\bsrc\s*=/i.test(html));
assert(html.includes('Permission is hereby granted'));
assert(html.includes('Apple Vision Pro'));
console.log('Release manifest, five v5 textures and offline bundle OK');

// Independent implementation with the actual renderer library. Compare the
// ground hit, original pixel, stereo disparity, and the tilted camera pose.
const W=1500,H=960;
function view(position,yaw,pitch,fov,shift){
 const camera=new T.PerspectiveCamera(fov,W/H,.145,2600);
 camera.position.set(...position);
 camera.rotation.set(pitch,yaw,0,'YXZ');
 camera.setViewOffset(W,H,0,(.5-shift)*H,W,H);
 camera.updateMatrixWorld();
 return camera;
}
function project(p,camera){
 const v=p.clone().project(camera);
 return [(1+v.x)*W/2,(1-v.y)*H/2];
}
function expect(sample,expected){
 assert.equal(sample.length,expected.length);
 sample.forEach((x,i)=>assert(Math.abs(x-expected[i])<1e-6,sample.join(', ')));
}
const left=view([1.35,1.35,61.4],0,0,64,.557);
const right=view([1.85,1.35,61.4],0,0,64,.557);
const ray=new T.Raycaster();
ray.setFromCamera(new T.Vector2(2*600/W-1,1-2*680/H),left);
const P=ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),0),new T.Vector3());
const Q=P.clone().sub(left.position).multiplyScalar(2).add(left.position);
expect(P.toArray(),[-.043860132159,0,54.261944005929]);
expect(project(P,left),[600,680]);
expect(project(Q,left),[600,680]);
expect(project(P,right),[546.192593,680]);
expect(project(Q,right),[573.096296,680]);
const close=view([-15.7,4.36,38.36],-.336,.214,52,.525);
expect(project(new T.Vector3(0,10,0),close),[801.3817376,581.4878167]);
console.log('Three.js reference pixels and stereo geometry OK');
const md=read('README.md').toString();
const links=[...md.matchAll(/\]\(([^)\s]+)\)/g)].map(m=>m[1]);
for(const href of links){
 if(href.startsWith('https://')||href.startsWith('#')) continue;
 const [file,frag]=href.split('#');
 const data=read(file);
 if(frag){
  const m=frag.match(/^L(\d+)(?:-L(\d+))?$/);
  assert(m&&Number(m[2]||m[1])<=data.toString().split('\n').length,href);
 }
}
console.log('Checked local targets among',links.length,'README links');
