// Broadleaf trees. Metres, Y up. All textures and geometry are generated locally.
import * as T from 'three';

const tau = Math.PI * 2, V = (x=0,y=0,z=0) => new T.Vector3(x,y,z);
const polar = (a,r,h) => V(Math.sin(a)*r,h,Math.cos(a)*r);
function random(seed){
  return () => ((seed = Math.imul(1664525, seed) + 1013904223 | 0) >>> 0) / 4294967296;
}

function barkTexture(){
  const rng=random(44514), size=256, bytes=new Uint8Array(size*size*4);
  // A continuous ridged field wraps the trunk. Octaves are longer along the grain.
  const noise=Float32Array.from({length:65536},rng);
  function sample(u,v,s,t){
    const x=u*s, y=v*t, i=Math.floor(x), j=Math.floor(y);
    const at=(a,b)=>noise[((a+s)%s)+256*((b+t)%t)];
    const a=(at(i,j)*(1-x+i)+at(i+1,j)*(x-i));
    const b=(at(i,j+1)*(1-x+i)+at(i+1,j+1)*(x-i));
    return a*(1-y+j)+b*(y-j);
  }
  for(let y=0,k=0;y<size;y++)for(let x=0;x<size;x++){
    const v=y/size, u=x/size + sample(x/size,v,8,4)*.046 + sample(x/size,v,37,21)*.011;
    const ridge=sample(u,v,36,6)*.45+sample(u,v,78,17)*.34+sample(u,v,135,40)*.21;
    const c=Math.min(251,83+ridge*136+(ridge>.43?40:0)+(rng()-.5)*41+(sample(u,v,9,3)-.5)*40);
    bytes[k++]=c;bytes[k++]=c*.977;bytes[k++]=c*.95;bytes[k++]=255;
  }
  const tex=new T.DataTexture(bytes,size,size);
  tex.wrapS=tex.wrapT=T.RepeatWrapping;
  tex.generateMipmaps=true;tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;
  tex.colorSpace=T.SRGBColorSpace;tex.needsUpdate=true;return tex;
}

// Sixteen branch silhouettes, from leafless to dense. The same twigs write
// the camera image and the shadow map, and do not rotate to face the viewer.
function canopyTexture(){
  const size=2048,canvas=document.createElement('canvas');
  canvas.width=canvas.height=size;
  const c=canvas.getContext('2d',{willReadFrequently:true}),rng=random(520158);
  const rand=(a,b)=>a+(b-a)*rng();
  c.lineCap='round';
  function line(x,y,u,v,w){
    c.strokeStyle='#645c56';c.lineWidth=w;
    c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke();
  }
  function leaf(x,y,l,ang,v){
    let dx=l*Math.cos(ang),dy=l*Math.sin(ang),w=rand(.17,.47);
    const r=Math.min(255,Math.round(v+rand(-49,40)));
    c.fillStyle='rgb('+r+','+Math.min(255,Math.round(r*rand(.94,1.04)))+','+Math.round(r*rand(.84,1))+')';
    c.beginPath();c.moveTo(x,y);
    c.quadraticCurveTo(x+dx*.34-dy*w,y+dy*.34+dx*w,x+dx,y+dy);
    c.quadraticCurveTo(x+dx*.5+dy*w,y+dy*.5-dx*w,x,y);c.fill();
  }
  function branch(x,y,a,l,level,fill,base){
    const steps=[6,7,8,10][level],dl=l/steps;
    const curl=rand(-.22,.22);
    for(let i=0;i<steps;i++){
      a+=rand(-.12,.12)+curl/steps;
      const u=x+dl*Math.sin(a),v=y-dl*Math.cos(a);
      line(x,y,u,v,Math.max(.96,[1.42,2.3,4.6,8][level]*(1-i/steps*.79)));
      x=u;y=v;
      if(level && i>=(level===3?1:0)){
        const heading=a+(i%2===0?1:-1)*rand(.39,1.23);
        const spread=level===3 ? rand(.31,.52) : rand(.36,.56);
        branch(x,y,heading,l*spread*(1-.63*i/steps),level-1,fill,base+rand(-13,13));
      }else if(level===0 && rng()<fill){
        const m=rand(7,16),n=1+Math.floor(2.95*fill);
        for(let j=0;j<n;j++){
          leaf(x+rand(-3,3),y+rand(-3,3),m*rand(.73,1.28),a+rand(-3.2,1.25),base);
        }
      }
    }
  }
  for(let id=0;id<16;id++){
    c.save();c.translate((id%4)*512,Math.floor(id/4)*512);
    const tier=Math.floor(id/4),f=[.002,.065,.16,.38][tier];
    const fill=f*rand(.82,1.12);
    // Keep the leaf tips inside their atlas cell, without clipping a rectangle.
    c.beginPath();c.rect(4,4,504,504);c.clip();
    c.translate(256,505);c.scale(.92,1);
    branch(0,0,rand(-.095,.095),402,3,fill,217);
    if(tier>0)branch(0,-23,rand(-.32,.32),347,3,fill*.52,203);
    if(tier===3)branch(0,-39,rand(-.35,.35),310,3,fill*.12,189);
    c.restore();
  }
  // Keep mipmapped cutout edges from picking up black transparent pixels.
  const buf=c.getImageData(0,0,size,size).data;
  for(let i=0;i<buf.length;i+=4)if(!buf[i+3])buf[i]=buf[i+1]=buf[i+2]=178;
  const map=new T.DataTexture(new Uint8Array(buf.buffer),size,size);
  map.generateMipmaps=true; map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;map.needsUpdate=true;return map;
}

