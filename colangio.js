// Colangiografia: textos e desenho da imagem de radioscopia.
const GCOL = {
  clipe:['Colangiografia: clipe','Aplique <b>1 clipe</b> no ducto cístico, junto à vesícula. Ele impede que o contraste reflua para ela.','O lado do paciente fica livre até o fim do exame.'],
  incisao:['Colangiografia: incisão','Com a <b>tesoura</b>, toque no ducto logo além do clipe para abrir só a parede anterior.','A incisão é parcial: o ducto continua inteiro.'],
  cateter:['Colangiografia: cateter','Com o <b>cateter</b>, toque na incisão do ducto cístico.','Lave com soro antes do contraste, para não injetar ar.']
};
const LEITURA = [
  ['normal','Normal: via biliar completa, sem falhas, com passagem ao duodeno'],
  ['calculo','Cálculo no colédoco'],
  ['bolhas','Bolhas de ar no contraste'],
  ['incompleto','Exame incompleto, falta contraste']
];
// v: mL injetados. Enche o cístico, o colédoco, o duodeno e, por último, os ramos hepáticos.
function desenhaRx(cv,{v,calculo,bolhas,rotulos,anat}){
  const g=cv.getContext('2d'),W=520,H=400,f=(a,b)=>Math.min(1,Math.max(0,(v-a)/(b-a)));
  g.setTransform(2,0,0,2,0,0);
  const bg=g.createRadialGradient(250,190,30,260,200,330);bg.addColorStop(0,'#bfc2c2');bg.addColorStop(1,'#6f7373');g.fillStyle=bg;g.fillRect(0,0,W,H);
  g.lineCap='round';g.lineJoin='round';
  // costelas e coluna
  g.strokeStyle='#e2e4e455';g.lineWidth=13;for(let i=0;i<5;i++){g.beginPath();g.moveTo(345,20+i*52);g.quadraticCurveTo(190,-6+i*58,-10,95+i*66);g.stroke();g.beginPath();g.moveTo(415,20+i*52);g.quadraticCurveTo(480,14+i*54,540,50+i*58);g.stroke()}
  for(let i=0;i<6;i++){const y=-8+i*72;g.fillStyle='#e6e8e877';g.beginPath();g.moveTo(343,y);g.quadraticCurveTo(352,y+30,343,y+60);g.lineTo(419,y+60);g.quadraticCurveTo(410,y+30,419,y);g.fill();g.fillStyle='#f4f5f566';g.beginPath();g.ellipse(381,y+32,7,15,0,0,7);g.fill()}
  // contraste em camada própria, para as falhas de enchimento aparecerem como recortes
  const c=document.createElement('canvas');c.width=W*2;c.height=H*2;const k=c.getContext('2d');k.scale(2,2);k.lineCap='round';k.strokeStyle='#16181a';k.shadowColor='#16181a';k.shadowBlur=3;
  const via=(d,w,p)=>{if(p<=0)return;const e=document.createElementNS('http://www.w3.org/2000/svg','path');e.setAttribute('d',d);const L=e.getTotalLength();k.lineWidth=w;k.setLineDash([L*p,L*2]);k.stroke(new Path2D(d))};
  const w=calculo?18:12;
  const cist={curto:'M216 240Q238 240 258 226',longo:'M168 262Q216 258 234 276T266 294'}[anat]||'M168 262Q205 268 222 246T258 226',ab=anat==='aberrante';
  via(cist,6,f(0,1.5));
  via('M258 226Q268 275 270 305T250 352',w,f(1.5,4));
  const pd=calculo?f(9,14)*.45:f(4,8);
  via('M238 356Q205 340 200 300',calculo?14:26,pd);via('M238 356Q240 392 300 388',calculo?12:26,pd);
  via('M258 226Q254 185 262 150',w,f(4,7));
  via('M262 150Q240 118 200 104T130 84',8,f(7,11));via(ab?'M256 196Q226 190 200 172T146 158':'M222 111Q190 122 160 150',6,f(8,12));via('M160 93Q140 74 128 48',4,f(9.5,12));via(ab?'M196 170Q166 176 134 194':'M176 134Q150 136 122 128',4,f(9.5,12));
  via('M262 150Q286 116 326 104T410 74',8,f(7,11));via('M346 98Q366 74 368 46',4,f(9.5,12));via('M330 102Q356 116 392 114',4,f(9.5,12));
  k.setLineDash([]);k.shadowBlur=2;k.globalCompositeOperation='destination-out';
  const furo=(x,y,a,b,r=0)=>{k.beginPath();k.ellipse(x,y,a,b,r,0,7);k.fill()};
  if(calculo)furo(268,320,7.5,9.5,.3);
  if(bolhas){furo(262,250,3.6,3.6);furo(268,272,4.2,4.2);furo(257,196,3.4,3.4)}
  g.globalAlpha=.86;g.drawImage(c,0,0,W,H);g.globalAlpha=1;
  // cateter e clipe, radiopacos
  const dx=anat==='curto'?46:0,dy=anat==='curto'?-23:0;
  g.strokeStyle='#3c4144';g.lineWidth=3;g.beginPath();g.moveTo(60,400);g.quadraticCurveTo(110,290,178+dx,263+dy);g.stroke();
  g.strokeStyle='#0d0f10';g.lineWidth=3;g.beginPath();g.moveTo(158+dx,250+dy);g.lineTo(162+dx,274+dy);g.moveTo(163+dx,249+dy);g.lineTo(167+dx,273+dy);g.stroke();
  // colimador
  const r=g.createRadialGradient(260,200,196,260,200,214);r.addColorStop(0,'#0000');r.addColorStop(1,'#050607');g.fillStyle=r;g.fillRect(0,0,W,H);
  if(rotulos){g.font='600 14px Barlow,sans-serif';const t=(s,x,y,a)=>{if(!a)return;const l=g.measureText(s).width;g.fillStyle='#04191dd0';g.fillRect(x-5,y-14,l+10,20);g.fillStyle='#f1f6f4';g.fillText(s,x,y)};
    t('Ducto cístico',92,ab?242:228,v>=1.5);t('Colédoco',288,290,v>=4);t('Duodeno',122,334,v>=8);t('Hepático direito',ab?120:106,ab?130:178,v>=11);t('Setorial posterior',92,ab?214:0,ab&&v>=11);t('Hepático esquerdo',300,152,v>=11)}
}
