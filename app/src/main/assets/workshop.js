// Coordinates are in the drawing's 360-unit viewBox.
const motionBoards = [
  {names:['Капи','Тиша'], speeds:['35 м/мин','25 м/мин'], right:[true,false], gap:'Между причалами 420 м'},
  {names:['Капи','Тиша'], speeds:['28 м/мин','32 м/мин'], right:[false,true], gap:'До старта между ними 90 м'},
  {names:['Капи','Тиша'], speeds:['60 м/мин','45 м/мин'], right:[true,true], gap:'Тиша уже шёл 4 минуты'},
  {names:['Тиша','Капи'], speeds:['39 м/мин','48 м/мин'], right:[true,true], gap:'Капи впереди на 75 м'},
  {names:['Плот 1','Плот 2'], speeds:['85 м/мин','? м/мин'], arrowLengths:[51,69], right:[true,false], gap:'Между пристанями 2 км 400 м'}
];
const areaBoards = [
  {height:214, shapes:[[64,42,232,152,'#c6dcaf'],[120,88,120,64,'#b8dfe3']], marks:[[180,128,'пруд']],
   slots:[[180,23,'36 м','длина поляны'],[32,113,'25 м','ширина поляны'],[180,71,'18 м','длина пруда'],[266,119,'10 м','ширина пруда']], order:[2,1,3,0]},
  {height:208, shapes:[[18,62,104,97,'#f3d9a1'],[122,62,73,97,'#c6dcaf'],[195,62,73,97,'#c6dcaf'],[268,62,73,97,'#c6dcaf']],marks:[[70,94,'камыш'],[231,185,'три равные делянки']], lines:['M18 45v-8h323v8'],
   slots:[[180,21,'2 га','весь участок'],[70,126,'65 а','камыш']],order:[1,0]},
  {height:245,shapes:[[62,53,228,123,'#f8f6e8'],[62,53,76,123,'#c6dcaf']],lines:['M214 53v123'],marks:[[318,117,'? м'],[180,230,'вся ограда']],
   slots:[[180,30,'30 м','длина питомника'],[180,201,'96 м','периметр'],[100,116,'⅓','доля под рассаду']],order:[1,0,2]},
  {height:231,shapes:[[71,28,218,162,'#f3d9a1'],[94,50,172,118,'#e1e9d7']],lines:['M266 109h23m-23 -4v8m23 -8v8m0 -4h9'],marks:[[166,142,'домик'],[180,215,'Одна плитка · 1 дм²']],
   slots:[[175,68,'8 м','длина домика'],[235,107,'6 м','ширина домика'],[323,109,'1 м','ширина дорожки']],order:[2,0,1]}
];
const starts = [96,264];
function label(x,y,value,color='#234a40'){
 return '<text x="'+x+'" y="'+y+'" text-anchor="middle" font-family="Roboto, Arial, sans-serif" font-size="16" fill="'+color+'">'+value+'</text>';
}
function line(d,color='#597564',width=2){
 return '<path d="'+d+'" stroke="'+color+'" stroke-width="'+width+'" fill="none" stroke-linejoin="round"/>';
}
function pin(x,y,height,key,text,description){
 return '<button class="pin" aria-label="'+description+'" style="left:'+x/3.6+'%;top:'+y*100/height+'%" onclick="placePiece('+key+')">'+text+'</button>';
}
function pieceCount(i){return i<5 ? 4 : areaBoards[i-5].order.length;}
function expectedPiece(i,step){
 if(i<5){const who=Math.floor(step/2);return step%2 ? Number(motionBoards[i].right[who]) : who;}
 return areaBoards[i-5].order[step];
}
function motionView(i,step){
 const board=motionBoards[i], who=Math.floor(step/2), direction=step%2===1;
 let art=line('M16 88H344','#abbca8')+label(180,153,board.gap), controls='';
 for(let k=0;k<2;k++){
  const x=starts[k],color=k===0?'#176759':'#934426',sign=board.right[k]?1:-1;
  art+=label(x,27,board.names[k],color)+label(x,48,board.speeds[k],color);
  art+='<circle cx="'+x+'" cy="88" r="5" fill="'+color+'"/>';
  if(step>=2*k+2){
   const length = board.arrowLengths ? board.arrowLengths[k] : 61;
   const tip=x+sign*length;
   art+=line('M'+x+' 88H'+tip+'m'+(-sign*10)+' -7l'+(sign*10)+' 7l'+(-sign*10)+' 7',color,4);
  }
  if(!direction) controls+=pin(x,113,170,k,'●','Старт · '+board.names[k]);
 }
 if(direction){
  const x=starts[who];
  controls+=pin(x-56,88,170,0,'←','Стрелка влево')+pin(x+56,88,170,1,'→','Стрелка вправо');
 }
 const name=board.names[who];
 return {height:170,art,controls,prompt:direction?'Куда направить стрелку?':'Поставь стрелку у точки старта',instruction:'Сейчас движется '+name+'.',hint:direction?['Они плывут друг к другу.','Они расходятся от промежутка между ними.','Оба идут от почты в сторону Тиши.','Оба идут в сторону Капи, которая уже впереди.','Плоты идут друг другу навстречу.'][i]:'Найди на схеме имя «'+name+'» и нажми точку под ним.'};
}
function areaView(i,step){
 const board=areaBoards[i-5], wanted=expectedPiece(i,step);
 let art=board.shapes.map(([x,y,w,h,fill])=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+fill+'" stroke="#345546" stroke-width="2"/>').join('');
 art+=(board.lines||[]).map(d=>line(d)).join('')+board.marks.map(m=>label(...m)).join('');
 let controls='';
 board.slots.forEach(([x,y,text,desc],k)=>{
  if(board.order.indexOf(k)<step)art+=label(x,y+5,text);
  else controls+=pin(x,y,board.height,k,'＋','Поставить подпись · '+desc);
 });
 return {height:board.height,art,controls,prompt:'Куда поставить «'+board.slots[wanted][2]+'»?',instruction:'Коснись нужного места на чертеже.',hint:'Найди место для величины «'+board.slots[wanted][3]+'».'};
}
function workshopMarkup(i,step){
 const b=i<5?motionView(i,step):areaView(i,step);
 return '<section class="workshop"><p class="tag">Сборка схемы · '+(step+1)+' из '+pieceCount(i)+'</p><h2>'+b.prompt+'</h2><p>'+b.instruction+'</p><div class="drawing"><svg viewBox="0 0 360 '+b.height+'" role="img" aria-label="Поле для сборки схемы"><rect width="360" height="'+b.height+'" rx="14" fill="#eef2de"/>'+b.art+'</svg>'+b.controls+'</div><div class="note" role="status"></div><button class="hint" onclick="pieceHint()">☀ Подсказка Капи</button></section>';
}
function pieceHint(){
 const b=id<5?motionView(id,built):areaView(id,built);note(b.hint);
}
function placePiece(value){
 if(phase!==0 || id>=9 || built>=pieceCount(id))return;
 if(value!==expectedPiece(id,built)){pieceHint();return;}
 built++;draw();
 const panel=root.querySelector('.workshop') || root.querySelector('.scheme');
 if(panel)panel.scrollIntoView({block:'center'});
}
