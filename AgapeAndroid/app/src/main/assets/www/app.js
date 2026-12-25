const $ = (s, r=document) => r.querySelector(s);
const $$ = (s, r=document) => [...r.querySelectorAll(s)];
if (window.AgapeAndroid) document.documentElement.classList.add('android-app');
const STORE_NAMES = ['meta','favorites','history','highlights','notes','audios','positions','quizSessions'];
const BIBLE_API_BASE = 'https://esbiblia.net/api';
const LOCAL_TRANSLATION = {id:'RV1909', acronym:'RV1909', name:'Reina-Valera 1909', provider:'local', local:true};
let translations = [LOCAL_TRANSLATION];
let selectedTranslationId = 'RV1909';
let activeReaderTranslationId = 'RV1909';
let activeReaderData = null;
const remoteChapterCache = new Map();
const DB_NAME = 'agape-local-v1';
let db;
let bible;
let flatVerses = [];
let activePage = 'inicio';
let activeBookId = 'GEN';
let activeChapter = 1;
let navigationRequested = false;
let currentVerseRef = null;
let searchTimer = null;
let toastTimer = null;
let mediaRecorder = null;
let mediaStream = null;
let audioChunks = [];
let pendingAudio = null;
let pendingAudioUrl = null;
let recStartedAt = 0;
let recElapsedBeforePause = 0;
let recTimer = null;
const objectUrls = new Map();

const COLORS = [
  {id:'sage',name:'Verde salvia',hex:'#dce9d7'},
  {id:'rose',name:'Rosa empolvado',hex:'#f1dfdc'},
  {id:'lilac',name:'Lila suave',hex:'#e8e2f0'},
  {id:'gold',name:'Amarillo mantequilla',hex:'#f2e8c7'},
  {id:'blue',name:'Azul bruma',hex:'#dce9ed'}
];
const QUIZ_PEOPLE = [
  ['Adán','Primer hombre presentado en Génesis; esposo de Eva.','Génesis 2:7; 3:20','OT','easy'],
  ['Eva','Primera mujer en el relato de Génesis y madre de los vivientes.','Génesis 3:20; 4:1','OT','easy'],
  ['Noé','Construyó el arca y sobrevivió al diluvio junto con su familia.','Génesis 6:9–22; 8:1','OT','easy'],
  ['Abraham','Patriarca llamado por Dios para salir de su tierra; recibió la promesa.','Génesis 12:1–3; 15:5–6','OT','easy'],
  ['Sara','Esposa de Abraham y madre de Isaac.','Génesis 17:15–19; 21:1–3','OT','easy'],
  ['Isaac','Hijo de Abraham y Sara, padre de Jacob y Esaú.','Génesis 21:3; 25:19–26','OT','easy'],
  ['Rebeca','Esposa de Isaac y madre de Jacob y Esaú.','Génesis 24; 25:20–26','OT','medium'],
  ['Jacob','Hijo de Isaac, también llamado Israel; padre de los doce hijos que dieron nombre a las tribus.','Génesis 32:28; 35:22–26','OT','easy'],
  ['José','Hijo de Jacob que llegó a gobernar en Egipto y ayudó a su familia durante el hambre.','Génesis 37; 41:39–44','OT','easy'],
  ['Moisés','Condujo a Israel fuera de Egipto y recibió la Ley en el Sinaí.','Éxodo 3; 19–20','OT','easy'],
  ['Aarón','Hermano de Moisés y primer sumo sacerdote de Israel.','Éxodo 4:14; 28:1','OT','easy'],
  ['Josué','Sucesor de Moisés que condujo al pueblo de Israel en Canaán.','Josué 1:1–9; 3:7','OT','easy'],
  ['Rahab','Mujer de Jericó que escondió a los mensajeros israelitas.','Josué 2; 6:22–25','OT','medium'],
  ['Débora','Profetisa y jueza de Israel que acompañó a Barac.','Jueces 4:4–10; 5','OT','medium'],
  ['Gedeón','Juez llamado por Dios para liberar a Israel de Madián.','Jueces 6:11–16; 7','OT','medium'],
  ['Sansón','Juez de Israel cuya fuerza estaba vinculada a su voto nazareo.','Jueces 13–16','OT','easy'],
  ['Rut','Mujer moabita que permaneció junto a Noemí y llegó a formar parte de la genealogía de David.','Rut 1:16–17; 4:13–22','OT','easy'],
  ['Noemí','Suegra de Rut, que regresó a Belén desde Moab.','Rut 1:19–22; 4:14–17','OT','medium'],
  ['Samuel','Profeta que ungió a Saúl y a David como reyes.','1 Samuel 3:19–21; 10:1; 16:13','OT','easy'],
  ['Saúl','Primer rey de Israel.','1 Samuel 10:1; 11:15','OT','easy'],
  ['David','Pastor de Belén que llegó a ser rey de Israel y autor de numerosos salmos.','1 Samuel 16:11–13; 2 Samuel 5:3–5','OT','easy'],
  ['Salomón','Hijo de David, conocido por su sabiduría y por construir el templo de Jerusalén.','1 Reyes 3:5–12; 6:1','OT','easy'],
  ['Elías','Profeta que confrontó a los profetas de Baal en el monte Carmelo.','1 Reyes 17–19','OT','easy'],
  ['Eliseo','Profeta sucesor de Elías.','1 Reyes 19:16–21; 2 Reyes 2:9–15','OT','medium'],
  ['Isaías','Profeta asociado con mensajes de juicio, esperanza y la promesa del Siervo.','Isaías 1:1; 9:6; 53','OT','easy'],
  ['Jeremías','Profeta que anunció la caída de Jerusalén y habló del nuevo pacto.','Jeremías 1:4–10; 31:31–34','OT','medium'],
  ['Ezequiel','Profeta del exilio conocido por sus visiones, incluido el valle de los huesos secos.','Ezequiel 1; 37:1–14','OT','medium'],
  ['Daniel','Exiliado judío conocido por su fidelidad y por las visiones registradas en su libro.','Daniel 1; 6; 7','OT','easy'],
  ['Ester','Reina judía que intercedió por su pueblo ante el rey de Persia.','Ester 4:14–16; 7:3–6','OT','easy'],
  ['Job','Hombre cuya prueba y diálogo sobre el sufrimiento aparecen en el libro que lleva su nombre.','Job 1:1; 2:3; 42:1–6','OT','medium'],
  ['Jonás','Profeta enviado a Nínive que pasó tres días dentro de un gran pez.','Jonás 1:1–3; 2:1; 3:1–5','OT','easy'],
  ['Nehemías','Copero del rey persa que encabezó la reconstrucción de los muros de Jerusalén.','Nehemías 1:1–4; 2:17–18; 6:15','OT','medium'],
  ['Zorobabel','Dirigente del retorno del exilio asociado con la reconstrucción del templo.','Esdras 2:1–2; Hageo 1:1–8','OT','hard'],
  ['Juan el Bautista','Profeta que preparó el camino para Jesús y lo bautizó en el Jordán.','Mateo 3:1–17; Juan 1:29–34','NT','easy'],
  ['María','Madre de Jesús, a quien el ángel anunció el nacimiento del Mesías.','Lucas 1:26–38; 2:1–7','NT','easy'],
  ['José','Esposo de María, quien recibió en sueños instrucciones sobre el niño Jesús.','Mateo 1:18–25; 2:13–23','NT','easy'],
  ['Pedro','Apóstol de Jesús, también llamado Simón, que fue testigo destacado de su ministerio.','Mateo 16:16–18; Hechos 2:14–41','NT','easy'],
  ['Andrés','Hermano de Pedro y uno de los primeros discípulos llamados por Jesús.','Juan 1:35–42; Mateo 4:18–20','NT','medium'],
  ['Juan','Apóstol asociado tradicionalmente con el cuarto Evangelio y las cartas que llevan su nombre.','Juan 13:23; 19:26–27; 1 Juan 1:1–4','NT','easy'],
  ['Santiago','Uno de los doce apóstoles, hermano de Juan e hijo de Zebedeo.','Mateo 4:21–22; 10:2','NT','medium'],
  ['Tomás','Apóstol que pidió ver las señales de Jesús resucitado antes de creer.','Juan 20:24–29','NT','easy'],
  ['Mateo','Apóstol y recaudador de impuestos llamado por Jesús.','Mateo 9:9; 10:3','NT','easy'],
  ['María Magdalena','Discípula de Jesús y una de las primeras personas que lo vieron resucitado.','Lucas 8:1–3; Juan 20:1–18','NT','easy'],
  ['Marta','Hermana de María y Lázaro, conocida por recibir a Jesús en su casa.','Lucas 10:38–42; Juan 11:1–27','NT','easy'],
  ['Lázaro','Hermano de Marta y María, a quien Jesús llamó fuera del sepulcro.','Juan 11:1–44','NT','easy'],
  ['Pablo','Apóstol que anunció el evangelio entre los gentiles y escribió varias cartas del Nuevo Testamento.','Hechos 9:1–19; Romanos 1:1','NT','easy'],
  ['Esteban','Uno de los siete servidores elegidos en Jerusalén y primer mártir cristiano narrado en Hechos.','Hechos 6:5–15; 7:54–60','NT','medium'],
  ['Bernabé','Misionero que acompañó a Pablo y apoyó a la comunidad de Antioquía.','Hechos 4:36–37; 11:22–26; 13:1–3','NT','medium'],
  ['Timoteo','Colaborador joven de Pablo y destinatario de dos cartas del Nuevo Testamento.','Hechos 16:1–3; 1 Timoteo 1:2','NT','medium'],
  ['Tito','Colaborador de Pablo y destinatario de una carta pastoral.','Tito 1:4–5; 2 Corintios 8:16–17','NT','medium'],
  ['Priscila','Colaboradora cristiana que, junto con Aquila, instruyó a Apolos.','Hechos 18:2–3; 18:24–26; Romanos 16:3–5','NT','hard'],
  ['Aquila','Colaborador de Pablo y esposo de Priscila.','Hechos 18:2–3; Romanos 16:3–5','NT','hard'],
  ['Felipe','Uno de los siete elegidos en Jerusalén y evangelista que habló con el eunuco etíope.','Hechos 6:5; 8:26–40','NT','medium'],
  ['Nicodemo','Fariseo que visitó a Jesús de noche y aparece también en su sepultura.','Juan 3:1–21; 7:50–52; 19:39–42','NT','medium'],
  ['Zaqueo','Jefe de publicanos de Jericó que recibió a Jesús en su casa.','Lucas 19:1–10','NT','easy']
];
const QUIZ_PLACES = [
  ['Jerusalén','Ciudad central en la historia de Israel y escenario de la muerte y resurrección de Jesús.','2 Samuel 5:6–10; Lucas 24:47','easy'],
  ['Belén','Localidad de Judea donde nació David y donde los Evangelios sitúan el nacimiento de Jesús.','1 Samuel 16:1; Lucas 2:4–7','easy'],
  ['Nazaret','Población de Galilea donde Jesús creció.','Mateo 2:23; Lucas 4:16','easy'],
  ['Jericó','Ciudad cercana al Jordán que aparece en la entrada de Israel en Canaán y en el ministerio de Jesús.','Josué 6:1–20; Lucas 19:1','medium'],
  ['Egipto','Tierra donde Israel vivió durante generaciones y de la que salió en el Éxodo.','Génesis 46:3–7; Éxodo 12:40–42','easy'],
  ['Babilonia','Imperio y ciudad vinculados con la conquista de Jerusalén y el exilio de Judá.','2 Reyes 24:10–16; Daniel 1:1–7','easy'],
  ['Nínive','Capital asiria a la que fue enviado el profeta Jonás.','Jonás 1:2; 3:1–10','medium'],
  ['Betania','Aldea cercana a Jerusalén asociada con Marta, María y Lázaro.','Juan 11:1; 12:1','medium'],
  ['Canaán','Tierra prometida a Abraham y a sus descendientes.','Génesis 12:5–7; Josué 1:2–4','easy'],
  ['Galilea','Región del norte donde Jesús desarrolló gran parte de su ministerio.','Mateo 4:12–17; Marcos 1:14–15','easy'],
  ['Samaria','Región entre Judea y Galilea, escenario de encuentros importantes en los Evangelios.','Juan 4:4–7; Hechos 8:5–8','medium'],
  ['Damasco','Ciudad a la que se dirigía Saulo cuando tuvo su encuentro con Jesús.','Hechos 9:1–19','easy'],
  ['Antioquía','Ciudad donde los discípulos fueron llamados cristianos por primera vez.','Hechos 11:19–26; 13:1–3','medium'],
  ['Éfeso','Ciudad de Asia Menor donde Pablo enseñó durante un período prolongado.','Hechos 19:1–10; 20:17–38','medium'],
  ['Corinto','Ciudad griega a cuya comunidad Pablo dirigió dos cartas del Nuevo Testamento.','Hechos 18:1–11; 1 Corintios 1:2','easy'],
  ['Roma','Capital del Imperio a la que Pablo llegó y donde se encontraba una comunidad cristiana.','Hechos 28:14–16; Romanos 1:7','easy'],
  ['Monte Sinaí','Monte asociado con la entrega de la Ley a Moisés.','Éxodo 19:18–20; 20:1–17','easy'],
  ['Río Jordán','Río que Israel cruzó para entrar en Canaán y donde Juan bautizaba.','Josué 3:14–17; Mateo 3:5–6','easy'],
  ['Mar de Galilea','Lago donde Jesús llamó discípulos y realizó varias enseñanzas y milagros.','Marcos 1:16–20; 4:35–41','medium'],
  ['Monte Carmelo','Lugar donde Elías confrontó a los profetas de Baal.','1 Reyes 18:19–40','medium'],
  ['Getsemaní','Huerto donde Jesús oró antes de ser arrestado.','Mateo 26:36–46; Marcos 14:32–42','medium'],
  ['Gólgota','Lugar de la crucifixión de Jesús, llamado también Calvario.','Mateo 27:33; Juan 19:17','medium']
];
const BOOK_CLUES = {
 'Génesis':'Relata los comienzos de la creación, la humanidad y la historia de los patriarcas.',
 'Éxodo':'Narra la salida de Israel de Egipto y la entrega de la Ley.',
 'Levítico':'Reúne instrucciones sobre culto, sacerdocio, pureza y santidad.',
 'Números':'Cuenta el recorrido de Israel por el desierto.',
 'Deuteronomio':'Presenta discursos de Moisés antes de entrar en la tierra prometida.',
 'Josué':'Relata la entrada y establecimiento de Israel en Canaán.',
 'Jueces':'Describe ciclos de desobediencia, opresión y liberación en Israel.',
 'Rut':'Cuenta la fidelidad de una mujer moabita y su vínculo con la familia de David.',
 '1 Samuel':'Relata el ministerio de Samuel y el surgimiento de la monarquía en Israel.',
 '2 Samuel':'Presenta principalmente el reinado de David.',
 '1 Reyes':'Comienza con Salomón y narra la división del reino.',
 '2 Reyes':'Continúa la historia de los reinos hasta sus caídas y el exilio.',
 'Salmos':'Colección de cantos, oraciones y poemas de alabanza y lamento.',
 'Proverbios':'Reúne enseñanzas breves sobre sabiduría y vida cotidiana.',
 'Eclesiastés':'Reflexiona sobre el sentido de la vida y la fugacidad de las cosas.',
 'Isaías':'Contiene mensajes proféticos de juicio, consuelo y esperanza.',
 'Jeremías':'Presenta advertencias a Judá y la promesa de un nuevo pacto.',
 'Daniel':'Combina relatos del exilio con visiones proféticas.',
 'Jonás':'Narra el envío de un profeta a una gran ciudad extranjera.',
 'Mateo':'Presenta la vida y enseñanzas de Jesús y lo identifica como el Mesías.',
 'Marcos':'Relato breve y dinámico del ministerio de Jesús.',
 'Lucas':'Presenta cuidadosamente la vida de Jesús y su atención a los marginados.',
 'Juan':'Enfatiza las señales de Jesús y la fe en él como Hijo de Dios.',
 'Hechos':'Narra la expansión de la iglesia desde Jerusalén hacia otras regiones.',
 'Romanos':'Expone ampliamente el evangelio, la fe y la justicia de Dios.',
 '1 Corintios':'Aborda preguntas y conflictos de una comunidad cristiana en Grecia.',
 '2 Corintios':'Carta de Pablo sobre su ministerio y su relación con la iglesia.',
 'Gálatas':'Defiende que la justificación no depende de las obras de la Ley.',
 'Efesios':'Enseña sobre la unidad de la iglesia y la vida en Cristo.',
 'Filipenses':'Carta marcada por el gozo, la humildad y la perseverancia.',
 'Hebreos':'Presenta la superioridad y suficiencia de Cristo.',
 'Santiago':'Enfatiza una fe que se expresa en obras y sabiduría práctica.',
 'Apocalipsis':'Presenta visiones sobre la fidelidad, el juicio y la esperanza final.'
};

