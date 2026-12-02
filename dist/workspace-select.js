/* Shared dropdowns for the toolbar and HR forms, including modal forms. */
function enhanceWorkspaceSelects(){
 for(const select of document.querySelectorAll('#web-topbar select,.tv-hr select')){
  if(select.multiple||select.size>1||select.workspaceTrigger)continue;
  const trigger=document.createElement('button');
  trigger.type='button';
  trigger.className='tv-date-trigger tv-select-trigger';
  const label=select.getAttribute('aria-label')||select.labels?.[0]?.firstChild?.textContent.trim()||translateUI('Seleziona');
  function update(){
   const value=select.selectedOptions[0]?.textContent||translateUI('Seleziona');
   trigger.innerHTML='<span>'+esc(value)+'</span>'+icon('down');
   trigger.setAttribute('aria-label',label+': '+value);
   trigger.disabled=select.disabled;
  }
  trigger.setAttribute('aria-haspopup','listbox');
  trigger.setAttribute('aria-expanded','false');
  select.workspaceTrigger=trigger;
  select.classList.add('tv-original-select');
  select.tabIndex=-1;
  select.setAttribute('aria-hidden','true');
  select.after(trigger);
  select.addEventListener('change',update);
  select.addEventListener('invalid',event=>{event.preventDefault();trigger.focus();trigger.setAttribute('aria-invalid','true');trigger.click();});
  update();
  trigger.addEventListener('click',()=>{
   const panel=document.createElement('div');
   panel.className='tv-calendar-popover tv-select-popover';
   panel.popover='auto';
   panel.workspaceOwner=trigger;
   panel.setAttribute('role','listbox');
   panel.setAttribute('aria-label',label);
   for(const option of select.options){
    const button=document.createElement('button');
    button.type='button';
    button.setAttribute('role','option');
    button.setAttribute('aria-selected',String(option.selected));
    button.disabled=option.matches(':disabled');
    button.textContent=option.textContent;
    button.addEventListener('click',()=>{
     panel.hidePopover();
     trigger.removeAttribute('aria-invalid');
     select.value=option.value;
     select.dispatchEvent(new Event('input',{bubbles:true}));
     select.dispatchEvent(new Event('change',{bubbles:true}));
     (trigger.isConnected?trigger:document.getElementById(select.id)?.workspaceTrigger)?.focus();
    });
    panel.append(button);
   }
   (select.closest('dialog')||document.body).append(panel);
   panel.addEventListener('toggle',event=>{
    if(event.newState==='closed'){trigger.setAttribute('aria-expanded','false');panel.remove();}
   });
   panel.showPopover();
   trigger.setAttribute('aria-expanded','true');
   const rect=trigger.getBoundingClientRect();
   const width=Math.min(Math.max(208,rect.width),innerWidth-24);
   panel.style.width=width+'px';
   const height=panel.offsetHeight;
   panel.style.left=Math.max(12,Math.min(rect.left,innerWidth-width-12))+'px';
   panel.style.top=Math.max(12,Math.min(rect.bottom+height+20>innerHeight&&rect.top>height+12?rect.top-height-8:rect.bottom+8,innerHeight-height-12))+'px';
   const options=[...panel.querySelectorAll('button:not(:disabled)')];
   (options.find(button=>button.getAttribute('aria-selected')==='true')||options[0])?.focus();
   panel.addEventListener('keydown',event=>{
    if(event.key==='Escape'||event.key==='Tab'){trigger.setAttribute('aria-expanded','false');panel.hidePopover();trigger.focus();if(event.key==='Escape'){event.preventDefault();event.stopPropagation();}return;}
    const current=options.indexOf(document.activeElement);
    const index={ArrowUp:current-1,ArrowDown:current+1,Home:0,End:options.length-1}[event.key];
    if(index!==undefined){event.preventDefault();options[Math.max(0,Math.min(index,options.length-1))]?.focus();}
   });
  });
 }
}
const workspaceControlsObserver=new MutationObserver(records=>{
 if(records.some(record=>[...record.addedNodes].some(node=>node.nodeType===1&&(node.matches('select,input[type=date]')||node.querySelector('select,input[type=date]'))))){
  enhanceWorkspaceSelects();
  tvEnhanceDates();
 }
 for(const panel of document.querySelectorAll('.tv-select-popover:popover-open'))if(!panel.workspaceOwner?.isConnected)panel.hidePopover();
});
workspaceControlsObserver.observe(document.body,{childList:true,subtree:true});
enhanceWorkspaceSelects();
