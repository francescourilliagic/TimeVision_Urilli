// A demo responsibility context, shared by lists, details, decisions and person selectors.
const businessUnits=[['Business Central','bc','giulia'],['CRM','crm','crm-manager'],['Power BI','bi','bi-manager'],['Low Code','lc','lc-manager']];
const companyLevels=['Senior Partner','Partner','Manager','Team Leader','Consultant','Experienced Analyst','Junior'];
let managerBusinessUnit=sessionStorage.getItem('timevision-manager-bu')||'Business Central';
if(!businessUnits.some(([name])=>name===managerBusinessUnit))managerBusinessUnit='Business Central';
const unitClass=name=>'tv-bu-'+(businessUnits.find(([unit])=>unit===name)?.[1]||'corporate');
const managerPerson=()=>businessUnits.find(([unit])=>unit===managerBusinessUnit)?.[2]||'giulia';
function managedPeople(date=orgAsOf()){
 const roster=orgRoster(date,orgVersions(readSuite())),ids=new Set([managerPerson()]);
 for(let pass=0;pass<roster.length;pass++)for(const p of roster)if(p.team===managerBusinessUnit&&ids.has(p.manager))ids.add(p.id);
 return roster.filter(p=>p.id!==managerPerson()&&ids.has(p.id)&&p.team===managerBusinessUnit);
}
const managesPerson=id=>managedPeople().some(person=>person.id===id);
function inferredUnit(data){
 if(data.businessUnit)return data.businessUnit;
 if(data.person)return portalPerson(data.person)?.team;
 if(data.reviewer)return portalPerson(data.reviewer)?.team;
 if(data.job)return portalPeople.find(p=>p.job===data.job)?.team;
 if(data.family)return data.family;
 const text=[data.title,data.vacancy].join(' ').toLowerCase();
 return businessUnits.find(([name])=>text.includes(name.toLowerCase()))?.[0]||null;
}
function businessUnitScope(){
 if(role!=='manager')return '';
 return `<section class="tv-business-scope ${unitClass(managerBusinessUnit)}" aria-label="Perimetro del responsabile"><label>Business unit<select data-manager-unit>${businessUnits.map(([name])=>`<option ${name===managerBusinessUnit?'selected':''}>${name}</option>`).join('')}</select></label><div><strong>${portalEscape(portalPerson(managerPerson()).name)}</strong><span>${managedPeople().length} collaboratori nel perimetro · inclusi i team dei team leader</span></div></section>`;
}
document.addEventListener('change',event=>{
 if(!event.target.matches('[data-manager-unit]'))return;
 managerBusinessUnit=event.target.value;sessionStorage.setItem('timevision-manager-bu',managerBusinessUnit);
 moduleFilters.clear();render();
});
const unitPrivateFlows=['obiettivi-team','performance','richieste-formazione','evidenze','catalogo-competenze','revisioni','organico','turni','cambi-turno','deleghe','feedback','assegnazioni','rettifiche-presenza','variazioni-assenze','rettifiche','applicazioni'];
for(const id of unitPrivateFlows){
 const module=suiteWorkflows.get(id);if(!module)continue;
 const priorSee=module.canSee,priorCreate=module.beforeCreate;
 module.canSee=(row,actor)=>{
  const base=priorSee?priorSee(row,actor):!module.own?.includes(actor)||row.owner===actor;
  if(actor==='employee'&&id==='performance'&&row.data.person&&row.data.person!=='francesco')return false;
  if(!base||actor!=='manager')return base;
  if(row.data.person&&!managesPerson(row.data.person))return false;
  return (inferredUnit(row.data)||'Business Central')===managerBusinessUnit;
 };
 module.beforeCreate=async(data,state)=>{
  if(role==='manager'){
   if(data.person&&!managesPerson(data.person))throw Error('Seleziona un collaboratore della tua business unit.');
   data.businessUnit=managerBusinessUnit;
  }
  await priorCreate?.(data,state);
 };
 module.fields=module.fields.map(item=>item.type==='person'?{...item,type:'select',options:()=>role==='manager'?managedPeople().map(p=>[p.id,p.name]):portalPeople.map(p=>[p.id,p.name])}:item);
}
const trainingRequests=suiteWorkflows.get('richieste-formazione');
trainingRequests.create=['employee','manager','hr'];
trainingRequests.fields.splice(1,0,choice('person','Collaboratore',()=>role==='employee'?[['francesco',portalPerson('francesco').name]]:role==='manager'?managedPeople().map(p=>[p.id,p.name]):portalPeople.map(p=>[p.id,p.name]),{initial:'francesco'}));
trainingRequests.display=['person','date','fee'];
const trainingBefore=trainingRequests.beforeCreate;
trainingRequests.beforeCreate=async(data,state)=>{
 if(role==='employee'&&data.person!=='francesco')throw Error('Puoi richiedere formazione soltanto per il tuo profilo.');
 await trainingBefore(data,state);
};
trainingRequests.steps.find(step=>step.to==='In approvazione').by=['employee','manager','hr'];
const trainingSee=trainingRequests.canSee;
trainingRequests.canSee=(row,actor)=>actor==='employee'?(row.data.person||'francesco')==='francesco'&&(row.owner==='employee'||row.status!=='Bozza'):trainingSee(row,actor);
const teamGoals=suiteWorkflows.get('obiettivi-team');
teamGoals.description='Obiettivi della business unit selezionata. HR e Direzione possono consultare il quadro aziendale.';
const certificateRegistry=suiteSpecial.get('attestati');
certificateRegistry.draw=()=>{
 if(role==='employee')return personalCertificates();
 const state=readSuite(),people=role==='manager'?managedPeople():portalPeople;
 const records=people.flatMap(person=>portalCourses.flatMap(course=>(state.preferences.learning?.[person.id]?.[course.id]||[]).filter(item=>item.certificate).map(item=>[
  portalEscape(person.name),portalEscape(item.certificate.title),portalDate(item.certificate.issued),portalDate(item.certificate.expires),learningState(item)
 ])));
 return specialPanel('Attestati del '+(role==='manager'?'team · '+managerBusinessUnit:'personale'),suiteTable('Registro attestati',['Persona','Corso','Rilascio','Scadenza','Stato'],records),suiteLink('richieste-formazione','Iscrizioni e rinnovi'));
};
// Versioned correction of the previously unscoped demo data.
function migrateBusinessUnits(){
 const state=readSuite();if(state.preferences.businessUnitsVersion===1)return;
 const add=(table,key,owner,status,data)=>{const id='bu26-'+key;if(!ownRecords(table,state).some(r=>r.id===id))(state.tables[table]||=[]).push({id,owner,status,data,revision:1,history:[{text:'Scenario per business unit',actor:owner,at:'2026-12-02T10:00:00Z'}]});};
 for(const id of unitPrivateFlows)for(const row of ownRecords(id,state)){
  row.data.businessUnit||=inferredUnit(row.data)||'Business Central';
  if(id==='richieste-formazione')row.data.person||='francesco';
 }
 for(const [index,[unit,,manager]] of businessUnits.entries()){
  const person=portalPeople.find(p=>p.team===unit&&p.level==='Consultant'&&p.id!=='francesco')||portalPerson('francesco');
  add('richieste-formazione','training-'+index,'employee','In approvazione',{title:portalCourses.find(c=>c.id===['mb800','crm-lab','pl300','pl400'][index]).title,person:person.id,businessUnit:unit,date:'2026-12-15',fee:35000,motivation:'Consolidare le competenze di '+unit+' e applicarle nei progetti del team.'});
  for(const row of ownRecords('performance',state).filter(r=>r.data.businessUnit===unit))row.data.person||=index===0?'francesco':person.id;
  for(const rank of companyLevels){
   const reverseIndex=6-companyLevels.indexOf(rank),id='agic26-position-'+index+'-'+reverseIndex;
   const position=ownRecords('posizioni',state).find(r=>r.id===id);
   if(position?.revision===1&&position.data.title==='Consulente '+unit){
    position.data.title=(rank==='Consultant'?'Consulente':rank)+' '+unit;
    for(const rule of ownRecords('regole-professionali',state).filter(r=>r.data.position===id&&r.revision===1))rule.data.path=professionPath(position.data);
   }
  }
 }
 for(const row of ownRecords('report',state))if(row.data.dataset==='team')row.data.businessUnit||='Business Central';
 for(const [unit,key] of businessUnits.slice(1))add('report','report-'+key,'manager','Disponibile',{title:'Organico '+unit+' · Dicembre 2026',dataset:'team',businessUnit:unit,period:'2026-12'});
 state.preferences.businessUnitsVersion=1;localStorage.setItem(suiteStorageKey,JSON.stringify(state));
}
// Partners lead the BUs; shared executive functions remain on their corporate branches.
for(const [unit,key,manager] of businessUnits.slice(1)){
 const id=key+'-partner';
 if(!portalPerson(id))portalPeople.push({id,name:({'CRM':'Alessandro Mori','Power BI':'Caterina Longhi','Low Code':'Stefano Rizzi'})[unit],job:'Partner '+unit,team:unit,location:'Milano',manager:'ceo',level:'Partner',skills:['Strategia '+unit,'Sviluppo persone'],tint:1});
 portalPerson(manager).manager=id;
}
migrateBusinessUnits();
function companyUnitLanes(roster,professional=false){
 return `<div class="tv-bu-lanes">${businessUnits.map(([unit])=>{
  const entries=roster.filter(p=>(professional?p.data.family:p.team)===unit);
  return `<details open class="tv-bu-lane ${unitClass(unit)}"><summary><h3>${unit}</h3>${icon('chevron')}</summary><div class="tv-bu-levels">${companyLevels.map(level=>{
   const members=entries.filter(p=>(professional?p.data.level:p.level)===level);
   if(!members.length)return '';
   const maxNodes=Math.max(1,...businessUnits.map(([name])=>roster.filter(p=>(professional?p.data.family:p.team)===name&&(professional?p.data.level:p.level)===level).length));
   return `<section class="tv-bu-level" style="--level-nodes:${maxNodes}"><h4>${level}</h4>${members.map(p=>professional?`<a class="tv-org-node" href="#moduli/albero-professionale/${portalEscape(p.id)}"><span class="tv-org-node-name"><strong>${portalEscape(p.data.title)}</strong><small>${portalEscape(p.data.function||unit)}</small></span></a>`:orgChartNode(p,{id:''},roster.filter(r=>r.manager===p.id).length)).join('')}</section>`;
  }).join('')}</div></details>`;
 }).join('')}</div>`;
}
