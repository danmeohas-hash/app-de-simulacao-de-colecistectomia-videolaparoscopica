// Cena 3D: anatomia procedural, materiais e instrumentos. Tela: esquerda = direita do paciente.
const V = (x,y,z)=>new THREE.Vector3(x,y,z), clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)), mix=(a,b,t)=>a+(b-a)*t;
let _s=7; const rnd=()=>{_s=(_s*16807)%2147483647;return _s/2147483647};
const _h=(x,y,z)=>{const s=Math.sin(x*127.1+y*311.7+z*74.7)*43758.5453;return s-Math.floor(s)};
function noise(x,y,z){
  const X=Math.floor(x),Y=Math.floor(y),Z=Math.floor(z),f=t=>t*t*(3-2*t),u=f(x-X),v=f(y-Y),w=f(z-Z);
  const L=k=>mix(mix(_h(X,Y,Z+k),_h(X+1,Y,Z+k),u),mix(_h(X,Y+1,Z+k),_h(X+1,Y+1,Z+k),u),v);
  return mix(L(0),L(1),w)*2-1;
}
// Texturas em canvas
function tex(w,h,draw,rx=1,ry=1){
  const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);t.anisotropy=4;return t;
}
function speck(g,w,h,base,cols,n,r0,r1,a){
  g.fillStyle=base;g.fillRect(0,0,w,h);
  for(let i=0;i<n;i++){const x=rnd()*w,y=rnd()*h,r=mix(r0,r1,rnd());g.globalAlpha=a*rnd();g.fillStyle=cols[i%cols.length];
    for(const dx of[-w,0,w]){g.beginPath();g.ellipse(x+dx,y,r,r*mix(.5,1,rnd()),rnd()*3,0,7);g.fill()}}
  g.globalAlpha=1;
}
function veins(g,w,h,n,col,lw){
  const go=(x,y,a,l,k)=>{for(let i=0;i<l;i++){const x2=x+Math.cos(a)*7,y2=y+Math.sin(a)*7;g.lineWidth=k*(1-i/l*.7);g.beginPath();g.moveTo(x,y);g.lineTo(x2,y2);g.stroke();x=x2;y=y2;a+=(rnd()-.5)*.7;if(k>.7&&rnd()<.13)go(x,y,a+(rnd()<.5?-.8:.8),l*.55,k*.6)}};
  g.strokeStyle=col;g.lineCap='round';for(let i=0;i<n;i++)go(rnd()*w,rnd()*h,rnd()*6.3,26,lw);
}
const sRGB=t=>{t.encoding=THREE.sRGBEncoding;return t};
let T=null;
function texturas(){
  if(T)return T;
  T={ bump:tex(256,256,(g,w,h)=>speck(g,w,h,'#808080',['#fff','#000','#bbb','#444'],900,2,9,.28),3,3),
    figado:sRGB(tex(512,512,(g,w,h)=>{speck(g,w,h,'#7d2c20',['#64201a','#913d2b','#702619','#9a4632'],2600,2,13,.16)},3,2)),
    gordura:sRGB(tex(256,256,(g,w,h)=>{speck(g,w,h,'#cf9a4c',['#e3bb72','#b97a3a','#ecd094','#c4683f'],700,3,16,.32);veins(g,w,h,9,'#9c2f2299',1.3)})),
    intestino:sRGB(tex(256,256,(g,w,h)=>{speck(g,w,h,'#cf8478',['#dc9c8e','#bd6d62','#e3a99a'],300,5,24,.35);veins(g,w,h,12,'#a5382f99',1.5)},3,1)) };
  return T;
}
const cor=h=>new THREE.Color(h).convertSRGBToLinear();
const mat=(h,o={})=>new THREE.MeshPhysicalMaterial(Object.assign({color:cor(h),roughness:.42,metalness:0,clearcoat:.55,clearcoatRoughness:.22,bumpMap:texturas().bump,bumpScale:.012},o));

