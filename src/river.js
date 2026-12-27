import * as T from 'three';

// Approximate southward view from Killian Court. Metres, west on screen right.
// Buildings sit at several depths so the skyline shifts as the viewer walks.
export function river(scene) {
  const district = new T.Group();
  district.name = 'Memorial Drive · Charles River · Back Bay';
  scene.add(district);
  let seed = 31971;
  function rand() { seed = 16807 * seed % 2147483647; return seed / 2147483647; }
  const pick = a => a[Math.floor(rand() * a.length)];
  const range = (lo, hi) => lo + (hi - lo) * rand();
  const V = (x,y,z) => new T.Vector3(x,y,z);
  const paint = (w,h,draw) => {
    const canvas = document.createElement('canvas');
    canvas.width=w; canvas.height=h;
    const ctx=canvas.getContext('2d');
    draw(ctx,w,h);
    const map=new T.CanvasTexture(canvas);
    map.wrapS=map.wrapT=T.RepeatWrapping;
    map.colorSpace=T.SRGBColorSpace;
    map.anisotropy=4;
    return map;
  };
  const flat = (map=null) => new T.MeshBasicMaterial({map,vertexColors:true});
  const lit = (map=null) => new T.MeshLambertMaterial({map,vertexColors:true});
  const unlit = flat(), solid = lit();
  // Batch by material before handing the group to the viewer. No scene graph
  // traversal per window, railing post or kerbstone.
  const buffers = new Map();
  const vv = new T.Vector3();
  const nn = new T.Vector3();
  function put(m,geom,shade,x,y,z,sx,sy,sz,rot=null,U=1,V=1,u0=0,v0=0){
    if(!buffers.has(m)) buffers.set(m,{p:[],c:[],n:[],u:[],i:[]});
    const b=buffers.get(m), off=b.p.length/3;
    const {position,normal,uv} = geom.attributes;
    const col = new T.Color(shade);
    for(let i=0;i<position.count;i++){
      vv.fromBufferAttribute(position,i);
      vv.set(vv.x*sx,vv.y*sy,vv.z*sz);
      nn.fromBufferAttribute(normal,i);
      if(rot){ vv.applyQuaternion(rot); nn.applyQuaternion(rot); }
      b.p.push(vv.x+x,vv.y+y,vv.z+z);
      b.n.push(nn.x,nn.y,nn.z);
      b.u.push(uv.getX(i)*U+u0,uv.getY(i)*V+v0);
      const v=m.isMeshLambertMaterial ? 1 : 1+.27*nn.y-.45*nn.x;
      const sunlight=Math.max(0,-nn.x)*.25;
      b.c.push(col.r*v*(1+sunlight),col.g*v,col.b*v*(1-.8*sunlight));
    }
    if(geom.index)for(let i=0;i<geom.index.count;i++) b.i.push(off+geom.index.getX(i));
    else for(let i=0;i<position.count;i++)b.i.push(off+i);
  }
  function flush(){
    for (const [mat,b] of buffers) {
      const g=new T.BufferGeometry();
      for(const [channel,src,size] of [['position',b.p,3],['color',b.c,3],['normal',b.n,3],['uv',b.u,2]]){
        g.setAttribute(channel,new T.Float32BufferAttribute(src,size));
      }
      g.setIndex(b.i);
      const obj=new T.Mesh(g,mat);
      obj.receiveShadow = mat.isMeshLambertMaterial===true;
      district.add(obj);
    }
  }
  const cube=new T.BoxGeometry(), cyl=new T.CylinderGeometry(1,1,1,8), quad=new T.PlaneGeometry();
  function box(c,x,y,z,w,h,d,m=solid){put(m,cube,c,x,y,z,w,h,d)}
  const yAxis=V(0,1,0), xAxis=V(1,0,0);
  const lay=new T.Quaternion().setFromAxisAngle(xAxis,-Math.PI/2);
  function ground(m,c,x,z,w,d,y,du=1,dv=1){
    put(m,quad,c,x,y,z,w,d,1,lay,du,dv)
  }
  function pole(c,x,y,z,x1,y1,z1,r,m=solid){
    const v=V(x1-x,y1-y,z1-z), len=v.length();
    put(m,cyl,c,(x+x1)/2,(y+y1)/2,(z+z1)/2,r,len,r,new T.Quaternion().setFromUnitVectors(yAxis,v.normalize()))
  }

  // Lanes, median, riverside path and granite retaining wall.
  const pavement=lit(paint(1024,512,(c,w,h)=>{
    const px=c.createImageData(w,h);
    for(let x=0;x<w;x++)for(let y=0;y<h;y++){
      const lane=Math.sin(4*Math.PI*(y+.3)/h);
      const d=Math.min(255,198+rand()*46+rand()*15+lane*9+Math.cos(2*Math.PI*x/w)*lane*5);
      px.data.set([d,d,d,255],(x+y*w)*4)
    }
    c.putImageData(px,0,0);
    c.lineWidth=.6;
    for(let i=0;i<185;i++){
      c.strokeStyle=rand()<.5?'#25231a30':'#dadbd645';
      const x=range(0,w),y=range(0,h);
      c.beginPath();c.moveTo(x,y);
      c.lineTo(x+range(-80,80),y+range(-3,3));c.stroke();
    }
  }));
  const W=3900;
  ground(pavement,0xb8b5ad,0,126.55,W,3.1,0,680,1);
  ground(pavement,0x64676a,0,136.9,W,17.6,-.132,190,2);
  ground(pavement,0x76764e,0,147.3,W,3.2,0,450,1);
  ground(pavement,0x999792,0,151.05,W,4.3,0,510,1);
  ground(pavement,0xb0aaa0,0,154.1,W,1.8,0,733,1);
  box(0x999589,0,-1.65,154.9,W,3.3,.4);
  for(const z of [128.05,136.54,137.26,145.75])box(0xbcb5a8,0,-.079,z,W,.16,.22);
  ground(pavement,0xb9b5a9,0,136.90,W,.64,-.005,440,1);
  for(const z of [135.93,137.87])ground(pavement,0xefbd55,0,z,W,.102,-.117,400,1);
  for(const z of [128.67,145.13])ground(pavement,0xe8e6df,0,z,W,.126,-.117,400,1);
  for(let x=-870;x<870;x+=12)for(const z of [132.20,141.60]){
    ground(pavement,0xe5e1d9,x,z,3.04,.138,-.113);
  }
  for(let x=-185;x<=185;x+=2.8){
    ground(unlit,0x746d64,x,126.52,.018,3,.015);
    ground(unlit,0x746d64,x,154.04,.021,1.85,.017);
  }

  // Wrought-iron river rail and paired masonry posts. Upper rail sits below
  // standing eye level to keep the water and Esplanade visible across it.
  for(let x=-600;x<600;x+=12) {
    box(0x827e77,x,.475,154.53,.37,.95,.37);
    box(0xaca79c,x,.96,154.53,.47,.095,.47);
    for(let j=1;j<=5;j++)box(0x343a37,x+2*j,.464,154.53,.055,.928,.055);
  }
  for(const y of [.17,.51,.915])box(0x383d39,0,y,154.53,1200,.053,.055);
  for (let x=-216;x<=216;x+=.316){
    box(0x43453f,x,.534,154.53,.024,.745,.025)
  }
  // Slim curved parkway luminaires.
  for(let x=-485;x<490;x+=35) {
    const z=146.63, h=8.5;
    const dark=0x4e534e;
    pole(dark,x,0,z,x,.65,z,.145);
    pole(dark,x,.64,z,x,h,z,.068);
    let y=h,p=z;
    for(let j=1;j<=5;j++){
      const a=j*Math.PI/10;
      pole(dark,x,y,p,x,h+1.45*Math.sin(a),z-1.45*(1-Math.cos(a)),.05);
      y=h+1.45*Math.sin(a); p=z-1.45*(1-Math.cos(a));
    }
    pole(dark,x,y,p,x,y,p-1.27,.05);
    box(0x8f9691,x,y-.055,p-1.34,.38,.156,.73);
    box(0xf2ede1,x,y-.135,p-1.34,.335,.05,.53,unlit);
  }
  for(const x of [-81,-25,26,84]){
    pole(0x76786e,x,0,127.5,x,2.95,127.5,.036);
    box(0x61655d,x,2.56,127.5,.48,.77,.04);
    box(0xc5c5bc,x,2.56,127.47,.45,.74,.026);
    box(0x885348,x,2.826,127.44,.405,.098,.025);
    for(let j=0;j<3;j++)box(0x484e4b,x,2.619-j*.092,127.44,.266,.036,.025)
  }

  // Several everyday car silhouettes parked to the sides of the main vista.
  for(let [x,z] of [[-68,130.7],[-56,142],[-31,143.7],[41,134.8],[68,139.1],[131,130.66],[-95,134.44],[149,144],[-186,131]]){
    const car=pick([0xe1e0d9,0x443e41,0x6b767c,0x263644,0x643226,0xb9baba]);
    const sign=z<137 ? -1 : 1;
    ground(unlit,0x353739,x+.25,z-.13,4.84,1.99,-.09);
    box(0x252625,x,.073,z,3.68,.173,1.65);
    box(car,x,.447,z,4.42,.675,1.782);
    box(0x2b333a,x+.15,.976,z,2.48,.514,1.60);
    box(car,x+.15,1.251,z,2.37,.082,1.64);
    for(let s of [-1,1]){
      const z1=z+s*.81;
      for(const i of [-1,1]){
        pole(0x232526,x+1.45*i,.205,z1-.10,x+1.45*i,.205,z1+.10,.337);
        pole(0x888887,x+1.45*i,.205,z1-.116,x+1.45*i,.205,z1+.116,.193);
        pole(car,x+.15+i*1.13,1.253,z1,x+.15+i*1.48,.726,z1,.046)
      }
      box(car,x+.15,1,z1,.071,.436,.045);
      box(0xf0f0dc,x+2*sign,.617,z+s*.892,.414,.142,.026);
      box(0xb7472c,x-2.03*sign,.523,z+s*.892,.316,.202,.026);
    }
  }

  // Back Bay massing and window bays. Several facades share a UV tiled
  // elevation; the offset per building changes the blind and window pattern.
  const profiles=[];
  function windows(frame,glass,spandrel,sash,style) {
    const map=paint(512,768,(c,w,h)=>{
      c.fillStyle=frame;c.fillRect(0,0,w,h);
      for(let i=0;i<16;i++)for(let j=0;j<16;j++){
        const x=i*32,y=j*48;
        const m=style==='brick'?7:style==='classic'?5:1;
        const top=style==='brick'?10:style==='glass'?1:4;
        const dw=32-2*m,dh=48-top-(style==='brick'?8:2);
        c.fillStyle=spandrel;c.fillRect(x+m,y,dw,top);
        c.fillStyle=glass;c.fillRect(x+m,y+top,dw,dh);
        c.fillStyle='rgba(218,228,231,'+range(.01,.22)+')';
        c.fillRect(x+m,y+top,dw,dh);
        if(style!=='glass'&&rand()<.28){
          c.fillStyle=rand()<.89?'rgba(192,189,177,.45)':'rgba(223,191,114,.55)';
          c.fillRect(x+m,y+top,dw,range(4,.82*dh));
        }
        c.fillStyle='#101a2070';c.fillRect(x+m,y+top,dw,2.4);
        c.fillStyle='#13172188';c.fillRect(x+m,y+top,2.25,dh);
        c.fillStyle=sash;c.fillRect(x+m,y+top+dh-1,dw,1);
        if(style==='classic'||style==='brick') {
          c.fillRect(x+m+dw*.5,y+top,1.25,dh);
          c.fillRect(x+m,y+top+dh*.49,dw,1.2);
        }
        if(style==='glass' && j===15) {
          c.fillStyle='#d2e4fa26';c.fillRect(x+1,0,15,h);
        }
      }
    });
    return flat(map);
  }
  const rust=windows('#98624c','#302f32','#7c5649','#ab9b86','brick');
  const lime=windows('#d3c6ae','#2d353d','#87796c','#8a837a','classic');
  const stripe=windows('#c4c2b7','#344854','#757975','#a0a2a2','tower');
  const pane=windows('#415661','#497896','#7b9dab','#8dabbb','glass');
  const blue=windows('#9badb3','#355772','#405363','#758496','tower');
  const dark=windows('#4e5156','#202c3b','#3b4144','#8d8d85','tower');
  const bay = [rust,rust,lime,lime,stripe,blue];
  function elevation(x,z,w,h,d,m,c=0xffffff,bay=2.63,base=0,yaw=0){
    const q=yaw ? new T.Quaternion().setFromAxisAngle(yAxis,yaw) : null;
    const steps=Math.max(5,Math.round(w/bay)), rows=Math.max(3,Math.round(h/3.87));
    put(m,cube,c,x,h*.5+base,z,w,h,d,q,steps/16,rows/16,
      Math.floor(rand()*16)/16,Math.floor(rand()*16)/16);
    put(unlit,cube,0x92908b,x,h+.27+base,z,w+.45,.56,d+.45,q);
    profiles.push([x,z,w,h+base,d,m===pane?'#607f98':m===rust?'#787070':'#7e868d']);
  }
  function unit(x,z,w,h,d,m,c,spacing){
    const angle=Math.sin(x*z)*.34;
    elevation(x,z,w,h,d,m,c,spacing,0,angle);
    const q = new T.Quaternion().setFromAxisAngle(yAxis,angle);
    if(h>55) {
      const floors=Math.round(h/4.3);
      const bands=pick([4,5,6]);
      for(let j=bands;j<floors;j+=bands) {
        put(unlit,cube,pick([0x695e50,0x9a948a,0xd5d1bc]),x,j*h/floors,z,w+.93,1.14,d+.7,q);
      }
      for(let j=0;j<5;j++){
        const height=range(2,10);
        box(0x7d7a74,x+range(-.33,.33)*w,h+height/2,z+range(-.24,.24)*d,w*.21,height,d*.19,unlit);
      }
    }
    box(0x97938c,x+w*.13,h+1.91,z,w*.55,3.7,d*.52,unlit);
    box(0x5a5a57,x+w*.17,h+2.42,z,w*.20,4.75,d*.36,unlit);
    if(rand()<.4)pole(0x4d5358,x,h,z,x,h+range(7,15),z,.27,unlit);
  }
  for(let k=0;k<3;k++){
    for(let x=-1620;x<1620;){
      const w=range(18,52), z=[745,830,935][k]+range(0,22);
      const h=range(10,26)+k*range(3,16);
      const m=k===0 ? pick([rust,rust,rust,lime]) : pick(bay);
      elevation(x+w*.5,z,w,h,range(26,52),m,pick([0xdfdedb,0xe3d4c7,0xeeeeeb,0xfff9ed]),3.12);
      box(0x8f8a7e,x+w*.49,h+1.12,z,w*.63,2.17,15,unlit);
      if(k===0){
        for(let j=0;j<3;j++){
          box(0x785747,x+w*(.16+j*.31),h+1.77,z-6,1.4,3.58,1.56,unlit)
        }
      }
      x+=w+range(1.1,6);
    }
  }
  for(let x=-1610;x<1600;x+=range(55,95)){
    const k=Math.abs(x)>900 ? 1.6 : 1;
    unit(x,range(975,1050),range(20,47),range(38,66)*k,range(23,54),pick(bay),0xece7e0)
  }
  // Beacon Street, Prudential and the staggered hotel blocks to the west.
  for(const [x,z,w,h,d,m] of [
    [-728,1100,58,93,34,lime],[-609,1060,42,76,38,stripe],[-475,1020,56,102,45,blue],
    [-351,1140,33,152,50,blue],[-310,1130,43,92,38,stripe],[-246,1110,76,88,51,lime],
    [-189,1105,33,107,42,stripe],[-133,1050,47,66,52,rust],[-64,1060,51,73,42,lime],
    [-18,1179,30,127,44,pane],[16,1110,24,88,36,dark],[118,1090,46,103,39,blue],
    [180,1186,76,128,32,lime],[216,1136,39,91,36,stripe],[293,1200,45,98,42,dark],
    [357,1120,31,78,33,lime],[428,1145,30,133,41,blue],[663,1240,53,83,51,lime],
    [966,1330,75,104,51,lime],[1121,1230,56,130,46,stripe],[1257,1210,60,86,40,pane]
  ])unit(x,z,w,h,d,m,0xeeeae1);
  for(let x=-910;x<900;x+=range(51,92)){
    const h=range(60,121);
    unit(x,range(1460,1510),range(24,66),h,range(33,71),pick([stripe,lime,dark]),0xdad7d4);
  }
  const spire=new T.ConeGeometry(1,1,8);
  for(const [x,z,height] of [[305,909,73],[78,866,51],[-294,927,74],[-676,930,49],[495,900,65]]){
    elevation(x,z,9,height,9,pick([rust,lime]));
    box(0xcdbaa8,x,height+1,z,11,2,11,unlit);
    put(unlit,spire,0x444948,x,height+10,z,6,19,6);
    pole(0x514e4b,x,height+18,z,x,height+22,z,.24,unlit);
  }
  // The Pru, with its slatted top and needle.
  const p=-81,q=1210;
  elevation(p,q,50,208,50,dark,0xaaaeb3,2.20);
  for(let i=-24;i<=24;i+=4.8){
    box(0x929599,p+i,103,q-25.22,.673,206,.737,unlit)
  }
  box(0x3c4049,p,209,q,51,13,51,unlit);
  for(let i=0;i<5;i++)box(i===4?0xe3ded0:0x91928e,p,204+i*2.8,q,52,.86,52,unlit);
  const name=flat(paint(1024,170,(c,w,h)=>{
    c.fillStyle='#3a4049';c.fillRect(0,0,w,h);
    c.fillStyle='#efece2';c.textBaseline='middle';
    c.textAlign='center';c.font='bold 130px Arial';c.fillText('PRUDENTIAL',w/2,h/2,963);
  }));
  put(name,quad,0xffffff,p,209,q-26.2,47,7.4,1,new T.Quaternion().setFromAxisAngle(yAxis,Math.PI));
  for(let j=-2;j<=2;j++) {
    box(0x646465,p+8*j,216,q,6.8,4,21,unlit);
    pole(0x454544,p+8*j,217,q,p+8*j,226+rand()*12,q,.41,unlit)
  }
  pole(0x222734,p,216,q,p,265,q,.86,unlit);
  pole(0x656874,p,265,q,p,276,q,.407,unlit);
  // 111 Huntington's pierced crown and blue faceted shaft.
  elevation(-154,1248,48,153,46,blue,0xeefbff,2.26);
  const rounded=new T.CylinderGeometry(1,1,1,20);
  put(pane,rounded,0xc4d5e2,-154,80,1237,19,159,19,null,3,2.55);
  for(let i=0;i<4;i++)put(unlit,rounded,0xa5b2b4,-154,157+i*5.1,1237,19,.95,19);
  for(let i=0;i<14;i++){
    const a=i*Math.PI/7;
    box(0x8f9da3,-154+18*Math.cos(a),165,1237+18*Math.sin(a),1.1,17,1.1,unlit);
  }
  // Glass wedge of 200 Clarendon and the older stepped Berkeley tower.
  elevation(532,1327,35,235,79,pane,0xc0dcf3,2.65,0,-.18);
  elevation(552,1320,21,235,75,blue,0x87a4bb,2.37,0,-.18);
  for(let i=0;i<3;i++){
    elevation(760,1370,56-i*11,[116,14,10][i],54-i*11,lime,0xefe8d9,2.36,[0,116,130][i])
  }
  const cone=new T.ConeGeometry(1,1,4);
  put(unlit,cone,0x777e7b,760,150,1370,20,20,20,new T.Quaternion().setFromAxisAngle(yAxis,.785));
  pole(0x535656,760,155,1370,760,172,1370,.44,unlit);
  // City haze is shallower above the Charles than at street level.
  for(const mat of [lime,rust,pane,stripe,blue,dark,name]){
    mat.onBeforeCompile=s=>{
      s.fragmentShader=s.fragmentShader.replace('#include <fog_fragment>',[
        '#ifdef USE_FOG',
        ' float skylineDepth=max(0.,vFogDepth-200.);',
        ' float mist=1.-exp(-0.00000038*skylineDepth*skylineDepth);',
        ' gl_FragColor.rgb = mix(gl_FragColor.rgb,fogColor,mist);',
        '#endif'
      ].join('\n'));
    };
  }

  // Esplanade. Dappled tree crowns are painted in local coordinates, not
  // scenery mapped onto the sky. Moving behind a sail or bridge reveals them.
  const treeMap=paint(512,512,(c)=>{
    c.lineCap='round';
    c.strokeStyle='#493821';
    c.lineWidth=15;
    c.beginPath();c.moveTo(265,510);c.lineTo(260,251);c.stroke();
    for(let i=0;i<28;i++){
      c.beginPath();c.lineWidth=range(1.2,6.3);
      c.moveTo(260,range(310,422));c.lineTo(range(98,424),range(85,261));c.stroke()
    }
    const cluster=[];
    for(let i=0;i<220;i++){
      const a=rand()*Math.PI*2,r=181*Math.sqrt(rand());
      cluster.push([262+Math.sin(a)*r,230+Math.cos(a)*r,range(24,53)]);
    }
    cluster.sort((a,b)=>b[1]-a[1]);
    for(const [x,y,r] of cluster){
      const d=range(.74,1.15)*(1.10-.0012*y);
      for(let i=0;i<117;i++){
        const a=rand()*2*Math.PI,s=r*Math.sqrt(rand());
        const l=(136+s*Math.cos(a)*.66)*d*range(.62,1.35);
        c.fillStyle='rgb('+l+','+l+','+l+')';
        c.beginPath();c.ellipse(x+Math.cos(a)*s,y+Math.sin(a)*s,range(2,7),range(2,7),0,0,6.29);c.fill()
      }
    }
  });
  treeMap.wrapS=treeMap.wrapT=T.ClampToEdgeWrapping;
  const grove=flat(treeMap);grove.alphaTest=.465;grove.side=T.DoubleSide;
  const leaves=[0x85824f,0x6e8145,0x627e51,0xad894a,0x818d53,0x985e34,0xb7985a,0x50694a,0x717145];
  box(0x666b5d,0,-2.55,656,W,4.8,13);
  ground(pavement,0x718248,0,891,W,482,-.043,157,19);
  box(0xbcb9a1,0,-.12,650,W,.45,.72,unlit);
  box(0x404b34,0,2.8,671,W,5.6,21,unlit);
  for(let k=0;k<3;k++) {
    for(let x=-1550;x<1550;x+=range(6,13)){
      const h=range(6,19)+4*k,w=h*range(.82,1.5);
      put(grove,quad,pick(leaves),x,h*.49,655+22*k+rand()*10,w,h,1,
        new T.Quaternion().setFromAxisAngle(yAxis,range(-.37,.37)));
    }
  }
  // Sparse parkway trees also screen the road at the far ends.
  for(const s of [-1,1]){
    for(let x=81;x<1050;x+=range(10,22)){
      const h=range(12,23),w=h*range(.82,1.24),col=pick(leaves);
      const z=pick([126,147.1]);
      for(let k=0;k<2;k++)put(grove,quad,col,x*s,h*.5,z,w,h,1,
        new T.Quaternion().setFromAxisAngle(yAxis,k*1.33+.23));
    }
  }
  // Harvard Bridge piers in the west, Longfellow Bridge in the east.
  for(const [cx,h,spans] of [[-309,7.44,23],[1245,12.37,11]]){
    const w=510/spans;
    box(0x585a59,cx,h-1.87,405,19.5,2.4,510);
    box(0x9b978d,cx,h-.642,405,20,.55,510);
    for(let j=0;j<=spans;j++){
      const z=150+j*w;
      box(0x747268,cx,(h-5.77)*.5,z,20,h-.84,3.25);
      box(0x8e8b7f,cx,h-3.89,z,20.6,1.98,5.22);
      if(j<spans){
        for(const s of [-1,1]){
          const x=cx+s*9.93;
          box(0x4e5251,x,h-2.06,z+w*.5,.35,1.14,w);
          box(0x7d8079,x,h+.4,z+w*.5,.13,.14,w);
          if(j%2===0){
            pole(0x55595a,x,h,z,x,h+7.58,z,.105);
            box(0xbcb9aa,x,h+7.62,z,.8,.63,.8)
          }
        }
      }
      if(cx>0&&j>3&&j<8){
        box(0x9d958b,cx-10,h+4,z,4.5,10,4.5);
        put(unlit,cone,0x777776,cx-10,h+11,z,3,5,3)
      }
    }
  }

  // Reflected skyline painted from the same building extents. The fragment
  // shader bends the reflected viewing ray with short and long ripples.
  const Wm=2048,Hm=256;
  const reflect=paint(Wm,Hm,(c,w,h)=>{
    const g=c.createLinearGradient(0,0,0,h);
    g.addColorStop(0,'#7ca3c8');g.addColorStop(1,'#cfdfeb');
    c.fillStyle=g;c.fillRect(0,0,w,h);
    for(const [x,z,b,y,d,col] of profiles.sort((a,b)=>b[1]-a[1])){
      const s=1200/(z-58);
      const u=(x*s/3500+.5)*w;
      const wid=(b+Math.abs(x/z)*d)*s/3500*w;
      const height=y*s*.71;
      c.fillStyle=col;c.fillRect(u-wid/2,h-height,wid,height);
    }
    for(let i=0;i<w;i+=4){
      c.fillStyle=rand()>.5?'#434d41':'#515448';c.fillRect(i,h-16-rand()*11,5,28)
    }
  });
  reflect.wrapS=reflect.wrapT=T.ClampToEdgeWrapping;
  const ripples=paint(512,512,(c,w,h)=>{
    const a=c.createImageData(w,h);
    for(let i=0;i<w*h;i++){
      a.data[4*i]=rand()*255;a.data[4*i+1]=rand()*255;
      a.data[4*i+2]=rand()*255;a.data[4*i+3]=255;
    }
    c.putImageData(a,0,0);
  });
  ripples.colorSpace=T.NoColorSpace;
  const water=flat();
  water.onBeforeCompile=s=>{
    s.uniforms.waveAtlas={value:ripples};
    s.uniforms.horizonAtlas={value:reflect};
    s.vertexShader='varying vec3 vRiver;\n'+s.vertexShader.replace('#include <worldpos_vertex>',
      '#include <worldpos_vertex>\n vRiver=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader='varying vec3 vRiver; uniform sampler2D waveAtlas; uniform sampler2D horizonAtlas;\n'+
      s.fragmentShader.replace('#include <color_fragment>',`
        vec3 rd=normalize(vRiver-cameraPosition);
        vec2 p=vRiver.xz;
        float e=max(-rd.y,.0);
        vec3 s1=texture2D(waveAtlas,p*vec2(.00065,.0034)).rgb-.5;
        vec3 s2=texture2D(waveAtlas,p*vec2(.0018,.009)+s1.xy*.003).rgb-.5;
        vec3 s3=texture2D(waveAtlas,p*vec2(.000216,.00097)).rgb-.5;
        vec3 ripple=s1+s2*.74+s3*.43;
        float hor=.5+.343*rd.x/max(.01,rd.z);
        vec2 uv=vec2(hor+ripple.x*.026,e*3.26+ripple.y*.29+.025);
        vec3 reflection=texture2D(horizonAtlas,clamp(uv,vec2(.001),vec2(.999))).rgb;
        vec3 riverTint=vec3(.042,.111,.173);
        float fresnel=mix(.29,.92,pow(1.-e,3.5));
        vec3 base = mix(riverTint,reflection*.62,fresnel);
        base *= .96+.24*ripple.y+.25*ripple.z;
        float skyLight=smoothstep(.0,.2,e+.46*ripple.z);
        base+=skyLight*vec3(.019,.046,.079);
        base+=pow(max(0.,dot(rd,normalize(vec3(-.8,-.13,.55)))),22.)*
              pow(clamp(.51+ripple.x*.89,0.,1.),12.)*vec3(.85,.71,.59);
        diffuseColor.rgb=base;
      `);
  };
  ground(water,0xffffff,0,402.5,W,496,-1.68);
  const canvas=flat();
  canvas.side=T.DoubleSide;
  const sail=new T.BufferGeometry();
  sail.setAttribute('position',new T.Float32BufferAttribute([0,0,0,.04,1,.01,.95,.049,.083],3));
  sail.setAttribute('normal',new T.Float32BufferAttribute([0,0,-1,0,0,-1,0,0,-1],3));
  sail.setAttribute('uv',new T.Float32BufferAttribute([0,0,0,1,1,0],2));
  for(const [x,z,h] of [[-115,310,8.2],[-41,339,10.6],[27,438,12],[38,402,10.5],[112,297,9.1],[181,463,11],[221,530,12],[-14,586,11],[-196,276,10.8],[-139,450,11.3]]){
    const y=-1.64,k=h/10;
    const angle=range(-.69,.65);
    const rot=new T.Quaternion().setFromAxisAngle(yAxis,angle),sign=rand()>.46?1:-1;
    put(unlit,cube,0xd0d1ca,x,y+.265,z,5.86*k,.58,1.84*k,rot);
    put(unlit,cube,0x303e53,x,y+.16,z,5.84*k,.22,1.82*k,rot);
    pole(0x4c504e,x,y,z,x,y+h,z,.044,unlit);
    put(canvas,sail,0xf5f1e6,x,y+1.2*k,z,3.62*k*sign,8.67*k,1,rot);
    put(canvas,sail,0xd7d9d6,x,y+1.01*k,z,-2.44*k*sign,6.78*k,1,rot);
    ground(unlit,0x455f6b,x,z,6.83*k,1.97*k,-1.643);
  }
  flush();
  return district;
}
