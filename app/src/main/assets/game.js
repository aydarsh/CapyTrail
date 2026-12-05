const root = document.querySelector('#game');
const storageKey = 'capy-trail-expedition-v2';
let saved;
try { saved = JSON.parse((window.CapyProgress && window.CapyProgress.load()) || localStorage.getItem(storageKey)) || {}; } catch { saved = {}; }
const done = new Set((Array.isArray(saved.done) ? saved.done : []).filter(i => Number.isInteger(i) && quests[i]));
let id = Number.isInteger(saved.id) && quests[saved.id] ? saved.id : 0;
function readStep(i, entry) {
 const phase = Number.isInteger(entry.phase) && entry.phase >= 0 && entry.phase <= 3 ? entry.phase : 0;
 const limit = i < 9 ? pieceCount(i) : 0;
 const built = phase > 0 ? limit : Math.max(0, Math.min(limit, Number.isInteger(entry.built) ? entry.built : 0));
 return {phase, built};
}
const drafts = {};
quests.forEach((_, i) => {
 const entry = saved.drafts && saved.drafts[i];
 if (entry && typeof entry === 'object') {
  const step = readStep(i, entry);
  if (step.phase < 3 && (step.phase || step.built)) drafts[i] = step;
 }
});
// The current task and older saves both use the top-level phase and piece count.
let {phase, built} = readStep(id, saved);
let screen = saved.screen === 'play' ? 'play' : 'map';
function persist() {
 if (phase < 3 && (phase || built)) drafts[id] = {phase, built};
 else delete drafts[id];
 const snapshot = JSON.stringify({done:[...done],id,phase,screen,built,drafts});
 if (window.CapyProgress && window.CapyProgress.save(snapshot)) return;
 localStorage.setItem(storageKey,snapshot);
}
const resetDialog = document.querySelector('#reset-dialog');
function askReset() {
 document.querySelector('#reset-message').textContent =
  'Собрано листьев: '+done.size+' из '+quests.length+'. Все листья и шаги в задачах будут стёрты. Отменить сброс потом не получится.';
 resetDialog.showModal();
}
function confirmReset() {
 if (!resetDialog.open) return;
 resetDialog.close();
 done.clear();
 for (const key of Object.keys(drafts)) delete drafts[key];
 id = 0;
 phase = 0;
 built = 0;
 map();
}
function nextId() { return quests.findIndex((_,i) => !done.has(i)); }
function start(i) {
 ({phase, built} = drafts[i] || {phase:0, built:0});
 id = i; screen = 'play'; draw();
}
function map() { screen = 'map'; draw(); }
window.returnToMap = () => { if(resetDialog.open){resetDialog.close();return true;} if (screen === 'map') return false; map(); return true; };
function draw() {
 persist(); window.scrollTo(0,0);
 const q = quests[id];
 root.innerHTML = '<header>' + (screen === 'map' ? '<span>☀ Тропа Капи</span>' : '<button class="back" onclick="map()">‹ На карту</button>') + '<span class="count">Листья · '+done.size+' / '+quests.length+'</span></header>';
 if (screen === 'map') {
  const draftId = drafts[id] ? id : quests.findIndex((_, i) => drafts[i]);
  const next = draftId >= 0 ? draftId : nextId();
  const herbariumComplete = done.size === quests.length;
  root.innerHTML += '<h1>'+ (herbariumComplete ? 'Тропа пройдена!' : 'В гости к Капи')+'</h1><p>'+ (herbariumComplete ? 'Все листья экспедиции в твоём гербарии. Выбирай любимую историю для новой прогулки.' : 'Веди дневник экспедиции с Капи. Рассчитай переправу, разметь заповедник и распредели припасы.')+'</p><img class="river" src="river.svg" alt="Капибара в оранжевом платке у реки">';
  if(next >= 0) root.innerHTML += '<button class="primary" onclick="start('+next+')">'+(done.size || draftId >= 0 ? 'Продолжить прогулку' : 'Начать прогулку')+' →</button>';
  regions.forEach((name,group)=>{
   root.innerHTML += '<h2 style="margin-top:24px">'+name+'</h2>';
   quests.forEach((entry,i)=>{ if(entry.region===group) root.innerHTML += '<button class="route" onclick="start('+i+')"><b>'+(done.has(i)?'✓':i+1)+'</b><span>'+entry.title+'</span><small>→</small></button>'; });
  });
  root.innerHTML += '<button class="reset-entry" onclick="askReset()">Начать заново</button>';
  return;
 }
 if(phase===3) {
  root.innerHTML += '<img class="river" src="river.svg" alt="Капи у реки"><div class="tag">Гербарий Капи · лист '+(id+1)+'</div><h1>'+ (done.size===quests.length?'Весь гербарий собран!':'Лист в гербарии!')+'</h1><div class="card"><h2>'+q.title+'</h2><p class="equation">'+q.solution.split('; ').join('<br>')+'</p><p>'+q.reason+'</p></div><button class="primary" onclick="'+(nextId()<0?'map()':'start('+nextId()+')')+'">'+(nextId()<0?'К карте приключения':'К следующей истории →')+'</button>'; return;
 }
 if(q.region<2 && phase===0 && built<pieceCount(id)){
  root.innerHTML += '<div class="tag" style="margin-top:18px">'+regions[q.region]+'</div><h1>'+q.title+'</h1><p class="card">'+q.story+'</p>'+workshopMarkup(id,built);
  return;
 }
 const diagram = q.region < 2
  ? '<figure class="scheme"><img src="schemes/'+(id+1)+'.svg" alt="'+q.diagramAlt+'"></figure>'
  : '';
 root.innerHTML += '<div class="tag" style="margin-top:18px">'+regions[q.region]+' · История '+(id+1)+'</div><h1>'+q.title+'</h1><p class="card">'+q.story+'</p>'+diagram+'<div class="progress">'+[0,1,2].map(n=>'<i class="'+(n<=phase?'on':'')+'"></i>').join('')+'</div><div class="tag">Шаг '+(phase+1)+' из 3</div><h2>'+[q.question,'Как это посчитать?','Запиши ответ числом'][phase]+'</h2>';
 if (phase < 2) {
  const choices = phase===0?q.goals:q.plans;
  const offset = (id+phase+1)%choices.length;
  root.innerHTML += '<div class="options">'+choices.map((_,n)=>{const j=(n+offset)%choices.length;return '<button onclick="choose('+j+')">'+choices[j]+'</button>';}).join('')+'</div>';
 } else {
  root.innerHTML += '<p class="equation">'+q.plans[0]+' = ?</p><form><label for="answer">Твой ответ ('+q.unit+')</label><input id="answer" required inputmode="numeric" pattern="[0-9]+" autocomplete="off"><button class="primary">Проверить</button></form>';
 }
 root.innerHTML += '<button class="hint" onclick="showHint()">☀ Подсказка Капи</button><div class="note" role="status"></div>';
 if(phase===2) root.querySelector('form').onsubmit=e=>{e.preventDefault(); if(Number(root.querySelector('input').value)===q.answer) advance(); else note('Попробуй ещё раз. '+q.hints[2]);};
}
function note(msg){root.querySelector('.note').textContent=msg;}
function showHint(){ note(quests[id].hints[phase]); }
function choose(j){ if(j===0) advance(); else note(quests[id].hints[phase]); }
function advance(){ phase++; if(phase===3) done.add(id); draw(); }
draw();