function batch(){
  const p=[],n=[],uv=[],colors=[],indices=[];
  return {
    vertex(pos,normal,u,v,col,light){
      const i=p.length/3;p.push(pos.x,pos.y,pos.z);n.push(normal.x,normal.y,normal.z);
      uv.push(u,v); colors.push(col.r*light,col.g*light,col.b*light);return i;
    },
    quad(a,b,c,d){indices.push(a,b,c,a,c,d)},
    finish(scene,material,tag){
      const g=new T.BufferGeometry();
      g.setIndex(indices);
      for(const [name,a,size] of [['position',p,3],['normal',n,3],['uv',uv,2],['color',colors,3]])
        g.setAttribute(name,new T.Float32BufferAttribute(a,size));
      const mesh=new T.Mesh(g,material);
      mesh.name=tag;mesh.castShadow=true;mesh.receiveShadow=true;scene.add(mesh);
    }
  };
}

// Tapered tubes with parallel-transported cross-sections. An irregular base
// and vertical bark coordinates keep the root flare and forks continuous.
function stem(out,points,r0,r1,sides,color,base=false){
  let right=V(1,0,0), along=0;
  for(let i=0;i<points.length;i++){
    const t=i/(points.length-1),p=points[i];
    const axis=points[Math.min(i+1,points.length-1)].clone().sub(points[Math.max(0,i-1)]).normalize();
    const z=axis.clone().cross(right).normalize();right=z.clone().cross(axis).normalize();
    const radius=r1+(r0-r1)*Math.pow(1-t,.77)*(base ? [1.94,1.26,1.05][i] || 1 : 1);
    if(i)along+=p.distanceTo(points[i-1]);
    const illum=base && i===0 ? .38 : .83+.12*t;
    for(let j=0;j<=sides;j++){
      const a=tau*j/sides, normal=right.clone().multiplyScalar(Math.cos(a)).addScaledVector(z,Math.sin(a));
      const amp=1+Math.sin(a*5+t*.76)*(base && i<2 ? .28-i*.16 : .062)+Math.sin(a*3+t*.3)*.049;
      const pt=p.clone().addScaledVector(normal,amp*radius);
      const id=out.vertex(pt,normal,j/sides*(base?2:1),along*.55,color,illum*(.92+.08*Math.sin(a*4+t)));
      if(i&&j)out.quad(id-sides-2,id-sides-1,id,id-1);
    }
  }
}

