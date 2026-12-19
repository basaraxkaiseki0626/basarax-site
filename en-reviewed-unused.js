(() => {
 const root=document.querySelector('#reviewed-unused');
 const entries=window.BASARAX_REVIEWED_UNUSED||[];
 const el=(tag,text)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;return n;};
 for(const entry of entries) {
  const article=el('article');article.className='bug-card';article.id=entry.id;
  const meta=el('div');meta.className='bug-meta';meta.append(el('span',entry.character),el('span',entry.status));
  article.append(meta,el('h3',entry.name));
  article.append(el('p',"Based on the original review. Cut content or location test use is unconfirmed."));
  if(entry.notes){const note=el('p',entry.notes);note.className='user-review-text';article.append(note);}
  const gallery=el('div');gallery.className='unused-pair';
  for(const [field,label] of [['normalImages',"Normal"],['hitboxImages',"Hitboxes"]]) {
   const group=el('div');group.append(el('h4',label));const images=entry[field]||[];
   let more=null;
   if(images.length>1){more=el('details');more.append(el('summary',"Show "+(images.length-1)+" more poses"));}
   images.forEach((frame,i)=>{const figure=el('figure'),img=el('img');img.src=frame.src;img.alt=frame.caption;img.loading='lazy';figure.append(img,el('figcaption',frame.caption));if(more&&i)more.append(figure);else group.append(figure);});
   if(more)group.append(more);gallery.append(group);
  }
  article.append(gallery,el('p',"Review ID · "+entry.id));root.append(article);
 }
 if(!entries.length)root.append(el('p',"No images yet."));
})();