// Tubo de raio variável cuja curva pode ser atualizada
class Tubo{
  constructor(pts,rad,m,nu=60,nv=20,k=''){
    Object.assign(this,{rad,nu,nv});const g=this.g=new THREE.BufferGeometry(),uv=[],ix=[];
    this.pos=new Float32Array((nu+1)*(nv+1)*3);
    for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){uv.push(j/nv,i/nu);if(i<nu&&j<nv){const a=i*(nv+1)+j,b=a+nv+1;ix.push(a,b,a+1,b,b+1,a+1)}}
    g.setAttribute('position',new THREE.BufferAttribute(this.pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ix);
    this.mesh=new THREE.Mesh(g,m);this.mesh.userData.k=k;this.set(pts);
  }
  set(pts){
    const c=this.curve=new THREE.CatmullRomCurve3(pts),{nu,nv,pos}=this,F=c.computeFrenetFrames(nu,false);let q=0;
    for(let i=0;i<=nu;i++){const u=i/nu,p=c.getPointAt(u);for(let j=0;j<=nv;j++){const a=j/nv*Math.PI*2,r=typeof this.rad==='number'?this.rad:this.rad(u,a),s=Math.sin(a)*r,d=-Math.cos(a)*r;
      pos[q++]=p.x+d*F.normals[i].x+s*F.binormals[i].x;pos[q++]=p.y+d*F.normals[i].y+s*F.binormals[i].y;pos[q++]=p.z+d*F.normals[i].z+s*F.binormals[i].z}}
    this.g.attributes.position.needsUpdate=true;this.g.computeVertexNormals();
    const n=this.g.attributes.normal;
    for(let i=0;i<=nu;i++){const a=i*(nv+1),b=a+nv,x=n.getX(a)+n.getX(b),y=n.getY(a)+n.getY(b),z=n.getZ(a)+n.getZ(b),l=Math.hypot(x,y,z)||1;n.setXYZ(a,x/l,y/l,z/l);n.setXYZ(b,x/l,y/l,z/l)}
    this.g.computeBoundingSphere();
  }
}
const _bg=[];
function bolha(r,m,k,det=2){ // massa lobulada
  if(!_bg.length)for(let i=0;i<5;i++){const g=new THREE.SphereGeometry(1,28,20),p=g.attributes.position;for(let j=0;j<p.count;j++){const x=p.getX(j),y=p.getY(j),z=p.getZ(j),d=1+.26*noise(x*1.3+i*9,y*1.3,z*1.3)+.05*noise(x*3,y*3+i*5,z*3);p.setXYZ(j,x*d,y*d,z*d)}g.computeVertexNormals();_bg.push(g)}
  const o=new THREE.Mesh(_bg[Math.floor(rnd()*5)],m);o.scale.set(r*mix(.85,1.25,rnd()),r*mix(.8,1.1,rnd()),r*mix(.75,1,rnd()));o.rotation.set(rnd()*6,rnd()*6,rnd()*6);o.userData.k=k;return o;
}
const FIG={c:[-.5,3.6,-2.6],r:[7,3.9,2.4]};
const figZ=(x,y)=>FIG.c[2]+FIG.r[2]*Math.sqrt(Math.max(0,1-((x-FIG.c[0])/FIG.r[0])**2-((y-FIG.c[1])/FIG.r[1])**2));

const GB={ // curvas da vesícula: fundo -> colo
  solta:[V(-1.75,-1.35,1.55),V(-1.95,-.35,1.6),V(-1.75,.75,1.35),V(-1.1,1,.95),V(-.55,.15,.5)],
  fundo:[V(-1.75,4,.5),V(-1.65,2.9,.55),V(-1.3,1.9,.65),V(-.75,.95,.75),V(-.55,.15,.5)],
  alta: [V(-1.75,4,.5),V(-1.7,2.9,.55),V(-1.55,1.9,.6),V(-1.25,.95,.65),V(-.55,.15,.5)],
  livre:[V(-1.9,4.2,1.2),V(-2.5,3.4,1.9),V(-3.1,2.6,2.2),V(-3.5,1.7,2.2),V(-3.35,.9,2.1)]
};
const GBR=[[0,0],[.03,.36],[.1,.62],[.28,.8],[.5,.74],[.7,.56],[.83,.43],[.92,.24],[1,.12]];
const gbRaio=ag=>(u,a)=>{let i=1;while(i<GBR.length-1&&u>GBR[i][0])i++;const[p,q]=[GBR[i-1],GBR[i]],t=clamp((u-p[0])/(q[0]-p[0]));
  return mix(p[1],q[1],i===1?Math.sqrt(t):t*t*(3-2*t))*(1+.16*ag*(u<.85?1:0))*(1+.05*noise(Math.cos(a)*1.6,Math.sin(a)*1.6,u*7))};