function quizCatalog(){
  const people=QUIZ_PEOPLE.map((x,i)=>({id:'p'+i,name:x[0],category:'Personaje',testament:x[3],clue:x[1],references:x[2],difficulty:x[4]}));
  const places=QUIZ_PLACES.map((x,i)=>({id:'l'+i,name:x[0],category:'Lugar',testament:'',clue:x[1],references:x[2],difficulty:x[3]}));
  const bookDesc=BOOK_CLUES;
  const booksList=(bible?.books||[]).map((b,i)=>({id:'b'+i,name:b.name.replace(/^San /,''),category:'Libro',testament:b.testament==='OT'?'Antiguo Testamento':'Nuevo Testamento',clue:bookDesc[b.name.replace(/^San /,'')]||`Es uno de los libros del ${b.testament==='OT'?'Antiguo':'Nuevo'} Testamento. Su contenido se encuentra en la colección bíblica de la Reina-Valera 1909.`,references:`${b.name} 1:1`,difficulty:'medium'}));
  return [...people,...places,...booksList];
}

function openDB(){
  return new Promise((resolve,reject)=>{
    const req=indexedDB.open(DB_NAME,1);
    req.onupgradeneeded=()=>{const d=req.result;for(const name of STORE_NAMES){if(!d.objectStoreNames.contains(name))d.createObjectStore(name,{keyPath:name==='meta'?'key':name==='positions'?'bookId':name==='quizSessions'?'day':'id'});}};
    req.onsuccess=()=>{db=req.result;resolve(db)};req.onerror=()=>reject(req.error);
  });
}
function store(name,mode='readonly'){return db.transaction(name,mode).objectStore(name)}
function dbGet(name,key){return new Promise((res,rej)=>{const r=store(name).get(key);r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)})}
function dbAll(name){return new Promise((res,rej)=>{const r=store(name).getAll();r.onsuccess=()=>res(r.result||[]);r.onerror=()=>rej(r.error)})}
function dbPut(name,value){return new Promise((res,rej)=>{const r=store(name,'readwrite').put(value);r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)})}
function dbDelete(name,key){return new Promise((res,rej)=>{const r=store(name,'readwrite').delete(key);r.onsuccess=()=>res();r.onerror=()=>rej(r.error)})}
function dbClear(name){return new Promise((res,rej)=>{const r=store(name,'readwrite').clear();r.onsuccess=()=>res();r.onerror=()=>rej(r.error)})}