// Nonplanar branch fans. A gently curved normal field treats each fan as
// part of a round crown rather than a flat piece of paper.
function spray(out,anchor,dir,len,rotation,ratio,color,light,tier,rng){
  const u=dir.clone().cross(V(0,0,1)).normalize().applyAxisAngle(dir,rotation);
  const normal=dir.clone().multiplyScalar(.55).add(V(0,.86,0)).normalize();
  const k=tier*4+Math.floor(4*rng()),tx=(k%4)*.25,ty=Math.floor(k/4)*.25;
  const width=len*ratio;
  for(let i=0;i<3;i++){
    const t=i*.5,cent=anchor.clone().addScaledVector(dir,len*t);
    cent.y+=len*(.04*t-.12*t*t);
    for(let j=0;j<2;j++){
      const p=cent.clone().addScaledVector(u,(j-.5)*width);
      const nn=normal.clone().addScaledVector(u,(j-.5)*.71).normalize();
      const id=out.vertex(p,nn,tx+j*.25,ty+(1-t)*.25,color,light*(.56+.59*t));
      if(j&&i)out.quad(id-3,id-2,id,id-1);
    }
  }
}

const hues=[
  [0x637044,0x89934a,0xc0ac55], // fading olive
  [0x566039,0x848c48,0xa69c50],
  [0x9e732f,0xd29b37,0xf3bf56], // ochre
  [0x86502e,0xb16532,0xd6914b], // cinnamon
  [0x776638,0xa68740,0xd3a951],
  [0x455636,0x647640,0x909449], // green oak
  [0x6a6b4f,0x999567,0xb5ad73],
].map(row=>row.map(h=>new T.Color(h)));

