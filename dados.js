// Conteúdo clínico: casos, etapas, instrumentos e textos.
const CASOS = {
  eletiva: { nome:'Colelitíase eletiva', res:'Mulher, 42 anos, cólica biliar. Vesícula sem inflamação.',
    fc:72, pa:[124,78], calculo:.2, agudo:0, congelado:false },
  aguda: { nome:'Colecistite aguda', res:'Homem, 58 anos, 48 h de dor, parede de 6 mm, bilirrubina 2,4 mg/dL.',
    fc:92, pa:[132,82], calculo:.7, agudo:.65, congelado:false },
  dificil: { nome:'Triângulo hostil', res:'Homem, 71 anos, colecistite de repetição, fibrose densa. Saber parar faz parte do caso.',
    fc:88, pa:[138,84], calculo:.3, agudo:1, congelado:true }
};
// Variações: lim é o ponto do ducto (0 = vesícula, 1 = colédoco) além do qual o clipe ameaça a via principal.
const ANATOMIAS = {
  habitual:{ nome:'Habitual', lim:.84 },
  curto:{ nome:'Ducto cístico curto', lim:.82, dica:'Ducto cístico curto: a tração angula o colédoco em direção à vesícula. Clipe rente à vesícula e confira se o colédoco ficou livre.', rx:'ducto cístico curto' },
  longo:{ nome:'Ducto cístico longo, implantação baixa', lim:.52, dica:'Ducto cístico longo e paralelo ao colédoco: não o persiga até a junção. Clipe no trecho livre, junto à vesícula.', rx:'ducto cístico longo, com implantação baixa' },
  aberrante:{ nome:'Ducto setorial posterior aberrante', lim:.84, dica:'Um ducto setorial posterior direito cruza o triângulo e se implanta baixo. Ele não entra na vesícula: não clipe nem seccione.', rx:'ducto setorial posterior direito com implantação baixa' },
  corcova:{ nome:'Artéria hepática direita em corcova', lim:.84, dica:'A artéria hepática direita faz uma alça junto à vesícula, e a cística é curta. Siga cada vaso até a parede da vesícula antes de clipar.' }
};
const SORTEIO = { eletiva:['habitual','curto','longo','aberrante','corcova'], aguda:['habitual','curto','longo','aberrante','corcova','corcova'], dificil:['habitual','curto','aberrante','corcova'] };
const ETAPAS = [
  { id:'acesso', nome:'Acesso e trocartes' },
  { id:'exposicao', nome:'Exposição' },
  { id:'disseccao', nome:'Triângulo e visão crítica' },
  { id:'clipagem', nome:'Clipagem e secção' },
  { id:'leito', nome:'Descolamento do leito' },
  { id:'revisao', nome:'Revisão e hemostasia' },
  { id:'extracao', nome:'Extração e fechamento' }
];
const GUIA = {
  exposicao:['Exponha o triângulo','Com a pinça, toque no <b>fundo</b> da vesícula para tracioná-lo em direção cefálica. Depois toque no <b>infundíbulo</b> para levá-lo lateralmente.','A tração lateral abre o triângulo e desfaz o alinhamento entre ducto cístico e colédoco.'],
  disseccao:['Limpe o triângulo hepatocístico','Segure o <b>gancho</b> sobre a gordura para dissecar. Rente ao ducto ou à artéria, use o <b>Maryland</b>, sem energia. Trabalhe nas faces <b>anterior</b> e <b>posterior</b>, acima da linha R4U.','Quando os três critérios estiverem cumpridos, declare a visão crítica.'],
  clipagem:['Clipe e seccione','<b>Artéria:</b> 1 clipe do lado que fica no paciente; depois seccione com o <b>gancho</b>, do lado da vesícula. <b>Ducto:</b> 2 clipes do lado que fica e 1 do lado da vesícula; corte entre eles com a <b>tesoura</b>.','Não encoste o gancho no clipe, porque o metal conduz energia. No ducto, mantenha distância do colédoco.'],
  leito:['Descole a vesícula do leito','Seccione com o gancho as <b>traves claras</b> entre vesícula e fígado, subindo do infundíbulo ao fundo.','Plano profundo sangra; plano superficial perfura a vesícula.'],
  revisao:['Revise o leito e os cotos','<b>Aspire</b> o sangue e a bile, depois coagule com o <b>gancho</b> cada ponto sangrante. Confira os clipes.','A hemostasia é revista antes de retirar a peça, com boa visão.'],
  extracao:['Retire a peça','Escolha o <b>endobag</b> e toque na vesícula para ensacá-la e retirá-la pelo portal umbilical.','A bolsa protege a parede de bile, cálculos e de um câncer incidental.']
};
const FER = [
  { id:'pinca', nome:'Pinça', svg:'<path d="M2 12h34M36 12l8-6 12 2M36 12l8 6 12-2"/>' },
  { id:'gancho', nome:'Gancho', svg:'<path d="M2 9h42q8 0 8 7v4h-6"/>' },
  { id:'maryland', nome:'Maryland', svg:'<path d="M2 12h32M34 12q10-9 21 2M34 12q8 5 21 5"/>' },
  { id:'clip', nome:'Clipador', svg:'<path d="M2 12h32M34 12l6-7h16M34 12l6 7h16M50 5v14"/>' },
  { id:'tesoura', nome:'Tesoura', svg:'<path d="M2 12h34M36 12L56 4 40 13M36 12l20 8-16-9"/>' },
  { id:'asp', nome:'Aspirador', svg:'<path d="M2 8h52v8H2M44 12h.1M49 12h.1"/>' },
  { id:'bag', nome:'Endobag', svg:'<path d="M2 12h24M26 4q30-4 30 8t-30 8z"/>' },
  { id:'cateter', nome:'Cateter', svg:'<path d="M2 9h26M28 9q14 0 17 6t11 4M8 5v8"/>' }
];
const PORTAS = [
  { x:200,y:296, n:'Umbilical, 10–12 mm', d:'Óptica e extração da peça.' },
  { x:204,y:158, n:'Epigástrico, 10 mm', d:'Mão direita: gancho, clipador, tesoura.' },
  { x:134,y:206, n:'Subcostal hemiclavicular, 5 mm', d:'Mão esquerda: tração do infundíbulo.' },
  { x:86,y:266, n:'Subcostal axilar anterior, 5 mm', d:'Assistente: tração do fundo.' }
];
const SOBRE = `<h2 id="m-t">Sobre o simulador</h2>
<p>Técnica com quatro portais. A anatomia é esquemática e as forças, tempos e sangramentos são simplificados. A nota é um critério deste simulador, sem validação como instrumento de certificação.</p>
<h3>Comandos</h3>
<p>Mova o cursor para posicionar o instrumento. <b>Segure</b> para usar gancho, Maryland e aspirador; <b>toque</b> para pinça, clipador, tesoura e endobag. No celular, a ponta fica acima do dedo, marcada por um anel: arraste para mirar. Pinça, clipador, tesoura e endobag agem ao soltar; gancho, Maryland e aspirador ativam quando o dedo para e o anel se completa. Teclas 1 a 7 trocam o instrumento; a roda do mouse aproxima.</p>
<h3>Clipagem</h3>
<p>Artéria cística: um clipe proximal e secção com o gancho. Ducto cístico: dois clipes proximais, um distal e secção com a tesoura.</p>
<h3>Colangiografia</h3>
<p>Opcional, antes de seccionar o ducto. Clipe o ducto do lado da vesícula, faça a incisão parcial com a tesoura, passe o cateter, lave com soro e injete o contraste. O achado varia a cada cirurgia.</p>
<h3>Visão crítica de segurança</h3>
<p>Triângulo hepatocístico livre de gordura e fibrose; terço inferior da vesícula separado da placa cística; duas, e apenas duas, estruturas entrando na vesícula.</p>
<h3>Variações anatômicas</h3>
<p>Ducto cístico curto, ducto longo com implantação baixa, ducto setorial posterior aberrante e artéria hepática direita em corcova. Escolha uma na tela inicial ou deixe sortear. As chances do sorteio não refletem a frequência real.</p>
<h3>Referências</h3>
<p>Strasberg SM, Hertl M, Soper NJ. <i>J Am Coll Surg</i> 1995;180:101-125.<br>Brunt LM et al. Prevenção de lesão de via biliar, consenso multissociedades. <i>Ann Surg</i> 2020;272:3-23.<br>Wakabayashi G et al. Tokyo Guidelines 2018. <i>J Hepatobiliary Pancreat Sci</i> 2018;25:73-86.</p>`;