function esc(s=''){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function fmtDate(value,opts={day:'2-digit',month:'short',year:'numeric'}){return new Intl.DateTimeFormat('es-UY',opts).format(new Date(value))}
function fmtTime(value){return new Intl.DateTimeFormat('es-UY',{hour:'2-digit',minute:'2-digit'}).format(new Date(value))}
function dayKey(date=new Date()){const y=date.getFullYear(),m=String(date.getMonth()+1).padStart(2,'0'),d=String(date.getDate()).padStart(2,'0');return `${y}-${m}-${d}`}
function uid(){if(crypto.randomUUID)return crypto.randomUUID();const bytes=new Uint8Array(16);crypto.getRandomValues(bytes);return [...bytes].map(x=>x.toString(16).padStart(2,'0')).join('')}
function normalize(s){return String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim()}
function toast(msg){const el=$('#toast');el.textContent=msg;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),2600)}
function bookById(id){return bible.books.find(b=>b.id===id)}
function bookVerseCount(){return bible.books.reduce((a,b)=>a+b.chapters.reduce((n,c)=>n+c.verses.filter(v=>String(v.text||'').trim()).length,0),0)}
function getVerse(bookId,chapter,verse){const b=bookById(bookId);const c=b?.chapters.find(x=>x.number===Number(chapter));const v=c?.verses.find(x=>x.n===Number(verse));return v?{book:b,chapter:c,verse:v}:null}
function refKey(bookId,ch,v){return `${bookId}|${ch}|${v}`}
function versionRefKey(versionId,bookId,ch,v){return `${versionId||'RV1909'}|${bookId}|${ch}|${v}`}
function translationById(id){return translations.find(x=>x.id===id)||LOCAL_TRANSLATION}
function acronymForVersion(id,name=''){
  const n=normalize(name),k=String(id||'').toUpperCase();
  if(n.includes('1960'))return 'RVR1960';
  if(n.includes('nueva version internacional')||k==='NVI')return 'NVI';
  if(n.includes('nueva traduccion viviente')||k==='NTV')return 'NTV';
  if(n.includes('jerusalen')||k==='JER')return 'JER';
  if(n.includes('actualizada')||k==='RVA')return 'RVA';
  if(n.includes('1909'))return 'RV1909';
  return k.replace(/[^A-Z0-9]/g,'').slice(0,10)||'BIBLIA';
}
function translationOptionsHtml(selectedId,elementId){
  return `<select id="${elementId}" class="translation-select" aria-label="Versión de la Biblia">${translations.map(t=>`<option value="${esc(t.id)}" ${t.id===selectedId?'selected':''}>${esc(t.acronym)} · ${esc(t.name)}${t.local?' · local':''}</option>`).join('')}</select>`;
}
async function apiJson(url,options={}){
  if(window.AgapeAndroid?.fetchJson){
    const raw=window.AgapeAndroid.fetchJson(url);
    let payload;try{payload=JSON.parse(raw)}catch{throw new Error('La API devolvió una respuesta no válida.')}
    if(payload?.__agapeError)throw new Error(payload.__agapeError);
    return payload;
  }
  const response=await fetch(url,options);
  if(!response.ok)throw new Error(`Error HTTP ${response.status}`);
  return response.json();
}
async function discoverTranslations(){
  const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),4500);
  try{
    const payload=await apiJson(`${BIBLE_API_BASE}/versions/`,{headers:{Accept:'application/json'},signal:controller.signal});
    const rows=payload.results||payload.versions||payload.data?.versions||[];
    const remote=[];
    for(const row of rows){
      const id=String(row.id||row.code||'').trim();const name=String(row.name||row.title||id).trim();
      if(!id||!name)continue;
      const acronym=acronymForVersion(id,name);
      // RV1909 ya está integrada desde el archivo público aportado; no duplicarla con un alias remoto.
      if(acronym==='RV1909'&&normalize(name).includes('1909'))continue;
      remote.push({id,acronym,name,provider:'esbiblia',local:false,copyright:row.copyright||null});
    }
    translations=[LOCAL_TRANSLATION,...remote.filter((v,i,a)=>!a.some((o,j)=>j<i&&o.id===v.id))];
    return true;
  }catch(error){
    console.info('Agapé: las versiones remotas no están disponibles ahora.',error?.message||error);
    translations=[LOCAL_TRANSLATION];return false;
  }finally{clearTimeout(timer)}
}
function parseApiVerse(payload,translation){
  const root=payload?.data||payload;
  let v=root?.verses?.[0]||root?.results?.[0]?.verses?.[0]||root?.results?.[0]||root?.verse||root;
  if(Array.isArray(v))v=v[0];
  const reference=String(root?.reference||root?.ref||'');
  const refMatch=reference.match(/(?:[A-Z0-9]+\s+)?([A-Z0-9]{3})\s+(\d+)\s+(\d+)/i);
  const bookId=String(v?.book_id||v?.bookId||v?.book?.id||refMatch?.[1]||'').toUpperCase();
  const chapter=Number(v?.chapter||v?.chapter_number||refMatch?.[2]);
  const verse=Number(v?.verse||v?.verse_number||v?.n||refMatch?.[3]);
  const text=String(v?.text||v?.verse_text||v?.content||'').trim();
  if(!bookId||!chapter||!verse||!text)throw new Error('La API devolvió un versículo con un formato no reconocido.');
  const book=String(v?.book_name||v?.book?.name||bookById(bookId)?.name||bookId);
  return {bookId,book,chapter,verse,text,translation:translation.acronym,translationId:translation.id,translationName:translation.name,generatedAt:Date.now(),provider:'esbiblia'};
}
async function fetchRemoteRandom(translation){
  // La documentación publicada de esBiblia documenta la lectura de capítulos,
  // pero no garantiza un endpoint de sorteo aleatorio. Elegimos una referencia
  // con el mismo RNG criptográfico que RV1909 y solicitamos el texto remoto.
  // Si una traducción no contiene una referencia concreta, se rechaza y se
  // vuelve a sortear: así todas las referencias disponibles conservan igual peso.
  const maxAttempts=80;
  for(let attempt=0;attempt<maxAttempts;attempt++){
    const pick=flatVerses[secureRandomInt(flatVerses.length)];
    const b=bible.books[pick.bi],c=b.chapters[pick.ci],v=c.verses[pick.vi];
    const remote=await fetchRemoteChapter(b.id,c.number,translation);
    const match=remote.verses.find(item=>item.n===v.n);
    if(!match?.text)continue;
    return {bookId:b.id,book:b.name,chapter:c.number,verse:v.n,text:match.text,
      translation:translation.acronym,translationId:translation.id,translationName:translation.name,
      generatedAt:Date.now(),provider:'esbiblia',rng:'crypto.getRandomValues'};
  }
  throw new Error(`No se pudo encontrar una referencia compartida con ${translation.acronym}. Probá otra versión.`);
}
function extractApiVerses(payload){
  const root=payload?.data||payload;
  let rows=root?.verses||root?.results?.[0]?.verses||root?.results||root?.data?.verses||[];
  if(!Array.isArray(rows)&&rows&&typeof rows==='object')rows=Object.values(rows);
  if(!Array.isArray(rows)||!rows.length)throw new Error('La API no devolvió la lista de versículos esperada.');
  return rows.map((v,i)=>({n:Number(v.n||v.verse||v.verse_number||i+1),text:String(v.text||v.verse_text||v.content||'').trim()})).filter(v=>v.n&&v.text);
}
async function fetchRemoteChapter(bookId,chapter,translation){
  const key=`${translation.id}|${bookId}|${chapter}`;
  if(remoteChapterCache.has(key))return remoteChapterCache.get(key);
  let payload;try{payload=await apiJson(`${BIBLE_API_BASE}/books/${encodeURIComponent(bookId)}/${chapter}/?v=${encodeURIComponent(translation.id)}`,{headers:{Accept:'application/json'}})}catch(error){throw new Error(`No se pudo cargar ${translation.acronym}: ${error.message}`)}
  const result={verses:extractApiVerses(payload)};remoteChapterCache.set(key,result);return result;
}
function refLabel(book,ch,v){return `${book} ${ch}:${v}`}
function buildFlat(){flatVerses=[];bible.books.forEach((b,bi)=>b.chapters.forEach((c,ci)=>c.verses.forEach((v,vi)=>{if(String(v.text||'').trim())flatVerses.push({bi,ci,vi})})));}
function secureRandomInt(max){
  if(!Number.isSafeInteger(max)||max<=0||max>0x100000000)throw new Error('Límite de aleatoriedad no válido.');
  const range=0x100000000,limit=range-(range%max);const buf=new Uint32Array(1);let x;do{crypto.getRandomValues(buf);x=buf[0]}while(x>=limit);return x%max;
}
function randomVerse(){const pick=flatVerses[secureRandomInt(flatVerses.length)];const b=bible.books[pick.bi],c=b.chapters[pick.ci],v=c.verses[pick.vi];return {bookId:b.id,book:b.name,chapter:c.number,verse:v.n,text:v.text,translation:'RV1909',translationId:'RV1909',translationName:'Reina-Valera 1909',generatedAt:Date.now(),provider:'local'}}
async function randomVerseForSelectedTranslation(){const translation=translationById(selectedTranslationId);return translation.local?randomVerse():fetchRemoteRandom(translation)}
async function cleanHistory(){const list=await dbAll('history');const cutoff=Date.now()-10*24*60*60*1000;for(const x of list)if(x.generatedAt<cutoff)await dbDelete('history',x.id)}
async function getLastRead(){return await dbGet('meta','lastRead')||{bookId:'GEN',chapter:1,verse:1,updatedAt:0}}
async function saveReadingPosition(bookId,chapter,verse){const item={bookId,chapter:Number(chapter),verse:Number(verse),updatedAt:Date.now()};await dbPut('positions',{bookId,chapter:item.chapter,verse:item.verse,updatedAt:item.updatedAt});await dbPut('meta',{key:'lastRead',...item})}

function setPage(page){const previous=activePage;activePage=page;$('#sidebar').classList.remove('open');if(page==='biblia'&&previous!=='biblia'&&!navigationRequested){getLastRead().then(last=>{activeBookId=last.bookId||'GEN';activeChapter=last.chapter||1;if(activePage==='biblia')renderPage()})}if(navigationRequested)navigationRequested=false;renderPage();$$('.nav-item[data-page]').forEach(b=>b.classList.toggle('active',b.dataset.page===page));const map={inicio:'Inicio',biblia:'Biblia',favoritos:'Favoritos',diario:'Diario',historial:'Historial',desafio:'Desafío bíblico',ajustes:'Configuración'};$('#crumbParent').textContent=page==='inicio'?'Tu espacio':'Agapé';$('#crumbCurrent').textContent=map[page]||'Inicio';window.scrollTo({top:0,behavior:'smooth'});}
async function renderPage(){if(!bible)return;const root=$('#appContent');if(activePage==='inicio')root.innerHTML=await renderHome();else if(activePage==='biblia')root.innerHTML=await renderBible();else if(activePage==='favoritos')root.innerHTML=await renderFavorites();else if(activePage==='diario')root.innerHTML=await renderDiary();else if(activePage==='historial')root.innerHTML=await renderHistory();else if(activePage==='desafio')root.innerHTML=await renderChallenge();else if(activePage==='ajustes')root.innerHTML=await renderSettings();bindPageEvents();}

async function renderHome(){
  const last=await getLastRead();const current=bookById(last.bookId)||bible.books[0];const total=bookVerseCount();const done=Math.max(1,Math.round(last.verse/current.chapters[last.chapter-1]?.verses.length*100)||1);const favorites=await dbAll('favorites');const notes=await dbAll('notes');const hist=await dbAll('history');const lastRandom=(await dbGet('meta','lastRandom'))?.value||null;
  const lastRef=getVerse(last.bookId,last.chapter,last.verse);const translation=lastRandom?.translation||'RV1909';
  const randomMarkup=lastRandom?`<div class="random-verse">«${esc(lastRandom.text)}»</div><div class="random-reference">${esc(lastRandom.book.toUpperCase())} ${lastRandom.chapter}:${lastRandom.verse} · ${esc(translation)}</div>`:`<div class="random-verse">Tu próximo versículo puede estar en cualquier página.</div><div class="random-reference">${total.toLocaleString('es-UY')} VERSÍCULOS · RV1909</div>`;
  return `<div class="welcome-row"><div><div class="eyebrow">UN MOMENTO PARA VOS</div><h1>Bienvenido a Agapé.</h1><p>Un espacio para leer, recordar y reflexionar en la Palabra.</p></div><div class="welcome-mark">ἀγάπη</div></div>
  <div class="home-grid"><section class="random-card" id="randomCard" data-last-ref="${lastRandom?esc(refKey(lastRandom.bookId,lastRandom.chapter,lastRandom.verse)):''}" data-last-version="${lastRandom?esc(lastRandom.translationId||'RV1909'):'RV1909'}"><div class="random-top"><div class="eyebrow">✦ VERSÍCULO ALEATORIO</div><div class="tiny-mark">✧</div></div><h2>Una pausa para la Palabra.</h2><p class="random-desc">Descubrí un pasaje de cualquier libro de la Biblia.</p><div id="randomDisplay">${randomMarkup}</div><div class="roll-stage hidden" id="rollStage"><span class="stage-chip" id="stageBook">Libro</span><span class="stage-chip" id="stageChapter">Capítulo</span><span class="stage-chip" id="stageVerse">Versículo</span></div><div class="random-actions"><div class="rng-version-row"><label for="translationSelect">VERSIÓN</label>${translationOptionsHtml(selectedTranslationId,'translationSelect')}</div><button class="primary-btn" data-action="random"><span>✧</span> Descubrir versículo</button><button class="secondary-btn" data-action="openRandom">Abrir en la Biblia</button><button class="random-save-btn" data-action="saveRandom" ${lastRandom?'':'disabled'}>♡ Guardar</button></div><div class="random-api-note">El sorteo usa aleatoriedad criptográfica local; las traducciones externas necesitan conexión para obtener el texto.</div></section>
  <div class="home-side"><section class="surface continue-card"><div class="continue-top"><span class="eyebrow">CONTINUAR LEYENDO</span><span class="mini-icon">▤</span></div><h3>${esc(current.name)} ${last.chapter}:${last.verse}</h3><p>${lastRef?esc(lastRef.verse.text.slice(0,105))+(lastRef.verse.text.length>105?'…':''):'Tu lectura está lista para continuar.'}</p><div class="continue-progress"><span style="width:${done}%"></span></div><div class="continue-foot"><span>Última lectura ${last.updatedAt?fmtDate(last.updatedAt):'sin registro'}</span><button data-action="resumeRead">Continuar →</button></div></section>
  <section class="surface continue-card"><div class="continue-top"><span class="eyebrow">TU DIARIO</span><span class="mini-icon" style="background:#f2e9e2;color:#916d5e">✎</span></div><h3>Un lugar para tus pensamientos.</h3><p>Guardá una reflexión, una oración o una nota de lectura.</p><div class="continue-foot" style="margin-top:19px"><span>${notes.length} ${notes.length===1?'entrada':'entradas'} guardadas</span><button data-action="newNote">Escribir →</button></div></section></div></div>
  <div class="stats-grid"><div class="stat-card"><div class="stat-label">VERSÍCULOS DISPONIBLES</div><div class="stat-value">${total.toLocaleString('es-UY')}</div><div class="stat-bottom">En los 66 libros de la RV1909</div></div><div class="stat-card"><div class="stat-label">FAVORITOS</div><div class="stat-value">${favorites.length}</div><div class="stat-bottom">Pasajes que quisiste conservar</div></div><div class="stat-card"><div class="stat-label">HISTORIAL RECIENTE</div><div class="stat-value">${hist.length}</div><div class="stat-bottom">Últimos diez días</div></div></div>
  <div class="home-lower"><section class="surface lower-card"><div class="section-head"><div><h3 class="section-title">Accesos rápidos</h3><p class="section-subtitle">Lo esencial, a un solo paso.</p></div></div><div class="quick-list"><div class="quick-item"><div class="quick-icon">▤</div><div><strong>Leer la Biblia</strong><small>Retomá donde te quedaste</small></div><button data-action="goBible">→</button></div><div class="quick-item"><div class="quick-icon" style="background:#f4e8e5;color:#926d61">♡</div><div><strong>Tus favoritos</strong><small>Volvé a tus pasajes guardados</small></div><button data-action="goFav">→</button></div><div class="quick-item"><div class="quick-icon" style="background:#ebe7f2;color:#73628a">✧</div><div><strong>Desafío bíblico</strong><small>Un pequeño juego cada día</small></div><button data-action="goQuiz">→</button></div></div></section>
  <section class="surface lower-card"><div class="section-head"><div><h3 class="section-title">Una pequeña pausa</h3><p class="section-subtitle">Para acompañar tu día.</p></div><span class="tag">RV1909</span></div><div style="padding:12px 0 4px"><div style="font:22px/1.5 'DM Serif Display',Georgia,serif;color:#40584a">«Encomienda á Jehová tu camino, y espera en él; y él hará.»</div><div class="item-ref" style="margin-top:13px">SALMOS 37:5</div></div></section></div>`;
}

