{
const $=i=>document.getElementById(i), C=Cena, stage=$('stage'), cv=$('cv');
const calmo=matchMedia('(prefers-reduced-motion:reduce)').matches;
const VIS={geral:[V(0,-.3,10.5),V(-.3,.9,0)],anterior:[V(.5,-.5,6.4),V(0,.4,.2)],posterior:[V(-3.7,-3.7,4.3),V(-.3,.2,.1)],leito:[V(.4,.2,8.2),V(-1.4,2,0)]};
const PORTA={gancho:V(6.5,4.5,6.5),aux:V(-7,.5,6),fundo:V(-6,8,5)};
let escolha={caso:'eletiva',modo:'treino',anat:'sorteada'},G=null,home=true,fer='pinca',ferM=null,vista='geral',zoom=1,ptr={x:0,y:0,in:false,down:false},tip=V(0,0,2),alvoTip=V(0,0,2),hit=null,ult=0,msgT=0,rot=true;
const lim=()=>ANATOMIAS[G.anat].lim,sorteia=k=>SORTEIO[k][Math.floor(Math.random()*SORTEIO[k].length)];
const treino=()=>G.modo==='treino';
const ls={get(){try{return JSON.parse(localStorage.getItem('colelap')||'{}')}catch{return{}}},set(o){try{localStorage.setItem('colelap',JSON.stringify(o))}catch{}}};
const mmss=t=>String(Math.floor(t/60)).padStart(2,'0')+':'+String(Math.floor(t%60)).padStart(2,'0');

// ---------- som ----------
let ac=null,som=false,buz=null,bip=0;
function bipe(f,d,v){if(!som||!ac)return;const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=f;g.gain.setValueAtTime(v,ac.currentTime);g.gain.exponentialRampToValueAtTime(.0001,ac.currentTime+d);o.connect(g).connect(ac.destination);o.start();o.stop(ac.currentTime+d)}
function zumbe(on){if(!ac)return;if(!buz){buz=ac.createGain();buz.gain.value=0;const o=ac.createOscillator();o.type='sawtooth';o.frequency.value=310;o.connect(buz).connect(ac.destination);o.start()}buz.gain.setTargetAtTime(on&&som?.025:0,ac.currentTime,.02)}
$('b-som').onclick=e=>{som=!som;if(som&&!ac)try{ac=new AudioContext()}catch{}ac?.resume?.();e.target.setAttribute('aria-pressed',som)};

// ---------- mensagens, registro, modal ----------
function msg(t,bad,s=3.4){const m=$('msg');m.textContent=t;m.className='on'+(bad?' bad':'');msgT=s}
function reg(t,p=0,id){if(id){if(G.unico[id])return false;G.unico[id]=1}G.log.push({t:G.t,x:t,p});return true}
let foco=null;
function modal(html,bts=[]){
  zumbe(false);ptr.down=false;if($('modal').hidden)foco=document.activeElement;
  $('m-box').innerHTML=html+'<div class="row"></div>';const r=$('m-box').lastChild;
  bts.forEach(([n,f,pri])=>{const b=document.createElement('button');b.textContent=n;if(pri)b.className='pri';b.onclick=()=>{if(f?.(b)!==false)fecha()};r.append(b)});
  $('modal').hidden=false;$('m-box').scrollTop=0;$('m-box').focus();
}
function fecha(){$('modal').hidden=true;foco?.focus?.()}
$('modal').addEventListener('keydown',e=>{if(e.key!=='Tab')return;const f=[...$('m-box').querySelectorAll('button,input,a')];if(!f.length)return;const a=document.activeElement;if(e.shiftKey&&(a===f[0]||a===$('m-box'))){e.preventDefault();f[f.length-1].focus()}else if(!e.shiftKey&&a===f[f.length-1]){e.preventDefault();f[0].focus()}});
$('b-sobre').onclick=()=>modal(SOBRE,[['Fechar',null,1]]);
$('b-sair').onclick=()=>modal('<h2 id="m-t">Sair desta cirurgia?</h2><p>O progresso do caso atual será perdido.</p>',[['Continuar operando',null,1],['Voltar aos casos',irHome]]);

// ---------- início ----------
function pintaInicio(){
  const h=ls.get();
  $('casos').innerHTML=Object.entries(CASOS).map(([k,c])=>`<button role="radio" id="c-${k}" data-c="${k}" aria-checked="${k===escolha.caso}"><b>${c.nome}</b>${c.res}${h[k]?` Melhor nota: ${+h[k]}.`:''}</button>`).join('');
  $('modos').innerHTML=[['treino','Treino','Rótulos, linha R4U e orientação'],['prova','Avaliação','Sem ajuda, nota no final']].map(m=>`<button role="radio" id="m-${m[0]}" data-m="${m[0]}" aria-checked="${m[0]===escolha.modo}">${m[1]}<small>${m[2]}</small></button>`).join('');
}
$('inicio').onclick=e=>{const b=e.target.closest('[data-c],[data-m]');if(!b)return;if(b.dataset.c)escolha.caso=b.dataset.c;else escolha.modo=b.dataset.m;pintaInicio();$(b.id).focus()};
$('anat').innerHTML='<option value="sorteada">Sorteada a cada cirurgia</option>'+Object.entries(ANATOMIAS).map(([k,a])=>`<option value="${k}">${a.nome}</option>`).join('');$('anat').value=escolha.anat;$('anat').onchange=e=>escolha.anat=e.target.value;
$('b-go').onclick=()=>inicia(escolha.caso,escolha.modo,'acesso',escolha.anat==='sorteada'?sorteia(escolha.caso):escolha.anat);
function irHome(){home=true;document.body.classList.add('home');$('inicio').hidden=false;$('acesso').hidden=true;zumbe(false);
  novo('eletiva','treino');salta('clipagem');$('msg').className='';home=true;vai('geral');pintaInicio()}
function novo(caso,modo,anat){
  if(!ANATOMIAS[anat])anat=caso==='aguda'?'corcova':'habitual';
  const c={...CASOS[caso],anat,corcova:anat==='corcova'};G={caso,modo,anat,c,etapa:'acesso',t:0,sangue:0,co:0,lift:0,lat:0,liftA:0,latA:0,peel:0,peelA:0,solta:0,soltaA:0,vcs:false,vcsTent:0,fotos:null,log:[],unico:{},calor:{},duro:0,portas:0,fim:false,col:null,calculo:Math.random()<c.calculo,ensaca:0,faces:{},critico:null};
  C.monta(c);C.gb.set(GB.solta);
}
function inicia(caso,modo,et,anat){
  novo(caso,modo,anat);home=false;document.body.classList.remove('home');$('inicio').hidden=true;rot=modo==='treino';C.r4u.visible=false;
  if(et!=='acesso')salta(et);else entra('acesso');
}
// Leva a cena ao começo de uma etapa (repetir etapa, retomar sessão, capa)
function salta(et){
  const n=ETAPAS.findIndex(e=>e.id===et),ate=i=>n>i;
  if(ate(0)){G.portas=4;G.co=12}
  if(ate(1)){G.lift=G.lat=G.liftA=G.latA=1}
  if(ate(2)){[...C.bol].forEach(some);G.vcs=true}
  if(ate(3))for(const o of[C.ducto,C.arteria]){const k=.13/o.len;for(const u of o===C.arteria?[.3+k*1.8]:[.3-k/2,.3+k*1.3,.3+k*2.3])C.poeClip(o,u);C.corta(o,.3+k*.35)}
  if(ate(4)){C.trav.forEach(b=>{b.visible=false;b.userData.b.h=0});G.peel=G.peelA=1;G.solta=1;G.soltaA=1}
  forma();entra(et);
}
function some(o){o.visible=false;o.userData.b.h=0}

// ---------- etapas ----------
function entra(id){
  G.etapa=id;bandeja();$('acesso').hidden=id!=='acesso';$('views').hidden=id==='acesso';
  if(id==='acesso'){acesso();usa('pinca')}
  if(id==='exposicao'){vai('geral');usa('pinca');if(matchMedia('(pointer:coarse)').matches)msg('A ponta fica acima do seu dedo. Arraste para mirar e solte para agir.',0,6)}
  if(id==='disseccao'){vai('anterior');usa('gancho')}
  if(id==='clipagem'){vai('anterior');usa('clip')}
  if(id==='leito'){vai('leito');usa('gancho');G.peel=.35;fileira(0)}
  if(id==='revisao'){vai('leito');usa('asp');const z=(x,y)=>V(x,y,figZ(x,y)+.16);C.poca(z(-1.75,2.9),'sangue',.35,'leito');C.poca(z(-1.25,1.7),'sangue',.3,'leito');if(G.c.agudo)C.poca(z(-1.6,2.2),'sangue',.45,'leito')}
  if(id==='extracao'){vai('geral');usa('bag')}
  painel();
}
const fr=g=>{const b=C.bol.filter(o=>g.includes(o.userData.b.g));return b.filter(o=>o.userData.b.h<=0).length/b.length};
const crit=()=>({tri:Math.min(fr('d'),fr('a'),fr('t'),fr('p'))>=.82,placa:fr('l')>=.99,duas:Math.min(fr('d'),fr('a'),fr('p'))>=.82});
const barra=(n,p)=>`<div class="bar"><span>${n}</span><span>${Math.round(p*100)}%</span><i style="--p:${p*100}%"></i></div>`;
function painel(){
  const n=ETAPAS.findIndex(e=>e.id===G.etapa);
  $('steps').innerHTML=ETAPAS.map((e,i)=>`<li class="${i<n?'f':i===n?'a':''}"${i===n?' aria-current="step"':''}>${e.nome}</li>`).join('');
  let h='';
  if(G.etapa==='acesso'){const p=PORTAS[G.portas];
    h=G.portas===1&&G.co<8?`<h2>Pneumoperitônio</h2><p>Defina a pressão e insufle CO₂ antes dos demais trocartes.</p><label for="pr">Pressão: <b id="prv">${G.prv||6}</b> mmHg</label><input id="pr" type="range" min="4" max="24" value="${G.prv||6}" style="width:100%;height:44px;accent-color:#f0a04b">`
     :p?`<h2>Trocarte ${G.portas+1} de 4</h2><p><b>${p.n}</b><br>${p.d}</p><p>Toque no abdome para posicionar${treino()?'; o círculo mostra o alvo':''}.</p>`:'<h2>Portais posicionados</h2><p>Quatro trocartes inseridos, os três últimos sob visão direta.</p>';
  }else{const g=G.col&&!G.col.feito&&G.etapa==='clipagem'?GCOL[G.col.e]:GUIA[G.etapa];h=treino()?`<h2>${g[0]}</h2><p>${g[1]}</p><p>${g[2]}</p>`:`<h2>${g[0]}</h2>`;
    if(treino()&&G.etapa==='disseccao')h+='<div id="prog"></div>'}
  if(treino()&&G.etapa==='clipagem'&&!(G.col&&!G.col.feito)&&ANATOMIAS[G.anat].dica)h+=`<p><b>Atenção:</b> ${ANATOMIAS[G.anat].dica}</p>`;
  $('guia').innerHTML=h;if(G.etapa==='clipagem'&&G.col?.feito&&treino())$('guia').insertAdjacentHTML('beforeend','<p>Colangiografia concluída. No ducto, os 2 clipes do paciente vão além da incisão.</p>');const pr=$('pr');if(pr)pr.oninput=()=>{G.prv=+pr.value;$('prv').textContent=pr.value};
  const a=$('acts');a.innerHTML='';const bt=(n,f,pri)=>{const b=document.createElement('button');b.textContent=n;if(pri)b.className='pri';b.onclick=f;a.append(b)};
  if(G.etapa==='acesso'){if(G.portas===1&&G.co<8)bt('Insuflar',insufla,1);if(G.portas===4)bt('Introduzir a óptica',()=>entra('exposicao'),1)}
  else{
    if(G.etapa==='disseccao')bt('Declarar visão crítica',vcs,1);
    if(G.etapa==='revisao')bt('Concluir revisão',fimRevisao,1);
    if(G.etapa==='clipagem'&&C.ducto.corte==null&&!G.col?.feito)bt(G.col?'Cancelar colangiografia':'Fazer colangiografia',()=>G.col?cancelaCol():iniciaCol());
    if('disseccao clipagem'.includes(G.etapa)&&(!G.col||G.col.feito))bt('Mudar a conduta',conduta);
    $('b-rot').hidden=!treino();$('b-rot').setAttribute('aria-pressed',rot);
  }
  $('panel').scrollTop=0;progresso();
}
function progresso(){const p=$('prog');if(p)p.innerHTML=barra('Face anterior',fr('dat'))+barra('Face posterior',fr('p'))+barra('Placa cística',fr('l'))}

// ---------- acesso ----------
function acesso(){
  $('acesso').innerHTML=`<svg viewBox="0 0 400 440" role="img" aria-label="Abdome do paciente, cabeça para cima">
  <defs><linearGradient id="pl" x1="0" x2="1"><stop offset="0" stop-color="#b9785a"/><stop offset=".3" stop-color="#e2a988"/><stop offset=".62" stop-color="#e8b394"/><stop offset="1" stop-color="#b3704f"/></linearGradient><radialGradient id="um"><stop offset="0" stop-color="#6d3a28"/><stop offset="1" stop-color="#6d3a2800"/></radialGradient></defs>
  <path d="M40 0Q52 90 46 170T38 330Q34 390 28 440H372Q366 390 362 330T354 170T360 0Z" fill="url(#pl)"/>
  <path d="M46 0Q57 90 51 170T44 330Q40 390 35 440H365Q360 390 356 330T349 170T354 0Z" fill="#c97a2f" opacity=".22"/>
  <path d="M200 0V100M92 60Q145 98 192 74M308 60Q255 98 208 74" fill="none" stroke="#a9654a" stroke-width="3" opacity=".45" stroke-linecap="round"/>
  <path d="M200 108Q160 122 128 164T62 238M200 108Q240 122 272 164T338 238" fill="none" stroke="#f7cfb4" stroke-width="7" opacity=".55" stroke-linecap="round"/>
  <path d="M203 113Q165 127 133 169T68 243M197 113Q235 127 267 169T332 243" fill="none" stroke="#8f523a" stroke-width="2.5" opacity=".6" stroke-linecap="round"/>
  <path d="M200 135V270M200 312V430M140 250Q128 330 150 430M260 250Q272 330 250 430" fill="none" stroke="#a9654a" stroke-width="2.5" opacity=".28"/>
  <ellipse cx="200" cy="288" rx="15" ry="12" fill="url(#um)"/><path d="M191 287q9 8 18 0" stroke="#5d2f20" stroke-width="2.5" fill="none"/>
  <path d="M0 0H26Q38 150 28 300T14 440H0ZM400 0H374Q362 150 372 300T386 440H400Z" fill="#08323a"/>
  <g font-size="13" font-family="Barlow,sans-serif" font-weight="600" fill="#4a2214"><text x="212" y="112">Xifoide</text><text x="222" y="293">Umbigo</text><text x="236" y="222">Rebordo costal</text><text x="50" y="424">Direita</text><text x="350" y="424" text-anchor="end">Esquerda</text></g><g id="tr"></g></svg>`;
  portas();$('acesso').firstChild.onclick=e=>{
    const s=e.currentTarget,p=new DOMPoint(e.clientX,e.clientY).matrixTransform(s.getScreenCTM().inverse());
    if(G.portas>3)return;if(G.portas===1&&G.co<8)return msg('Insufle o pneumoperitônio antes do próximo trocarte.',1);
    const q=PORTAS[G.portas],d=Math.hypot(p.x-q.x,p.y-q.y);
    if(d<26){G.portas++;bipe(300,.12,.1);msg(G.portas===1?'Acesso umbilical estabelecido. Agora, o pneumoperitônio.':`${q.n}: posicionado sob visão direta.`);portas();painel()}
    else{reg(`Trocarte fora da posição: ${q.n}`,2);
      const reb=p.x<200?108+(200-p.x)*.94:108+(p.x-200)*.94;
      msg(p.y<reb?'Acima do rebordo costal: risco torácico. Reposicione.':`Posição inadequada para o portal ${q.n.split(',')[0].toLowerCase()}. A triangulação ficaria ruim.`,1)}
  };
}
function portas(){const q=PORTAS[G.portas];$('tr').innerHTML=PORTAS.slice(0,G.portas).map((p,i)=>{const r=i<2?13:9;return`<ellipse cx="${p.x+3}" cy="${p.y+5}" rx="${r+3}" ry="${r}" fill="#5d2f2066"/><circle cx="${p.x}" cy="${p.y}" r="${r}" fill="#dfe7ea" stroke="#5b7479" stroke-width="3"/><circle cx="${p.x}" cy="${p.y}" r="${r*.45}" fill="#0b2126"/>`}).join('')+(q&&treino()?`<circle cx="${q.x}" cy="${q.y}" r="18" fill="#fff3" stroke="#fff" stroke-width="3" stroke-dasharray="6 5"/>`:'')}
function insufla(){const p=G.prv||6;
  if(p<8){reg('Pressão insuficiente no pneumoperitônio',2,'pbaixa');return msg('Pressão baixa demais: sem espaço de trabalho. Use de 8 a 15 mmHg.',1)}
  if(p>15){reg(`Pressão excessiva no pneumoperitônio (${p} mmHg)`,4,'palta');return msg('Acima de 15 mmHg há queda do retorno venoso e pior ventilação. Reduza.',1)}
  G.co=p;msg(`Pneumoperitônio em ${p} mmHg.`);painel()}

// ---------- instrumentos ----------
$('tray').innerHTML=FER.map((f,i)=>`<button id="f-${f.id}" data-f="${f.id}" title="Tecla ${i+1}"><svg viewBox="0 0 58 24" aria-hidden="true">${f.svg}</svg>${f.nome}</button>`).join('');
$('tray').onclick=e=>{const b=e.target.closest('[data-f]');if(b)usa(b.dataset.f)};
function usa(id){fer=id;zumbe(false);if(ferM)C.s.remove(ferM);ferM=C.instr(id);C.s.add(ferM);for(const f of FER)$('f-'+f.id).setAttribute('aria-pressed',f.id===id)}
// O cateter só aparece na bandeja durante a colangiografia, no lugar do endobag
function bandeja(){const on=!!G.col&&!G.col.feito;$('f-cateter').hidden=!on;$('f-bag').hidden=on}
function vai(v){vista=v;zoom=1;for(const b of $('views').querySelectorAll('[data-v]'))b.setAttribute('aria-pressed',b.dataset.v===v)}
$('views').onclick=e=>{const v=e.target.dataset.v;if(v){vai(v);if(G.etapa==='disseccao')G.faces[v]=1}};
$('b-rot').onclick=()=>{rot=!rot;$('b-rot').setAttribute('aria-pressed',rot)};
const zz=d=>zoom=clamp(zoom*d,.6,1.4);$('z-in').onclick=()=>zz(.87);$('z-out').onclick=()=>zz(1.15);
cv.addEventListener('wheel',e=>{e.preventDefault();zz(e.deltaY>0?1.06:.94)},{passive:false});
addEventListener('keydown',e=>{if(home||!$('modal').hidden||e.ctrlKey||e.metaKey||e.altKey||e.target.tagName==='INPUT')return;const f=FER.filter(f=>!$('f-'+f.id).hidden)[+e.key-1];if(f)usa(f.id)});
// No toque, a ponta do instrumento fica DEDO px acima do dedo, para não ser encoberta.
// Gancho, Maryland e aspirador só ativam após ARMA s com o dedo parado; os demais agem ao soltar.
const DEDO=76,ARMA=.35,continuo=()=>'gancho maryland asp'.includes(fer);
const pega=e=>{const r=cv.getBoundingClientRect();ptr.toque=e.pointerType==='touch';ptr.x=e.clientX-r.left;ptr.y=clamp(e.clientY-r.top-(ptr.toque?DEDO:0),0,r.height);ptr.in=true;
  if(ptr.toque&&ptr.arma<ARMA&&Math.hypot(ptr.x-ptr.ax,ptr.y-ptr.ay)>7){ptr.arma=0;ptr.ax=ptr.x;ptr.ay=ptr.y}};
cv.onpointerdown=e=>{if(ptr.down)return;pega(e);if(home||!$('modal').hidden)return;ptr.id=e.pointerId;ptr.t0=e.timeStamp;ptr.arma=0;ptr.ax=ptr.x;ptr.ay=ptr.y;try{cv.setPointerCapture(e.pointerId)}catch{}ptr.down=true;mira()};
cv.onpointermove=e=>{if(!ptr.down||e.pointerId===ptr.id)pega(e)};
cv.onpointerup=e=>{if(!ptr.down||e.pointerId!==ptr.id)return;pega(e);ptr.down=false;zumbe(false);mira();
  if(ptr.toque&&e.timeStamp-ptr.t0<200)return msg(continuo()?'Mantenha o dedo parado para ativar. A ponta fica acima dele.':'Segure, mire com a ponta acima do dedo e solte para agir.');
  toque()};
cv.onpointercancel=e=>{if(e.pointerId===ptr.id){ptr.down=false;zumbe(false)}};
const ray=new THREE.Raycaster(),W=()=>cv.clientWidth,H=()=>cv.clientHeight;
function mira(){
  ray.setFromCamera({x:ptr.x/W()*2-1,y:1-ptr.y/H()*2},C.cam);
  hit=ray.intersectObjects(C.alvo.filter(o=>o.visible),false)[0]||null;
  if(hit)alvoTip.copy(hit.point);
}
const tela=p=>{const q=p.clone().project(C.cam);return{x:(q.x+1)/2*W(),y:(1-q.y)/2*H(),z:q.z}};
// estrutura tubular mais próxima do toque, em pixels
function perto(){
  let m=null;const lim=26;
  for(const[k,o]of[['ducto',C.ducto],['arteria',C.arteria],['cbd',C.cbd],['rha',C.rha],...(C.aberr?[['aberr',C.aberr]]:[])])for(let i=0;i<=60;i++){
    const u=i/60;if(o.corte!=null&&G.etapa!=='clipagem'&&u<o.corte)continue;const p=tela(o.curve.getPointAt(u)),d=Math.hypot(p.x-ptr.x,p.y-ptr.y)+('cbd rha aberr'.includes(k)?6:0);if(d<lim&&(!m||d<m.d))m={k,o,u,d}}
  return m;
}
const NOME={ducto:'ducto cístico',arteria:'artéria cística',cbd:'colédoco',rha:'artéria hepática direita',aberr:'ducto setorial posterior direito'};

// ---------- ações por toque ----------
function toque(){
  const k=hit?.object.userData.k;
  if(fer==='pinca'){
    if(G.etapa!=='exposicao')return msg('A tração já está mantida pelos portais laterais.');
    if(k!=='gb')return msg('Toque na vesícula para apreendê-la.');
    let u=0,b=9;for(let i=0;i<=40;i++){const d=C.gb.curve.getPointAt(i/40).distanceTo(hit.point);if(d<b){b=d;u=i/40}}
    if(!G.lift){if(u<.5){G.lift=1;msg('Fundo tracionado sobre o fígado. Agora, o infundíbulo.')}else msg('Comece pelo fundo da vesícula, a extremidade livre.')}
    else if(!G.lat){if(u>.5){G.lat=1;msg('Tração lateral do infundíbulo: o triângulo está aberto.');setTimeout(()=>{if(G.etapa==='exposicao'&&!home&&G.lat)entra('disseccao')},1500)}else msg('Apreenda mais abaixo, no infundíbulo, junto ao colo.')}
  }
  else if(fer==='clip')clipa();
  else if(fer==='tesoura')corte();
  else if(fer==='cateter'){
    if(!G.col||G.col.feito)return;if(G.col.e==='clipe')return msg('Primeiro, um clipe do lado da vesícula.');if(G.col.e==='incisao')return msg('Primeiro, a incisão parcial do ducto com a tesoura.');
    const n=perto();if(n?.k!=='ducto'||Math.abs(n.u-G.col.u)>.15)return msg('Leve o cateter até a incisão do ducto cístico.');
    if(!C.cat){C.poeCateter(C.ducto,G.col.u);msg('Cateter no ducto cístico.')}radioscopia();
  }
  else if(fer==='bag'){
    if(G.etapa!=='extracao')return msg(G.etapa==='revisao'?'Conclua a revisão antes de ensacar.':'A vesícula ainda está presa. Use o endobag no final.');
    if(k==='gb'&&!G.ensaca){G.ensaca=.001;msg('Peça no endobag, saindo pelo portal umbilical.')}else msg('Toque na vesícula para ensacá-la.');
  }
}
function clipa(){
  const n=perto();if(!n)return msg('Aproxime o clipador de uma estrutura tubular.');
  if(G.etapa==='exposicao')return msg('Exponha e disseque antes de clipar.',1);
  if(!G.vcs){
    if(treino()||(n.k==='ducto'||n.k==='arteria')&&fr(n.k[0])<.7)return msg('Nada deve ser clipado antes da visão crítica de segurança.',1);
    reg('Clipagem sem visão crítica de segurança',25,'semvcs');
  }
  if(n.k==='cbd')return critica('Clipagem do colédoco','O clipe foi aplicado na via biliar principal. É o erro clássico: o colédoco tracionado parece continuação do ducto cístico. A visão crítica nas duas faces existe para evitar esta confusão.');
  if(n.k==='aberr')return critica('Clipagem de ducto aberrante','O ducto setorial posterior direito foi clipado. Ele drena parte do fígado e não entra na vesícula: siga cada estrutura até a parede da vesícula antes de clipar.');
  if(n.k==='rha')return critica('Clipagem da artéria hepática direita','A artéria em corcova passa junto à vesícula e pode ser confundida com a cística. Um vaso calibroso no triângulo exige seguir seu trajeto até a parede da vesícula.');
  if(n.k==='ducto'&&G.col&&n.o.corte==null){const c=G.col;
    if(!c.feito&&c.e!=='clipe')return msg('Com a colangiografia em curso, não clipe o lado do paciente: o contraste não passaria.',1);
    if(!c.feito&&n.u>lim()*.6)return msg('Para a colangiografia, clipe o ducto junto à vesícula.',1);
    if(c.feito&&n.u<c.u+.08/n.o.len)return msg('Clipe além da incisão, do lado do paciente.',1);
  }
  const o=n.o,min=.1/o.len;if(o.clips.some(c=>Math.abs(c.u-n.u)<min))return msg('Muito próximo do outro clipe. Deslize alguns milímetros.');
  if(n.k==='ducto'&&n.u>lim()){reg('Clipe junto ao colédoco: risco de estenose',8);msg('Clipe muito próximo do colédoco: risco de estenose da via biliar.',1)}
  if(n.k==='arteria'&&o.corte==null){
    if(n.u*o.len<.6)return msg('Muito junto da vesícula. Deixe espaço para seccionar com o gancho.');
    if(treino()&&o.clips.length)return msg('Um clipe basta na artéria. Seccione com o gancho, do lado da vesícula.');
  }
  C.poeClip(o,n.u);bipe(900,.06,.1);
  const s=C.poc.find(p=>p.origem===o.nome);if(s&&o.corte!=null&&n.u>o.corte){s.taxa=0;msg('Coto controlado com clipe. Aspire para confirmar.')}
  else if(n.k==='arteria')msg(treino()?'Artéria clipada. Agora o gancho, entre o clipe e a vesícula.':'Artéria clipada.');
  else if(n.u<=lim())msg(`Clipe ${o.clips.length} no ducto.`);
  if(n.k==='ducto'&&G.col?.e==='clipe'){G.col.e='incisao';usa('tesoura');msg('Agora, a incisão parcial do ducto, além do clipe.');painel()}
  if(o.corte!=null)verClip();
}
function corte(){
  const n=perto();if(!n)return msg('Aproxime a tesoura de uma estrutura.');
  if(!G.vcs&&treino())return msg('Não seccione antes da visão crítica de segurança.',1);
  if(G.etapa==='exposicao')return msg('Exponha o triângulo primeiro.',1);
  if(!G.vcs)reg('Secção sem visão crítica de segurança',25,'semvcs');
  if(n.k==='cbd')return critica('Secção do colédoco','Transecção da via biliar principal, com necessidade de reconstrução em centro hepatobiliar.');
  if(n.k==='aberr')return critica('Secção de ducto aberrante','O ducto setorial posterior direito foi seccionado, com fístula biliar de um setor do fígado.');
  if(n.k==='rha')return critica('Secção da artéria hepática direita','Hemorragia importante e isquemia do lobo hepático direito.');
  if(n.o.corte!=null)return msg('Esta estrutura já foi seccionada.');
  if(n.k==='ducto'&&G.col&&!G.col.feito){
    if(G.col.e==='clipe')return msg('Primeiro, um clipe do lado da vesícula.');if(G.col.e==='cateter')return msg('O ducto já está aberto. Passe o cateter.');
    const m=Math.max(...n.o.clips.map(c=>c.u));if(n.u<m+.09/n.o.len)return msg('Faça a incisão além do clipe, do lado do paciente.');if(n.u>lim()*.78)return msg('Muito perto do colédoco. Incise mais junto ao clipe.',1);
    G.col.u=n.u;G.col.e='cateter';C.incisa(n.o,n.u);usa('cateter');msg('Ducto aberto parcialmente. Introduza o cateter.');return painel();
  }
  if(n.k==='arteria'){if(treino())return msg('A artéria se secciona com o gancho, depois de um clipe do lado do paciente.',1);reg('Artéria seccionada com tesoura, sem coagular o lado da vesícula',3)}
  secciona(n);
}
// Artéria: 1 clipe proximal e gancho. Ducto: 2 clipes proximais, 1 distal e tesoura.
function secciona(n){
  const o=n.o,min=n.k==='arteria'?1:2;
  const fica=o.clips.filter(c=>c.u>(n.k==='ducto'&&G.col?.feito?Math.max(n.u,G.col.u):n.u)).length,ves=o.clips.filter(c=>c.u<n.u).length,nm=NOME[n.k];
  if(o.clips.some(c=>Math.abs(c.u-n.u)<.05/o.len))return msg('A lâmina está sobre um clipe. Corte entre eles.');
  if(n.k==='ducto'&&treino()&&(fica<2||ves<1))return msg(`Faltam clipes: ${fica} de 2 do lado do paciente (à direita) e ${ves} de 1 do lado da vesícula.`,1,5);
  if(n.k==='ducto'&&C.inc)C.inc.visible=false;
  C.corta(o,n.u);bipe(1500,.05,.08);const p=o.curve.getPointAt(Math.min(1,n.u+.06)).add(V(0,-.05,.12));
  if(!fica){reg(`Coto da ${nm} sem clipe`.replace('da ducto','do ducto'),15);C.poca(p,n.k==='ducto'?'bile':'sangue',n.k==='ducto'?.3:3,o.nome);msg(n.k==='ducto'?'Fístula biliar pelo coto cístico: clipe já.':'Sangramento arterial: clipe o coto já.',1,5)}
  else if(fica<min)reg(`Apenas 1 clipe no coto: ${nm}`,6);
  if(!ves&&n.k==='ducto'){reg('Bile extravasada da vesícula por falta de clipe distal',4);C.poca(o.curve.getPointAt(Math.max(0,n.u-.1)).add(V(0,-.1,.15)),'bile',0,'vesicula')}
  if(fica)msg(`Secção: ${nm}.`.replace('Secção: d','Secção do d').replace('Secção: a','Secção da a'));
  verClip();painel();
}
function verClip(){if(G.etapa==='clipagem'||G.etapa==='disseccao'){const ok=[C.ducto,C.arteria].every(o=>o.corte!=null&&o.clips.some(c=>c.u>o.corte));if(ok)setTimeout(()=>{if(!home&&!G.fim&&(G.etapa==='clipagem'||G.etapa==='disseccao'))entra('leito')},1400)}}

// ---------- ações contínuas ----------
const esquenta=(k,dt,lim)=>{G.calor[k]=(G.calor[k]||0)+dt;return G.calor[k]>lim};
function folga(){for(const[k,v]of[['leito',-1.5],['figado',-1.5],['gb',-1],['ducto',-.4],['arteria',-.4]])G.calor[k]=Math.min(G.calor[k]||0,v)}
function tirou(o){some(o);folga();progresso();if(o.userData.b.g==='s'){const s=o.userData.b.s;if(C.trav.filter(b=>b.userData.b.s===s).every(b=>b.userData.b.h<=0)){G.peel=.35+.65*(s+1)/5;if(s<4)fileira(s+1);else{G.solta=1;msg('Vesícula totalmente descolada. Revise o leito.');setTimeout(()=>{if(G.etapa==='leito'&&!home)entra('revisao')},1800)}}}}
function fileira(s){C.trav.forEach(b=>{if(b.userData.b.s===s)b.visible=true})}
function segura(dt){
  zumbe(fer==='gancho');if(!hit||'pinca clip tesoura bag'.includes(fer))return;
  const o=hit.object,k=o.userData.k,b=o.userData.b,p=hit.point;
  if(fer==='asp'){
    if(k==='poca'){const q=o.userData.p;q.q-=dt*(q.taxa?.55:.7);if(q.q<=.05){if(!q.taxa)C.tiraPoca(q);else q.q=.05}}
    return;
  }
  const g=fer==='gancho';if(g)C.fumaca(p);
  // Secção da artéria já clipada (ou na etapa de clipagem) com o gancho
  if(g&&C.arteria.corte==null&&(G.etapa==='clipagem'||C.arteria.clips.length)){const n=perto();if(n?.k==='arteria'){
    const a=C.arteria,fica=a.clips.some(c=>c.u>n.u);
    if(a.clips.some(c=>Math.abs(c.u-n.u)<.1/a.len)){G.calor.sec=0;return msg('Gancho sobre o clipe: o metal conduz energia. Afaste em direção à vesícula.',1)}
    if(!fica&&treino()){G.calor.sec=0;return msg(a.clips.length?'Seccione do outro lado do clipe, junto à vesícula.':'Clipe a artéria do lado do paciente antes de seccionar.',1)}
    if(esquenta('sec',dt,.6)){secciona(n);folga();G.calor.arteria=-3}return}}
  if(k==='bol'||k==='trav'){
    if(k==='bol'&&G.etapa==='exposicao')return msg('Tracione fundo e infundíbulo antes de dissecar.');
    if(b.duro){G.duro+=dt;b.h=Math.max(.45,b.h-dt*.25);escala(o,g);
      if(G.duro>2.5&&!G.unico.duro1){G.unico.duro1=1;msg('Fibrose densa: o plano não se define aqui.',0,5)}
      if(G.duro>6&&!G.unico.duro2){reg('Insistência em fibrose densa, com sangramento',5,'duro2');C.poca(p.clone(),'sangue',.5,'leito');msg('Sangra e não abre plano. Reavalie a estratégia.',1,5)}
      if(G.duro>14)critica('Lesão vasculobiliar','A dissecção prosseguiu num triângulo sem planos, onde ducto, colédoco e artéria estão fundidos pela fibrose. Diante disso, a conduta segura é mudar a estratégia.');
      return}
    b.h-=dt*(g?1.9:k==='trav'?.6:1.25);escala(o,g);if(b.h<=0)tirou(o);return;
  }
  if(!g){if(k==='poca')msg('Aspire o campo para ver o ponto sangrante.');return}
  if(k==='poca'){const q=o.userData.p;if(q.origem!=='leito')return msg(q.origem==='vesicula'?'Bile se aspira, não se coagula.':'Coto se controla com clipe, não com energia.',1);
    if(q.q>.22)return msg('Muito sangue sobre o ponto: aspire primeiro.');q.coag+=dt;if(q.coag>.8&&q.taxa){q.taxa=0;q.q=.02;C.tiraPoca(q);folga();msg('Ponto coagulado.')}return}
  if(k==='cbd'||k==='rha'||k==='aberr'){msg(`Energia sobre ${k==='rha'?'a':'o'} ${NOME[k]}. Solte agora.`,1);if(esquenta(k,dt,.9))critica(k==='rha'?'Lesão da artéria hepática direita':`Lesão térmica do ${NOME[k]}`,'A energia foi aplicada sobre a estrutura nobre. Trabalhe junto à vesícula, acima da linha R4U, com pulsos curtos e o gancho afastado do pedículo.');return}
  if(k==='perigo'){msg('Abaixo da linha R4U, sobre o ligamento hepatoduodenal: zona de perigo.',1);if(esquenta(k,dt,.8)){reg('Dissecção abaixo da linha R4U',8);G.calor[k]=0;G.per=(G.per||0)+1;if(G.per>3)critica('Lesão térmica do colédoco','A dissecção continuou no ligamento hepatoduodenal, fora do triângulo hepatocístico.')}return}
  if(k==='ducto'||k==='arteria'){const e=C[k];if(e.corte!=null&&(k==='arteria'||G.etapa!=='clipagem'))return;msg(`Energia rente ${k==='ducto'?'ao ducto cístico':'à artéria cística'}. Use o Maryland.`,1);
    if(esquenta(k,dt,1.5)){G.calor[k]=-3;reg(`Lesão térmica: ${NOME[k]}`,8);if(k==='arteria'&&!C.poc.some(q=>q.origem==='leito'))C.poca(p.clone(),'sangue',.8,'leito')}return}
  if(k==='gb'){if(G.etapa==='exposicao')return;if(esquenta(k,dt,1.3)){G.calor[k]=-2;reg('Perfuração da vesícula, com extravasamento de bile',6);C.poca(p.clone().add(V(0,0,.05)),'bile',0,'vesicula');msg('Vesícula perfurada. Aspire a bile e recolha cálculos.',1)}return}
  if(k==='figado'||k==='leito'){if(G.etapa==='exposicao')return;if(esquenta(k,dt,1.1)){G.calor[k]=-2;reg('Plano profundo: sangramento hepático',4);C.poca(p.clone().add(V(0,0,.06)),'sangue',.45,'leito');msg('Você entrou no fígado. Volte ao plano da placa cística.',1)}return}
  if(k==='viscera'){msg('Gancho sobre víscera oca. Afaste.',1);if(esquenta(k,dt,.8)){G.calor[k]=-2;reg('Lesão térmica de víscera adjacente (duodeno, cólon ou omento)',12)}}
}
function escala(o,g){const b=o.userData.b,h=clamp(b.h);o.scale.copy(b.s0).multiplyScalar(.45+.55*h);o.material.color.copy(b.c0).lerp(cor(g?'#5a2c18':'#e8b78c'),(1-h)*.75)}

// ---------- colangiografia (opcional, antes de seccionar o ducto) ----------
function iniciaCol(){
  const c=C.ducto.clips;if(c.length>1||c.some(x=>x.u>lim()*.65))return msg('Já há clipe do lado do paciente: o contraste não chegaria ao colédoco.',1,5);
  G.col={e:c.length?'incisao':'clipe'};bandeja();vai('anterior');usa(c.length?'tesoura':'clip');painel();
}
function cancelaCol(){
  if(G.col.e==='cateter'){C.tiraCateter();reg('Colangiografia interrompida após abrir o ducto',4);G.col.feito=true;msg('Exame interrompido. Clipe o ducto além da incisão.')}else G.col=null;
  bandeja();usa('clip');painel();
}
function fimCol(t){C.tiraCateter();G.col.feito=true;reg(t,0);bandeja();usa('clip');painel();msg('Cateter retirado. Agora, 2 clipes do lado do paciente, além da incisão.',0,6)}
function radioscopia(){
  const s=G.col.rx=G.col.rx||{v:0,lavado:false,bolhas:false},VMIN=12;
  modal(`<h2 id="m-t">Radioscopia</h2><canvas id="rx" class="rx" width="1040" height="800" role="img" aria-label="Imagem da colangiografia"></canvas>
  <label for="cg-v" style="border:0;padding:0;min-height:0;display:block">Contraste injetado: <b id="cg-n"></b> mL</label><input type="range" id="cg-v" min="0" max="15" step="0.5">
  <button id="cg-s"></button><h3>Sua leitura</h3><p id="cg-r" role="status"></p><div class="op">${LEITURA.map(l=>`<button data-l="${l[0]}">${l[1]}</button>`).join('')}</div>`,[['Voltar ao campo']]);
  const pinta=()=>{desenhaRx($('rx'),{anat:G.anat,v:s.v,calculo:G.calculo,bolhas:s.bolhas,rotulos:treino()});$('cg-n').textContent=String(s.v).replace('.',',');$('cg-v').value=s.v;$('cg-s').textContent=s.lavado?(s.v?'Lavar com soro e repetir':'Cateter lavado'):'Lavar o cateter com soro'};
  const diz=t=>{const r=$('cg-r');r.textContent=t;if(t)r.scrollIntoView({block:'nearest'})};
  $('cg-v').oninput=e=>{const v=+e.target.value;if(!s.lavado&&v>0)s.bolhas=true;s.v=Math.max(s.v,v);pinta()};
  $('cg-s').onclick=()=>{s.lavado=true;s.bolhas=false;s.v=0;diz('');pinta()};
  $('m-box').querySelector('.op').onclick=e=>{const l=e.target.closest('[data-l]')?.dataset.l;if(!l)return;
    if(!s.v)return diz('Injete o contraste antes de ler a imagem.');
    const certo=s.bolhas&&s.v>=4&&l==='bolhas'?'bolhas':s.v<VMIN?'incompleto':s.bolhas?'bolhas':G.calculo?'calculo':'normal';
    if(l!==certo){
      const pq={incompleto:'O exame ainda está incompleto: faltam os ramos intra-hepáticos direito e esquerdo.',bolhas:'As falhas redondas e lisas são bolhas de ar: o cateter não foi lavado.',calculo:'Há uma falha de enchimento fixa no colédoco distal, com pouca passagem ao duodeno.',normal:'Os dois lados do fígado enchem, o colédoco não tem falhas e o contraste chega ao duodeno.'}[certo];
      if(reg('Leitura incorreta da colangiografia',treino()?3:8,'leitura')||treino())return diz(treino()?pq+' Reveja.':'O segundo cirurgião discorda da leitura. Reveja a imagem.');
      return diz('Ainda não. Reveja a imagem.');
    }
    if(l==='incompleto')return diz('Correto: injete mais contraste até encher os dois lados do fígado.');
    if(l==='bolhas')return diz('Correto: lave o cateter com soro e repita.');
    if(l==='normal'){fecha();return fimCol('Colangiografia sem cálculo'+(ANATOMIAS[G.anat].rx?`: ${ANATOMIAS[G.anat].rx}`:' e com anatomia habitual'))}
    modal('<h2 id="m-t">Cálculo no colédoco</h2><p>A leitura está certa. O que você faz?</p><div class="op"><button data-c="ex">Explorar a via biliar por laparoscopia, pelo ducto cístico, nesta cirurgia</button><button data-c="cp">Terminar a colecistectomia e programar CPRE</button><button data-c="nd">Seguir sem tratar o cálculo</button></div>');
    $('m-box').querySelector('.op').onclick=e=>{const c=e.target.closest('[data-c]')?.dataset.c;if(!c)return;fecha();
      if(c==='nd')reg('Cálculo do colédoco identificado e não tratado',12);
      fimCol('Coledocolitíase diagnosticada na colangiografia'+(c==='ex'?', cálculo retirado por via transcística':c==='cp'?', com CPRE programada':''))};
  };
  pinta();
}

// ---------- visão crítica ----------
function foto(v){const c=C.cam,p=c.position.clone(),q=c.quaternion.clone(),a=c.aspect,[P,L]=VIS[v],fv=ferM.visible,sz=C.r.getSize(new THREE.Vector2()),pr=C.r.getPixelRatio();
  c.position.copy(P).sub(L).multiplyScalar(.8).add(L);c.lookAt(L);c.aspect=4/3;c.updateProjectionMatrix();ferM.visible=false;const l=C.r4u.visible;C.r4u.visible=false;
  C.r.setPixelRatio(1);C.r.setSize(600,450,false);C.r.render(C.s,c);const u=cv.toDataURL('image/jpeg',.85);
  C.r4u.visible=l;ferM.visible=fv;c.position.copy(p);c.quaternion.copy(q);c.aspect=a;c.updateProjectionMatrix();C.r.setPixelRatio(pr);C.r.setSize(sz.x,sz.y,false);return u}
const fotos=f=>`<div class="fotos"><figure><img src="${f[0]}" alt="Face anterior do triângulo"><figcaption>Face anterior</figcaption></figure><figure><img src="${f[1]}" alt="Face posterior do triângulo"><figcaption>Face posterior</figcaption></figure></div>`;
function vcs(){
  const f=[foto('anterior'),foto('posterior')];
  modal(`<h2 id="m-t">Pausa para a visão crítica</h2><p>Confira as duas faces e marque só o que você realmente vê.</p>${fotos(f)}
  <label><input type="checkbox" id="k1"><span>Triângulo hepatocístico livre de gordura e tecido fibroso</span></label>
  <label><input type="checkbox" id="k2"><span>Terço inferior da vesícula separado da placa cística</span></label>
  <label><input type="checkbox" id="k3"><span>Duas, e apenas duas, estruturas entrando na vesícula</span></label>`,
  [['Voltar a dissecar'],['Confirmar visão crítica',()=>{
    const m=['k1','k2','k3'].map(i=>$(i).checked),c=crit();
    if(m.includes(false)){msg('Com algum critério ausente, não há visão crítica. Continue ou mude a conduta.',0,5);return}
    if(c.tri&&c.placa&&c.duas){G.vcs=true;G.fotos=f;reg('Visão crítica de segurança obtida e documentada',0);msg('Visão crítica confirmada. Pode clipar.');entra('clipagem')}
    else{G.vcsTent++;reg('Visão crítica declarada sem os três critérios',10);
      const falta=[!c.tri&&(fr('p')<.82?'ainda há tecido na face posterior':'ainda há tecido no triângulo'),!c.placa&&'a vesícula segue presa à placa cística'].filter(Boolean).join(' e ');
      msg(treino()?`Ainda não: ${falta}.`:'O segundo cirurgião discorda. Reveja as duas faces.',1,6)}
  },1]]);
}
function conduta(){
  modal(`<h2 id="m-t">Mudar a conduta</h2><p>Quando os planos não se definem, qual é o próximo passo?</p><div class="op"></div>`,[['Voltar à dissecção']]);
  const d=$('m-box').querySelector('.op'),hostil=G.c.congelado;
  [['Colecistectomia subtotal','Abrir a vesícula, retirar cálculos e parede livre, sem entrar no triângulo.','sub'],['Converter para cirurgia aberta','Se a equipe tiver experiência e isso trouxer segurança.','ab'],['Drenar e encaminhar','Colecistostomia e referência a centro hepatobiliar.','dr'],['Chamar um segundo cirurgião','Reavaliar a anatomia com outro par de olhos.','amigo'],['Técnica fundocística','Descolar do fundo ao colo.','ff']].forEach(([t,s,k])=>{
    const b=document.createElement('button');b.innerHTML=`<b>${t}</b><br>${s}`;d.append(b);b.onclick=()=>{fecha();
      if(k==='amigo'){reg('Segunda opinião solicitada',0,'amigo');return msg(hostil?'“O infundíbulo está fundido ao pedículo. Eu não insistiria neste triângulo.”':'“Há plano aqui. Fique junto à vesícula e complete as duas faces.”',0,7)}
      if(k==='ff'){if(hostil)reg('Fundocística em triângulo com inflamação grave',6,'ff');return msg(hostil?'Com inflamação grave, descer do fundo ao colo pode levar direto ao pedículo hepático direito. Prefira a subtotal.':'O triângulo é dissecável: siga pela técnica habitual.',hostil,7)}
      if(!hostil){reg(`Mudança de conduta com triângulo dissecável: ${t.toLowerCase()}`,8,'cedo');return msg('Neste caso os planos ainda se abrem. Complete a dissecção antes de abandonar a técnica.',0,6)}
      G.desvio=t;reg(`Conduta alternativa segura: ${t.toLowerCase()}`,0);if(k==='dr')reg('A drenagem controla a sepse, mas exige novo procedimento',3);if(G.duro<1)reg('Conduta alterada sem explorar os planos do triângulo',5);
      relatorio()};
  });
}

// ---------- revisão, extração, fim ----------
function fimRevisao(){
  const s=C.poc.filter(p=>p.taxa>0).length,b=C.poc.length-s;
  if(s||b){if(treino())return msg(s?`Ainda há ${s} ${s>1?'pontos sangrantes':'ponto sangrante'} no campo.`:'Aspire o que restou no campo antes de concluir.',1);
    if(s)reg(`Revisão encerrada com sangramento ativo (${s})`,8*s);if(b)reg('Bile ou sangue residual na cavidade',4)}
  else reg('Hemostasia completa e campo limpo',0);
  entra('extracao');
}
function fechamento(){
  const its=[['Retirar os trocartes sob visão direta',1],['Desinsuflar o CO₂ por completo',1],['Fechar a aponeurose do portal umbilical de 10–12 mm',1],['Enviar a peça para anatomopatológico',1],['Deixar dreno de rotina',0],['Manter antibiótico por 7 dias de rotina',0]];
  modal(`<h2 id="m-t">Fechamento</h2><p>Marque o que você fará antes de encerrar.</p>${its.map((x,i)=>`<label><input type="checkbox" id="q${i}"><span>${x[0]}</span></label>`).join('')}`,[['Encerrar cirurgia',()=>{
    its.forEach((x,i)=>{const c=$('q'+i).checked;if(x[1]&&!c)reg(`Omitido no fechamento: ${x[0].toLowerCase().replace('co₂','CO₂')}`,3);if(!x[1]&&c)reg(`Sem indicação de rotina: ${x[0].toLowerCase()}`,3)});
    relatorio();return false},1]]);
}
function critica(t,x){
  if(G.critico)return;G.critico=t;reg(t,60);const et=G.etapa,ini=()=>{const l=G.log,a=G.t,cas=G.caso,mo=G.modo;novo(cas,mo,G.anat);G.t=a;G.log=l;rot=mo==='treino';salta(et)};
  modal(`<h2 id="m-t">${t}</h2><p>${x}</p><p>Na vida real: interromper, pedir ajuda, drenar e referenciar a um centro hepatobiliar.</p>`,treino()?[['Ver relatório',()=>{relatorio();return false}],['Repetir esta etapa',ini,1]]:[['Ver relatório',()=>{relatorio();return false},1]]);
}
function relatorio(){
  G.fim=true;if(G.sangue>50)reg(`Perda sanguínea de ${Math.round(G.sangue)} mL`,G.sangue>200?12:5,'sg');
  const n=Math.max(0,100-G.log.reduce((s,l)=>s+l.p,0)),nc=G.log.some(l=>l.p>=60);
  const ver=nc?'Lesão grave. Refaça o caso.':n>=85?'Cirurgia segura.':n>=70?'Aprovada, com pontos a corrigir.':'Abaixo do esperado. Repita o caso.';
  if(!nc){const h=ls.get();if(!(h[G.caso]>=n)){h[G.caso]=n;ls.set(h)}}
  const txt=[`Simulador de colecistectomia: ${G.c.nome}, modo ${treino()?'treino':'avaliação'}`,`Nota ${n}/100. ${ver}`,`Tempo ${mmss(G.t)}, sangramento ${Math.round(G.sangue)} mL`,...G.log.map(l=>`${mmss(l.t)}  ${l.x}${l.p?`  -${l.p}`:''}`)].join('\n');
  modal(`<h2 id="m-t">Relatório cirúrgico</h2><div class="nota"><strong>${n}</strong><div><p><b>${ver}</b></p><p>${G.c.nome}, modo ${treino()?'treino':'avaliação'}. Tempo ${mmss(G.t)}, sangramento ${Math.round(G.sangue)} mL.${G.desvio?` Desfecho: ${G.desvio.toLowerCase()}.`:''}</p></div></div>
  ${G.fotos?fotos(G.fotos):''}<h3>Registro</h3><ul class="log">${G.log.map(l=>`<li><span>${mmss(l.t)}</span><span>${l.x}</span><span class="${l.p?'p':'g'}">${l.p?'−'+l.p:'ok'}</span></li>`).join('')||'<li><span></span><span>Nenhuma intercorrência registrada.</span></li>'}</ul>
  <p><b>Anatomia deste caso:</b> ${ANATOMIAS[G.anat].nome.toLowerCase()}. ${(ANATOMIAS[G.anat].dica||'').replace(/^Ducto cístico (curto|longo e paralelo ao colédoco): ./,m=>m.slice(-1).toUpperCase())}</p>
  ${C.ducto.corte!=null&&!G.col?.feito&&G.calculo?'<p>Este paciente tinha um cálculo no colédoco, que a colangiografia teria mostrado.</p>':''}
  ${G.c.congelado&&!G.desvio?'<p>Neste caso a visão crítica não é alcançável. O caminho seguro é reconhecer isso cedo e mudar a conduta.</p>':''}`,
  [['Copiar relatório',b=>{navigator.clipboard?.writeText(txt).then(()=>b.textContent='Copiado',()=>b.textContent='Não foi possível copiar');return false}],['Repetir caso',()=>inicia(G.caso,G.modo,'acesso',G.anat)],['Escolher outro caso',irHome,1]]);
}

// ---------- quadro a quadro ----------
function forma(){
  const e=t=>t*t*(3-2*t),a=e(G.liftA),b=e(G.latA),ps=GB.solta.map((p,i)=>{
    const q=p.clone().lerp(GB.fundo[i],a).lerp(GB.alta[i],a*b),w=e(clamp(G.peelA*2.7-(4-i)*.42));q.lerp(GB.livre[i],w*(i?1:G.soltaA));return q});
  if(G.ensaca){const k=e(clamp(G.ensaca)),c=V(-1,-.3,3.2);ps.forEach((p,i)=>p.lerp(c.clone().add(V((i-2)*.35,(2-i)*.45,0)),k));const k2=clamp(G.ensaca-1.3);ps.forEach(p=>p.add(V(k2*1.5,-k2*7,k2*5)))}
  C.gb.set(ps);const dn=ps[4].clone().sub(GB.alta[4]),di=ps[3].clone().sub(GB.alta[3]);
  if(C.ducto.corte!=null)C.ducto.dist.position.copy(dn);if(C.arteria.corte!=null)C.arteria.dist.position.copy(di);
  const f=C.gb.curve,pf=f.getPointAt(.06).add(V(-.1,.1,.6)),pi=f.getPointAt(.8).add(V(-.35,0,.3));
  C.auxF.visible=G.lift>0&&!G.ensaca;C.auxI.visible=G.lat>0&&!G.ensaca;C.mira(C.auxF,pf,PORTA.fundo);C.mira(C.auxI,pi,PORTA.aux);
  C.bag.visible=G.ensaca>.5;if(C.bag.visible){C.bag.position.copy(ps[2]);C.bag.scale.set(1.45,1.75,1.3).multiplyScalar(clamp((G.ensaca-.5)*2,.01,1))}
}
const ROT=[['Fundo',()=>C.gb.curve.getPointAt(.08),()=>G.etapa==='exposicao'],['Infundíbulo',()=>C.gb.curve.getPointAt(.8).add(V(-.35,0,.3)),()=>!G.ensaca&&G.peelA<.1],
 ['Ducto cístico',()=>C.ducto.curve.getPointAt(.62),()=>fr('d')>.6],['Artéria cística',()=>C.arteria.curve.getPointAt(.55).add(V(0,.12,0)),()=>fr('a')>.6],
 ['Colédoco',()=>C.cbd.curve.getPointAt(.52),()=>G.lift],['Fígado',()=>V(2.4,2.6,figZ(2.4,2.6)),()=>1],['Duodeno',()=>V(3,-2.5,.9),()=>1],['Sulco de Rouvière',()=>V(-3.2,.45,figZ(-3.2,.45)),()=>G.lift],
 ['Linha R4U',()=>V(2.1,-.62,.8),()=>C.r4u.visible],['A. hepática direita',()=>C.rha.curve.getPointAt(.68),()=>G.c.corcova&&fr('t')>.7],
 ['Ducto setorial posterior',()=>C.aberr.curve.getPointAt(.6),()=>C.aberr&&fr('t')>.7]];
$('labels').innerHTML=ROT.map(r=>`<span>${r[0]}</span>`).join('');
function rotulos(){
  const on=rot&&treino()&&!home&&G.etapa!=='acesso',L=$('labels'),R=raio(),oc=[];L.hidden=!on;if(!on)return;
  [...L.children].forEach((s,i)=>{const r=ROT[i];let v=!!r[2]();if(v){const p=tela(r[1]()),w=s.offsetWidth||90;let x=p.x+10,y=p.y-10;v=p.z<1&&Math.hypot(x+w/2-W()/2,y-H()/2)<R-30&&x>4&&x+w<W()-4;
    if(v&&oc.some(o=>x<o[0]+o[2]+4&&x+w+4>o[0]&&Math.abs(y-o[1])<24)){y+=26;v=!oc.some(o=>x<o[0]+o[2]+4&&x+w+4>o[0]&&Math.abs(y-o[1])<24)}
    if(v){oc.push([x,y,w]);s.style.transform=`translate(${x|0}px,${y|0}px)`}}s.style.visibility=v?'visible':'hidden'});
}
const raio=()=>Math.max(Math.min(W(),H())*.5,Math.min(Math.hypot(W(),H())*.47,H()*.62));
function tamanho(){const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;C.r.setPixelRatio(Math.min(devicePixelRatio||1,2));C.r.setSize(w,h,false);C.cam.aspect=w/h;$('scope').style.setProperty('--r',raio()+'px')}
let lastV=0;
function quadro(ms){
  requestAnimationFrame(quadro);const real=Math.min(1,(ms-ult)/1000||0),dt=Math.min(.05,real);ult=ms;const livre=$('modal').hidden&&!home&&!G.fim;
  if(msgT>0&&(msgT-=dt)<=0)$('msg').className='';
  // câmera
  const[P,L]=VIS[vista],asp=C.cam.aspect,k=clamp(dt*4.5,0,1),af=home?(asp>1.1?1.12:1.6):zoom*(asp<1?mix(1.25,1.05,clamp(asp*2-1)):1),d=P.clone().sub(L).multiplyScalar(af).add(L),al=L.clone();
  C.camP.lerp(d,k);C.camT.lerp(al,k);C.cam.position.copy(C.camP);
  C.cam.lookAt(C.camT);C.cam.fov=48;
  if(home&&asp>1.1)C.cam.setViewOffset(W(),H(),-W()*.24,0,W(),H());else if(home)C.cam.setViewOffset(W(),H(),0,H()*.27,W(),H());else C.cam.clearViewOffset();
  C.cam.updateProjectionMatrix();if(!calmo)C.W.position.y=Math.sin(ms/1100)*.022;C.s.updateMatrixWorld();
  // animações
  const ap=(a,b,v)=>a<b?Math.min(b,a+dt*v):Math.max(b,a-dt*v),x=[G.liftA,G.latA,G.peelA,G.soltaA,G.ensaca].join();
  G.liftA=ap(G.liftA,G.lift,.9);G.latA=ap(G.latA,G.lat,1.1);G.peelA=ap(G.peelA,G.peel,.35);G.soltaA=ap(G.soltaA,G.solta,.6);
  if(G.ensaca){G.ensaca+=dt*.75;if(G.ensaca>2.5&&!G.fechou){G.fechou=1;C.gb.mesh.visible=false;C.bag.visible=false;C.ducto.dist.visible=C.arteria.dist.visible=false;fechamento()}}
  if(x!==[G.liftA,G.latA,G.peelA,G.soltaA,G.ensaca].join()&&!G.fechou)forma();
  C.r4u.visible=!home&&treino()&&rot&&G.etapa==='disseccao'&&(vista==='anterior'||vista==='geral');
  // instrumento
  ferM.visible=!home&&G.etapa!=='acesso'&&ptr.in;
  if(livre&&G.etapa!=='acesso'){
    G.t+=real;for(const c in G.calor)if(!ptr.down)G.calor[c]=mix(G.calor[c],0,clamp(dt*1.2));
    if(ptr.in){mira();tip.lerp(alvoTip,clamp(dt*22));if(ptr.down){if(ptr.toque&&ptr.arma<ARMA)ptr.arma+=real;else segura(dt)}}
  }
  const mr=$('mira');mr.hidden=!(ptr.toque&&ptr.in&&livre&&G.etapa!=='acesso');if(!mr.hidden){mr.style.transform=`translate(${ptr.x}px,${ptr.y}px)`;mr.style.setProperty('--a',ptr.down&&continuo()?clamp(ptr.arma/ARMA)*100+'%':'0%')}
  C.mira(ferM,tip.clone().add(V(0,0,.05)),PORTA.gancho);
  // sangue e fumaça
  for(const p of C.poc){if(livre&&p.taxa){if(p.tipo==='sangue')G.sangue+=p.taxa*dt;p.q=Math.min(p.taxa>1?1.5:.6,p.q+dt*(p.taxa>1?.16:.035))}else if(!p.taxa&&p.q<.3&&p.tipo==='bile'&&!p.v){p.q=.4;p.v=1}p.g.scale.setScalar(Math.max(.1,p.q))}
  C.fum=C.fum.filter(s=>{s.userData.v+=dt;s.position.y+=dt*.7;s.position.z+=dt*.5;s.scale.setScalar(.3+s.userData.v*1.1);s.material.opacity=.5*(1-s.userData.v/1.1);if(s.userData.v>1.1){C.W.remove(s);s.material.dispose();return false}return true});
  C.r.render(C.s,C.cam);rotulos();
  const fc=G.c.fc+Math.min(45,G.sangue*.14)+(G.critico?18:0);
  if(ms-lastV>500){lastV=ms;$('v-fc').textContent=Math.round(fc+Math.sin(ms/3000));$('v-pa').textContent=Math.round(G.c.pa[0]-Math.min(45,G.sangue*.12))+'/'+Math.round(G.c.pa[1]-Math.min(28,G.sangue*.07));$('v-co').textContent=G.co;$('v-sg').textContent=Math.round(G.sangue);$('v-t').textContent=mmss(G.t);$('v-fc').className=fc>105?'al':'';$('v-sg').className=G.sangue>100?'al':''}
  if(!home&&ms-bip>60000/fc){bip=ms;bipe(740,.09,.04)}
}
function boot(d){
  try{C.init(cv)}catch(e){$('inicio').querySelector('.cx').innerHTML='<h1>Este navegador não abriu o 3D</h1><p>O simulador precisa de WebGL. Ative a aceleração gráfica ou use outro navegador.</p>';return}
  new ResizeObserver(tamanho).observe(stage);usa('pinca');irHome();
  if(d?.caso&&CASOS[d.caso]&&ETAPAS.some(e=>e.id===d.etapa)){Object.assign(escolha,{caso:d.caso,modo:d.modo});inicia(d.caso,d.modo,d.etapa,d.anat);G.t=d.t||0;G.sangue=d.s||0;G.log=d.log||[]}
  C.camP.copy(VIS[vista][0]);C.camT.copy(VIS[vista][1]);tamanho();requestAnimationFrame(quadro);
}
const hot=window.claude?.hot;hot?.snapshot?.(()=>G&&!home&&!G.fim?{caso:G.caso,modo:G.modo,anat:G.anat,etapa:G.etapa,t:G.t,s:G.sangue,log:G.log}:{});
if(!window.THREE)$('inicio').querySelector('.cx').innerHTML='<h1>O motor 3D não carregou</h1><p>Verifique a conexão e recarregue a página.</p>';
else hot?.ready?hot.ready(boot):boot(hot?.data);
window.simDepurar={get G(){return G},C,inicia,salta,entra,tela,vai,usa,VIS};
}
