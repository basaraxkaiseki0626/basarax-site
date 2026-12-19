(() => {
 const catalog=window.BASARAX_CATALOG;
 const root=document.querySelector('#moves');
 const categoryNav=document.querySelector('#categories');
 const characterNav=document.querySelector('#characters');
 const dialog=document.querySelector('#viewer');
 const video=document.querySelector('#video');
 const search=document.querySelector('#search');
 const characters=catalog.characters;
 const motionSettings=document.querySelector('#motion-settings');
 if(motionSettings&&window.BASARAX_MOTION)motionSettings.append(window.BASARAX_MOTION.settingsControl());
 const categoryOrder=["Movement","Normals","System moves","Reinforcements","Special moves","BASARA arts","Instant kills","Reviewed sprites","Provisional sprites","Provisional assists","Under review","Potentially unused moves"];
 const categoryLabel=value=>["System","Universal","Other"].includes(value)?"System moves":value;
 let current=characters.find(character=>character.id===new URLSearchParams(location.search).get('character')) || characters[0];
 const fieldNames=[['startup',"Startup"],['active',"Active"],['recovery',"Recovery"],['onBlock',"On block"],['damage',"Damage"],['guard',"Guard"],['attackLevel',"Attack level"]];
 const measuredNames=[...fieldNames,['total',"Total"],['blockstun',"Blockstun"],['onBlockJumpCancel',"On block (JC)"]];

 function element(tag,className,text) {
  const node=document.createElement(tag);
  if(className)node.className=className;
  if(text!==undefined)node.textContent=text;
  return node;
 }
 function sourceLink(character) {
  const link=element('a',null,(character.sourceLabel || 'Dustloop')+' — '+character.name+' Frame Data');
  link.href=character.revisionSource || character.source;
  link.target='_blank';link.rel='noopener';
  return link;
 }
 function openVideo(move) {
  document.querySelector('#title').textContent=(move.displayInput||move.input)+' / '+move.name;
  document.querySelector('#source').textContent=(move.recording.label || "Earlier recording")+' — '+move.recording.source;
  video.src=move.recording.video?.startsWith('assets/') ? move.recording.video : location.protocol==='file:' ? ''+encodeURI("戦国BASARAX/"+move.recording.source) : move.recording.video;
  video.playbackRate=Number(document.querySelector('#speed').value);
  dialog.showModal();
 }
 function stats(move,fields,measured) {
  const list=element('dl','stats');
  for(const [key,label] of fields) {
   const value=measured ? move.measured[key] : move.reference[key];
   const pair=element('div');
   const unknown=value===null || value===undefined || value==='';
   pair.append(element('dt',null,label),element('dd',unknown?'unknown':null,unknown?(measured?"Unmeasured":'—'):value));
   list.append(pair);
  }
  return list;
 }
 function moveCard(move) {
  const article=element('article','move-card');
  article.id=move.id;
  if(move.nonAttack) {
   article.className+=' has-motion basic-motion';
   article.append(element('h3',null,move.name));
   article.append(window.BASARAX_MOTION.createMany(move.motions,move.name));
   if(move.motionNotice)article.append(element('p','data-note',move.motionNotice));
   return article;
  }
  if(move.discBatch)article.setAttribute('data-disc-candidate','true');
  const heading=element('div','move-heading');
  const titles=element('div');
  titles.append(element('code',null,move.displayInput||move.input));
  if(move.name!==move.input)titles.append(element('h3',null,move.name));
  heading.append(titles);
  const videoButton=element('button','video-button',move.recording?"Watch recording":"No recording yet");
  videoButton.disabled=!move.recording;
  videoButton.onclick=()=>openVideo(move);
  if(!move.discBatch)heading.append(videoButton);
  article.append(heading);
  if(move.userReviews?.length) {
   const notes=element('details','user-review-notes');
   notes.append(element('summary',null,"Reviewer notes (original takes priority)"));
   for(const review of move.userReviews) {
    if(review.moveName)notes.append(element('p','user-review-name',review.moveName));
    if(review.notes)notes.append(element('p','user-review-text',review.notes));
   }
   article.append(notes);
  }
  if(move.provisionalNotice)article.append(element('p','data-note',move.provisionalNotice));
  const hasMotion=Boolean((move.motion||move.motions?.length)&&window.BASARAX_MOTION);
  if(hasMotion){
   article.className+=' has-motion';
   article.append(move.motion?window.BASARAX_MOTION.create({...move.motion,input:move.displayInput||move.input}):window.BASARAX_MOTION.createMany(move.motions,move.displayInput||move.input));
  }
  const body=element('div','move-body');
  const gallery=element(hasMotion?'details':'div',hasMotion?'hitbox-gallery motion-stills':'hitbox-gallery');
  if(hasMotion)gallery.append(element('summary',null,"Still images and sources"));
  const tabs=element('div','image-tabs');tabs.setAttribute('aria-label',"Image mode");
  const views=[];gallery.append(tabs);
  for(const [field,label] of (hasMotion?[['normalImages',"Normal"]]:[['normalImages',"Normal"],['hitboxImages',"Hitboxes"]])) {
   const group=element('div','image-group');
   const tab=element('button','image-tab',label);tab.type='button';
   const first=views.length===0;group.hidden=!first;tab.setAttribute('aria-pressed',String(first));
   tab.onclick=()=>{for(const view of views){const selected=view.group===group;view.group.hidden=!selected;view.tab.setAttribute('aria-pressed',String(selected));}};
   views.push({group,tab});tabs.append(tab);
   const images=move[field] || [];
   if(images.length) {
    let more=null;
    if(move.discBatchImages && images.length>3) {
     more=element('details','extra-poses');
     more.append(element('summary',null,"Show "+(images.length-1)+" more poses"));
    }
    for(const [index,frame] of images.entries()) {
     const figure=element('figure');
     const img=element('img');
     img.src=frame.src;img.alt=frame.caption || move.input+' '+label;img.loading='lazy';
     figure.append(img,element('figcaption',null,frame.caption || ''));
     if(frame.sourceUrl){const link=element('a',null,"Image source · Dustloop");link.href=frame.sourceUrl;link.target='_blank';link.rel='noopener';figure.append(link);}
     if(more && index>0)more.append(figure);else group.append(figure);
    }
    if(more)group.append(more);
   } else {
    const placeholder=element('div','image-placeholder');
    placeholder.append(element('strong',null,field==='hitboxImages' && move.hitboxNote?"Check the recording":label+" pending"),element('span',null,field==='hitboxImages' && move.hitboxNote?move.hitboxNote:field==='normalImages'?"Pose coming later":"Active frames coming later"));
    group.append(placeholder);
   }
   gallery.append(group);
  }
  const data=element('div','move-data');
  data.append(element('h4',null,move.referenceLabel || "Dustloop data"),stats(move,fieldNames,false));
  if(move.referenceSource){const source=element('a',null,"Reference source");source.href=move.referenceSource;source.target='_blank';source.rel='noopener';data.append(source);}
  if(move.referenceCondition)data.append(element('p','data-note',move.referenceCondition));
  if(move.referenceInputNotice)data.append(element('p','data-note',move.referenceInputNotice));
  if(move.referenceSupplement) {
   const ref=move.referenceSupplement,notes=element('details','reference-supplement');
   notes.append(element('summary',null,move.userReviews?.some(r=>r.notes)?"Original source notes (review takes priority)":ref.label));
   notes.append(element('p',null,ref.text));
   const link=element('a',null,"View source");link.href=ref.source;link.target='_blank';link.rel='noopener';notes.append(link);data.append(notes);
  }
  if(move.referenceProvenance){
   const extra=element('details','measurement');extra.append(element('summary',null,"Additional source data"),stats(move,[['unrecoverableDamage',"Permanent damage"],['guardBreak',"Guard break"],['stun',"Stun"],['throwRange',"Throw range"]],false));data.append(extra);
  }
  const details=element('details','measurement');
  details.append(element('summary',null,"Measured data"),stats(move,measuredNames,true));
  if(move.recordings?.length) {
   const videos=element('div','image-tabs');
   for(const recording of move.recordings) {
    const button=element('button','video-button',recording.label);button.type='button';
    button.onclick=()=>openVideo({...move,recording});videos.append(button);
   }
   details.append(videos);
  }
  if(move.measurementPhases?.length) {
   for(const phase of move.measurementPhases) {
    details.append(element('h4',null,phase.label),stats({measured:phase},fieldNames,true));
   }
  }
  if(move.measurementVariants?.length) {
   for(const variant of move.measurementVariants) {
    details.append(element('h4',null,variant.label),stats({measured:variant},[['onBlock',"On block"],['onBlockJumpCancel',"On block (JC)"]],true));
   }
  }
  if(move.measuredInvulnerability?.length) {
   for(const window of move.measuredInvulnerability)details.append(element('p','invuln',window.start+'〜'+window.end+'F：'+window.type+'（'+window.source+'）'));
  }
  if(move.cancelOptions) {
   const cancel=move.cancelOptions;
   const labels=[['jump',"Jump"],['special',"Special moves"]].map(([key,label])=>label+'：'+(cancel[key]===true?"Yes":cancel[key]===false?"No":"Unknown"));
   details.append(element('p','data-note',"Cancels — "+labels.join(' ／ ')));
  }
  if(move.measurementNotes)details.append(element('p','data-note',move.measurementNotes));
  data.append(details);
  if(move.reference.invuln)data.append(element('p','invuln',"Invulnerability and states · "+move.reference.invuln));
  if(move.encodingIssue)data.append(element('p','data-note',"Some source text is corrupted. Check the original."));
  if(move.discBatch)body.append(gallery);else body.append(gallery,data);
  article.append(body);
  return article;
 }
 function renderMoves() {
  window.BASARAX_MOTION?.stopAll();
  root.replaceChildren();categoryNav.replaceChildren();
  const query=search.value.toLocaleLowerCase();
  const categories=[...new Set(current.moves.map(move=>categoryLabel(move.category)))].sort((a,b)=>{
   const ai=categoryOrder.indexOf(a),bi=categoryOrder.indexOf(b);
   return (ai<0?categoryOrder.length:ai)-(bi<0?categoryOrder.length:bi);
  });
  let count=0,candidates=0,basicCount=0;
  if(current.motionSummary)root.append(element('p','data-note',current.motionSummary));
  if(current.discBatchSummary)root.append(element('p','data-note',current.discBatchSummary));
  for(const [index,category] of categories.entries()) {
   const moves=current.moves.filter(move=>categoryLabel(move.category)===category && (move.japanese+' '+move.name+' '+move.input+' '+(move.nameEnglish||'')+' '+(move.userReviews||[]).map(r=>r.moveName+' '+r.notes).join(' ')).toLocaleLowerCase().includes(query));
   if(!moves.length)continue;
   const section=element('section');section.id='category-'+index;
   section.append(element('h2',null,category));
   for(const move of moves)section.append(moveCard(move));
   root.append(section);
   const link=element('a',null,category);link.href='#'+section.id;categoryNav.append(link);
   count+=moves.filter(move=>!move.discBatch&&!move.nonAttack).length;
   basicCount+=moves.filter(move=>move.nonAttack).length;
   candidates+=moves.filter(move=>move.discBatch).length;
  }
  document.querySelector('#count').textContent=count+" moves"+(basicCount?" / "+basicCount+" basic actions":'')+(candidates?" / "+candidates+" provisional sprites":'');
  const empty=document.querySelector('#empty');
  empty.hidden=count+candidates+basicCount>0;
  empty.textContent=current.unavailable?"Dustloop frame data unavailable.":"No matching moves.";
 }
 function renderCharacter() {
  characterNav.replaceChildren();
  for(const character of characters) {
   const link=element('a','character-link',character.name);
   link.href='?character='+character.id;
   if(character.id===current.id)link.setAttribute('aria-current','page');
   if(character.icon) {
    const img=element('img');img.src=character.icon;img.alt='';link.prepend(img);
   }
   link.onclick=event=>{
    event.preventDefault();current=character;search.value='';
    history.replaceState(null,'',link.href);renderCharacter();window.scrollTo(0,0);
   };
   characterNav.append(link);
  }
  const name=document.querySelector('#character-name');
  name.replaceChildren(document.createTextNode(current.name),element('span',null,current.english.toUpperCase()));
  if(current.nameplate) {
   const plate=element('img','character-nameplate');
   plate.src=current.nameplate;plate.alt=current.name;
   name.replaceChildren(plate,element('span',null,current.english.toUpperCase()));
  }
  document.querySelector('#breadcrumb').textContent="Sengoku BASARA X / Characters / "+current.name;
  const portrait=document.querySelector('#portrait');
  document.querySelector('.character-heading').setAttribute('data-character',current.id);
  portrait.hidden=!current.portrait;
  if(current.portrait)portrait.src=current.portrait;
  portrait.alt=current.name+" portrait";
  const source=document.querySelector('#reference-source');
  source.replaceChildren(sourceLink(current),document.createTextNode(" / Retrieved "+current.retrieved+' ／ '+(current.referenceNotice || "Measurements pending")));
  document.title=current.name+" hitboxes · BASARAX";
  renderMoves();
 }
 search.oninput=renderMoves;
 document.querySelector('#close').onclick=()=>dialog.close();
 dialog.addEventListener('close',()=>{video.pause();video.removeAttribute('src');video.load();});
 document.querySelector('#speed').onchange=event=>video.playbackRate=Number(event.target.value);
 document.querySelector('#back').onclick=()=>{video.pause();video.currentTime=Math.max(0,video.currentTime-1/60);};
 document.querySelector('#forward').onclick=()=>{video.pause();video.currentTime=Math.min(video.duration||0,video.currentTime+1/60);};
 renderCharacter();
})();
