// Utilidades
const to3le = (n)=>{ const b0=n&0xff; const b1=(n>>8)&0xff; const b2=(n>>16)&0xff; return [b0,b1,b2]; };
const hex = (arr)=> arr.map(v=> v.toString(16).padStart(2,'0')).join(' ');
const fe = (s)=> document.querySelector(s);

// Funções geradoras de pacotes (precisam ser implementadas!)
function serverHandshake(){ return {name:"Handshake Inicial", dir:"srv", head:[0,0,0,0], payload:[1,2,3], tag:""}; }
function clientLogin(){ return {name:"Login Request", dir:"cli", head:[1,0,0,1], payload:[4,5,6], tag:""}; }
function okPacket(){ return {name:"OK Packet", dir:"srv", head:[2,0,0,2], payload:[7,8,9], tag:"ok"}; }
function errPacket(){ return {name:"ERR Packet", dir:"srv", head:[3,0,0,2], payload:[10,11,12], tag:"err"}; }
function comQuery(sql){ return {name:"COM_QUERY", dir:"cli", head:[4,0,0,3], payload:[...sql].map(c=>c.charCodeAt(0)), tag:""}; }
function resultSet(){ return {name:"Result Set", dir:"srv", head:[5,0,0,4], payload:[20,21,22], tag:"ok"}; }

function buildFlow(scenario, sql){
  let flow=[ serverHandshake(), clientLogin() ];
  if(scenario==="badpass"){ flow.push(errPacket()); return flow; }
  if(scenario==="syntax"){ flow.push(okPacket()); flow.push(comQuery(sql)); flow.push(errPacket()); return flow; }
  flow.push(okPacket()); flow.push(comQuery(sql)); flow.push(resultSet()); return flow;
}

// Renderização dinâmica
const lane = fe('#lane');
const hexview = fe('#hexview');
let state = {flow:[], idx:0};

function render(){
  lane.innerHTML='';
  state.flow.forEach((p, i)=>{
    const el = document.createElement('div');
    el.className = `packet ${i<=state.idx? 'show':''}`;
    el.style.top = (20 + i*70) + "px";
    el.dataset.index = i;
    el.innerHTML = `
      <div class="meta">
        <div>${p.dir==='srv'? 'Servidor → Cliente':'Cliente → Servidor'} • <b>${p.name}</b></div>
        <div>${p.tag==='ok'? '<span class="tag"><i class="ok"></i>OK</span>': p.tag==='err'? '<span class="tag"><i class="err"></i>ERR</span>':''}</div>
      </div>
      <div class="fields">
        <div class="field" style="grid-column: span 3"><span>payload len (3)</span><b>${hex(p.head.slice(0,3))}</b></div>
        <div class="field" style="grid-column: span 1"><span>seq (1)</span><b>${hex([p.head[3]])}</b></div>
        <div class="field" style="grid-column: span 8"><span>payload (preview)</span><b>${hex(p.payload.slice(0,10))}${p.payload.length>10?' …':''}</b></div>
      </div>`;
    el.onclick = ()=> showHex(i);
    lane.appendChild(el);
  });
}

function showHex(i){
  const p = state.flow[i];
  const text = `# ${p.name} (${p.dir==='srv'? 'Servidor→Cliente':'Cliente→Servidor'})\nheader: ${hex(p.head)}\npayload (${p.payload.length} bytes):\n${hex(p.payload)}`;
  hexview.textContent = text;
}

function setScenario(){
  const scn = fe('#scenario').value;
  const sql = fe('#query').value;
  state.flow = buildFlow(scn, sql);
  state.idx = -1;
  render();
  hexview.textContent = 'Clique em um pacote (ou use Próximo) para ver os bytes aqui.';
}

function stepNext(){ if(state.idx < state.flow.length-1){ state.idx++; render(); showHex(state.idx);} }
function stepPrev(){ if(state.idx >= 0){ state.idx--; render(); if(state.idx>=0) showHex(state.idx); else hexview.textContent='Selecione um passo...'; } }
function stepReset(){ state.idx=-1; render(); hexview.textContent='Selecione um passo...'; }

// Controles
fe('#play').onclick = ()=>{
  setScenario(); let i=0; const timer = setInterval(()=>{
    if(i>=state.flow.length){ clearInterval(timer); return;}
    state.idx=i; render(); showHex(i); i++;
  }, 700);
};
fe('#next').onclick = ()=>{ if(state.flow.length===0) setScenario(); else stepNext(); };
fe('#prev').onclick = ()=> stepPrev();
fe('#reset').onclick = ()=> stepReset();
fe('#scenario').onchange = setScenario;
setScenario();
