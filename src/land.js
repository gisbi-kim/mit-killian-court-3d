import * as T from 'three';
import {visor} from './visor.js';
import {make,box,tile,tex,maps,seed,stone,metal,PI} from './finishes.js';
export function person(scene){
 // Pixel coordinates of the edited 967 x 1626 portrait. The same single
 // image supplies the glasses, the body, the sky and the comparison view.
 const ref=[
  [466,916],[466,911],[468,906],[471,900],[476,896],[480,893],[484,891],[490,890],[494,887],[500,886.6],[504,887],[508,886.4],[516,889.5],[522,893],[529,899],[533,905],[535,912],[533.3,921],
  [534.9,926],[534.9,934],[533.7,940],[530.5,948],[525,951],[522,957],[519.8,962],[519.8,982],[523,986],[527,990],[539,998],[552,1006],[561,1012],[566,1019],[569,1027],
  [575.6,1052],[582.5,1085],[588,1108],[590,1122],[589.5,1138],[586.4,1149],[584.6,1160],[579,1171],[580,1178],[579.4,1186],[576,1192],[567,1198],[562,1205],[553,1211],
  [555,1231],[555.8,1253],[555,1274],[552,1301],[550.8,1321],[548.6,1337],[545,1362],[542.3,1393],[540,1404],[534,1426],[529.6,1456],[525,1484],[523,1501],[524,1516],
  [526.5,1529],[526,1535],[531,1538],[538,1545],[541.5,1551],[540.4,1559],[534,1564],[521,1566],[512,1564],[502,1559],[495,1550],[488,1545],[482,1538],[479.8,1533],
  [479,1512],[480.5,1499],[482.6,1470],[485,1441],[486,1425],[490,1411],[492.5,1396],[491,1380],[489.6,1347],[490.8,1306],[490,1285],[487.8,1285],[486,1305],[484,1337],
  [482.5,1357],[479,1369],[473.6,1395],[471.7,1408],[472.4,1433],[474,1470],[475.2,1503],[472,1517],[471,1526],[473,1531],[465,1537],[461,1545],[456,1553],[449,1559],[445,1569],
  [443,1577],[438,1580],[423,1580],[411,1577],[408,1572],[409,1564],[414,1556],[418,1548],[418,1527],[420.7,1519],[419,1484],[420.8,1446],[425,1419],[425,1379],[421,1350],
  [419,1318],[420.8,1260],[424,1230],[426,1210],[419.5,1200],[417,1196],[409,1190],[403.5,1184],[398.5,1169],[394,1154],[389,1138],[388,1121],[388.5,1104],[391.8,1089],[397,1070],
  [405,1046],[413,1025],[419,1014],[428,1005],[437,998],[456,989],[472,982],[478.6,980],[481,976],[481,961],[477,953],[476,950],[470,947],[466,939],[465.8,930],[467,922]];
 const unit=1.762/694, cx=487, base=1581;
 const tr=([x,y])=>new T.Vector2((x-cx)*unit,(base-y)*unit);
 const shape=new T.Shape(ref.map(([x,y])=>tr([x-(x<480 && y>1002 && y<1400?.8:0),y])));
 for(let hole of [[[546.2,1099],[551.7,1111],[549.2,1123],[546,1112]],[[425,1121],[427,1128],[425,1133],[423.6,1127]]])shape.holes.push(new T.Path(hole.map(tr)));
 const geo=new T.ShapeGeometry(shape),uv=geo.attributes.uv,v=geo.attributes.position;
 for(let i=0;i<v.count;i++)uv.setXY(i,(cx+v.getX(i)/unit)/967,1-(base-v.getY(i)/unit)/1626);
 const group=new T.Group();scene.add(group);group.position.set(1.356,-.021,58.028);
 const model=make(group,geo,new T.MeshBasicMaterial({map:maps.visionPhoto,side:T.DoubleSide,fog:false}),0,0,0,false);
 model.material.transparent=true;model.renderOrder=3;model.scale.setScalar(1.034);
 const glint=visor(model,tr);
 const spot=tex(192,192,(c,w,h)=>{let g=c.createRadialGradient(96,96,0,96,96,96);g.addColorStop(0,'#13120fd9');g.addColorStop(.45,'#14130880');g.addColorStop(1,'#15140400');c.fillStyle=g;c.fillRect(0,0,192,192)});
 const flat=new T.MeshBasicMaterial({map:spot,transparent:true,depthWrite:false});
 for(let x of [-.12,.054])tile(model,flat,x,.016,0,.285,.374).rotation.x=-PI/2;
 tile(group,flat,.359,.017,-.125,1.51,.434).rotation.set(-PI/2,.0,.454);
 return {object:group,update(cam,enabled){
  const d=cam.position.distanceTo(group.position);
  group.visible=enabled&&d>1.04&&cam.position.y<11;
  const amount=T.MathUtils.smoothstep(d,1.04,2.08)*(1.-T.MathUtils.smoothstep(cam.position.y,6,11));
  if(group.visible){model.material.transparent=true;model.material.opacity=amount;flat.opacity=amount;glint.value=amount;}
  model.rotation.y=Math.atan2(cam.position.x-group.position.x,cam.position.z-group.position.z)
 }}
}
export function ground(scene,trees){
 const rnd=seed(2339);
 const beyond=tile(scene,new T.MeshBasicMaterial({color:0x727e71}),0,-.07,-1000,4100,2250);beyond.rotation.x=-PI/2;
 const mask=tex(2048,2048,(c,w,h)=>{
   c.fillStyle='#fff';c.fillRect(0,0,w,h);
   c.scale(w/240,h/240);c.translate(120,80);
   function shade(x,z,r,t){
    const g=c.createRadialGradient(x,z,0,x,z,r);
    g.addColorStop(0,'rgba(32,22,14,'+t+')');g.addColorStop(.4,'rgba(39,35,33,'+t*.35+')');g.addColorStop(1,'#14121500');
    c.fillStyle=g;c.fillRect(x-r,z-r,r*2,r*2)
   }
   for(let {x,z,r} of trees){shade(x,z,r*1.56,.71);shade(x+1.04,z-.65,2.78,.62);shade(x,z,1.78,.92);shade(x,z,.67,1)}
   for(const s of [-1,1])for(let z of [18,36,48,65,74,92,103]){shade(24.77*s,z,1.05,.9);shade(24.77*s,z+.71,.8,.76);shade(24.77*s,z-.71,.8,.76)}
   for(let i=0;i<470;i++)shade(rnd()*120-60,rnd()*130,1+rnd()*6,rnd()*.119);
   for(let i=0;i<120;i++)shade(rnd()*120-60,rnd()*130,1.4+rnd()*14,rnd()*.10)
 });
 const turf=new T.MeshLambertMaterial({color:0xffffff});
 turf.onBeforeCompile=s=>{
   Object.assign(s.uniforms,{scatter:{value:maps.leafFile},grass:{value:maps.grassFile},occlusion:{value:mask},printMap:{value:maps.visionPhoto}});
   s.vertexShader='varying vec3 turfP;\n'+s.vertexShader.replace('#include <worldpos_vertex>','#include <worldpos_vertex>\n turfP=(modelMatrix*vec4(transformed,1.)).xyz;');
   s.fragmentShader='uniform sampler2D scatter,grass,occlusion,printMap;varying vec3 turfP;\n'+s.fragmentShader.replace('#include <color_fragment>',`
   vec2 p=turfP.xz;
   vec3 a=texture2D(scatter,p/3.23).rgb;
   vec3 b=texture2D(grass,vec2(p.x*.93+p.y*.38,p.x*.38-p.y*.93)/4.7).rgb;
   vec3 c=texture2D(grass,p/19.).rgb;
   float occ=texture2D(occlusion,vec2(.5,2./3.)+vec2(1.,-1.)*p/240.).g;
   float brown=smoothstep(.091,.293,a.r-a.g);
   vec2 A=p/1.38;
   vec2 U=abs(fract(A*.5)*2.-1.);
   vec2 B=p*mat2(.887,.431,-.431,.887)/1.17+103.15;
   vec2 V=abs(fract(B*.5)*2.-1.);
   vec3 turfSample=texture2D(printMap,vec2(.02,.008)+U*vec2(.36,.214)).rgb;
   vec3 turfSample2=texture2D(printMap,vec2(.642,.01)+V*vec2(.35,.205)).rgb;
   float k=clamp(c.r*3.04-.17+sin(p.x*1.8+p.y*1.7)*.352,.0,1.);
   vec3 tf=mix(turfSample,turfSample2,k);
   float luma=tf.g;
   tf*=vec3(1.09,1.31,1.53)*clamp(.69+luma*4.1,.79,1.75);
   vec3 leaf=a*vec3(.88,.86,.87);
   vec3 grassCol=mix(a*vec3(.076,.51,.498),b*vec3(.216,1.29,1.034),.48);
   vec3 turf=mix(mix(grassCol,leaf,brown*.53),tf,.68);
   float deep=smoothstep(6.,35.,length(cameraPosition.xz-turfP.xz));
   float pattern=texture2D(grass,p/8.+c.rb*.31).g;
   float fall=smoothstep(.057,.185,c.g+pattern*.25);
   turf*=mix(vec3(1.56,1.42,.88),vec3(2.57,1.82,1.3),deep);
   turf=pow(max(turf,vec3(.00001)),vec3(1.086))*vec3(1.23,1.224,1.172);
   turf*=mix(vec3(.91,.98,.85),vec3(1.18,1.044,1.12),fall);
   diffuseColor.rgb=turf*mix(.24,1.096,occ)*clamp(.5+c.g*1.43+pattern*2.88,.61,1.45);
   `)
 };
 let pad=tile(scene,turf,0,-.012,-137.5,1250,525);pad.rotation.x=-PI/2;
 const path=stone(0xb7ad9c,2.5,.39),border=stone(0xb6afa5),steel=metal(0x302d27),slat=metal(0x775030);
 const walk=(x,z,w,d,a=0)=>{
  const g=new T.Group();scene.add(g);g.position.set(x,.003,z);g.rotation.y=a;
  box(g,path,0,-.038,0,w,.079,d,false);
  for(let s of [-1,1])box(g,border,s*(w/2-.074),-.023,0,.155,.055,d,false);
  for(let i=-d/2;i<d/2;i+=2.13)box(g,steel,0,.002,i,w-.35,.004,.012,false)
 };
 walk(0,5.46,2.5,107,PI/2);
 walk(0,109.5,3.96,107,PI/2);
 walk(0,117.7,7,14.69,0);
 walk(0,123.3,3.38,235,PI/2);
 for(let s of [-1,1]){
  walk(22.85*s,57.6,2.9,101.9);walk(51.1*s,57.86,3.32,102.3);
  for(let z of [27,56,83])walk(37.024*s,z,2.62,26.8,PI/2);
  walk(12*s,116.928,2.5,25,-s*1.013);
  for(let z of [18,36,48,65,74,92,103]){
    let g=new T.Group();g.position.set(24.77*s,0,z);g.rotation.y=-s*PI/2;scene.add(g);
    for(let i=0;i<5;i++)box(g,slat,0,.461,-.22+i*.103,2.146,.062,.082);
    for(let i=0;i<4;i++)box(g,slat,0,.58+i*.106,-.267-i*.018,2.146,.093,.053);
    for(let x of [-.83,.83]){
      box(g,steel,x,.47,-.25,.058,.97,.074).rotation.x=-.107;
      box(g,steel,x,.214,.16,.067,.439,.09);box(g,steel,x,.393,0,.086,.067,.548)
    }
   }
   for(let z of [11,31,53,80,101]){
    let x=s*21.13;
    make(scene,new T.CylinderGeometry(.05,.086,3.9,12),steel,x,1.95,z);
    for(let [y,w,h] of [[.12,.264,.254],[.411,.137,.555],[3.904,.208,.093],[4.47,.344,.085]]){
      make(scene,new T.CylinderGeometry(w,w*1.04,h,16),steel,x,y,z)
    }
    make(scene,new T.CylinderGeometry(.264,.182,.509,8),stone(0xf2efe4),x,4.18,z);
    make(scene,new T.ConeGeometry(.37,.28,8),steel,x,4.647,z)
   }
 }
 // Mesh grass and curled leaf litter nearest the observer.
 const pts=[],rgb=[],col=new T.Color();
 function put(x,y,z,c,m){pts.push(x,y,z);rgb.push(c.r*m,c.g*m,c.b*m)}
 const hues=[0x8b673c,0xc29770,0x927450,0x9b8565,0x83714c,0x65452d,0xa58b60,0x7f5624];
 for(let i=0;i<38800;i++){
  let x=rnd()*42-21,z=7+rnd()*100;
  if(i<9400){const mix=()=>rnd()+rnd()+rnd()-1.5;
   x=1.69+mix()*6.31;z=56.8+mix()*6.82;
   if(i<3500){x=2.03+mix()*2.77;z=57.6+mix()*2.75}
   if(Math.abs(x-1.35)<.22&&Math.abs(z-58)<.178)continue;}
  if(i<8750&&Math.sin(x*1.7+Math.cos(z*2.6))<-.68&&rnd()<.75)continue;
  const a=rnd()*6.28,k=.011+rnd()**1.72*.044,r=k*Math.cos(a),t=k*Math.sin(a),h=.008+rnd()*.027;
  col.set(hues[Math.floor(rnd()*hues.length)]).multiplyScalar(.73+rnd()*.48);
  if(i<9400){
   const leaf=[[-.7,-.26],[-.31,-.31],[-.2,-.85],[.055,-.4],[.46,-.63],[.43,-.26],[1,0],[.51,.19],[.54,.64],[.054,.319],[-.31,.82],[-.4,.282],[-.74,.31]];
   for(let j=0;j<leaf.length;j++){
    put(x,.005,z,col,.66);
    for(let f of [leaf[j],leaf[(j+1)%leaf.length]]){
     let [u,v]=f;put(x+r*u+t*v,.009+(j%2)*h*.54,z+t*u-r*v,col,(.48+.56*rnd())*(v<0?.77:1.19))
    }
   }
  }else{
   put(x-r*.35,.002,z-t*.35,col,.73);put(x+t*.424,h,z-r*.424,col,1);
   put(x+r,h*.5,z+t,col,.9);put(x-r*.35,.002,z-t*.35,col,.79);put(x+r,h*.5,z+t,col,.68);put(x-t*.42,.016,z+r*.42,col,.95);
  }
 }
 for(let i=0;i<53000;i++){
  let x=1.35+22*(rnd()-.5),z=57+23*(rnd()-.5);
  if(Math.abs(x-1.35)<.26&&Math.abs(z-58.09)<.15)continue;
  let h=.003+rnd()*.024;
  col.set(rnd()>.5?0x537849:0x748e56).multiplyScalar(.37+rnd()*.62);
  put(x-.003,-.012,z,col,.24);put(x+.004,-.012,z,col,.58);put(x+(rnd()-.5)*.027,h,z+.01,col,1);
 }
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
 make(scene,g,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}),0,0,0,false)
}