async function runRandom(){
  let result;try{result=await randomVerseForSelectedTranslation()}catch(error){console.error(error);toast(error.message||'No se pudo obtener un versículo de esta versión.');return}
  result.id=uid();result.generatedAt=Date.now();await dbPut('history',result);await dbPut('meta',{key:'lastRandom',value:result});await cleanHistory();
  const display=$('#randomDisplay'),stage=$('#rollStage');if(!display||!stage)return;
  display.classList.add('hidden');stage.classList.remove('hidden');
  const chips=[$('#stageBook'),$('#stageChapter'),$('#stageVerse')];chips.forEach(x=>x.classList.remove('active'));
  const names=bible.books.map(x=>x.name);const stages=[{el:chips[0],final:result.book,vals:names},{el:chips[1],final:String(result.chapter),vals:Array.from({length:Math.max(1,result.chapter)},(_,i)=>String(i+1))},{el:chips[2],final:String(result.verse),vals:Array.from({length:Math.max(1,result.verse)},(_,i)=>String(i+1))}];
  for(let i=0;i<stages.length;i++){const stageItem=stages[i];stageItem.el.classList.add('active');const duration=i===0?850:i===1?620:520;const tick=70;let elapsed=0;await new Promise(resolve=>{const t=setInterval(()=>{stageItem.el.textContent=stageItem.vals[secureRandomInt(stageItem.vals.length)]||'…';elapsed+=tick;if(elapsed>=duration){clearInterval(t);stageItem.el.textContent=stageItem.final;stageItem.el.classList.remove('active');resolve()}},tick)});}
  display.innerHTML=`<div class="random-verse">«${esc(result.text)}»</div><div class="random-reference">${esc(result.book.toUpperCase())} ${result.chapter}:${result.verse} · ${esc(result.translation||'RV1909')}</div>`;
  display.classList.remove('hidden');stage.classList.add('hidden');
  $('#randomCard').dataset.lastRef=refKey(result.bookId,result.chapter,result.verse);$('#randomCard').dataset.lastVersion=result.translationId||'RV1909';
  const btn=$('[data-action="openRandom"]');if(btn)btn.textContent='Abrir en la Biblia';const save=$('[data-action="saveRandom"]');if(save)save.disabled=false;toast(`Versículo descubierto · ${result.translation||'RV1909'}`);
}
async function renderBible(){
  const last=await getLastRead();if(!bookById(activeBookId)){activeBookId=last.bookId||'GEN';activeChapter=last.chapter||1}
  const b=bookById(activeBookId);activeChapter=Math.min(Math.max(1,activeChapter),b.chapters.length);const localChapter=b.chapters.find(x=>x.number===activeChapter)||b.chapters[0];const translation=translationById(activeReaderTranslationId);
  let ch;
  if(translation.local)ch=localChapter;
  else{try{const remote=await fetchRemoteChapter(b.id,activeChapter,translation);ch={number:activeChapter,verses:remote.verses};}catch(error){activeReaderData=null;return `<div class="page-heading"><div><div class="eyebrow">LECTURA BÍBLICA</div><h1>La Biblia.</h1><p>La versión ${esc(translation.acronym)} necesita conexión para cargar este capítulo.</p></div><span class="tag">${esc(translation.acronym)}</span></div><section class="surface empty-state"><div class="empty-icon">↻</div><h3>No se pudo cargar el capítulo.</h3><p>${esc(error.message)} Comprobá tu conexión o elegí la Reina-Valera 1909, que está integrada y funciona sin internet.</p><button class="secondary-btn" data-action="useLocalBible">Usar RV1909</button></section>`}}
  activeReaderData={book:b,chapter:ch,translation};
  const highlights=await dbAll('highlights');const hm=new Map(highlights.map(h=>[h.id,h.color]));
  const isOld=b.testament==='OT';
  return `<div class="page-heading"><div><div class="eyebrow">LECTURA BÍBLICA</div><h1>La Biblia.</h1><p>Leé a tu ritmo. Agapé recuerda dónde te quedaste.</p></div><span class="tag">${esc(translation.acronym)}</span></div>
  <div class="reader-toolbar">${translationOptionsHtml(activeReaderTranslationId,'readerVersionSelect')}<select id="bookSelect" aria-label="Seleccionar libro"><optgroup label="Antiguo Testamento">${bible.books.filter(x=>x.testament==='OT').map(x=>`<option value="${x.id}" ${x.id===activeBookId?'selected':''}>${esc(x.name)}</option>`).join('')}</optgroup><optgroup label="Nuevo Testamento">${bible.books.filter(x=>x.testament==='NT').map(x=>`<option value="${x.id}" ${x.id===activeBookId?'selected':''}>${esc(x.name)}</option>`).join('')}</optgroup></select><select id="chapterSelect" class="chapter-select" aria-label="Seleccionar capítulo">${b.chapters.map(x=>`<option value="${x.number}" ${x.number===activeChapter?'selected':''}>Cap. ${x.number}</option>`).join('')}</select><div class="reader-spacer"></div><button class="quiet-btn" data-action="prevChapter">← Anterior</button><button class="quiet-btn" data-action="nextChapter">Siguiente →</button></div>
  <div class="surface reader-card"><div class="reader-kicker">${isOld?'ANTIGUO TESTAMENTO':'NUEVO TESTAMENTO'} · ${esc(translation.name.toUpperCase())}</div><h2>${esc(b.name)} ${ch.number}</h2><div class="reader-verses" id="readerVerses">${ch.verses.filter(v=>String(v.text||'').trim()).map(v=>{const key=versionRefKey(translation.id,b.id,ch.number,v.n);const color=hm.get(key)||(translation.local?hm.get(refKey(b.id,ch.number,v.n)):null);return `<p class="reader-verse ${color?'highlight-'+color:''}" data-action="verseMenu" data-book="${b.id}" data-chapter="${ch.number}" data-verse="${v.n}" id="v-${v.n}"><span class="verse-num">${v.n}</span>${esc(v.text)}</p>`}).join('')}</div><div class="verse-tools"><span>${ch.verses.filter(v=>String(v.text||'').trim()).length} versículos · Tocá uno para resaltarlo o anotarlo</span><div class="verse-actionbar"><button class="tiny-action" data-action="readerPrev">Capítulo anterior</button><button class="tiny-action" data-action="readerNext">Capítulo siguiente</button></div></div></div>`;
}

async function renderFavorites(){
  const items=(await dbAll('favorites')).sort((a,b)=>b.savedAt-a.savedAt);
  return `<div class="page-heading"><div><div class="eyebrow">TU COLECCIÓN PERSONAL</div><h1>Favoritos.</h1><p>Versículos que elegiste conservar, sin límite de cantidad.</p></div><span class="tag">${items.length} GUARDADOS</span></div>${items.length?`<div class="item-list">${items.map(x=>`<article class="verse-item"><div class="item-icon">♡</div><div class="item-main"><div class="item-meta">GUARDADO ${fmtDate(x.savedAt)} ${x.generatedAt?`· GENERADO ${fmtDate(x.generatedAt)}`:''}</div><p class="item-quote">«${esc(x.text)}»</p><div class="item-ref">${esc(x.book)} ${x.chapter}:${x.verse} · ${esc(x.translation||'RV1909')}</div><div class="item-actions" style="margin-top:12px"><button class="tiny-action" data-action="openRef" data-book="${esc(x.bookId)}" data-chapter="${x.chapter}" data-verse="${x.verse}" data-version="${esc(x.translationId||'RV1909')}">Leer en Biblia</button><button class="tiny-action" data-action="editFavoriteNote" data-id="${esc(x.id)}">Anotación</button><button class="tiny-action" data-action="removeFavorite" data-id="${esc(x.id)}">Quitar</button></div></div></article>`).join('')}</div>`:`<div class="surface empty-state"><div class="empty-icon">♡</div><h3>Todavía no guardaste favoritos.</h3><p>Cuando encuentres un versículo que quieras conservar, agregalo desde el lector o el generador.</p><button class="primary-btn" data-action="goBible">Ir a la Biblia</button></div>`}`;
}

