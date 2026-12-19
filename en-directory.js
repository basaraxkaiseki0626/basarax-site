(() => {
 for(const a of window.BASARAX_CATALOG.characters)a.english={"伊達政宗":"Date Masamune","真田幸村":"Sanada Yukimura","前田慶次":"Maeda Keiji","長曾我部元親":"Chosokabe Motochika","毛利元就":"Mouri Motonari","豊臣秀吉":"Toyotomi Hideyoshi","織田信長":"Oda Nobunaga","上杉謙信":"Uesugi Kenshin","お市":"Oichi","本多忠勝":"Honda Tadakatsu","片倉小十郎":"Katakura Kojuro","竹中半兵衛":"Takenaka Hanbei"}[a.name]||a.english; const root=document.querySelector('#character-directory');
 root.className='game-selector';
 const board=document.createElement('div');board.className='selection-board';
 const sheet=document.createElement('img');sheet.src='assets/character-select.png';sheet.alt='';sheet.className='selection-sheet';board.append(sheet);
 const cursor=document.createElement('span');cursor.className='selection-cursor';cursor.setAttribute('aria-hidden','true');
 for(const part of ['frame','label']){
  const image=document.createElement('img');image.src='assets/select/2p-'+part+'.png';image.alt='';cursor.append(image);
 }
 const preview=document.createElement('a');preview.className='selection-preview';
 const portrait=document.createElement('div');portrait.className='selection-art';
 const nameplate=document.createElement('img');nameplate.className='selection-nameplate';
 const label=document.createElement('span');const english=document.createElement('small');
 preview.append(portrait,nameplate,label,english);
 const slots=[['nobunaga',31,34],['hideyoshi',171,34],['masamune',66,89],['yukimura',136,89],['oichi',31,146],['keiji',171,146],['motochika',66,202],['motonari',136,202],['tadakatsu',31,258],['kenshin',171,258],['kojuro',66,315],['hanbei',136,315]];
 let active;
 const artworkCache=new Map();
 const nameCache=[];
 for(const character of window.BASARAX_CATALOG.characters){
  const images=[];
  const composition=character.selectionComposition;
  for(const layer of composition.layers){
   const image=document.createElement('img');image.src=layer.src;image.alt='';
   image.style.left=(layer.x/composition.width*100)+'%';image.style.top=(layer.y/composition.height*100)+'%';
   image.style.width=(layer.width/composition.width*100)+'%';image.style.height='auto';image.style.zIndex=layer.z;
   images.push(image);
  }
  artworkCache.set(character.id,images);
  const name=document.createElement('img');name.src=character.nameplate;nameCache.push(name);
 }
 function select(character,link){
  if(active===link)return;
  if(active)active.removeAttribute('data-highlighted');active=link;link.setAttribute('data-highlighted','true');
  const slot=slots.find(s=>s[0]===character.id);
  cursor.style.left=((slot[1]-64)/204*100)+'%';cursor.style.top=((slot[2]-64)/348*100)+'%';
  preview.href='en-character.html?character='+encodeURIComponent(character.id);
  portrait.replaceChildren(...artworkCache.get(character.id));
  portrait.setAttribute('data-character',character.id);
  const composition=character.selectionComposition;
  if(composition){
   portrait.className='selection-art selection-composition';
  }else{
   portrait.className='selection-art';
   const image=document.createElement('img');image.className='selection-portrait';image.src=character.portrait;image.alt='';portrait.append(image);
  }
  nameplate.src=character.nameplate;nameplate.alt=character.english;
  label.textContent=character.english;english.textContent=character.english;
 }
 for(const [id,x,y] of slots){
  const character=window.BASARAX_CATALOG.characters.find(c=>c.id===id);
  const link=document.createElement('a');link.className='selection-slot';link.href='en-character.html?character='+encodeURIComponent(id);link.setAttribute('aria-label',character.english);
  link.style.left=((x-30)/204*100)+'%';link.style.top=((y-33)/348*100)+'%';
  link.addEventListener('pointerenter',()=>select(character,link));link.addEventListener('focus',()=>select(character,link));board.append(link);
  if(id==='masamune')select(character,link);
 }
 board.append(cursor);root.append(board,preview);
})();
