const suiteRoles = {
 employee:'Dipendente', manager:'Responsabile', prehire:'Preassunto', tutor:'Tutor',
 project:'Project manager', recruiter:'Recruiter', hr:'HR', finance:'Finance', procurement:'Procurement',
 it:'IT', facilities:'Facilities', director:'Direzione', admin:'Amministratore', casekeeper:'Gestore canale'
};
const suiteGroups={
 personale:'La mia area',lavoro:'Lavoro',hr:'Gestione persone',crescita:'Crescita',azienda:'Vita in azienda',
 finance:'Gestione economica',it:'Servizi IT',analisi:'Analisi',admin:'Amministrazione',riservato:'Canale dedicato'
};
const staff=Object.keys(suiteRoles).filter(key=>key!=='prehire'&&key!=='casekeeper');
const peopleRoles=['employee','manager','hr'];
const financeRoles=['finance','director'];
const hrRoles=['hr','recruiter'];
const allRoles=Object.keys(suiteRoles);
const suiteWorkflows=new Map();
const suiteSpecial=new Map();
const suiteStorageKey='timevision-factorial-demo-v1';
const suiteEmpty=()=>({tables:suiteInitialTables(),events:[],preferences:{},version:1});
function readSuite(){
 try{
  const data=JSON.parse(localStorage.getItem(suiteStorageKey));
  if(data?.version===1 && data.tables && Array.isArray(data.events) && data.preferences)return data;
 }catch{/* A new local workspace can still be opened. */}
 return suiteEmpty();
}
const demoNow=()=>new Date().toISOString();
const suiteId=()=>crypto.randomUUID?.()||'demo-'+Date.now()+'-'+Math.random().toString(36).slice(2);
const cashFormatter=new Intl.NumberFormat('it-IT',{style:'currency',currency:'EUR',useGrouping:'always'});
const cash=cents=>cashFormatter.format(cents/100);
const moneyCents=value=>Math.round(Number(String(value).replace(',','.'))*100);
const formatValue=(value,field)=>{
 if(value===null||value===undefined||value==='')return '—';
 if(field.type==='money')return cash(value);
 if(field.type==='date')return portalDate(value);
 if(field.type==='person')return portalPerson(value)?.name||value;
 if(field.options)return liveFieldOptions(field).find(option=>Array.isArray(option)&&option[0]===value)?.[1]||value;
 if(field.unit)return chargeNumber.format(value)+' '+field.unit;
 return String(value);
};
function ownRecords(table,state=readSuite()){
 return Object.hasOwn(state.tables,table)?state.tables[table]:[];
}
function appendRecord(state,table,record){
 (state.tables[table]||=[]).unshift(record);
 return record;
}
function suiteCommit(mutator){
 const run=async()=>{
  const state=readSuite(),out=await mutator(state);
  localStorage.setItem(suiteStorageKey,JSON.stringify(state));
  return out;
 };
 return navigator.locks?.request('timevision-factorial-demo',run)||Promise.resolve().then(run);
}
function addSuiteEvent(state,module,record,action){
 state.events.push({id:suiteId(),module,record,action,actor:role,at:demoNow()});
}
function recordEvent(record,text){
 record.history.push({text,actor:role,at:demoNow()});
 record.revision+=1;
}
function liveFieldOptions(field){
 if(field.type==='person')return portalPeople.map(person=>[person.id,person.name]);
 return typeof field.options==='function'?field.options():field.options;
}
const field=(id,label,type='text',options={})=>({id,label,type,...options});
const choice=(id,label,options,extra={})=>field(id,label,'select',{options,...extra});
const step=(from,to,label,by,extra={})=>({from:Array.isArray(from)?from:[from],to,label,by,...extra});
function defineFlow(id,area,title,settings){
 if(suiteWorkflows.has(id)||suiteSpecial.has(id))throw Error('Modulo registrato due volte.');
 suiteWorkflows.set(id,{id,area,title,fields:[],view:staff,create:[],steps:[],start:'Bozza',...settings});
}
function defineScreen(id,area,title,view,draw){
 suiteSpecial.set(id,{id,area,title,view,draw});
}
function canViewModule(module,actor=role){
 return Boolean(module?.view.includes(actor));
}
function canSeeRecord(module,row,actor=role){
 if(!canViewModule(module,actor))return false;
 if(module.canSee)return module.canSee(row,actor);
 return !module.own?.includes(actor)||row.owner===actor;
}
function canAct(module,row,transition,actor=role){
 return canSeeRecord(module,row,actor)&&transition.from.includes(row.status)&&transition.by.includes(actor)&&
  (!transition.separate||actor!==row.owner)&&(!transition.allow||transition.allow(row,actor));
}
function parseSuiteFields(form,fields){
 const values={};
 for(const item of fields){
  const raw=String(form.get(item.id)??'').trim();
  if(!raw){
   if(!item.optional)throw Error('Compila '+item.label.toLowerCase()+'.');
   values[item.id]=null;
   continue;
  }
  if(item.type==='money'||item.type==='number'){
   const value=item.type==='money'?moneyCents(raw):Number(raw);
   const factor=item.type==='money'?100:1;
   if(!Number.isFinite(value)||(item.min!==undefined&&value<item.min*factor)||(item.max!==undefined&&value>item.max*factor)||(item.integer&&!Number.isInteger(value)))throw Error('Valore fuori intervallo per '+item.label.toLowerCase()+'.');
   values[item.id]=value;
  }else{
   const options=liveFieldOptions(item);
   if(options&&!options.some(option=>(Array.isArray(option)?option[0]:option)===raw))throw Error('Scegli un valore valido per '+item.label.toLowerCase()+'.');
   values[item.id]=raw;
  }
 }
 return values;
}
function inputMarkup(item,previous){
 const existing=previous===undefined||previous===null?item.initial:item.type==='money'?previous/100:previous;
 const name=portalEscape(item.id),label=portalEscape(item.label),required=item.optional?'':' required';
 const options=liveFieldOptions(item);
 let control='';
 if(options)control=`<select name="${name}"${required}><option value="">Seleziona</option>${options.map(option=>{
  const [id,caption]=Array.isArray(option)?option:[option,option];
  return `<option value="${portalEscape(id)}" ${existing===id?'selected':''}>${portalEscape(caption)}</option>`;
 }).join('')}</select>`;
 else if(item.type==='textarea')control=`<textarea name="${name}" rows="${item.rows||3}" maxlength="${item.maxlength||800}"${required}>${portalEscape(existing??'')}</textarea>`;
 else{
  const type=item.type==='money'?'number':item.type;
  control=`<input type="${type}" name="${name}"${required} ${item.min===undefined?'':`min="${portalEscape(item.min)}"`} ${item.max===undefined?'':`max="${portalEscape(item.max)}"`} ${type==='number'?`step="${item.integer?1:item.step||.01}"`:`maxlength="${item.maxlength||140}"`} ${existing===undefined?'':`value="${portalEscape(existing)}"`}>`;
 }
 return `<label>${label}${control}</label>`;
}
const suiteDialog=document.querySelector('#suite-dialog');
const suiteForm=suiteDialog.querySelector('form');
let suiteSubmit;
let suiteReturnFocus;
function openSuiteDialog(title,markup,action,submit){
 suiteReturnFocus=document.activeElement;
 suiteDialog.querySelector('h2').textContent=title;
 suiteForm.querySelector('.portal-form-fields').innerHTML=markup;
 suiteForm.querySelector('.portal-error').textContent='';
 suiteForm.querySelector('[type=submit]').textContent=action;
 suiteSubmit=submit;
 suiteDialog.showModal();
}
suiteDialog.querySelectorAll('[data-suite-close]').forEach(button=>button.addEventListener('click',()=>suiteDialog.close()));
suiteDialog.addEventListener('close',()=>{if(suiteReturnFocus?.isConnected)suiteReturnFocus.focus({preventScroll:true});});
suiteForm.addEventListener('submit',async event=>{
 event.preventDefault();
 const control=suiteForm.querySelector('[type=submit]');
 if(control.disabled)return;
 control.disabled=true;
 try{
  const result=await suiteSubmit(new FormData(suiteForm));
  suiteDialog.close();
  if(result?.href&&location.hash!==result.href)location.hash=result.href;
  else render();
  if(result?.message)peopleAnnounce(result.message);
 }catch(error){suiteForm.querySelector('.portal-error').textContent=error.message;}
 finally{control.disabled=false;}
});
function createFlowRecord(module,form){
 const actor=role,data=parseSuiteFields(form,module.fields);
 return suiteCommit(async state=>{
  if(actor!==role||!module.create.includes(role)||!canViewModule(module))throw Error('Il contesto non può creare questa pratica.');
  await module.beforeCreate?.(data,state);
  const row={id:suiteId(),data,owner:role,status:module.start,revision:0,history:[]};
  recordEvent(row,module.createdText||'Pratica registrata');
  appendRecord(state,module.id,row);
  module.afterCreate?.(row,state);
  addSuiteEvent(state,module.id,row.id,'create');
  return {href:`#moduli/${module.id}/${row.id}`,message:'Dati salvati nel portale demo.'};
 });
}
function canEditFlow(module,row,actor=role){
 return canSeeRecord(module,row,actor)&&row.owner===actor&&module.create.includes(actor)&&
  (module.editableStages||['Bozza']).includes(row.status);
}
function editFlowRecord(module,rowId,revision,form){
 const actor=role,data=parseSuiteFields(form,module.fields);
 return suiteCommit(async state=>{
  const entries=ownRecords(module.id,state),row=entries.find(item=>item.id===rowId);
  if(actor!==role||!row||!canEditFlow(module,row)||row.revision!==revision)throw Error('La bozza è cambiata o non è più modificabile.');
  const peers={...state,tables:{...state.tables,[module.id]:entries.filter(item=>item.id!==rowId)}};
  await module.beforeCreate?.(data,peers);
  row.data={...row.data,...data};
  recordEvent(row,'Bozza aggiornata');
  addSuiteEvent(state,module.id,row.id,'Modifica bozza');
  return {message:'Bozza aggiornata.'};
 });
}
function transitionFlowRecord(module,rowId,revision,transition,form){
 const actor=role,fields=transition.fields||[],data=parseSuiteFields(form,fields);
 return suiteCommit(async state=>{
  const row=ownRecords(module.id,state).find(record=>record.id===rowId);
  if(actor!==role||!row||!canAct(module,row,transition)||row.revision!==revision)throw Error('La pratica è cambiata. Chiudi, ricarica e riprova.');
  const nextStatus=await transition.apply?.(row,data,state)||transition.to;
  row.status=nextStatus;
  recordEvent(row,transition.label);
  addSuiteEvent(state,module.id,rowId,transition.label);
  return {message:'Stato aggiornato nella demo.'};
 });
}
const suiteLink=(id,label)=>`<a class="text-link" href="#moduli/${id}">${label} ${icon('arrow')}</a>`;
const suiteButton=(label,attr,style='outline')=>`<button type="button" class="${style}" ${attr}>${label}</button>`;
function suiteNoAccess(){
 return `${heading('Accesso limitato','Questa pagina appartiene a un altro contesto demo.')}<section class="panel portal-detail"><h2>Moduli disponibili</h2><p>Consulta le sezioni assegnate a ${suiteRoles[role]}.</p>${suiteLink('','Apri i moduli')}</section>`;
}
function catalogCards(areas){
 return areas.map(area=>`<a class="suite-area" href="${area.href}" data-area-id="${area.id}" data-suite-match="${portalEscape(area.title+' '+area.summary)}"><strong>${portalEscape(area.title)}</strong><span>${portalEscape(area.summary)}</span>${icon('chevron')}</a>`).join('');
}