async function renderHistory(){
  await cleanHistory();const items=(await dbAll('history')).sort((a,b)=>b.generatedAt-a.generatedAt);let html='';let current='';
  for(const x of items){const day=dayKey(new Date(x.generatedAt));if(day!==current){current=day;html+=`<div class="list-date">${day===dayKey()?'HOY':day===dayKey(new Date(Date.now()-86400000))?'AYER':fmtDate(x.generatedAt,{weekday:'long',day:'2-digit',month:'long'})}</div>`}html+=`<article class="verse-item"><div class="item-icon">◷</div><div class="item-main"><div class="item-meta">${fmtTime(x.generatedAt)} · ${fmtDate(x.generatedAt)}</div><p class="item-quote">«${esc(x.text)}»</p><div class="item-ref">${esc(x.book)} ${x.chapter}:${x.verse} · ${esc(x.translation||'RV1909')}</div><div class="item-actions" style="margin-top:10px"><button class="tiny-action" data-action="openRef" data-book="${esc(x.bookId)}" data-chapter="${x.chapter}" data-verse="${x.verse}" data-version="${esc(x.translationId||'RV1909')}">Abrir</button><button class="tiny-action" data-action="favoriteHistory" data-id="${esc(x.id)}">♡ Guardar</button></div></div></article>`}
  return `<div class="page-heading"><div><div class="eyebrow">TUS DESCUBRIMIENTOS</div><h1>Historial.</h1><p>Los versículos generados durante los últimos diez días, con la versión que estabas usando.</p></div><span class="tag">${items.length} REGISTROS</span></div>${items.length?`<div class="item-list">${html}</div>`:`<div class="surface empty-state"><div class="empty-icon">◷</div><h3>Aún no hay versículos en tu historial.</h3><p>Los versículos que descubras aparecerán aquí durante diez días.</p><button class="primary-btn" data-action="goHome">Generar versículo</button></div>`}`;
}
async function renderDiary(){const notes=(await dbAll('notes')).sort((a,b)=>b.updatedAt-a.updatedAt);const audios=(await dbAll('audios')).sort((a,b)=>b.createdAt-a.createdAt);return `<div class="page-heading"><div><div class="eyebrow">PENSAMIENTOS Y RECUERDOS</div><h1>Tu diario.</h1><p>Escribí o grabá algo que quieras conservar.</p></div><button class="primary-btn" data-action="newNote">＋ Nueva reflexión</button></div>
  <section class="surface note-composer"><div class="section-head"><div><h3 class="section-title">Una reflexión nueva</h3><p class="section-subtitle">No hace falta asociarla a un versículo.</p></div><span class="tag">PRIVADO</span></div><div class="field"><label for="newNoteTitle">TÍTULO (OPCIONAL)</label><input id="newNoteTitle" placeholder="Ej. Algo que quiero recordar…"></div><div class="field" style="margin-top:10px"><label for="newNoteText">TU PENSAMIENTO</label><textarea id="newNoteText" placeholder="Escribí con tranquilidad…"></textarea></div><div class="field" style="margin-top:10px"><label for="newNoteRef">REFERENCIA BÍBLICA (OPCIONAL)</label><input id="newNoteRef" placeholder="Ej. 1 Corintios 13:4"></div><div class="note-composer-actions"><span class="small-note">Se guarda únicamente en este dispositivo.</span><button class="primary-btn" data-action="saveNote">Guardar reflexión</button></div></section>
  <div class="section-head"><div><h3 class="section-title">Grabadora de voz</h3><p class="section-subtitle">Guardá un pensamiento con la fecha y hora.</p></div><span class="tag">AUDIO</span></div>
  <section class="surface" style="padding:19px 20px;margin-bottom:23px"><div class="record-panel" id="recordPanel"><div style="display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap"><div><div class="item-title" style="margin:0">Un pensamiento en voz alta</div><div class="small-note" id="recordStatus">El micrófono solo se activa cuando empezás a grabar.</div></div><div style="display:flex;align-items:center;gap:8px"><span id="recordLive" class="record-indicator"></span><strong id="recordTimer" style="font:19px 'DM Serif Display',serif;color:#3a5948">00:00</strong></div></div><div class="audio-controls" style="margin-top:15px"><button class="primary-btn" id="startRecord" data-action="startRecord">● Grabar</button><button class="secondary-btn hidden" id="pauseRecord" data-action="pauseRecord">Pausar</button><button class="secondary-btn hidden" id="resumeRecord" data-action="resumeRecord">Continuar</button><button class="danger-btn hidden" id="stopRecord" data-action="stopRecord">Detener</button></div><div id="pendingAudioBox" class="hidden" style="margin-top:14px"><div class="small-note" style="margin-bottom:7px">Vista previa antes de guardar</div><audio id="pendingAudioPlayer" controls style="width:100%"></audio><div class="field" style="margin-top:9px"><label for="audioTitle">TÍTULO (OPCIONAL)</label><input id="audioTitle" placeholder="Ej. Reflexión de la mañana"></div><div class="field" style="margin-top:9px"><label for="audioRef">VERSÍCULO ASOCIADO (OPCIONAL)</label><input id="audioRef" placeholder="Ej. Juan 3:16"></div><div class="modal-actions"><button class="quiet-btn" data-action="discardAudio">Descartar</button><button class="primary-btn" data-action="saveAudio">Guardar audio</button></div></div></div></section>
  <div class="section-head"><div><h3 class="section-title">Tus reflexiones</h3><p class="section-subtitle">${notes.length} ${notes.length===1?'entrada escrita':'entradas escritas'}</p></div></div>
  ${notes.length?`<div class="item-list">${notes.map(n=>`<article class="note-item"><div class="item-icon">✎</div><div class="item-main"><div class="item-meta">${fmtDate(n.updatedAt)} · ${fmtTime(n.updatedAt)}</div><div class="item-title">${esc(n.title||'Reflexión sin título')}</div><div class="item-text">${esc(n.text)}</div>${n.refLabel?`<div class="item-ref" style="margin-top:8px">${esc(n.refLabel)}</div>`:''}<div class="item-actions" style="margin-top:10px"><button class="tiny-action" data-action="editNote" data-id="${n.id}">Editar</button><button class="tiny-action" data-action="deleteNote" data-id="${n.id}">Eliminar</button></div></div></article>`).join('')}</div>`:`<div class="surface empty-state"><div class="empty-icon">✎</div><h3>Tu diario está esperando.</h3><p>Las reflexiones que escribas aparecerán aquí, ordenadas por fecha.</p></div>`}
  <div class="section-head" style="margin-top:25px"><div><h3 class="section-title">Grabaciones guardadas</h3><p class="section-subtitle">${audios.length} ${audios.length===1?'audio':'audios'} · no se borran automáticamente.</p></div></div>
  ${audios.length?`<div class="item-list">${audios.map(a=>`<article class="audio-item"><div class="item-icon" style="background:#f1eaf1;color:#776384">♫</div><div class="item-main"><div class="item-meta">${fmtDate(a.createdAt)} · ${fmtTime(a.createdAt)} · ${formatDuration(a.duration||0)}</div><div class="item-title">${esc(a.title||'Grabación sin título')}</div><div class="audio-player-slot" data-audio-id="${a.id}"><span class="small-note">Cargando audio…</span></div>${a.refLabel?`<div class="item-ref" style="margin-top:7px">${esc(a.refLabel)}</div>`:''}<div class="item-actions" style="margin-top:9px"><button class="tiny-action" data-action="deleteAudio" data-id="${a.id}">Eliminar audio</button></div></div></article>`).join('')}</div>`:`<div class="surface empty-state"><div class="empty-icon">♫</div><h3>Todavía no hay grabaciones.</h3><p>Cuando guardes una nota de voz, aparecerá aquí con su fecha y duración.</p></div>`}`;
}
function formatDuration(s){const m=Math.floor(s/60),r=Math.floor(s%60);return `${String(m).padStart(2,'0')}:${String(r).padStart(2,'0')}`}

async function renderChallenge(){const catalog=quizCatalog();const day=dayKey();let session=await dbGet('quizSessions',day);if(!session){const hash=[...day].reduce((a,c)=>(a*31+c.charCodeAt(0))>>>0,7);const answer=catalog[hash%catalog.length];session={day,answerId:answer.id,guesses:[],done:false,won:false,usedHint:0};await dbPut('quizSessions',session)}const answer=catalog.find(x=>x.id===session.answerId)||catalog[0];const games=(await dbAll('quizSessions')).sort((a,b)=>a.day.localeCompare(b.day));const streak=calculateStreak(games);const best=calculateBest(games);const remaining=Math.max(0,6-session.guesses.length);return `<div class="page-heading"><div><div class="eyebrow">UN PEQUEÑO RETO CADA DÍA</div><h1>Desafío bíblico.</h1><p>¿Cuánto recordás? Una respuesta nueva cada día.</p></div><span class="tag">${catalog.length} ELEMENTOS</span></div>
  <div class="quiz-layout"><section class="surface quiz-main"><div class="quiz-header"><div><div class="eyebrow">DESAFÍO DE HOY</div><h2>¿Quién o qué soy?</h2></div><span class="quiz-date">${fmtDate(new Date(),{day:'numeric',month:'long',year:'numeric'})}</span></div><div class="quiz-prompt"><small>PISTA INICIAL</small><p>${esc(answer.clue)}</p></div>
  <div class="field"><label for="quizGuess">TU RESPUESTA</label><div class="quiz-input-row"><input id="quizGuess" list="quizOptions" placeholder="Escribí un nombre o libro…" ${session.done?'disabled':''}><datalist id="quizOptions">${catalog.map(x=>`<option value="${esc(x.name)}"></option>`).join('')}</datalist><button class="primary-btn" data-action="submitGuess" ${session.done?'disabled':''}>Probar</button></div><div class="small-note" style="margin-top:6px">Podés usar personajes, lugares o libros de la Biblia. Las tildes no importan.</div></div>
  <div class="attempts">${Array.from({length:6},(_,i)=>`<span class="attempt-dot ${i<session.guesses.length?'used':''}"></span>`).join('')}</div><div class="small-note">${remaining} ${remaining===1?'intento restante':'intentos restantes'}</div>
  <div class="guess-list">${session.guesses.map((g,i)=>`<div class="guess-row ${g.correct?'correct':''}"><span>${i+1}. ${esc(g.name)}</span><span>${g.correct?'✓ Correcto':'No es la respuesta'}</span></div>`).join('')}</div>
  ${session.done?`<div class="quiz-prompt" style="margin-top:17px;background:${session.won?'#e7f0e3':'#f4e9e5'}"><small>${session.won?'¡LO LOGRASTE!':'RESPUESTA DEL DÍA'}</small><p>${esc(answer.name)} — ${esc(answer.category)}</p><div class="small-note" style="margin-top:6px">${esc(answer.clue)}<br>Referencias: ${esc(answer.references)}</div><button class="tiny-action" style="margin-top:12px" data-action="openQuizRef" data-ref="${esc(answer.references.split(';')[0].trim())}">Consultar en la Biblia</button></div>`:''}
  ${!session.done&&session.guesses.length>0?`<button class="text-button" style="margin-top:13px" data-action="showQuizHint">Mostrar otra pista ${session.usedHint?'('+session.usedHint+' usada)':''}</button>${session.usedHint?`<p class="small-note">${esc(answer.category)} · ${esc(answer.testament||'')}</p>`:''}`:''}
  </section><aside class="quiz-aside"><section class="streak-card"><div class="eyebrow" style="color:#bdd0c0">TU CONSTANCIA</div><div class="streak-num">${streak} <span style="font:12px 'DM Sans',sans-serif;color:#c0d1c1">días</span></div><p>Racha actual</p><div class="streak-stats"><div><span>${best}</span><small>Mejor racha</small></div><div><span>${games.length}</span><small>Desafíos jugados</small></div></div></section><section class="surface quiz-info"><h3>Cómo se juega</h3><p>Tenés seis intentos para encontrar la respuesta. Cada día hay un personaje, libro o lugar diferente. Podés usar una pista adicional después de probar al menos una vez. La racha cuenta los días consecutivos en los que resolvés el desafío.</p></section><section class="surface quiz-info"><h3>Aprendé mientras jugás</h3><p>Al resolverlo, vas a encontrar una descripción breve y referencias para consultar el pasaje en la Biblia. El desafío es un complemento: tu lectura y tu diario siguen siendo el centro de Agapé.</p></section></aside></div>`}