const Cena={
  init(cv){
    const r=this.r=new THREE.WebGLRenderer({canvas:cv,antialias:true,preserveDrawingBuffer:false});
    r.outputEncoding=THREE.sRGBEncoding;r.toneMapping=THREE.ACESFilmicToneMapping;r.toneMappingExposure=1.02;
    this.s=new THREE.Scene();this.s.background=new THREE.Color('#160605');this.s.fog=new THREE.Fog('#160605',9,21);
    this.cam=new THREE.PerspectiveCamera(48,1,.1,60);this.s.add(this.cam);
    const l=new THREE.PointLight('#fff4e6',1.12,40,1.1);l.position.set(.5,.7,0);this.cam.add(l);
    const l2=new THREE.PointLight('#ffe9d8',.3,40,1);l2.position.set(-2.2,-.8,0);this.cam.add(l2);
    this.s.add(new THREE.HemisphereLight('#ffd9c8','#40100c',.42));
    this.camP=V(0,-.3,10.5);this.camT=V(-.3,.9,0);this.W=null;
  },
  monta(caso){
    if(this.W){this.s.remove(this.W);this.W.traverse(o=>{if(o.geometry&&!_bg.includes(o.geometry))o.geometry.dispose()})}
    _s=7;const W=this.W=new THREE.Group(),t=texturas();this.s.add(W);
    const M=this.M={
      gord:mat('#ffffff',{map:t.gordura,bumpScale:.02}),areolar:mat('#f3dccb',{roughness:.3,transparent:true,opacity:.93}),
      fibro:mat('#dcc3b0',{roughness:.55}),arteria:mat('#c4281e',{bumpScale:.003}),via:mat('#93a85c',{bumpScale:.004}),ducto:mat('#cdbd7c',{bumpScale:.004}),
      sangue:mat('#8f0c0c',{roughness:.12,clearcoat:1,bumpScale:0}),bile:mat('#96a01e',{roughness:.15,clearcoat:1,bumpScale:0}),
      clip:new THREE.MeshStandardMaterial({color:'#e9eef2',roughness:.25,metalness:.35}),leito:mat('#94402f',{roughness:.7,clearcoat:.1,bumpScale:.03,side:2})
    };
    const alvo=this.alvo=[],add=(o,p=W)=>{p.add(o);if(o.userData.k)alvo.push(o);return o};
    // Fundo
    const parede=new THREE.Mesh(new THREE.SphereGeometry(15,32,20),new THREE.MeshStandardMaterial({color:'#7a2f29',roughness:.8,side:1}));parede.userData.k='nada';add(parede);
    const plano=new THREE.Mesh(new THREE.SphereGeometry(1,48,32),mat('#b98a70',{map:t.gordura,clearcoat:.12,roughness:.62,bumpScale:.03}));plano.scale.set(6.5,3,1.3);plano.position.set(.8,-1.4,-2.15);plano.userData.k='nada';add(plano);
    // Fígado
    const fg=new THREE.SphereGeometry(1,120,80),fp=fg.attributes.position;
    for(let i=0;i<fp.count;i++){const x=fp.getX(i)*FIG.r[0],y=fp.getY(i)*FIG.r[1],z=fp.getZ(i)*FIG.r[2],d=1+.012*noise(x*.9,y*.9,z*.9);
      const sulco=.4*Math.exp(-(((x+2.7-.25*(y+3))/.75)**2)-(((y+3.05)/.16)**2));fp.setXYZ(i,x*d,y*d,z*d-(z>0?sulco:0))}
    fg.computeVertexNormals();const fig=new THREE.Mesh(fg,mat('#ffffff',{map:t.figado,bumpScale:.018,roughness:.36}));fig.position.set(...FIG.c);fig.userData.k='figado';add(fig);
    const rouv=new THREE.Mesh(new THREE.SphereGeometry(1,24,16),mat('#4d1712',{clearcoat:.2}));rouv.scale.set(.75,.09,.12);rouv.position.set(-3.2,.42,figZ(-3.2,.42)+.03);rouv.rotation.z=-.22;rouv.userData.k='figado';add(rouv);
    // Leito vesicular
    const lg=new THREE.BufferGeometry(),lp=[],li=[];
    for(let i=0;i<=14;i++)for(let j=0;j<=40;j++){const a=j/40*6.2832,q=i/14*(1+.05*Math.sin(a*5)),x=-1.55+.72*q*Math.cos(a),y=2.35+1.75*q*Math.sin(a);lp.push(x,y,figZ(x,y)+.09-.09*(i/14)**3);if(i<14&&j<40){const b=i*41+j;li.push(b,b+41,b+1,b+1,b+41,b+42)}}
    lg.setAttribute('position',new THREE.Float32BufferAttribute(lp,3));lg.setAttribute('uv',new THREE.Float32BufferAttribute(lp.filter((_,i)=>i%3<2),2));lg.setIndex(li);lg.computeVertexNormals();
    const leito=new THREE.Mesh(lg,M.leito);leito.userData.k='leito';add(leito);
    // Vísceras vizinhas
    add(new Tubo([V(.9,-2.9,.1),V(1.9,-2.45,.45),V(3.2,-2.5,.3),V(5.2,-1.7,-.6)],(u,a)=>.72*(1+.06*noise(u*9,Math.cos(a)*2,Math.sin(a)*2)),mat('#fff',{map:t.intestino}),60,24,'viscera').mesh);
    add(new Tubo([V(-6,-2.3,-.6),V(-4,-3,.1),V(-2.2,-3.5,.5),V(-.2,-3.9,.4)],u=>.78*(1+.14*Math.abs(Math.sin(u*17))),mat('#f0c8b4',{map:t.intestino}),80,24,'viscera').mesh);
    for(let i=0;i<34;i++){const o=bolha(mix(.45,.95,rnd()),M.gord,'viscera');o.position.set(mix(-5,4.5,rnd()),mix(-4.8,-2.7,rnd()),mix(-1.1,.4,rnd()));add(o)}
    // Vias biliares e artérias
    const curto=caso.anat==='curto',longo=caso.anat==='longo';
    this.cbd=new Tubo(curto?[V(1.7,2.1,-1.6),V(1.3,.8,-.15),V(.45,-.27,.2),V(.75,-1.5,.15),V(1,-3.2,-.2)]:[V(1.7,2.1,-1.6),V(1.42,.6,-.12),V(1.22,-.85,.12),V(1.1,-2,.12),V(1,-3.2,-.2)],.21,M.via,60,18,'cbd');add(this.cbd.mesh);
    const rh=caso.corcova?[V(3,-3.4,-.3),V(2.6,-1.4,-.25),V(2.1,.1,-.3),V(1.25,.72,-.42),V(.45,.6,.12),V(.12,.95,.12),V(.55,1.6,-.45)]:[V(3,-3.4,-.3),V(2.6,-1.4,-.25),V(2.1,.3,-.35),V(1.35,1.02,-.52),V(.75,1.2,-.3),V(.45,1.9,-.6)];
    this.rha=new Tubo(rh,.115,M.arteria,60,14,'rha');add(this.rha.mesh);
    this.ducto=this.via('ducto',curto?[V(-.6,.2,.52),V(-.12,.03,.42),V(.4,-.22,.24)]:longo?[V(-.6,.2,.52),V(.08,-.08,.42),V(.72,-.48,.38),V(.86,-1.25,.34),V(1.1,-1.95,.12)]:[V(-.6,.2,.52),V(-.1,-.08,.42),V(.5,-.32,.28),V(1.2,-.82,.12)],.1,M.ducto);
    this.arteria=this.via('arteria',caso.corcova?[V(-1.02,.85,.95),V(-.45,.8,.55),V(.13,.9,.14)]:[V(-1.02,.85,.95),V(-.4,.86,.5),V(.2,1.05,.05),V(.75,1.2,-.28)],.055,M.arteria);
    // Ducto setorial posterior direito, de implantação baixa: cruza o triângulo sem entrar na vesícula
    this.aberr=null;if(caso.anat==='aberrante'){this.aberr=new Tubo([V(-.05,1.85,-.8),V(.3,1.05,-.2),V(.72,.4,.08),V(1.3,-.3,.05)],.085,M.via,40,14,'aberr');add(this.aberr.mesh)}
    // Vesícula
    const ag=caso.agudo,gt=sRGB(tex(512,512,(g,w,h)=>{speck(g,w,h,ag?'#a5574a':'#8fa58c',ag?['#c07a64','#8b3a34','#b86d50','#d0a079']:['#a9b99c','#76938a','#b7bd96','#7f9d95'],500,8,40,.35);veins(g,w,h,ag?26:15,ag?'#7a1510bb':'#a3392faa',ag?2.6:2)}));
    this.gb=new Tubo(GB.solta,gbRaio(ag),mat('#fff',{map:gt,bumpScale:.008,roughness:.3,clearcoat:.8}),90,36,'gb');add(this.gb.mesh);
    // Gordura e peritônio a dissecar
    this.bol=[];
    const B=(x,y,z,r,g,m=M.gord)=>{const o=bolha(r,m.clone(),'bol');o.position.set(x,y,z);o.userData.b={g,h:1,s0:o.scale.clone(),c0:o.material.color.clone(),duro:false};this.bol.push(o);add(o)};
    for(let i=0;i<8;i++){const p=this.ducto.curve.getPointAt(.06+i*.078*Math.min(1,1.95/this.ducto.len));B(p.x+(rnd()-.5)*.08,p.y+(rnd()-.35)*.12,p.z+.14,mix(.17,.23,rnd()),'d')}
    for(let i=0;i<6;i++){const p=this.arteria.curve.getPointAt(.22+i*.12);B(p.x,p.y+(rnd()-.5)*.1,p.z+.12,mix(.15,.21,rnd()),'a')}
    const ap=x=>curto&&x>-.42?-.42+(x+.42)*.55:x; // triângulo estreito
    for(const[x,y]of[[-.42,.55],[-.12,.32],[-.1,.62],[.2,.12],[.22,.45],[.25,.75],[.55,.05],[.56,.4],[.6,.72],[.88,-.02],[.85,.42]])B(ap(x),y,mix(.42,.05,clamp((x+.4)/1.3)),mix(.2,.27,rnd()),'t');
    for(const[x,y,z]of[[-1.15,.32,.35],[-.85,.12,.25],[-.55,-.05,.25],[-.25,-.2,.18],[.05,-.3,.1],[.35,-.45,.05],[-.65,.25,.05],[-.2,.1,0]])B(ap(x),y,z,mix(.19,.25,rnd()),'p');
    for(const[x,y,z]of[[-.62,1.12,.25],[-.68,1.36,.15],[-.72,1.6,.05],[-.78,1.84,.02],[-.42,1.2,.0],[-.5,1.55,-.1]])B(x,y,z,mix(.16,.21,rnd()),'l');
    if(caso.congelado)this.bol.forEach((o,i)=>{if('dt'.includes(o.userData.b.g)&&i%2===0){o.userData.b.duro=true;o.material.dispose();o.material=M.fibro.clone();o.userData.b.c0=o.material.color.clone()}});
    // Ligamento hepatoduodenal (zona de perigo)
    for(let i=0;i<15;i++){const u=i/14,p=this.cbd.curve.getPointAt(.16+u*.72),o=bolha(mix(.2,.36,rnd()),M.gord,'perigo');o.position.set(p.x+(i%2?.36:-.02)+(i%3===2?-.32:0),p.y-(u<.3?.1:0),p.z+(i%3===0?.08:-.05));if(o.position.y>-.55&&o.position.x<1.35)o.position.x+=.45;add(o)}
    // Traves do leito
    this.trav=[];
    for(let s=0;s<5;s++)for(let i=0;i<4;i++){const y=1.0+s*.58+(rnd()-.5)*.1,x=-1.55+(i-1.5)*.32,o=bolha(.15,M.areolar.clone(),'trav');o.rotation.set(0,0,rnd()*6);o.position.set(x,y,figZ(x,y)+.24);o.scale.set(.11,.14,.26);o.userData.b={g:'s',s,h:1,s0:o.scale.clone(),c0:o.material.color.clone()};o.visible=false;this.trav.push(o);add(o)}
    this.poc=[];this.fum=[];
    // Linha R4U
    const lgm=new THREE.BufferGeometry().setFromPoints([V(-3.3,.3,1),V(-1.2,-.3,1.1),V(.6,-.62,.9),V(2.6,-.62,.8)]);
    this.r4u=new THREE.Line(lgm,new THREE.LineDashedMaterial({color:'#fff3d6',dashSize:.13,gapSize:.1,depthTest:false,transparent:true,opacity:.85}));this.r4u.computeLineDistances();this.r4u.renderOrder=9;W.add(this.r4u);
    this.auxF=this.instr('pinca');this.auxI=this.instr('pinca');this.auxF.visible=this.auxI.visible=false;W.add(this.auxF,this.auxI);
    this.bag=new THREE.Mesh(new THREE.SphereGeometry(1,24,16),new THREE.MeshPhysicalMaterial({color:'#dcebf0',transparent:true,opacity:.42,roughness:.2,clearcoat:1,depthWrite:false}));this.bag.visible=false;W.add(this.bag);
  },
  via(nome,pts,r,m){ // estrutura clipável, com grupo distal (lado da vesícula) que acompanha a peça
    const t=new Tubo(pts,r,m,40,14,nome),o={nome,curve:t.curve,r,m,len:t.curve.getLength(),clips:[],corte:null,dist:new THREE.Group(),prox:new THREE.Group(),mesh:t.mesh};
    this.W.add(o.dist,o.prox);o.prox.add(t.mesh);this.alvo.push(t.mesh);return o;
  },
  poeClip(o,u){
    const g=new THREE.Group(),L=o.r*3.4+.1;for(const s of[-1,1]){const b=new THREE.Mesh(new THREE.BoxGeometry(.055,L,.045),this.M.clip);b.position.z=s*(o.r*.72+.02);g.add(b)}
    const h=new THREE.Mesh(new THREE.BoxGeometry(.055,.05,o.r*1.44+.08),this.M.clip);h.position.y=L/2;g.add(h);
    g.position.copy(o.curve.getPointAt(u));g.quaternion.setFromUnitVectors(V(1,0,0),o.curve.getTangentAt(u));
    const c={u,g};o.clips.push(c);(o.corte!=null&&u<o.corte?o.dist:o.prox).add(g);return c;
  },
  corta(o,u){
    o.corte=u;o.prox.remove(o.mesh);this.alvo.splice(this.alvo.indexOf(o.mesh),1);const gap=.09/o.len;
    const peda=(a,b,g)=>{if(b-a<.03)return;const p=[];for(let i=0;i<=6;i++)p.push(o.curve.getPointAt(mix(a,b,i/6)));const t=new Tubo(p,q=>o.r*(q<.01||q>.99?.05:1),o.m,24,14,o.nome);g.add(t.mesh);this.alvo.push(t.mesh)};
    peda(0,Math.max(0,u-gap),o.dist);peda(Math.min(1,u+gap),1,o.prox);o.clips.forEach(c=>(c.u<u?o.dist:o.prox).add(c.g));
  },
  incisa(o,u){
    const p=o.curve.getPointAt(u),m=this.inc=new THREE.Mesh(new THREE.SphereGeometry(1,16,12),mat('#3d2a10',{clearcoat:.2}));
    m.scale.set(.05,o.r*.75,.035);m.position.copy(p).add(V(0,o.r*.15,o.r*.92));m.quaternion.setFromUnitVectors(V(1,0,0),o.curve.getTangentAt(u));this.W.add(m);
  },
  poeCateter(o,u){
    const p=o.curve.getPointAt(u).add(V(0,0,o.r*.9)),t=new Tubo([V(-4.6,-4.4,4.6),V(-1.9,-1.7,2),V(p.x-.35,p.y-.2,p.z+.35),p,o.curve.getPointAt(Math.min(.95,u+.12))],.038,mat('#6fb4dc',{roughness:.3}),60,10);
    this.cat=t.mesh;this.W.add(t.mesh);
  },
  tiraCateter(){if(this.cat){this.W.remove(this.cat);this.cat=null}},
  poca(p,tipo,taxa,origem){
    const g=new THREE.Group(),m=this.M[tipo];
    for(let i=0;i<4;i++){const b=bolha(1,m,'poca');b.position.set((rnd()-.5)*.5,-i*.45,0);b.scale.set(.75-i*.13,.62,.28);b.rotation.set(0,0,rnd());b.userData.p=null;g.add(b);this.alvo.push(b)}
    g.position.copy(p);const o={g,tipo,taxa,origem,q:.12,coag:0};g.children.forEach(b=>b.userData.p=o);this.W.add(g);this.poc.push(o);return o;
  },
  tiraPoca(o){this.W.remove(o.g);this.alvo=this.alvo.filter(b=>b.userData.p!==o);this.poc.splice(this.poc.indexOf(o),1)},
  instr(id){
    const g=new THREE.Group(),aco=new THREE.MeshStandardMaterial({color:'#cfd6da',metalness:.55,roughness:.28}),pr=new THREE.MeshStandardMaterial({color:'#23282b',roughness:.45});
    const cyl=(r1,r2,l,m,y)=>{const c=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,l,18),m);c.position.y=y+l/2;g.add(c);return c};
    const barra=(w,h,d,x,y,z,rz=0,rx=0)=>{const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),aco);b.position.set(x,y,z);b.rotation.set(rx,0,rz);g.add(b);return b};
    const s={pinca:.55,gancho:.5,maryland:.52,clip:.6,tesoura:.5,asp:0,bag:.2,cateter:.5}[id];
    cyl(.115,.115,12,id==='asp'||id==='clip'?aco:pr,s+.12);if(id!=='asp')cyl(.09,.1,.14,aco,s);
    if(id==='gancho'){cyl(.028,.028,.5,aco,0);const h=cyl(.028,.028,.2,aco,0);h.rotation.z=1.57;h.position.set(-.09,.02,0)}
    else if(id==='pinca'){g.userData.j=[barra(.07,.6,.12,-.05,.3,0,.09),barra(.07,.6,.12,.05,.3,0,-.09)]}
    else if(id==='maryland'){for(const x of[-1,1]){const c=new Tubo([V(x*.05,.55,0),V(x*.1-.02,.3,0),V(x*.035-.09,.0,0)],u=>mix(.055,.018,u),aco,14,8);g.add(c.mesh)}}
    else if(id==='clip'){barra(.09,.62,.09,-.11,.32,0);barra(.09,.62,.09,.11,.32,0);barra(.2,.05,.05,0,.1,0)}
    else if(id==='tesoura'){barra(.05,.52,.1,-.06,.27,0,.16);barra(.05,.52,.1,.06,.27,.03,-.16)}
    else if(id==='asp'){for(let i=0;i<4;i++){const f=new THREE.Mesh(new THREE.SphereGeometry(.03,8,8),pr);f.position.set(0,.15+i*.12,.1);g.add(f)}}
    else if(id==='cateter')cyl(.035,.035,.55,new THREE.MeshStandardMaterial({color:'#6fb4dc',roughness:.35}),0);
    else if(id==='bag'){const b=new THREE.Mesh(new THREE.TorusGeometry(.42,.02,8,30),aco);b.position.y=-.2;g.add(b)}
    return g;
  },
  mira(g,tip,porta){g.position.copy(tip);g.quaternion.setFromUnitVectors(V(0,1,0),porta.clone().sub(tip).normalize())},
  fumaca(p){
    if(this.fum.length>14)return;this._ft=this._ft||tex(64,64,(g)=>{const r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'#ffffff55');r.addColorStop(1,'#ffffff00');g.fillStyle=r;g.fillRect(0,0,64,64)});
    const s=new THREE.Sprite(new THREE.SpriteMaterial({map:this._ft,transparent:true,depthWrite:false,opacity:.5}));s.position.copy(p);s.scale.setScalar(.3);s.userData.v=0;this.W.add(s);this.fum.push(s);
  }
};
