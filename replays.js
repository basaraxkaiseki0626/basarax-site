(() => {
 const characters=window.BASARAX_CATALOG.characters;
 const records=window.BASARAX_REPLAYS;
 const search=document.querySelector('#replay-search');
 const list=document.querySelector('#replay-list');
 function node(tag,className,text){const e=document.createElement(tag);if(className)e.className=className;if(text!==undefined)e.textContent=text;return e;}
 function timestamp(seconds){
  const n=Math.max(0,Math.floor(Number(seconds)||0));
  return Math.floor(n/3600)?Math.floor(n/3600)+':'+String(Math.floor(n/60)%60).padStart(2,'0')+':'+String(n%60).padStart(2,'0'):Math.floor(n/60)+':'+String(n%60).padStart(2,'0');
 }
 function videoURL(record){
  try{
   const url=new URL(record.videoUrl);
   if(!['https:','http:'].includes(url.protocol))return null;
   const seconds=Math.max(0,Math.floor(Number(record.startSeconds)||0));
   if(seconds){
    if(/(^|\.)youtube\.com$/.test(url.hostname)||url.hostname==='youtu.be')url.searchParams.set('t',seconds+'s');
    else if(/(^|\.)nicovideo\.jp$/.test(url.hostname))url.searchParams.set('from',seconds);
    else url.hash='t='+seconds;
   }
   return url.href;
  }catch{return null;}
 }
 const slots=[['nobunaga',31,34],['hideyoshi',171,34],['masamune',66,89],['yukimura',136,89],['oichi',31,146],['keiji',171,146],['motochika',66,202],['motonari',136,202],['tadakatsu',31,258],['kenshin',171,258],['kojuro',66,315],['hanbei',136,315]];
 const picker=document.querySelector('#replay-picker');
 const board=node('div','selection-board replay-picker-board');
 const sheet=node('img','selection-sheet');sheet.src='assets/character-select.png';sheet.alt='';board.append(sheet);
 const middle=node('span','picker-vs','VS');board.append(middle);
 const picks=[null,null],panels=[],cursors=[];let phase=0;
 const artCache=new Map();
 for(const character of characters){
  for(const side of ['1p','2p']){
   const image=node('img');image.src=character.selectionImages?.[side]||character.selectionImages?.shared||character.portrait;image.alt=character.name;
   const framing=character.replayFraming?.[side];
   if(framing)image.style.transform='translate('+framing.x+'%,'+framing.y+'%) scale('+framing.scale+')';
   artCache.set(character.id+side,image);
  }
 }
 for(let i=0;i<2;i++){
  const panel=node('div','picker-fighter picker-'+(i+1)+'p');
  const side=node('img','picker-side');side.src='assets/select/'+(i+1)+'p-player.png';side.alt=(i+1)+'P';
  const art=node('div','picker-art');const plate=node('img','picker-nameplate');plate.hidden=true;
  const empty=node('span','picker-placeholder',(i+1)+'P 未選択');art.append(empty);
  const change=node('button','picker-change','この側を選び直す');change.type='button';change.hidden=true;
  change.addEventListener('click',()=>{phase=i;updateStep();});
  panel.append(side,art,plate,change);panels.push({panel,art,plate,change});
  const cursor=node('span','selection-cursor');cursor.hidden=true;
  for(const part of ['frame','label']){const image=node('img');image.src='assets/select/'+(i+1)+'p-'+part+'.png';image.alt=part==='label'?(i+1)+'P':'';cursor.append(image);}
  cursors.push(cursor);
 }
 function show(character,side){
  const p=panels[side];p.art.replaceChildren(artCache.get(character.id+(side+1)+'p'));
  p.panel.setAttribute('data-character',character.id);
  p.plate.src=character.nameplate;p.plate.alt=character.name;p.plate.hidden=false;
  const slot=slots.find(x=>x[0]===character.id);const cursor=cursors[side];cursor.hidden=false;
  cursor.style.left=((slot[1]-64)/204*100)+'%';cursor.style.top=((slot[2]-64)/348*100)+'%';
 }
 function updateStep(){
  document.querySelector('#replay-step').textContent=phase===0?'1Pのキャラクターを選んでください。':phase===1?'2Pのキャラクターを選んでください。':'対戦の組み合わせを選択しました。';
  picker.setAttribute('data-step',String(phase));
 }
 for(const [id,x,y] of slots){
  const character=characters.find(c=>c.id===id);const button=node('button','selection-slot');button.type='button';button.setAttribute('aria-label',character.name);
  button.style.left=((x-30)/204*100)+'%';button.style.top=((y-33)/348*100)+'%';
  const preview=()=>{if(phase<2)show(character,phase);};
  button.addEventListener('pointerenter',preview);button.addEventListener('focus',preview);
  button.addEventListener('click',()=>{
   if(phase===2)return;
   const side=phase;picks[side]=id;show(character,side);panels[side].change.hidden=false;
   phase=side===0?1:2;
   if(phase===1&&picks[1])show(characters.find(c=>c.id===picks[1]),1);
   updateStep();render();
  });board.append(button);
 }
 board.append(...cursors);picker.append(panels[0].panel,board,panels[1].panel);
 function matchCard(record){
  const article=node('article','replay-result');
  const names=node('div','replay-result-players');names.append(node('strong',null,record.p1.name||'選手名未登録'),node('span',null,'VS'),node('strong',null,record.p2.name||'選手名未登録'));
  article.append(node('h2',null,[record.event,record.round].filter(Boolean).join(' / ')),names);
  if(record.date)article.append(node('p','source-note',record.date));
  const url=videoURL(record);
  if(url){const watch=node('a','replay-watch','動画を見る ↗ '+timestamp(record.startSeconds));watch.href=url;watch.target='_blank';watch.rel='noopener noreferrer';article.append(watch);}
  else article.append(node('p','source-note','動画リンク準備中'));
  return article;
 }
 function render(){
  list.replaceChildren();const empty=document.querySelector('#replay-empty');empty.hidden=true;
  const count=document.querySelector('#replay-count');
  if(!picks[0]||!picks[1]||phase<2){count.textContent='1P、2Pの順に選ぶと、この組み合わせの対戦動画を表示します。';return;}
  const query=search.value.trim().toLocaleLowerCase();
  const matches=records.filter(r=>r.p1.character===picks[0]&&r.p2.character===picks[1]&&[r.event,r.round,r.p1.name,r.p2.name].join(' ').toLocaleLowerCase().includes(query));
  list.append(...matches.map(matchCard));
  count.textContent=records.length?matches.length+'件のリプレイ':'大会動画はまだ登録されていません。';
  empty.hidden=matches.length>0||records.length===0;
 }
 document.querySelector('#replay-reset').addEventListener('click',()=>{
  picks.fill(null);phase=0;
  panels.forEach((p,i)=>{p.panel.setAttribute('data-character','');p.art.replaceChildren(node('span','picker-placeholder',(i+1)+'P 未選択'));p.plate.hidden=true;p.change.hidden=true;cursors[i].hidden=true;});
  updateStep();render();
 });
 search.addEventListener('input',render);updateStep();render();
})();