function calculateStreak(games){const byDay=new Map(games.map(x=>[x.day,x]));let d=new Date();if(!byDay.get(dayKey(d))?.won)d.setDate(d.getDate()-1);let count=0;for(let i=0;i<400;i++){const s=byDay.get(dayKey(d));if(!s?.won)break;count++;d.setDate(d.getDate()-1)}return count}
function calculateBest(games){const won=games.filter(x=>x.won).map(x=>x.day).sort();let best=0,cur=0,prev=null;for(const day of won){const d=new Date(day+'T12:00:00');if(prev){const diff=Math.round((d-prev)/86400000);cur=diff===1?cur+1:1}else cur=1;best=Math.max(best,cur);prev=d}return best}

async function renderSettings(){const hist=await dbAll('history'),favs=await dbAll('favorites'),notes=await dbAll('notes'),audios=await dbAll('audios');const bytes=audios.reduce((s,a)=>s+(a.blob?.size||0),0);const dark=(await dbGet('meta','theme'))?.value==='dark';return `<div class="page-heading"><div><div class="eyebrow">TU EXPERIENCIA</div><h1>Configuración.</h1><p>Preferencias, privacidad y copias de seguridad.</p></div></div><div class="settings-grid"><section class="surface settings-card"><h3>Apariencia</h3><p>Agapé utiliza una paleta verde profunda con superficies suaves y tonos pastel.</p><div class="setting-line"><div><strong>Tema oscuro</strong><small>Versión nocturna de lectura y navegación.</small></div><button class="toggle ${dark?'on':''}" data-action="toggleTheme" aria-label="Cambiar tema"></button></div><div class="setting-line"><div><strong>Movimiento reducido</strong><small>Respeta la preferencia de accesibilidad del dispositivo.</small></div><span class="tag">AUTOMÁTICO</span></div></section>
  <section class="surface settings-card"><h3>Tu almacenamiento</h3><p>Los datos se guardan localmente en este navegador y dispositivo.</p><div class="setting-line"><div><strong>Favoritos</strong><small>Sin límite artificial.</small></div><strong>${favs.length}</strong></div><div class="setting-line"><div><strong>Reflexiones</strong><small>Notas escritas guardadas.</small></div><strong>${notes.length}</strong></div><div class="setting-line"><div><strong>Audios</strong><small>${(bytes/1024/1024).toFixed(2)} MB utilizados.</small></div><strong>${audios.length}</strong></div><div class="setting-line"><div><strong>Historial</strong><small>Se limpia automáticamente después de 10 días.</small></div><strong>${hist.length}</strong></div></section>
  <section class="surface settings-card"><h3>Copia de seguridad</h3><p>Exportá tus favoritos, anotaciones, posiciones de lectura, historial y grabaciones para conservarlos.</p><button class="primary-btn" data-action="exportBackup">↓ Exportar copia de seguridad</button><div style="height:9px"></div><label class="secondary-btn" for="backupFile">↑ Importar copia</label><input id="backupFile" type="file" accept="application/json,.json" class="hidden"><div class="small-note" style="margin-top:12px">El archivo de respaldo puede contener reflexiones y audios privados. Guardalo en un lugar seguro.</div></section>
  <section class="surface settings-card"><h3>Versiones bíblicas</h3><p>RV1909 está integrada y funciona sin conexión. Las traducciones adicionales se consultan en esBiblia y dependen de su disponibilidad y condiciones de uso.</p><div class="setting-line"><div><strong>Versión seleccionada para el sorteo</strong><small>${esc(translationById(selectedTranslationId).name)}</small></div><strong>${esc(translationById(selectedTranslationId).acronym)}</strong></div><div class="setting-line"><div><strong>Versiones disponibles</strong><small>Se detectan dinámicamente desde el servicio.</small></div><strong>${translations.length}</strong></div><button class="secondary-btn" data-action="refreshTranslations">↻ Actualizar versiones</button><div class="small-note" style="margin-top:12px">Las versiones remotas no se incluyen dentro de Agapé. Consultá los derechos de cada traducción antes de redistribuirla.</div></section><section class="surface settings-card"><h3>Acerca de Agapé</h3><p>Texto bíblico: Reina-Valera 1909 (RV1909), integrado desde el archivo que proporcionaste.</p><div class="setting-line"><div><strong>Traducción</strong><small>Español · Castellano histórico</small></div><strong>RV1909</strong></div><div class="setting-line"><div><strong>Contenido</strong><small>66 libros · ${bookVerseCount().toLocaleString('es-UY')} versículos procesados</small></div><span class="tag">LOCAL</span></div><a class="text-button" href="data/licencia-rv1909.html" target="_blank" rel="noopener">Consultar ficha de licencia del archivo →</a></section></div>`}

function bindPageEvents(){
  if(activePage==='inicio'){
    $('#translationSelect')?.addEventListener('change',async e=>{selectedTranslationId=e.target.value;await dbPut('meta',{key:'selectedTranslationId',value:selectedTranslationId});toast(`Versión seleccionada: ${translationById(selectedTranslationId).acronym}`)});
  }
  if(activePage==='biblia'){
    $('#readerVersionSelect')?.addEventListener('change',async e=>{activeReaderTranslationId=e.target.value;await dbPut('meta',{key:'readerTranslationId',value:activeReaderTranslationId});renderPage()});
    $('#bookSelect')?.addEventListener('change',e=>{activeBookId=e.target.value;activeChapter=1;renderPage()});
    $('#chapterSelect')?.addEventListener('change',e=>{activeChapter=Number(e.target.value);renderPage()});
    $('#readerVerses')?.addEventListener('click',e=>{const v=e.target.closest('[data-action="verseMenu"]');if(v)openVerseModal(v.dataset.book,Number(v.dataset.chapter),Number(v.dataset.verse))});setupReaderProgress();
  }
  if(activePage==='diario'){renderAudioPlayers();if(pendingAudio&&pendingAudioUrl){$('#pendingAudioBox')?.classList.remove('hidden');const p=$('#pendingAudioPlayer');if(p)p.src=pendingAudioUrl;}}
  if(activePage==='ajustes')$('#backupFile')?.addEventListener('change',e=>importBackup(e.target.files?.[0]));
}
function setupReaderProgress(){const list=$('#readerVerses');if(!list)return;let saveTimer;list.addEventListener('scroll',()=>{});window.onscroll=()=>{if(activePage!=='biblia')return;clearTimeout(saveTimer);saveTimer=setTimeout(()=>{const verses=$$('.reader-verse');let candidate=verses.find(v=>v.getBoundingClientRect().bottom>100)||verses[0];if(candidate)saveReadingPosition(activeBookId,activeChapter,Number(candidate.dataset.verse))},450)};}

async function openVerseModal(bookId,ch,v){
  const local=getVerse(bookId,ch,v);const reader=activeReaderData;const active=reader&&reader.book.id===bookId&&reader.chapter.number===Number(ch)?reader:null;const verseData=active?.chapter.verses.find(x=>x.n===Number(v));const data=verseData?{book:active.book,verse:verseData}:local;if(!data)return;
  const translation=active?.translation||LOCAL_TRANSLATION;currentVerseRef={bookId,book:data.book.name,chapter:ch,verse:v,text:data.verse.text,translationId:translation.id,translation:translation.acronym,translationName:translation.name};
  const key=versionRefKey(translation.id,bookId,ch,v);let favorite=await dbGet('favorites',key);if(!favorite&&translation.local)favorite=await dbGet('favorites',refKey(bookId,ch,v));let highlight=await dbGet('highlights',key);if(!highlight&&translation.local)highlight=await dbGet('highlights',refKey(bookId,ch,v));
  $('#modalRoot').innerHTML=`<div class="modal-backdrop" data-action="closeModal"><div class="modal" role="dialog" aria-modal="true" aria-labelledby="verseModalTitle"><div class="modal-head"><div><div class="eyebrow">${esc(data.book.name.toUpperCase())} ${ch}:${v} · ${esc(translation.acronym)}</div><h3 id="verseModalTitle">Este versículo</h3></div><button class="modal-close" data-action="closeModal" aria-label="Cerrar">×</button></div><p class="item-quote" style="font-size:19px">«${esc(data.verse.text)}»</p><div class="item-ref">${esc(translation.name.toUpperCase())}</div><hr class="divider"><div class="field"><label>RESALTAR CON UN COLOR</label></div><div class="color-options">${COLORS.map(c=>`<button class="color-option ${highlight?.color===c.id?'chosen':''}" title="${c.name}" aria-label="${c.name}" style="background:${c.hex}" data-action="setHighlight" data-color="${c.id}"></button>`).join('')}</div><div class="modal-actions" style="justify-content:flex-start;flex-wrap:wrap"><button class="secondary-btn" data-action="toggleFavorite" data-favorite="${favorite?'yes':'no'}">${favorite?'♥ En favoritos':'♡ Añadir a favoritos'}</button><button class="quiet-btn" data-action="noteFromVerse">✎ Crear anotación</button><button class="quiet-btn" data-action="copyVerse">Copiar</button></div><div class="modal-actions"><button class="quiet-btn" data-action="goToVerse">Abrir en la Biblia</button><button class="primary-btn" data-action="closeModal">Listo</button></div></div></div>`;
}
function closeModal(){const m=$('#modalRoot');if(m)m.innerHTML=''}

// Navegación de retroceso para el contenedor Android. Devuelve true si consumió el evento.
window.AgapeAndroidBack = function(){
  const modal=$('#modalRoot');
  if(modal && modal.innerHTML.trim()){closeModal();return true;}
  const search=$('#globalSearch');
  if(search && !search.classList.contains('hidden')){search.classList.add('hidden');return true;}
  const sidebar=$('#sidebar');
  if(sidebar && sidebar.classList.contains('open')){sidebar.classList.remove('open');return true;}
  if(activePage!=='inicio'){setPage('inicio');return true;}
  return false;
};
async function toggleFavoriteFor(ref){
  const versionId=ref.translationId||'RV1909';const key=versionRefKey(versionId,ref.bookId,ref.chapter,ref.verse);let existing=await dbGet('favorites',key);let legacyKey=null;
  if(!existing&&versionId==='RV1909'){legacyKey=refKey(ref.bookId,ref.chapter,ref.verse);existing=await dbGet('favorites',legacyKey)}
  if(existing){await dbDelete('favorites',existing.id||legacyKey||key);toast('Quitado de favoritos')}
  else{const translation=translationById(versionId);await dbPut('favorites',{id:key,bookId:ref.bookId,book:ref.book||bookById(ref.bookId)?.name||ref.bookId,chapter:Number(ref.chapter),verse:Number(ref.verse),text:ref.text,snapshot:true,translation:ref.translation||translation.acronym,translationId:versionId,translationName:ref.translationName||translation.name,savedAt:Date.now(),generatedAt:ref.generatedAt||null});toast(`Guardado en favoritos · ${ref.translation||translation.acronym}`)}
  return !existing;
}
async function saveHighlight(ref,color){const key=versionRefKey(ref.translationId||'RV1909',ref.bookId,ref.chapter,ref.verse);if(!color){await dbDelete('highlights',key);if((ref.translationId||'RV1909')==='RV1909')await dbDelete('highlights',refKey(ref.bookId,ref.chapter,ref.verse));}else await dbPut('highlights',{id:key,bookId:ref.bookId,chapter:ref.chapter,verse:ref.verse,translationId:ref.translationId||'RV1909',color,updatedAt:Date.now()});toast(color?'Versículo resaltado':'Resaltado eliminado');}

