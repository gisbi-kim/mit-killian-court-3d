import * as T from 'three';
import {tex, seed} from './finishes.js';

// Beyond the Main Group, only the Green Building is explicitly shaped.
// The surrounding street grid, trees and skyline are a visual approximation.
export function cambridge(scene){
  const rng=seed(80438),r=(a,b)=>a+(b-a)*rng(),choice=a=>a[Math.floor(rng()*a.length)];
  const paint=(c,col,x,y,w,h)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
  const atlas=tex(2048,2048,(c,w,h)=>{
    const shades=['#ab6b52','#d7c7ac','#a87c66','#bbad9c','#a19684','#968374','#d1c6ae','#cebbb6','#a5a99d','#8f6862','#c3bbb0','#8b9799','#879294','#7893a4','#949795','#8c8980'];
    for(let i=0;i<16;i++){
      const steel=i>9&&i<15;
      c.save();c.translate(i%4*512,Math.floor(i/4)*512);
      c.beginPath();c.rect(0,0,512,512);c.clip();
      paint(c,shades[i],0,0,512,512);
      if(i===15){
        for(let j=0;j<16;j++){
          paint(c,'#3e454921',j*32,0,1,512);
          paint(c,'#55575426',0,j*32,512,2);
        }
        for(let j=0;j<50;j++)paint(c,'#645f551c',rng()*512,rng()*512,4+rng()*76,6+rng()*52);
        c.strokeStyle='#c8c2b6';c.lineWidth=9;c.strokeRect(5,5,502,502);
        c.strokeStyle='#454744';c.lineWidth=4;c.strokeRect(10,10,492,492);
      }else{
        const pw=512/14,ph=512/12,tf=steel?1:choice([.58,.76,.93]),th=steel ? .89 : r(.52,.7);
        for(let j=0;j<12;j++){
          const y=j*ph;
          paint(c,'#342f2c44',0,y+1,512,2);paint(c,'#fffbef44',0,y+3,512,2);
          for(let k=0;k<14;k++){
            const x=k*pw+pw*(1-tf)*.5,b=pw*tf-2,a=(steel?3:8);
            paint(c,'#221d1860',x-1,y+a-2,b+2,ph*th+4);
            paint(c,choice(steel?['#668294','#748997','#4a6479','#6a7e86','#536775']:['#303b42','#41494d','#4c5659','#575c5d','#354048']),x,y+a,b,ph*th);
            if(rng()<.5)paint(c,choice(['#a5957d74','#e3e2dd74','#d3cfc961']),x,y+a,b,r(2,ph*th));
            if(rng()<.094)paint(c,'#ffc2777a',x,y+a,b,ph*th);
            paint(c,'#261f1a76',x,y+a,b,3.5);paint(c,'#1b1e1d78',x+b*.5,y+a,1.5,ph*th);
            paint(c,'#e8decd6b',x-1,y+a+ph*th,b+2,1.9);
            paint(c,'#332d2515',x-2,y,r(.6,3),ph);
          }
        }
        const g=c.createLinearGradient(0,0,0,512);
        g.addColorStop(0,'#c7e6fa2a');g.addColorStop(.5,'#abbfd112');g.addColorStop(1,'#22232674');
        paint(c,g,0,0,512,512);
      }
      c.restore();
    }
    const d=c.getImageData(0,0,w,h);
    for(let i=0;i<d.data.length;i+=4){
      let v=(rng()-.5)*13;for(let j=0;j<3;j++)d.data[i+j]+=v;
    }
    c.putImageData(d,0,0);
  });
  function bucket(){return {p:[],uv:[],t:[],rgb:[]}}
  const blocks=bucket(),solids=bucket(),crowns=bucket(),land=bucket();
  const color=new T.Color();
  function quad(b,points,tone,uv=[0,0,1,1]){
    const i=b.p.length/3;
    color.set(tone);
    b.p.push(...points);
    const [u,v,U,V]=uv;
    b.uv.push(u,v,U,v,U,V,u,V);
    for(let j=0;j<4;j++)b.rgb.push(color.r,color.g,color.b);
    b.t.push(i,i+1,i+2,i,i+2,i+3);
  }
  function tile(i,l=1,h=1){
    const u=(i%4)/4,v=(3-Math.floor(i/4))/4;
    return [u+.001,v+.001,u+l*.2485,v+h*.2485];
  }
  function block(x,z,w,d,y,h,tone,i=-1){
    const b=i<0?solids:blocks;
    const l=x-w/2,a=x+w/2,m=z-d/2,f=z+d/2,t=y+h;
    const u=(d)=>i===-1?undefined:tile(i,Math.min(1,Math.max(.21,Math.round(d/3.28)/14)),Math.min(1,Math.max(.16,Math.round(h/3.84)/12)));
    quad(b,[l,y,f,a,y,f,a,t,f,l,t,f],tone,u(w));
    quad(b,[a,y,m,l,y,m,l,t,m,a,t,m],tone,u(w));
    quad(b,[a,y,f,a,y,m,a,t,m,a,t,f],tone,u(d));
    quad(b,[l,y,m,l,y,f,l,t,f,l,t,m],tone,u(d));
    quad(b,[l,t,f,a,t,f,a,t,m,l,t,m],tone,i<0?undefined:tile(15));
  }
  // Low-cost crossed silhouettes with a mottled crown and a separate trunk
  // in each quadrant of the texture. Vary angle so paths never look combed.
  const foliage=tex(1024,1024,(c)=>{
    for(let i=0;i<4;i++){
      c.save();c.translate(256+512*(i%2),512*Math.floor(i/2));
      paint(c,'#4f4234',-8,190,16,322);
      const tones=[['#303e28','#6e7847','#525e30'],['#714927','#975a2c','#bc7632'],['#435438','#868f5b','#6b7649'],['#887238','#aa8133','#ce953b']][i];
      for(let j=0;j<138;j++){
        const a=r(0,Math.PI*2),m=Math.sqrt(rng()),x=Math.cos(a)*m*167,y=214+Math.sin(a)*m*151;
        for(let k=0;k<96;k++){
          const u=x+(rng()+rng()+rng()-1.5)*44,v=y+(rng()+rng()+rng()-1.5)*36;
          paint(c,choice(tones),u,v,r(4,22),r(5,19));
          if(v>223||u>64)paint(c,'#080e1355',u,v,15,11);
        }
      }
      c.restore();
    }
  });
  function tree(x,z,h){
    const w=h*r(.34,.48),a=r(.25,1.1),i=choice([0,0,0,1,2,2,2,3]);
    const u=i%2*.5,v=(1-Math.floor(i/2))*.5;
    const tone=choice([0xe0d9cb,0xbec3c4,0xd1d3cd,0xfbf7ec]);
    for(let j=0;j<2;j++){
      const dx=Math.cos(a+j*1.571)*w,dz=Math.sin(a+j*1.571)*w;
      quad(crowns,[x-dx,-.31,z-dz,x+dx,-.31,z+dz,x+dx,h,z+dz,x-dx,h,z-dz],tone,[u+.005,v+.005,u+.495,v+.495]);
    }
  }
  // Bake the far neighborhood's ground shadows and narrow service roads into
  // one texture. These strips start outside the player's walking area.
  const cast=[],wood=[];
  function city(x,z,w,d,n,type,near){
    const h=n*r(3.37,4.07)+1.05,tone=choice([0xe3dbd3,0xe1e9e7,0xd8d7d2,0xf4eede,0xc1c3c9,0xf2f4f1]);
    block(x,z,w,d,-.65,h+.65,tone,type);
    if(near){
      cast.push([x,z,w,d,h]);
      const roof=choice([0x939089,0xbebbb2,0x817d79,0xaba395]);
      block(x,z,w+.19,d+.21,h-.31,.47,roof);
      block(x+r(-.21,.21)*w,z+r(-.17,.17)*d,w*r(.26,.55),d*r(.19,.41),h+.1,r(1.85,3.9),0xcecdc5,15);
      if(rng()>.47)for(let k=0;k<3;k++){
        const tx=x+w*(.19+.081*k);
        block(tx,z+d*.288,w*.064,d*.194,h+.131,1+rng(),0x81868b);
      }
    }
  }
  for(let j=0;j<25;j++){
    const z=91-59*j;
    for(let k=-23;k<=23;k++){
      const x=58*k;
      if(z> -168&&Math.abs(x)<222)continue;
      if(Math.abs(x-246)<34&&Math.abs(z+7)<40)continue;
      const dist=Math.hypot(x,z),near=dist<525;
      const district=x>290&&x<830&&z> -615;
      const gap=rng()<.109||x< -410&&z> -112&&rng()<.84;
      if(!gap){
        const h=district&&rng()<.38?r(10,21):rng()<.058?r(8,13):dist>600?r(2.4,6.5):r(3,9);
        const type=district&&rng()<.42?choice([10,11,12,13,14]):choice([0,1,1,2,3,3,4,5,6,7,8,9]);
        const wx=r(26,45),dz=r(24,43);
        city(x+r(-3,3),z+r(-3,3),wx,dz,Math.floor(h),type,near);
        if(!near&&rng()<.38)block(x,z,wx*.68,dz*.56,0,h*4+3.2,0xd6d1cd,type);
      }
      const count=gap?9:near?7:2;
      for(let t=0;t<count;t++){
        const tx=x+(gap?r(-26,26):r(-24,24)),tz=z+(gap?r(-27,27):24+r(-1.5,1.5));
        tree(tx,tz,r(10,20));
        if(near)wood.push([tx,tz]);
      }
    }
  }
  // Small pockets inside the academic blocks, behind the occupied wings.
  for(let s of [-1,1]){
    for(let row=0;row<4;row++){
      const z=[21,75,-41,-104][row];
      for(let n=0;n<12;n++)tree(s*r(79,126),z+r(-13,13),r(11,19));
    }
    for(let n=0;n<28;n++)tree(s*r(8,184),r(-185,-162),r(12,24));
    for(let n=0;n<21;n++)tree(s*r(112,209),r(111,120),r(11,18));
    for(let n=0;n<21;n++)tree(s*r(17,163),r(-117,-101),r(10,17));
    for(let n=0;n<15;n++)tree(s*r(7,22),r(-69,-41),r(9,17));
    for(let n=0;n<6;n++)tree(s*r(51,70),r(-52,-34),r(9,16));
  }
  // Green Building, a gridded concrete slab with a recessed two-storey base.
  const gx=246,gz=-7;
  const slab=0xd3c5af,grey=0x939799;
  block(gx,gz,27,13.5,-.3,9.62,grey,13);
  block(gx,gz,32.9,15.6,9.09,72.23,0x526472);
  for(let s of [-1,1]){
    block(gx+s*16.12,gz,1.65,16.56,-.7,82.33,slab);
    for(let j=0;j<19;j++)block(gx+s*16.977,gz,.09,16.41,9.02+j*3.989,.081,0xaba090);
    for(let j=1;j<5;j++)block(gx+s*16.98,gz-8.28+j*3.31,.094,.081,9.15,72.21,0xbdb29f);
    for(let i=0;i<10;i++)block(gx+(i-4.5)*3.55,gz+s*8.1,.538,1.17,9.24,72.38,slab);
    for(let j=0;j<19;j++)block(gx,gz+s*8.1,32.38,1.15,9.02+j*3.989,.819,slab);
    for(let j=0;j<18;j++)for(let i=0;i<9;i++){
      const a=gx+(i-4)*3.55,f=gz+s*7.86,b=9.94+j*3.989;
      const t=choice([0x33414c,0x37434c,0x222e39,0x495460,0x586578]);
      quad(solids,[a-1.72*s,b,f,a+1.72*s,b,f,a+1.72*s,b+3.2,f,a-1.72*s,b+3.2,f],t);
    }
  }
  block(gx,gz,33.9,16.8,81.29,2.25,slab);
  block(gx,gz,22,11,83.45,2.2,grey);
  block(gx-4,gz,6.2,6.2,85.55,1.26,0xb9b7ab);
  block(gx+13,gz,.19,.19,83.14,11.32,0x544c47);
  const radar=new T.IcosahedronGeometry(4.47,2),v=radar.attributes.position;
  for(let i=0;i<v.count;i++){
    solids.t.push(solids.p.length/3);
    solids.p.push(v.getX(i)+gx-4,v.getY(i)+89.56,v.getZ(i)+gz);
    solids.rgb.push(.96,.96,.92);solids.uv.push(0,0);
  }
  radar.dispose();
  cast.push([gx,gz,34,16.6,84]);
  const pavement=tex(2048,1024,(c,w,h)=>{
    paint(c,'#808075',0,0,w,h);
    c.scale(w/1440,h/720);c.translate(720,602);
    for(let k=-12;k<13;k++)for(let j=0;j<13;j++){
      const x=k*58,z=91-j*59;
      paint(c,'#626365',x-29,z-29.5,58,59);
      paint(c,'#b9b5a8',x-25,z-25,50,50);
      paint(c,choice(['#999587','#9f9c90','#818d74','#888673']),x-23,z-23,46,46);
    }
    for(const [x,z,w,d,h] of cast){
      const u=h*.78,v=-h*.64;
      c.fillStyle='#1a253354';c.beginPath();c.moveTo(x-w/2,z-d/2);
      for(const [a,b] of [[-w/2+u,-d/2+v],[w/2+u,-d/2+v],[w/2+u,d/2+v],[w/2,d/2],[w/2,-d/2]])c.lineTo(x+a,z+b);
      c.closePath();c.fill();
    }
    for(const [x,z] of wood){c.fillStyle='#1c292768';c.beginPath();c.ellipse(x+5,z-3,9,5,-.47,0,6.29);c.fill()}
  });
  function plot(l,v,r,u){
    const y=.116;
    quad(land,[l,y,v,r,y,v,r,y,u,l,y,u],0xffffff,[(l+720)/1440,(118-v)/720,(r+720)/1440,(118-u)/720]);
  }
  plot(-720,-105,720,-602);plot(-720,118,-153,-105);plot(153,118,720,-105);
  function submit(b,m){
    const g=new T.BufferGeometry();
    for(const [k,list,size] of [['position',b.p,3],['color',b.rgb,3],['uv',b.uv,2]])g.setAttribute(k,new T.Float32BufferAttribute(list,size));
    g.setIndex(b.t);g.computeVertexNormals();
    const o=new T.Mesh(g,m);o.name='Cambridge · distant urban fabric';scene.add(o);
  }
  submit(blocks,new T.MeshLambertMaterial({map:atlas,vertexColors:true}));
  submit(solids,new T.MeshLambertMaterial({vertexColors:true}));
  submit(crowns,new T.MeshBasicMaterial({map:foliage,vertexColors:true,alphaTest:.52,side:T.DoubleSide}));
  submit(land,new T.MeshLambertMaterial({map:pavement}));
}
