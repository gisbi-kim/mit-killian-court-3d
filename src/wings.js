import * as T from 'three';
import {stone,metal} from './finishes.js';

// Schematic Main Group, in metres. Each wall has a local horizontal and
// outward axis. Keep the bays and reveals in one coordinate system for all
// four elevations; build indexed buffers directly to avoid thousands of nodes.
export function wings(scene){
  let state=80314;
  const rand=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
  const pick=a=>a[Math.floor(rand()*a.length)];
  const materials=new Map(),unit=new T.BoxGeometry();
  function batch(m){
    if(!materials.has(m))materials.set(m,{p:[],n:[],u:[],t:[]});
    return materials.get(m);
  }
  let X=0,Z=0,C=1,S=0;
  function origin(x,z,c=1,s=0){X=x;Z=z;C=c;S=s}
  function vertex(b,x,y,z,nx,ny,nz,u,v){
    b.p.push(X+x*C+z*S,y,Z+z*C-x*S);b.n.push(nx*C+nz*S,ny,nz*C-nx*S);b.u.push(u,v);
  }
  function cuboid(m,x,y,z,w,h,d,tilt=0){
    const b=batch(m),i=b.p.length/3;
    const {position:P,normal:N,uv:U}=unit.attributes;
    const a=Math.sin(tilt),f=Math.cos(tilt);
    for(let j=0;j<24;j++){
      const v=h*P.getY(j),r=d*P.getZ(j),ny=N.getY(j),nz=N.getZ(j);
      vertex(b,x+w*P.getX(j),y+v*f-r*a,z+r*f+v*a,N.getX(j),ny*f-nz*a,nz*f+ny*a,U.getX(j),U.getY(j));
    }
    for(const k of unit.index.array)b.t.push(i+k);
  }
  function panel(m,x,y,z,w,h,row=0,col=0,rows=1,cols=1){
    const b=batch(m),i=b.p.length/3;
    for(const [a,f] of [[0,0],[1,0],[1,1],[0,1]])
      vertex(b,x+(a-.5)*w,y+(f-.5)*h,z,0,0,1,(col+.005+.99*a)/cols,(rows-1-row+.005+.99*f)/rows);
    b.t.push(i,i+1,i+2,i,i+2,i+3);
  }
  function texture(w,h,paint){
    const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
    const ctx=canvas.getContext('2d');paint(ctx,w,h);
    const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;t.anisotropy=6;
    return t;
  }
  const fill=(c,col,x,y,w,h)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
  function noisy(c,w,h,n){
    const im=c.getImageData(0,0,w,h),a=im.data;
    for(let i=0;i<a.length;i+=4){
      const v=(rand()+rand()+rand()-1.5)*n;
      a[i]+=v;a[i+1]+=v;a[i+2]+=v;
    }
    c.putImageData(im,0,0);
  }
  // Vary glass, blinds, room light, reflected trees and muntin wear by
  // window. Two real transverse rails and a frame are added in the mesh.
  const panes=texture(1536,1536,(c,w,h)=>{
    const pitch=256;
    for(let i=0;i<36;i++){
      c.save();c.translate((i%6)*pitch,Math.floor(i/6)*pitch);
      c.beginPath();c.rect(0,0,pitch,pitch);c.clip();
      const floor=Math.floor(i/12),g=c.createLinearGradient(0,0,40,270);
      g.addColorStop(0,pick(floor>0?['#658395','#637e88','#6e8591','#516976']:['#293c43','#4b6366','#475556']));
      g.addColorStop(.53,pick(['#41575e','#344855','#445662','#37454c']));
      g.addColorStop(1,pick(['#2c3a39','#273232','#233032','#333c3c']));
      fill(c,g,0,0,256,256);
      if(rand()<.4)fill(c,'#11131c60',0,0,256,256);
      if(floor<2){
        for(let j=0;j<225;j++){
          const x=rand()*280-12,y=rand()*150+78+35*floor+Math.sin(x*.023+i)*40;
          c.fillStyle=pick(['#1d282466','#293c307b','#1526206c','#26352a7d']);
          for(let k=0;k<36;k++){
            const ax=x+(rand()+rand()+rand()-1.5)*18,ay=y+(rand()+rand()-1)*12;
            c.fillRect(ax,ay,rand()*6,rand()*6);
          }
        }
      }
      for(let k=0;k<2;k++){
        const ox=128*k;
        if(rand()<.29){
          fill(c,'#dacda526',ox,0,128,256);
          fill(c,'#ffe7b888',ox+rand()*35,33+rand()*35,62+rand()*24,2.2);
          fill(c,'#ffecca55',ox+rand()*40,102+rand()*8,54,1.5);
        }
        if(rand()<.48){
          const ht=18+rand()*201;
          fill(c,pick(['#a4a198aa','#adb0aa8c','#ccd0c39a','#b3b4aa66']),ox,0,128,ht);
          for(let l=3;l<ht;l+=3.5)fill(c,'#323d462b',ox,l,128,1.5);
          fill(c,'#ede0c677',ox,ht,128,2);
          fill(c,'#24262c66',ox,ht+2,128,4);
        }
      }
      for(let j=0;j<6;j++)for(let k=0;k<6;k++){
        c.globalAlpha=rand()*.078;fill(c,rand()<.6?'#bad5e7':'#151b20',j*256/6,k*256/6,256/6,256/6);
      }
      c.globalAlpha=1;
      for(let k=0;k<7;k++){
        const a=k*256/6;
        fill(c,'#242824',a-1.4,0,2.8,256);fill(c,'#82837b',a+1.4,0,1.1,256);
        fill(c,'#222425',0,a-1.5,256,2.9);fill(c,'#8f928a',0,a+1.4,256,1);
      }
      for(let j=0;j<18;j++){
        const a=1-j/18;
        c.strokeStyle='rgba(17,20,22,'+.14*a+')';c.lineWidth=1.6;c.strokeRect(j,j,256-2*j,256-2*j);
      }
      c.restore();
    }
    noisy(c,w,h,4);
  });
  const windows=new T.MeshStandardMaterial({map:panes,emissiveMap:panes,emissive:0xffffff,emissiveIntensity:.34,roughness:.35,metalness:.11,envMapIntensity:.16});
  // The stone below the cornice catches long moisture streaks. Thin block
  // joints and contact shading close to the projecting sills belong to the
  // wall, not to the glass, even at oblique angles.
  const limestone=texture(1536,1536,(c,w,h)=>{
    for(let i=0;i<4;i++){
      const off=i*384;
      c.save();c.translate(off,0);
      c.beginPath();c.rect(0,0,384,h);c.clip();
      fill(c,'#e4dac8',0,0,384,h);
      for(let s=0;s<22;s++){
        const y=s*h/22;
        for(let j=-1;j<3;j++){
          const x=j*192+(s%2?96:0);
          fill(c,pick(['#9f907826','#b7ac9b35','#f2e7dc45','#a48f6c20','#fff9df42']),x,y,192,h/22);
          fill(c,'#88796575',x,y,1.1,h/22);
        }
        fill(c,'#665d5380',0,y,384,1.1);
        fill(c,'#fff7e875',0,y+1.2,384,1.1);
      }
      for(let s=0;s<3;s++){
        const y=512*s;
        const smudge=c.createLinearGradient(0,y,0,y+512);
        for(const [k,a] of [[0,.25],[.053,.11],[.144,.008],[.762,.01],[.89,.12],[.94,.34],[1,.05]])smudge.addColorStop(k,'rgba(57,43,28,'+a+')');
        fill(c,smudge,0,y,384,512);
        for(let j=0;j<240;j++){
          const x=rand()*384;
          fill(c,'#7054440a',x,y,1+rand()*7,2+rand()*rand()*137);
        }
      }
      const seam=c.createLinearGradient(0,0,384,0);
      for(const [k,a] of [[0,.44],[.12,.17],[.25,.02],[.75,.02],[.9,.14],[1,.46]])seam.addColorStop(k,'rgba(45,39,33,'+a+')');
      fill(c,seam,0,0,384,h);c.restore();
    }
    noisy(c,w,h,7);
  });
  const wall=new T.MeshStandardMaterial({map:limestone,roughness:.94});
  // Indicative names from the Killian Court friezes. Not a transcription of
  // individual building elevations.
  const fascia=new T.MeshStandardMaterial({map:texture(1536,512,(c,w,h)=>{
    fill(c,'#e4d7c2',0,0,w,h);
    const labels=['ARCHIMEDES','ARISTOTLE','NEWTON','FRANKLIN','DARWIN','PASTEVR','FARADAY','GALILEO'];
    c.textAlign='center';c.textBaseline='middle';
    for(const [i,label] of labels.entries()){
      const x=(i%2)*768+384,y=Math.floor(i/2)*128+64;
      c.font='66px Georgia,serif';const text=label.split('').join(' ');
      for(const [offset,ink] of [[2.5,'#fff9e3'],[-1,'#605746'],[.25,'#8e8273']]){
        c.fillStyle=ink;c.fillText(text,x+offset*.6,y+offset,700);
      }
    }
    noisy(c,w,h,7);
  }),roughness:.91});
  const light=stone(0xe6dbca),base=stone(0xc7bca9),pale=stone(0xece2d1),aged=stone(0xd4c9b6),
    sill=stone(0xcabea9),reveal=stone(0x968c7d),recess=stone(0x6c6359),granite=stone(0xb8b1a7),
    shaft=stone(0xddd2c0),lead=metal(0x737574),rails=metal(0x4a4b46),brass=metal(0xad9261),
    deep=metal(0x282724),roof=stone(0x8e8f89,5.6,.135),vent=metal(0x98988e),
    diffuse=new T.MeshStandardMaterial({color:0xf0e4c2,emissive:0xb69e73,emissiveIntensity:.36});
  function stairs(x,w){
    for(let j=0;j<10;j++){
      const d=(10-j)*.323;
      cuboid(granite,x,.081+j*.162,.451+d/2,w+1.66,.164,d+.33);
      cuboid(sill,x,.147+j*.162,.607+d,w+1.68,.033,.091);
    }
    for(const side of [-1,1]){
      const u=x+side*(w/2+.539);
      for(let k=0;k<4;k++)cuboid(rails,u,2.098-.486*k,1.09+.969*k,.054,.969,.054);
      cuboid(rails,u,1.842,2.544,.065,.069,3.543,Math.atan(.162/.323));
      cuboid(rails,u,2.631,.713,.065,.066,.521);
      cuboid(rails,u,1.05,4.303,.065,.066,.423);
      const a=x+side*(w/2+.454);
      cuboid(rails,a,3.85,.682,.186,.563,.224);
      cuboid(diffuse,a,3.91,.871,.248,.486,.249);
      for(let k of [-1,1])cuboid(deep,a,3.91+k*.257,.871,.306,.068,.313);
      for(let k of [-1,1])cuboid(deep,a+.123*k,3.91,.988,.022,.457,.021);
    }
  }
  function bay(x,width,door,engraving){
    const w=width*.726,h=3.75;
    panel(wall,x,8.6,.012,width,14.4,0,Math.floor(rand()*4),1,4);
    for(let k=0;k<3;k++){
      const y=3.85+k*4.8;
      const entrance=door&&k===0;
      const v=Math.floor(rand()*12)+12*k;
      cuboid(reveal,x,y,.026,w+.39,h+.42,.035);
      cuboid(recess,x,y,.048,w+.20,h+.17,.066);
      panel(windows,x,y,.135,w,h,Math.floor(v/6),v%6,6,6);
      for(const side of [-1,1]){
        cuboid(aged,x+side*(w/2+.171),y,.133,.17,h+.32,.248);
        cuboid(rails,x+side*(w/2+.032),y,.161,.062,h+.08,.076);
      }
      cuboid(rails,x,y,.161,.071,h,.07);
      for(const dy of [-h/6,h/6])cuboid(rails,x,y+dy,.164,w,.067,.070);
      cuboid(sill,x,y+h/2+.12,.122,w+.48,.185,.23);
      if(entrance){
        cuboid(deep,x,2.875,.135,w,3.6,.124);
        for(const d of [-1,1]){
          const X=x+d*w*.208;
          cuboid(rails,X,2.853,.227,w*.4,3.47,.126);
          panel(windows,X,3.032,.319,w*.337,2.56,0,d===1?1:3,6,6);
          cuboid(brass,X,1.456,.318,w*.38,.203,.045);
          cuboid(brass,x+d*.185,2.71,.372,.046,.673,.079);
        }
        cuboid(light,x,5.91,.36,w+.96,.183,.592);
        cuboid(pale,x,6.06,.411,w+1.13,.147,.84);
        stairs(x,w);
      }else{
        cuboid(reveal,x,y-h/2-.20,.104,w+.57,.22,.17);
        cuboid(pale,x,y-h/2-.068,.207,w+.63,.167,.41);
      }
    }
    if(engraving!=null)panel(fascia,x,16.697,.549,width-.05,.84,Math.floor(engraving/2),engraving%2,4,2);
  }
  function elevation(x,z,c,s,w,n,door=-1,letters=-1){
    origin(x,z,c,s);
    const dx=w/n;
    const band=(m,y,h,d)=>cuboid(m,0,y,d/2-.03,w+.04,h,d+.06);
    band(granite,.615,1.39,.465);band(aged,1.35,.18,.56);band(pale,1.526,.179,.595);
    band(base,.273,.238,.515);band(granite,.09,.192,.564);
    band(reveal,15.725,.155,.377);band(pale,15.91,.246,.522);band(aged,16.09,.11,.611);
    band(light,16.694,1.122,.49);band(base,17.3,.121,.6);band(recess,17.51,.305,.576);
    band(light,17.761,.186,.913);band(pale,17.935,.186,1.09);band(lead,18.046,.055,1.132);
    band(aged,18.497,.89,.355);band(pale,18.948,.148,.456);band(lead,19.048,.077,.474);
    for(let j=0;j<=n;j++){
      const u=-w/2+j*dx;
      if(j<n){
        bay(u+dx/2,dx,j===door,letters>=0?(j+letters)%8:null);
        if(j!==door){
          cuboid(base,u+dx*.5,.745,.48,.018,1.017,.068);
          cuboid(base,u,.745,.48,.018,1.017,.068);
          if(j%3===1){
            cuboid(aged,u+dx*.5,.762,.526,1.259,.571,.121);
            cuboid(recess,u+dx*.5,.762,.584,1.107,.433,.066);
            for(let q=0;q<5;q++)cuboid(rails,u+dx*.5,.591+q*.086,.632,1.082,.039,.047);
          }
        }
        for(let k=0;k<9;k++)cuboid(aged,u+(k+.5)*dx/9,17.489,.664,.253,.298,.276);
      }
      // Giant-order paired pilaster edges, stepped abacus and plinth.
      cuboid(shaft,u,8.59,.283,dx*.196,13.68,.51);
      cuboid(light,u,8.59,.542,dx*.172,13.63,.056);
      cuboid(base,u,1.727,.372,dx*.234,.246,.65);
      cuboid(pale,u,1.948,.344,dx*.22,.196,.595);
      cuboid(base,u,15.164,.383,dx*.211,.163,.62);
      cuboid(pale,u,15.414,.375,dx*.226,.371,.695);
      cuboid(aged,u,15.661,.38,dx*.25,.12,.756);
    }
  }
  function plant(w,d,x,z,y){
    origin(x,z);
    cuboid(roof,0,y+.17,0,w,.34,d);
    cuboid(vent,0,y+.98,0,w-.19,1.37,d-.21);
    cuboid(lead,0,y+1.712,0,w+.084,.146,d+.047);
    for(let j=0;j<6;j++)cuboid(rails,0,y+.56+j*.17,0,w-.54,.071,d-.18);
    for(const sign of [-1,1])cuboid(lead,sign*w*.32,y+1.846,0,d*.55,.139,d*.55);
  }
  function core(x,z,w,d,h){
    origin(x,z);cuboid(aged,0,h*.5-.098,0,w,h+.195,d);
    cuboid(roof,0,h+.102,0,w-.39,.25,d-.412);
    for(const side of [-1,1]){
      cuboid(base,side*(w/2-.17),h+.364,0,.33,.896,d);
      cuboid(base,0,h+.364,side*(d/2-.175),w,.896,.345);
    }
  }
  // Secondary roofs and outer elevations. The slight overlap keeps the
  // return walls closed at the many unequal roof heights.
  function secondary(x,z,c,s,length,levels,y0=0){
    origin(x,z,c,s);
    const n=Math.max(1,Math.round(length/3.39)),step=length/n;
    for(let k=0;k<levels;k++){
      const y=y0+2.3+3.86*k;
      for(let j=0;j<n;j++){
        const dx=(j+.5)*step-length/2;
        panel(windows,dx,y,.168,step*.71,2.43,Math.floor(rand()*6),Math.floor(rand()*6),6,6);
      }
      cuboid(sill,0,y-1.25,.119,length,.167,.249);
    }
    cuboid(light,0,y0+levels*3.86+.163,.087,length,.313,.34);
  }
  function remoteBlock(x,z,w,d,n){
    core(x,z,w,d,n*3.86+.465);
    for(const e of [-1,1]){
      secondary(x,z+e*d/2,e,0,w,n);
      secondary(x+e*w/2,z,0,e,d,n);
    }
    for(let i=0;i<2;i++)plant(4.1+rand()*2,3.05,x+w*(rand()-.5)*.56,z+d*(rand()-.5)*.67,n*3.86+.635);
  }
  for(const side of [-1,1]){
    const x=side*63.5;
    core(side*39.05,-14.5,32.46,21,18.13);
    elevation(side*39,-4,1,0,32.2,7,side===-1?1:5);
    secondary(side*39,-25,-1,0,32,4);
    core(x,53.48,17,115.04,18.143);
    core(x,-15,17,22,18.12);
    elevation(side*55,53.5,0,-side,115,25,-1);
    secondary(side*72,42.5,0,side,137,4);
    // Set back the roof-level service penthouse from the court.
    core(side*64,-2,9.35,40,21.3);
    secondary(side*59.325,-2,0,-side,40,1,17.51);
    secondary(side*64,18,1,0,9.35,1,17.51);
    for(const z of [27,35,47,56.5,68,80.5,90,103])plant(5+rand(),3.32,side*(63+rand()*2),z,18.33);
    plant(5,3.2,side*33.4,-12.4,18.35);
    // Projecting intermediate entrance.
    core(side*55.24,52.6,5.35,14.16,18.137);
    elevation(side*52.565,52.6,0,-side,14.16,3,1);
    for(const e of [-1,1]){
      origin(side*53.95,52.6+e*7.08,e,0);
      cuboid(light,0,17.893,.5,3.2,.34,1.2);
      cuboid(aged,0,16.6,.235,3.1,1.77,.495);
      cuboid(pale,0,18.951,.18,3,.16,.5);
    }
    // River pavilions at the two open ends of the Great Court.
    core(side*64.467,97.45,21.54,27.18,18.164);
    elevation(side*53.697,97.45,0,-side,27.18,6,side===1?1:4,side===1?0:2);
    elevation(side*64.467,111.04,1,0,21.54,5,2,side===1?3:1);
    for(const e of [-1,1]){
      origin(side*54.342,97.45+e*13.59,e,0);
      cuboid(aged,0,17.84,.325,2,.347,.78);
    }
    secondary(side*75.237,97.45,0,side,27.18,4);
    // Nearby academic blocks retain open light wells between the spines.
    remoteBlock(side*106,100,61.5,20.4,4);
    remoteBlock(side*109,53,73.8,15.8,4);
    remoteBlock(side*108,-16,72.3,18.3,5);
    remoteBlock(side*140,40,16.8,114.5,4);
    remoteBlock(side*38,-46,18,68,5);
    remoteBlock(side*96,-65,98,17,5);
    for(let a=0;a<5;a++)remoteBlock(side*(169+rand()*20),-87+42*a,27+rand()*14,21+rand()*13,4+Math.floor(rand()*5));
  }
  remoteBlock(0,-85,83,19,5);
  for(let i=-3;i<=3;i++)remoteBlock(i*47,-128-rand()*21,32+rand()*10,24+rand()*13,4+Math.floor(rand()*7));
  const group=new T.Group();group.name='Killian Court • Main Group';
  for(const [m,b] of materials){
    const g=new T.BufferGeometry();g.setIndex(b.t);
    for(const [name,a,size] of [['position',b.p,3],['normal',b.n,3],['uv',b.u,2]])g.setAttribute(name,new T.Float32BufferAttribute(a,size));
    g.computeBoundingSphere();
    const mesh=new T.Mesh(g,m);
    mesh.castShadow=m!==windows&&m!==fascia&&m!==wall;
    mesh.receiveShadow=true;group.add(mesh);
  }
  unit.dispose();scene.add(group);
  return group;
}