function openNoteModal(existing=null,ref=null){const title=existing?.title||'';const text=existing?.text||'';const refText=existing?.refLabel||(ref?`${refLabel(ref.book||bookById(ref.bookId).name,ref.chapter,ref.verse)}${ref.translation?' · '+ref.translation:''}`:'');$('#modalRoot').innerHTML=`<div class="modal-backdrop" data-action="closeModal"><div class="modal" role="dialog" aria-modal="true"><div class="modal-head"><div><div class="eyebrow">DIARIO PERSONAL</div><h3>${existing?'Editar reflexión':'Nueva reflexión'}</h3></div><button class="modal-close" data-action="closeModal">×</button></div><div class="field"><label>TÍTULO</label><input id="modalNoteTitle" value="${esc(title)}" placeholder="Un pensamiento para recordar"></div><div class="field" style="margin-top:12px"><label>REFLEXIÓN</label><textarea id="modalNoteText" placeholder="Escribí con tranquilidad…">${esc(text)}</textarea></div><div class="field" style="margin-top:12px"><label>REFERENCIA BÍBLICA (OPCIONAL)</label><input id="modalNoteRef" value="${esc(refText)}" placeholder="Ej. Juan 3:16"></div><div class="modal-actions"><button class="quiet-btn" data-action="closeModal">Cancelar</button><button class="primary-btn" data-action="modalSaveNote" data-id="${existing?.id||''}">Guardar</button></div></div></div>`}
async function saveNoteData(title,text,refLabelVal,id=null){if(!text.trim()){toast('Escribí algo antes de guardar');return}const now=Date.now();const prev=id?await dbGet('notes',id):null;await dbPut('notes',{id:id||uid(),title:title.trim(),text:text.trim(),refLabel:refLabelVal.trim(),createdAt:prev?.createdAt||now,updatedAt:now});toast('Reflexión guardada');}
function parseRef(input){const s=String(input||'').trim();if(!s)return null;const m=s.match(/^(.+?)\s+(\d+)(?::(\d+))?$/);if(!m)return null;const b=normalize(m[1]);let found=bible.books.find(x=>normalize(x.name)===b||normalize(x.name.replace(/^san /,''))===b||normalize(x.name).replace(/^san /,'')===b);if(!found){const aliases={'1corintios':'1CO','2corintios':'2CO','juan':'JHN','mateo':'MAT','lucas':'LUK','marcos':'MRK','salmos':'PSA'};const code=aliases[b.replace(/ /g,'')];if(code)found=bookById(code)}if(!found)return null;const ch=Number(m[2]),v=Number(m[3]||1);const d=getVerse(found.id,ch,v);return d?{bookId:found.id,chapter:ch,verse:v,book:found.name,text:d.verse.text}:null}
async function navigateToRef(bookId,ch,v,versionId='RV1909'){if(!translations.some(x=>x.id===versionId)){toast(`No se puede volver a cargar ${versionId} sin conexión. El texto guardado sigue disponible en tus favoritos o historial.`);return}activeBookId=bookId;activeChapter=Number(ch);activeReaderTranslationId=versionId;await dbPut('meta',{key:'readerTranslationId',value:versionId});await saveReadingPosition(bookId,ch,v||1);navigationRequested=true;setPage('biblia');setTimeout(()=>{$(`#v-${v||1}`)?.scrollIntoView({behavior:'smooth',block:'center'})},700)}

function startRecording(){if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder){toast('Este navegador no permite grabar audio. Probá con Chrome o Edge.');return}navigator.mediaDevices.getUserMedia({audio:{channelCount:1,noiseSuppression:true,echoCancellation:true}}).then(stream=>{mediaStream=stream;audioChunks=[];recElapsedBeforePause=0;recStartedAt=Date.now();const candidates=['audio/webm;codecs=opus','audio/ogg;codecs=opus','audio/mp4'];const mime=candidates.find(x=>MediaRecorder.isTypeSupported?.(x));mediaRecorder=new MediaRecorder(stream,mime?{mimeType:mime}:undefined);mediaRecorder.ondataavailable=e=>{if(e.data&&e.data.size)audioChunks.push(e.data)};mediaRecorder.onstop=()=>{const type=mediaRecorder.mimeType||audioChunks[0]?.type||'audio/webm';pendingAudio=new Blob(audioChunks,{type});if(pendingAudioUrl)URL.revokeObjectURL(pendingAudioUrl);pendingAudioUrl=URL.createObjectURL(pendingAudio);mediaStream?.getTracks().forEach(t=>t.stop());mediaStream=null;clearInterval(recTimer);renderPage();};mediaRecorder.start(1000);updateRecorderUI();recTimer=setInterval(updateRecordTimer,500);toast('Grabación iniciada')}).catch(err=>{console.error(err);toast('No se pudo acceder al micrófono. Revisá los permisos.')})}
function updateRecorderUI(){const s=$('#recordStatus');if(s)s.textContent='Grabando en este momento…';$('#recordLive')?.classList.add('live');$('#startRecord')?.classList.add('hidden');$('#pauseRecord')?.classList.remove('hidden');$('#stopRecord')?.classList.remove('hidden')}
function updateRecordTimer(){if(!mediaRecorder)return;const elapsed=recElapsedBeforePause+(mediaRecorder.state==='recording'?(Date.now()-recStartedAt)/1000:0);const t=$('#recordTimer');if(t)t.textContent=formatDuration(elapsed)}
function pauseRecording(){if(mediaRecorder?.state==='recording'){recElapsedBeforePause+=(Date.now()-recStartedAt)/1000;mediaRecorder.pause();$('#pauseRecord')?.classList.add('hidden');$('#resumeRecord')?.classList.remove('hidden');$('#recordStatus').textContent='Grabación pausada';$('#recordLive')?.classList.remove('live');updateRecordTimer()}}
function resumeRecording(){if(mediaRecorder?.state==='paused'){recStartedAt=Date.now();mediaRecorder.resume();$('#resumeRecord')?.classList.add('hidden');$('#pauseRecord')?.classList.remove('hidden');$('#recordStatus').textContent='Grabando en este momento…';$('#recordLive')?.classList.add('live')}}
function stopRecording(){if(mediaRecorder&&mediaRecorder.state!=='inactive'){if(mediaRecorder.state==='recording')recElapsedBeforePause+=(Date.now()-recStartedAt)/1000;mediaRecorder.stop()}}
function discardPendingAudio(){pendingAudio=null;if(pendingAudioUrl)URL.revokeObjectURL(pendingAudioUrl);pendingAudioUrl=null;renderPage()}
function blobToBase64(blob){return new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(String(r.result).split(',')[1]);r.onerror=reject;r.readAsDataURL(blob)})}
function base64ToBlob(str,type){const bin=atob(str),arr=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)arr[i]=bin.charCodeAt(i);return new Blob([arr],{type})}
async function savePendingAudio(){if(!pendingAudio)return;const title=$('#audioTitle')?.value||'';const refRaw=$('#audioRef')?.value||'';const parsed=refRaw.trim()?parseRef(refRaw):null;if(refRaw.trim()&&!parsed){toast('No pude reconocer esa referencia bíblica');return}const duration=recElapsedBeforePause;const id=uid();await dbPut('audios',{id,title:title.trim(),blob:pendingAudio,mimeType:pendingAudio.type,size:pendingAudio.size,duration,createdAt:Date.now(),ref:parsed?refKey(parsed.bookId,parsed.chapter,parsed.verse):null,refLabel:parsed?refLabel(parsed.book,parsed.chapter,parsed.verse):''});pendingAudio=null;if(pendingAudioUrl)URL.revokeObjectURL(pendingAudioUrl);pendingAudioUrl=null;recElapsedBeforePause=0;renderPage();toast('Audio guardado')}
async function renderAudioPlayers(){for(const el of $$('.audio-player-slot')){const id=el.dataset.audioId;const data=await dbGet('audios',id);if(!data?.blob)continue;let url=objectUrls.get(id);if(!url){url=URL.createObjectURL(data.blob);objectUrls.set(id,url)}el.innerHTML=`<audio controls preload="none" src="${url}" style="width:100%;height:34px;margin-top:6px"></audio>`}}

