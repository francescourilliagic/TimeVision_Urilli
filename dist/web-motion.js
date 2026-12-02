/* Kokonut-inspired interaction patterns adapted to the native TimeVision web stack.
 * WAAPI only; no navigation interception, delayed saves or animation of layout properties.
 */
(()=>{
 const preference=matchMedia('(prefers-reduced-motion: reduce)');
 const active=new Set(),tabPositions=new Map(),closing=new WeakMap();
 const reduced=()=>preference.matches||document.documentElement.classList.contains('reduce-motion');
 const easing='cubic-bezier(.22,1,.36,1)';
 let frame=0,previousPanel='',previousList=null,saveState='',saveTimer;
 function animate(node,frames,duration=200){
  if(!node||reduced()||!node.animate)return;
  const animation=node.animate(frames,{duration,easing});active.add(animation);
  animation.finished.catch(()=>{}).finally(()=>active.delete(animation));return animation;
 }
 function stopMotion(){if(reduced()){for(const details of document.querySelectorAll('.tv-bu-lane'))if(closing.has(details)){closing.get(details).cancel();closing.delete(details);details.open=false;}for(const animation of active)animation.cancel();}}
 preference.addEventListener('change',stopMotion);
 new MutationObserver(stopMotion).observe(document.documentElement,{attributes:true,attributeFilter:['class']});
 const panelSelector='.desktop-inspector,.tv-operational-inspector';
 const listSelector='.desktop-context,.tv-operational-list';
 function currentList(){
  return document.querySelector(listSelector)||document.querySelector('.desktop-table-scroll,.web-table-scroll,#people-content>.panel');
 }
 function snapshot(){const list=currentList();previousList=list?.getBoundingClientRect()||null;}
 // Capture before the existing event handlers synchronously replace their DOM.
 document.addEventListener('click',snapshot,true);
 document.addEventListener('change',snapshot,true);
 function panels(){
  const panel=document.querySelector(panelSelector);
  const key=panel?(location.hash+'|'+(panel.querySelector('h1,h2')?.textContent||'')+'|'+(panel.getAttribute('data-kind')||'')):'';
  if(key!==previousPanel){
   if(panel){
    animate(panel,[{opacity:.35,transform:`translateX(${previousPanel?10:28}px)`},{opacity:1,transform:'translateX(0)'}],220);
    if(!previousPanel){
     const list=document.querySelector(listSelector),next=list?.getBoundingClientRect();
     if(next&&previousList&&next.width>0){
      const ratio=Math.min(1.6,Math.max(.7,previousList.width/next.width));
      animate(list,[{transformOrigin:'left top',transform:`translateX(${previousList.left-next.left}px) scaleX(${ratio})`},{transformOrigin:'left top',transform:'translateX(0) scaleX(1)'}],200);
     }
    }
   }
   if(!panel&&previousPanel&&location.hash.split('/')[0]===previousPanel.split('|')[0].split('/')[0]){
    const list=currentList(),next=list?.getBoundingClientRect();
    if(next&&previousList&&next.width>0)animate(list,[{transformOrigin:'left top',transform:`scaleX(${Math.max(.5,Math.min(1,previousList.width/next.width))})`},{transformOrigin:'left top',transform:'scaleX(1)'}],180);
   }
   previousPanel=key;
  }
 }
 function tabs(){
  for(const nav of document.querySelectorAll('.portal-tabs')){
   const links=[...nav.querySelectorAll('a[href],button[data-project-poll-tab]')];
   const selected=links.find(link=>link.getAttribute('aria-current')==='page'||link.getAttribute('aria-pressed')==='true');
   if(!selected)continue;
   const key=links.map(link=>link.getAttribute('href')||link.dataset.projectPollTab).join('|');
   const rect=selected.getBoundingClientRect(),base=nav.getBoundingClientRect();
   if(!rect.width)continue;
   const x=rect.left-base.left+nav.scrollLeft,y=rect.bottom-base.top+nav.scrollTop-2,width=rect.width,selection=selected.getAttribute('href')||selected.dataset.projectPollTab;
   let indicator=nav.querySelector(':scope>.tv-motion-indicator');
   const old=tabPositions.get(key);
   if(!indicator){indicator=document.createElement('span');indicator.className='tv-motion-indicator';indicator.setAttribute('aria-hidden','true');nav.append(indicator);}
   nav.dataset.tvMotionTabs='true';indicator.style.width=width+'px';indicator.style.transform=`translate(${x}px,${y}px)`;
   if(old&&old.selection!==selection){
    animate(indicator,[{transform:`translate(${old.x}px,${old.y}px) scaleX(${old.width/width})`},{transform:`translate(${x}px,${y}px) scaleX(1)`}],180);
    if(!document.querySelector(panelSelector)){
     const content=document.querySelector('#people-content')||document.querySelector('#main>.panel');
     animate(content,[{opacity:.65,transform:'translateY(4px)'},{opacity:1,transform:'translateY(0)'}],150);
    }
   }
   tabPositions.set(key,{selection,x,y,width});
  }
 }
 const words={it:{dirty:'Da salvare',saved:'Salvato',error:'Salvataggio non riuscito'},en:{dirty:'Unsaved changes',saved:'Saved',error:'Could not save'},de:{dirty:'Nicht gespeichert',saved:'Gespeichert',error:'Speichern fehlgeschlagen'}};
 function saveIndicator(){
  let status=document.getElementById('tv-save-status');
  const host=document.querySelector('#web-topbar .topbar-actions');
  if(!host||!saveState){if(status)status.remove();return;}
  if(!status){status=document.createElement('span');status.id='tv-save-status';status.setAttribute('role','status');status.setAttribute('aria-live','polite');host.prepend(status);}
  const label=(words[document.documentElement.lang]||words.it)[saveState];
  if(status.textContent!==label){status.textContent=label;status.dataset.state=saveState;animate(status,[{opacity:0,transform:'translateY(-3px)'},{opacity:1,transform:'translateY(0)'}],140);}
 }
 function setSave(state){clearTimeout(saveTimer);saveState=state;saveIndicator();if(state==='saved')saveTimer=setTimeout(()=>{saveState='';saveIndicator();},2600);}
 window.addEventListener('timevision:saved',()=>setSave('saved'));
 window.addEventListener('timevision:save-error',()=>setSave('error'));
 document.addEventListener('input',event=>{
  if(event.target.matches('input[type=search]')||!event.target.closest('#edit-form,#people-form,#suite-dialog form'))return;
  setSave('dirty');
 });
 function refresh(){
  frame=0;panels();tabs();
  if(saveState==='dirty'&&!document.querySelector('#edit-form,dialog[open] form'))saveState='';
  saveIndicator();
 }
 const observer=new MutationObserver(records=>{
  if(records.every(r=>r.target.nodeType===1&&r.target.closest('#tv-save-status,.tv-motion-indicator')))return;
  if(!frame)frame=requestAnimationFrame(refresh);
 });
 observer.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['open']});
 document.addEventListener('click',event=>{
  const summary=event.target.closest('.tv-bu-lane>summary');if(!summary)return;
  const details=summary.parentElement,content=details.querySelector('.tv-bu-levels');
  if(!details.open||reduced())return;
  event.preventDefault();
  const pending=closing.get(details);
  if(pending){pending.cancel();closing.delete(details);animate(content,[{opacity:.6,transform:'translateY(-4px)'},{opacity:1,transform:'translateY(0)'}],150);return;}
  const animation=animate(content,[{opacity:1,transform:'translateY(0)'},{opacity:0,transform:'translateY(-5px)'}],110);
  if(!animation){details.open=false;return;}
  closing.set(details,animation);
  animation.finished.then(()=>{if(closing.get(details)===animation){closing.delete(details);details.open=false;}}).catch(()=>{});
 });
 document.addEventListener('toggle',event=>{
  if(event.target.matches?.('.tv-bu-lane')&&event.target.open)animate(event.target.querySelector('.tv-bu-levels'),[{opacity:0,transform:'translateY(-8px)'},{opacity:1,transform:'translateY(0)'}],180);
 },true);
 // Progressive enhancement: content and controls remain fully usable without motion.
 snapshot();refresh();
})();