function specimen(wood,foliage,tree,rng){
  const {x,z,r,h,palette,tier,far}=tree;
  const rand=(a,b)=>a+(b-a)*rng();
  const bark=new T.Color(0x948777).multiplyScalar(rand(.74,1.22));
  const base=V(x,-.12,z),lean=polar(rand(0,tau),h*rand(.07,.21),0);
  const bow=tree.bow || 0;
  const start=rand(.122,.305),scale=h/17;
  const thickness=rand(.244,.411)*scale,azimuth=rand(0,tau);
  const crown=h*.89;
  const trunk=[base];
  for(let k=0;k<=12;k++){
    const t=k/12, y= k===0 ? .047*h : (start+(1-start)*(k-1)/11)*crown;
    const dx=.61*Math.sin(t*10+azimuth),dz=.63*Math.cos(t*7+azimuth);
    const p=base.clone().addScaledVector(lean,t).add(V(dx*t*scale,y,dz*t*scale));
    p.x-=bow*t*t;
    p.x+=rand(-.27,.27)*scale*t+Math.sin(azimuth+t*12)*.15*scale;
    p.z+=rand(-.21,.21)*scale*t+Math.cos(azimuth+t*12)*.21*scale;
    trunk.push(p);
  }
  const foot=base.clone().lerp(trunk[1],.42);
  stem(wood,[base,foot,...trunk.slice(1)],thickness,.022,far?7:12,bark,true);
  if(!far){
    for(let j=0;j<6;j++){
      const a=azimuth+j*2.399, d=thickness;
      const p0=base.clone().add(polar(a,d*.42,d*1.85));
      const p1=base.clone().add(polar(a+.07,d*1.19,d*.89));
      const p2=base.clone().add(polar(a-.14,d*1.91,d*.38));
      const p3=base.clone().add(polar(a+.13,d*(2.63+.53*Math.sin(a)),.03));
      stem(wood,[p0,p1,p2,p3],d*.44,d*.028,6,bark);
    }
  }
  // A curved bough with small kinks, a consistent local arc and irregular forks.
  function grow(from,vec,count,width,end,sides,arc){
    const points=[from],len=vec.length(),side=V(vec.z,0,-vec.x).normalize();
    let bend=rand(-.19,.19);
    for(let j=1;j<=count;j++){
      const t=j/count, bulge=Math.sin(t*Math.PI), jog=rand(-.044,.044);
      const p=from.clone().addScaledVector(vec,t);
      p.addScaledVector(side,len*(bulge*bend+jog));
      p.y+=len*(arc*bulge+rand(-.037,.037));
      points.push(p);
    }
    stem(wood,points,width,end,sides,bark);
    return points;
  }
  const pal=hues[palette],w=rand(.25,.77);
  const mainColor=pal[0].clone().lerp(pal[1],w);
  const sat=rand(.87,1.28);
  function endSprays(p,dir,number,reach,groupCol){
    const spread=rand(0,tau);
    for(let i=0;i<number;i++){
      const a=spread+i*2.399+rand(-.35,.35);
      const v=dir.clone().multiplyScalar(.68).add(polar(a,rand(.34,1.0),rand(-.83,.73))).normalize();
      const length=reach*rand(.71,1.18);
      const tint=groupCol.clone().lerp(pal[2],rand(0,.24));
      const radial=Math.hypot(p.x-x,p.z-z)/r;
      const level=Math.max(.23,Math.min(1.1,(p.y/h)*.87+radial*.52-.14));
      const l=sat*rand(.59,1.59)*level*(h<11?1.28:1);
      spray(foliage,p,v,length,rand(0,tau),rand(.77,1.18),tint,l,tier===0?(rng()<.115?1:0):Math.max(0,tier-(rng()<.22?1:0)),rng);
    }
  }
  const count=far?7:11;
  for(let b=0;b<count;b++){
    const f=b/(count-1),a=azimuth+b*2.39996+rand(-.31,.31);
    const from=trunk[2+Math.round(f*9)];
    const radius=r*rand(.47,.86)*(1-.67*f*f);
    const rise=Math.min(h*rand(.095,.426),(h-from.y)*.56);
    const primary=grow(from,polar(a,radius,rise),far?4:7,
      thickness*(1-f*.68)*rand(.39,.64),scale*.032,far?5:7,rand(-.073,.227));
    const groupColor=mainColor.clone().lerp(pal[2],rand(.04,.53));
    if(h<11)groupColor.lerp(new T.Color(0x748575),.45);
    const children=far?3:4+(b%2);
    for(let i=0;i<children;i++){
      const t=i/(children-1);
      const j=Math.round((primary.length-1)*(.27+.73*t));
      const p=primary[j],theta=i===children-1 ? a+rand(-.5,.5) : a+(i%2===1?1:-1)*rand(.75,1.86);
      const outward=r*rand(.2,.38)*(1-t*.4);
      const up=Math.min(r*rand(.14,.47),(h-p.y)*rand(.31,.66));
      const second=grow(p,polar(theta,outward,up),far?3:4,scale*(.07-.035*t),scale*.017,far?4:5,rand(-.11,.11));
      const col=groupColor.clone().lerp(pal[2],rand(-.14,.45));
      // A few dormant laterals beneath the crown where light is scarce.
      if(!far && i===0){
        const elbow=p.clone().add(polar(theta+.42,r*.09,.11));
        const tip=elbow.clone().add(polar(theta-.09,r*.11,r*.043));
        const shoot=tip.clone().add(polar(theta-.68,r*.09,r*.046));
        stem(wood,[p,elbow,tip,shoot],scale*.035,scale*.005,4,bark);
        const fork=tip.clone().add(polar(theta+.085,r*.09,-r*.036));
        stem(wood,[tip,fork],scale*.016,scale*.002,3,bark);
      }
      const forks=far?2:3;
      for(let q=0;q<forks;q++){
        const node=second[second.length-forks+q], heading=theta+(q%2?1:-1)*rand(.25,1.75);
        const v=polar(heading,r*rand(.1,.26),Math.min((h-node.y)*.41,r*rand(-.056,.28)));
        const twig=grow(node,v,far?2:3,scale*.026,scale*.007,far?3:4,rand(-.12,.09));
        const tip=twig[twig.length-1];
        endSprays(tip,v.normalize(),far?3:2+(q===2?1:0),r*(far ? .54 : rand(.27,.46)),col);
        if(!far&&q===1)endSprays(node,polar(theta,1,.32),1,r*.32,col);
      }
    }
  }
  for(let i=9;i<14;i++)endSprays(trunk[i],V(0,1,0),4,r*.37,mainColor);
}