async function exportBackup(){try{const data={app:'Agapé',version:1,exportedAt:Date.now(),favorites:await dbAll('favorites'),history:await dbAll('history'),highlights:await dbAll('highlights'),notes:await dbAll('notes'),positions:await dbAll('positions'),meta:await dbAll('meta'),quizSessions:await dbAll('quizSessions'),audios:[]};for(const a of await dbAll('audios')){data.audios.push({...a,blobBase64:await blobToBase64(a.blob),blob:undefined})}const json=JSON.stringify(data);if(window.AgapeAndroid?.saveBackup){window.AgapeAndroid.saveBackup(json);toast('Preparando la copia de seguridad…');return}const blob=new Blob([json],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=`agape-respaldo-${dayKey()}.json`;a.click();URL.revokeObjectURL(a.href);toast('Copia de seguridad exportada')}catch(e){console.error(e);toast('No se pudo exportar la copia') }}
async function importBackup(file){if(!file)return;try{const data=JSON.parse(await file.text());if(data.app!=='Agapé'||!data.version)throw new Error('Archivo no reconocido');if(!confirm('La importación agregará los datos de esta copia a los que ya tenés. ¿Continuar?'))return;for(const n of ['favorites','history','highlights','notes','positions','meta','quizSessions'])for(const item of data[n]||[])await dbPut(n,item);for(const a of data.audios||[]){const {blobBase64,...meta}=a;await dbPut('audios',{...meta,blob:base64ToBlob(blobBase64,a.mimeType||'audio/webm')})}await renderPage();toast('Copia restaurada correctamente')}catch(e){console.error(e);toast('No se pudo importar: archivo inválido o dañado')}finally{$('#backupFile').value=''}}

function bindGlobalEvents(){document.addEventListener('click',async e=>{const nav=e.target.closest('[data-page]');if(nav){setPage(nav.dataset.page);return}const b=e.target.closest('[data-action]');if(!b)return;const a=b.dataset.action;
  if(a==='random'){await runRandom()}
  else if(a==='saveRandom'){const item=(await dbGet('meta','lastRandom'))?.value;if(item){await toggleFavoriteFor(item);b.textContent='♥ Guardado';b.disabled=true}else toast('Primero descubrí un versículo')}
  else if(a==='openRandom'){const key=$('#randomCard')?.dataset.lastRef;const version=$('#randomCard')?.dataset.lastVersion||'RV1909';if(key){const [id,ch,v]=key.split('|');navigateToRef(id,ch,v,version)}else toast('Primero descubrí un versículo')}
  else if(a==='resumeRead'){const p=await getLastRead();navigateToRef(p.bookId,p.chapter,p.verse)}
  else if(a==='goBible'){setPage('biblia')}
  else if(a==='useLocalBible'){activeReaderTranslationId='RV1909';dbPut('meta',{key:'readerTranslationId',value:'RV1909'}).then(()=>renderPage())}
  else if(a==='refreshTranslations'){const ok=await discoverTranslations();if(!translations.some(x=>x.id===selectedTranslationId))selectedTranslationId='RV1909';if(!translations.some(x=>x.id===activeReaderTranslationId))activeReaderTranslationId='RV1909';await dbPut('meta',{key:'selectedTranslationId',value:selectedTranslationId});await dbPut('meta',{key:'readerTranslationId',value:activeReaderTranslationId});await renderPage();toast(ok?`${translations.length} versiones disponibles`:'No se pudo consultar esBiblia')}
  else if(a==='goFav'){setPage('favoritos')}
  else if(a==='goQuiz'){setPage('desafio')}
  else if(a==='goHome'){setPage('inicio')}
  else if(a==='newNote'){openNoteModal()}
  else if(a==='saveNote'){const title=$('#newNoteTitle')?.value||'',text=$('#newNoteText')?.value||'',raw=$('#newNoteRef')?.value||'';const parsed=raw.trim()?parseRef(raw):null;if(raw.trim()&&!parsed){toast('No pude reconocer esa referencia');return}await saveNoteData(title,text,parsed?refLabel(parsed.book,parsed.chapter,parsed.verse):'');renderPage()}
  else if(a==='verseMenu'){openVerseModal(b.dataset.book,Number(b.dataset.chapter),Number(b.dataset.verse))}
  else if(a==='closeModal'){if(e.target.classList.contains('modal-backdrop')&&e.target!==b)return;closeModal()}
  else if(a==='setHighlight'){await saveHighlight(currentVerseRef,b.dataset.color);closeModal();if(activePage==='biblia')renderPage()}
  else if(a==='toggleFavorite'){const saved=await toggleFavoriteFor(currentVerseRef);b.textContent=saved?'♥ En favoritos':'♡ Añadir a favoritos';b.dataset.favorite=saved?'yes':'no'}
  else if(a==='noteFromVerse'){const d=currentVerseRef;closeModal();openNoteModal(null,d)}
  else if(a==='copyVerse'){const text=`${currentVerseRef.text} — ${currentVerseRef.book} ${currentVerseRef.chapter}:${currentVerseRef.verse} (${currentVerseRef.translation||'RV1909'})`;if(window.AgapeAndroid?.copyText){window.AgapeAndroid.copyText(text);toast('Versículo copiado')}else navigator.clipboard?.writeText(text).then(()=>toast('Versículo copiado')).catch(()=>toast('No se pudo copiar'))}
  else if(a==='goToVerse'){const d={...currentVerseRef};closeModal();navigateToRef(d.bookId,d.chapter,d.verse,d.translationId||'RV1909')}
  else if(a==='prevChapter'||a==='readerPrev'){const b0=bookById(activeBookId);if(activeChapter>1){activeChapter--;renderPage()}else toast('Este es el primer capítulo del libro')}
  else if(a==='nextChapter'||a==='readerNext'){const b0=bookById(activeBookId);if(activeChapter<b0.chapters.length){activeChapter++;renderPage()}else{const idx=bible.books.findIndex(x=>x.id===activeBookId);if(idx<bible.books.length-1){activeBookId=bible.books[idx+1].id;activeChapter=1;renderPage()}else toast('Llegaste al final de la Biblia')}}
  else if(a==='openRef'){navigateToRef(b.dataset.book,b.dataset.chapter,b.dataset.verse,b.dataset.version||'RV1909')}
  else if(a==='removeFavorite'){if(confirm('¿Quitar este versículo de favoritos?')){await dbDelete('favorites',b.dataset.id);renderPage();toast('Favorito eliminado')}}
  else if(a==='favoriteHistory'){const x=await dbGet('history',b.dataset.id);if(x){await toggleFavoriteFor(x);renderPage()}}
  else if(a==='editFavoriteNote'){const x=await dbGet('favorites',b.dataset.id);if(x){currentVerseRef={bookId:x.bookId,book:x.book,chapter:x.chapter,verse:x.verse,text:x.text,translationId:x.translationId||'RV1909',translation:x.translation||'RV1909',translationName:x.translationName||'Reina-Valera 1909'};openNoteModal(null,currentVerseRef)}}
  else if(a==='modalSaveNote'){const title=$('#modalNoteTitle').value,text=$('#modalNoteText').value,ref=$('#modalNoteRef').value;const parsed=ref.trim()?parseRef(ref):null;if(ref.trim()&&!parsed){toast('No pude reconocer esa referencia');return}await saveNoteData(title,text,parsed?refLabel(parsed.book,parsed.chapter,parsed.verse):ref,b.dataset.id||null);closeModal();renderPage()}
  else if(a==='editNote'){const n=await dbGet('notes',b.dataset.id);if(n)openNoteModal(n)}
  else if(a==='deleteNote'){if(confirm('¿Eliminar esta reflexión?')){await dbDelete('notes',b.dataset.id);renderPage();toast('Reflexión eliminada')}}
  else if(a==='startRecord'){startRecording()}
  else if(a==='pauseRecord'){pauseRecording()}
  else if(a==='resumeRecord'){resumeRecording()}
  else if(a==='stopRecord'){stopRecording()}
  else if(a==='discardAudio'){discardPendingAudio()}
  else if(a==='saveAudio'){await savePendingAudio()}
  else if(a==='deleteAudio'){if(confirm('¿Eliminar esta grabación?')){const x=objectUrls.get(b.dataset.id);if(x)URL.revokeObjectURL(x);objectUrls.delete(b.dataset.id);await dbDelete('audios',b.dataset.id);renderPage();toast('Grabación eliminada')}}
  else if(a==='submitGuess'){await submitQuizGuess()}
  else if(a==='showQuizHint'){await showQuizHint()}
  else if(a==='openQuizRef'){const p=parseRef(b.dataset.ref);if(p)navigateToRef(p.bookId,p.chapter,p.verse,'RV1909');else toast('No pude abrir esa referencia automáticamente')}
  else if(a==='toggleTheme'){const current=await dbGet('meta','theme');const value=current?.value==='dark'?'light':'dark';await dbPut('meta',{key:'theme',value});document.body.classList.toggle('dark-mode',value==='dark');renderPage()}
  else if(a==='exportBackup'){await exportBackup()}
 });
 $('#searchToggle').addEventListener('click',()=>{$('#globalSearch').classList.toggle('hidden');$('#searchInput').focus()});$('#closeSearch').addEventListener('click',()=>$('#globalSearch').classList.add('hidden'));$('#searchInput').addEventListener('input',()=>{clearTimeout(searchTimer);searchTimer=setTimeout(()=>performSearch($('#searchInput').value),220)});$('#mobileMenu').addEventListener('click',()=>$('#sidebar').classList.toggle('open'));
}
async function performSearch(q){const out=$('#searchResults');if(!q.trim()){out.innerHTML='';return}const ref=parseRef(q);if(ref){out.innerHTML=`<button class="search-result" data-action="openRef" data-book="${ref.bookId}" data-chapter="${ref.chapter}" data-verse="${ref.verse}"><p>${esc(ref.text)}</p><small>${esc(ref.book)} ${ref.chapter}:${ref.verse}</small></button>`;return}const n=normalize(q);const results=[];for(const b of bible.books){for(const c of b.chapters){for(const v of c.verses){if(normalize(v.text).includes(n)){results.push({bookId:b.id,book:b.name,chapter:c.number,verse:v.n,text:v.text});if(results.length>=35)break}}if(results.length>=35)break}if(results.length>=35)break}out.innerHTML=results.length?results.map(x=>`<button class="search-result" data-action="openRef" data-book="${x.bookId}" data-chapter="${x.chapter}" data-verse="${x.verse}"><p>${esc(x.text.slice(0,230))}${x.text.length>230?'…':''}</p><small>${esc(x.book)} ${x.chapter}:${x.verse}</small></button>`).join(''):`<div class="small-note" style="padding:10px">No encontré coincidencias para «${esc(q)}».</div>`}

async function submitQuizGuess(){const input=$('#quizGuess');const raw=input?.value.trim();if(!raw){toast('Escribí una respuesta');return}const catalog=quizCatalog();const session=await dbGet('quizSessions',dayKey());if(session.done){toast('El desafío de hoy ya terminó');return}const match=catalog.find(x=>normalize(x.name)===normalize(raw));if(!match){toast('Elegí un nombre, libro o lugar del catálogo');return}if(session.guesses.some(g=>normalize(g.name)===normalize(match.name))){toast('Ya probaste esa respuesta');return}const answer=catalog.find(x=>x.id===session.answerId);const correct=match.id===answer.id;session.guesses.push({id:match.id,name:match.name,correct});if(correct){session.won=true;session.done=true}else if(session.guesses.length>=6){session.done=true}await dbPut('quizSessions',session);renderPage();if(correct)toast('¡Muy bien! Desafío resuelto');else if(session.done)toast('Mañana habrá un nuevo desafío')}
async function showQuizHint(){const s=await dbGet('quizSessions',dayKey());if(!s||s.done)return;s.usedHint=Math.min(2,(s.usedHint||0)+1);await dbPut('quizSessions',s);const catalog=quizCatalog(),a=catalog.find(x=>x.id===s.answerId);renderPage();toast(s.usedHint===1?`Categoría: ${a.category}`:`Testamento: ${a.testament||'Lugar bíblico'}`)}

async function init(){try{await openDB();const response=await fetch('data/bible.json');if(!response.ok)throw new Error('No se pudo cargar la Biblia');bible=await response.json();buildFlat();await discoverTranslations();const savedSelected=await dbGet('meta','selectedTranslationId');const savedReader=await dbGet('meta','readerTranslationId');selectedTranslationId=translations.some(x=>x.id===savedSelected?.value)?savedSelected.value:'RV1909';activeReaderTranslationId=translations.some(x=>x.id===savedReader?.value)?savedReader.value:'RV1909';$('#todayDate').textContent=new Intl.DateTimeFormat('es-UY',{weekday:'short',day:'numeric',month:'short'}).format(new Date());const savedTheme=await dbGet('meta','theme');if(savedTheme?.value==='dark')document.body.classList.add('dark-mode');await cleanHistory();bindGlobalEvents();await renderPage();if(!window.AgapeAndroid && 'serviceWorker'in navigator && location.protocol!=='file:'){navigator.serviceWorker.register('./sw.js').catch(console.warn)}}catch(e){console.error(e);$('#appContent').innerHTML=`<div class="surface empty-state"><div class="empty-icon">!</div><h3>No se pudo iniciar Agapé.</h3><p>Revisá que el proyecto se esté ejecutando desde un servidor local (por ejemplo, http://localhost) y que el archivo data/bible.json esté presente.</p><code>${esc(e.message)}</code></div>`}}
document.addEventListener('DOMContentLoaded',init);
