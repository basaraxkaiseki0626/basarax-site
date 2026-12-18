(() => {
 'use strict';
 const players=new Set();
 const disposers=new Set(),redrawers=new Set();
 const stateTypes=[['strike','打撃無敵','#ff4b4b'],['throw','投げ無敵','#46db70'],['guardPoint','ガードポイント','#4597ff']];
 let glowSettings={strike:true,throw:true,guardPoint:true};
 try{const saved=JSON.parse(localStorage.getItem('basarax-motion-glow')||'null');if(saved)for(const [key]of stateTypes)if(typeof saved[key]==='boolean')glowSettings[key]=saved[key];}catch{}
 const node=(tag,cls,text)=>{
  const el=document.createElement(tag);if(cls)el.className=cls;
  if(text!==undefined)el.textContent=text;return el;
 };
 const imageCache=new Map();
 const loadImage=src=>{
  if(!imageCache.has(src))imageCache.set(src,new Promise((resolve,reject)=>{
   const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>reject(Error('画像を読み込めませんでした。'));img.src=src;
  }));
  return imageCache.get(src);
 };
 window.BASARAX_MOTION={
  stopAll(){for(const dispose of [...disposers])dispose();},
  setGlowSettings(value){
   for(const [key]of stateTypes)if(typeof value[key]==='boolean')glowSettings[key]=value[key];
   try{localStorage.setItem('basarax-motion-glow',JSON.stringify(glowSettings));}catch{}
   for(const redraw of redrawers)redraw();
  },
  settingsControl(){
   const group=node('fieldset','motion-settings');group.append(node('legend',null,'キャラの状態を発光表示'));
   for(const [key,label,color]of stateTypes){
    const text=node('label'),box=node('input');box.type='checkbox';box.checked=glowSettings[key];
    box.setAttribute('aria-label',label+'の発光');box.onchange=()=>this.setGlowSettings({[key]:box.checked});
    const swatch=node('span','state-swatch');swatch.style.backgroundColor=color;
    text.append(box,swatch,document.createTextNode(label));group.append(text);
   }
   group.append(node('p',null,'打撃無敵のみは赤、打撃・投げ無敵が両方ある時は黄、投げ無敵のみは緑です。確認できる区間だけキャラ全体に色を重ねます。色が付かないコマが無敵なしとは限りません。部分無敵・時刻未確認の区間は全身を色付けしません。'));
   return group;
  },
  createMany(configs,input){
   const title=config=>config.timingWarning?'全体時間を確認中（区間再生・コマ送り）':'動きを見る（試作・再生／コマ送り）';
   if(configs.length===1)return this.create({...configs[0],input,label:title(configs[0])});
   const wrapper=node('div','motion-variants');
   const label=node('label',null,'表示する動作 '),select=node('select');
   select.setAttribute('aria-label',input+' 表示する動作');
   for(const [index,config] of configs.entries()){
    const option=node('option',null,config.label||'動作'+(index+1));option.value=String(index);select.append(option);
   }
   label.append(select);wrapper.append(label);
   let current=this.create({...configs[0],input,label:title(configs[0])});wrapper.append(current);
   select.onchange=()=>{
    current.disposeMotion();
    current=this.create({...configs[Number(select.value)],input,label:title(configs[Number(select.value)])});
    wrapper.replaceChildren(label,current);
   };
   return wrapper;
  },
  create(config){
   const panel=node('section','motion-player');
   panel.dataset.motion=config.src;
   panel.setAttribute('aria-label',config.input+' 動作プレーヤー');
   const content=node('div','motion-content');panel.append(content);
   const status=node('p','motion-status','動きを読み込みます。');content.append(status);
   let viewMode="all";
   const viewBox=()=>viewMode==="body"&&data.bodyViewBox?data.bodyViewBox:data.viewBox;
   let pending=false,ready=false,data,frame=1,playing=false,raf=0,lastTime=0,carry=0,loopWait=0;
   let canvas,ctx,readout,seek,play,loop,speed,hitboxes=true,buttons=[],observer=null,maskCanvas,maskContext;
   const images=new Map();
   function pause(){playing=false;cancelAnimationFrame(raf);raf=0;if(play)play.textContent='再生';}
   panel.disposeMotion=()=>{pause();observer?.disconnect();players.delete(pause);disposers.delete(panel.disposeMotion);redrawers.delete(redraw);};
   players.add(pause);
   disposers.add(panel.disposeMotion);
   function redraw(){if(ready)draw();}
   redrawers.add(redraw);
   function draw(){
    const pose=data.frames.find(p=>frame>=p.first&&frame<=p.last);
    if(!pose)return;
    const [left,top,width,height]=viewBox();
    if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;ctx.imageSmoothingEnabled=false;}
    ctx.clearRect(0,0,width,height);
    if(data.background){ctx.fillStyle=data.background;ctx.fillRect(0,0,width,height);}
    const states=new Set(pose.states||[]);
    for(const window of config.statusWindows||[])if(frame>=window.start&&frame<=window.end)states.add(window.kind);
    const activeStates=stateTypes.filter(([key])=>states.has(key));
    const tint=glowSettings.strike&&states.has('strike')
     ? ['strike','打撃無敵',states.has('throw')?'#ffe047':'#ff4b4b']
     : ['guardPoint','throw'].map(key=>activeStates.find(s=>s[0]===key&&glowSettings[key])).find(Boolean);
    for(const layer of pose.layers){
     const img=images.get(layer.src),x=layer.x-left,y=layer.y-top;
     ctx.save();ctx.globalCompositeOperation=layer.blend==='lighter'?'lighter':'source-over';
     if(layer.rotation){
      const px=layer.pivotX-left,py=layer.pivotY-top;
      ctx.translate(px,py);ctx.rotate(layer.rotation);ctx.drawImage(img,x-px,y-py,layer.width,layer.height);
     }else ctx.drawImage(img,x,y,layer.width,layer.height);
     ctx.restore();
     if((!layer.owner||layer.owner==='body')&&tint){
      const color=tint[2];
      maskCanvas.width=Math.ceil(layer.width);maskCanvas.height=Math.ceil(layer.height);
      maskContext.globalCompositeOperation='source-over';maskContext.clearRect(0,0,maskCanvas.width,maskCanvas.height);
      maskContext.drawImage(img,0,0,layer.width,layer.height);maskContext.globalCompositeOperation='source-in';maskContext.fillStyle=color;maskContext.fillRect(0,0,maskCanvas.width,maskCanvas.height);
      ctx.save();ctx.globalCompositeOperation='source-atop';ctx.globalAlpha=.55;ctx.drawImage(maskCanvas,x,y);ctx.restore();
     }
    }
    if(hitboxes){
     for(const box of [...pose.boxes].sort((a,b)=>(a.type===0)-(b.type===0))){
      const [l,t,r,b]=box.rect;ctx.fillStyle=box.type===0?'rgba(245,34,34,.23)':'rgba(20,91,227,.23)';
      ctx.strokeStyle=box.type===0?'#f52222':'#145be3';ctx.lineWidth=1;
      ctx.fillRect(l-left,t-top,r-l,b-t);ctx.strokeRect(l-left+.5,t-top+.5,r-l,b-t);
     }
    }
    seek.value=frame;
    const active=pose.boxes.some(b=>b.type===0);
    readout.textContent=(config.timingWarning?'区間 ':'')+frame+' / '+data.totalFrames+'F'+(pose.boxesKnown===false?'　判定未確認':active?'　攻撃判定あり':'')+(activeStates.length?'　'+activeStates.map(s=>s[1]).join('・'):'');
    canvas.setAttribute('aria-label',config.input+' '+frame+'F '+(hitboxes?'ヒットボックス表示':'通常表示'));
   }
   function showFrame(value){pause();frame=Math.max(1,Math.min(data.totalFrames,value));draw();}
   function tick(time){
    if(!playing)return;
    if(!panel.isConnected||document.hidden){pause();return;}
    const elapsed=lastTime?Math.min(time-lastTime,100):0;
    lastTime=time;
    if(loopWait>0){
     loopWait-=elapsed;
     if(loopWait<=0){frame=1;carry=0;draw();}
     raf=requestAnimationFrame(tick);return;
    }
    carry+=elapsed/1000*data.fps*Number(speed.value);
    const steps=Math.floor(carry);
    if(steps){
     carry-=steps;frame+=steps;
     if(frame>data.totalFrames){
      if(loop.checked){if(config.continuousLoop){frame=1+(frame-1)%data.totalFrames;}else{frame=data.totalFrames;loopWait=500;carry=0;}}
      else{frame=data.totalFrames;pause();}
     }
     draw();
    }
    if(playing)raf=requestAnimationFrame(tick);
   }
   async function initialize(){
    if(pending||ready)return;pending=true;status.textContent='動きを読み込み中…';
    try{
     const response=await fetch(config.src);if(!response.ok)throw Error('データを読み込めませんでした。');
     data=await response.json();
     if(data.version!==1||!data.frames?.length||!data.totalFrames)throw Error('動作データを確認できませんでした。');
     const sources=[...new Set(data.frames.flatMap(p=>p.layers.map(l=>l.src)))];
     await Promise.all(sources.map(async src=>images.set(src,await loadImage(src))));
     const tabs=node('div','image-tabs');tabs.setAttribute('aria-label','動作の表示切り替え');
     for(const [label,boxes] of [['通常',false],['ヒットボックス',true]]){
      const button=node('button','image-tab',label);button.type='button';button.setAttribute('aria-pressed',String(boxes===hitboxes));
      button.onclick=()=>{hitboxes=boxes;for(const [b,v] of buttons)b.setAttribute('aria-pressed',String(v===boxes));draw();};
      buttons.push([button,boxes]);tabs.append(button);
     }
     if(data.bodyViewBox){viewMode=data.defaultView==='body'?'body':'all';const framing=node('label',null,'表示範囲 '),select=node('select');select.setAttribute('aria-label',config.input+' 表示範囲');for(const [value,text]of [['body','キャラ寄り'],['all','全体']]){const option=node('option',null,text);option.value=value;option.selected=value===viewMode;select.append(option);}select.onchange=()=>{viewMode=select.value;draw();};framing.append(select);tabs.append(framing);}
     canvas=node('canvas','motion-canvas');canvas.width=viewBox()[2];canvas.height=viewBox()[3];canvas.setAttribute('role','img');
     ctx=canvas.getContext('2d');ctx.imageSmoothingEnabled=false;
     maskCanvas=document.createElement('canvas');maskContext=maskCanvas.getContext('2d');
     const stage=node('div','motion-stage');stage.append(canvas);
     const controls=node('div','motion-controls');
     const makeButton=(label,callback)=>{const b=node('button',null,label);b.type='button';b.onclick=callback;controls.append(b);return b;};
     makeButton('最初',()=>showFrame(1));makeButton('1F戻る',()=>showFrame(frame-1));
     play=makeButton('再生',()=>{
      if(playing){pause();return;}if(frame===data.totalFrames)frame=1;
      playing=true;play.textContent='一時停止';lastTime=0;carry=0;loopWait=0;draw();raf=requestAnimationFrame(tick);
     });
     makeButton('1F進む',()=>showFrame(frame+1));
     const speedLabel=node('label',null,'速度 ');speed=node('select');speed.setAttribute('aria-label','動作の再生速度');
     for(const value of [.25,.5,1]){const option=node('option',null,value+'倍');option.value=value;option.selected=value===1;speed.append(option);}
     speedLabel.append(speed);controls.append(speedLabel);
     const loopLabel=node('label','motion-loop');loop=node('input');loop.type='checkbox';loop.checked=!config.timingWarning;loopLabel.append(loop,document.createTextNode(config.continuousLoop?'繰り返し':'繰り返し（0.5秒の間）'));controls.append(loopLabel);
     const timeline=node('div','motion-timeline');seek=node('input');seek.type='range';seek.min=1;seek.max=data.totalFrames;seek.step=1;seek.value=1;
     seek.setAttribute('aria-label',config.input+' 表示フレーム');seek.oninput=()=>showFrame(Number(seek.value));
     readout=node('output','motion-readout');timeline.append(seek,readout);
     status.textContent=[config.timingWarning,data.note].filter(Boolean).join(' ');
     content.replaceChildren(tabs,stage,controls,timeline,status);
     ready=true;draw();
    }catch(error){status.textContent='読み込みに失敗しました。ページを再読み込みしてください。';console.error('Motion viewer:',error);}
    finally{pending=false;}
   }
   panel.loadMotion=initialize;
   if(typeof IntersectionObserver!=='undefined'){
    observer=new IntersectionObserver(entries=>{for(const entry of entries){if(entry.isIntersecting)initialize();else pause();}},{rootMargin:'250px'});observer.observe(panel);
   }else if(typeof queueMicrotask==='function')queueMicrotask(initialize);
   return panel;
  }
 };
 document.addEventListener('visibilitychange',()=>{if(document.hidden)for(const pause of players)pause();});
})();