export function trees(scene){
  const rng=random(8745221),woodMat=new T.MeshLambertMaterial({vertexColors:true,map:barkTexture()});
  const leaves=new T.MeshLambertMaterial({
    vertexColors:true,map:canopyTexture(),side:T.DoubleSide,
    alphaTest:.415
  });
  leaves.onBeforeCompile=shader=>{
    // Leaves transmit some of the light falling on their far side.
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\n normal=normalize(vNormal);')
      .replace('#include <lights_lambert_pars_fragment>',T.ShaderChunk.lights_lambert_pars_fragment
        .replace('saturate( dot( geometryNormal, directLight.direction ) )',
                 'max(0.13, 0.25 + 0.75 * dot( geometryNormal, directLight.direction ))'));
  };
  const rand=(a,b)=>a+(b-a)*rng(),list=[],groups=new Map();
  function plant(group,x,z,h,r,palette,tier,far=false,bow=0){
    const t={x,z,h,r,palette,tier,far,bow};
    if(!groups.has(group))groups.set(group,[]);
    groups.get(group).push(t);list.push({x,z,r});
  }
  plant('Front west',-18.5,6.4,10.8,4.64,5,1);
  plant('Front east',17.15,6.2,9.3,4.25,5,0);
  for(const side of [-1,1]){
    const west=side<0;
    const row=(col,z,h,r,p,tier,bow=0)=>plant((west?'West ':'East ')+Math.floor(z/29),side*col,z,h,r,p,tier,false,bow);
    const first=west ? [5,27.5,43,62,81,99] : [9,25,48,65,84,104];
    first.forEach((z,j)=>{
      // One tall maple reaches inward above the eastern edge of the lawn.
      const maple=!west && j===0;
      const h=rand(15.2,20.1)+(maple?4.95:0);
      row(j===0?(west?29.7:26.28):rand(25.8,29.1),z,h,h*rand(.39,.54)*(maple ? .73 : 1),
        (west?[5,4,2,1,2,3]:[2,1,3,2,5,4])[j],j===4?2:3,maple?7.24:0);
    });
    for(let j=0;j<7;j++){
      let h=rand(12,21);
      row(rand(33.5,37),13.5+j*14+rand(-3,3),h,h*rand(.34,.48),[1,5,3,2,6,0,4][(j+(west?2:0))%7],j%4===0?1:3);
    }
    for(let j=0;j<8;j++){
      let h=rand(11,17);
      row(rand(42,47),8+j*13.4+rand(-3,3),h,h*rand(.33,.51),[4,3,0,5,2,1][j%6],j%3===0?2:3);
    }
    for(let j=0;j<6;j++){
      const h=rand(12.4,19.2);
      plant('River '+side,side*(23.5+j*13.1),116+rand(-3,4),h,h*rand(.37,.51),[4,1,2,5,3,0][j],j===0?2:3,j>2);
    }
    for(let j=0;j<11;j++){
      let h=rand(13,22);
      plant('Outlying '+side+Math.floor(j/6),side*rand(79,91),-3+j*12.5,h,h*rand(.41,.51),[2,3,0,1,5,4][j%6],3,true);
    }
  }
  for(const [location,group] of groups){
    const bark=batch(),twigs=batch();
    for(const t of group)specimen(bark,twigs,t,rng);
    bark.finish(scene,woodMat,location+' | Branches');
    twigs.finish(scene,leaves,location+' | Foliage');
  }
  return list;
}
