// I progressi della prima edizione riutilizzano le lezioni salvate dalla versione precedente.
const growthQuizzes = {
 'bc-foundations': {
  question:'Quali elementi servono per verificare un caso di test funzionale?',
  answers:['Dati, prerequisiti ed esito atteso','Solo il nome del progetto','Solo il giorno del rilascio'], correct:0
 },
 security:{
  question:'Come condividi un documento aziendale con un collega?',
  answers:['Con un link pubblico','Attraverso un canale autorizzato','Inviandolo a un account personale'],correct:1
 }
};
function learningEditions(state,course,person='francesco'){
 return state.preferences.learning?.[person]?.[course.id] || [{
  id:'prima',version:'1',lessons:course.lessons.map(([id])=>id).filter(id=>person==='francesco'&&peopleStore.lessons?.[course.id]?.includes(id)),
  due:course.due,attempts:[],certificate:null
 }];
}
function editableEditions(state,course){
 const personal=(state.preferences.learning||={}).francesco||={};
 return personal[course.id]||=structuredClone(learningEditions(state,course));
}
function learningState(edition){
 if(!edition.certificate)return 'In corso';
 return edition.certificate.expires<TimeVision.today?'Scaduto':'Valido';
}
function completeLearningLesson(edition,course,id){
 if(edition.certificate||!course.lessons.some(([key])=>key===id))throw Error('Questa lezione non può essere aggiornata.');
 if(!edition.lessons.includes(id))edition.lessons.push(id);
}
function gradeLearningQuiz(edition,course,answer){
 const quiz=growthQuizzes[course.id];
 if(edition.certificate)throw Error('Questa edizione è già certificata.');
 if(!course.lessons.every(([id])=>edition.lessons.includes(id)))throw Error('Completa prima tutte le lezioni.');
 if(!Number.isInteger(answer)||answer<0||answer>=quiz.answers.length)throw Error('Seleziona una risposta.');
 const passed=answer===quiz.correct,day=TimeVision.today;
 edition.attempts.push({date:day,answer,passed});
 if(passed){
  const expiry=new Date(day+'T12:00:00Z');
  expiry.setUTCDate(expiry.getUTCDate()+365);
  edition.certificate={id:suiteId(),title:'Attestato interno · '+course.title,person:portalPerson('francesco').name,version:edition.version,issued:day,expires:expiry.toISOString().slice(0,10)};
 }
 return passed;
}
function learningControl(action,label,course,edition,lesson=''){
 return '<button type="button" class="outline" data-learning="'+action+'" data-course="'+portalEscape(course.id)+'" data-edition="'+portalEscape(edition.id)+'" data-lesson="'+portalEscape(lesson)+'">'+portalEscape(label)+'</button>';
}
function courseCertificate(course,edition){
 const cert=edition.certificate;
 return specialPanel(portalEscape(cert.title),'<dl class="portal-fields"><div><dt>Persona</dt><dd>'+portalEscape(cert.person)+'</dd></div><div><dt>Rilasciato</dt><dd>'+portalDate(cert.issued)+'</dd></div><div><dt>Validità fino al</dt><dd>'+portalDate(cert.expires)+'</dd></div><div><dt>Edizione</dt><dd>'+portalEscape(cert.version)+'</dd></div><div><dt>Riferimento attestato</dt><dd>'+portalEscape(cert.id)+'</dd></div></dl>',portalBadge(learningState(edition),learningState(edition)==='Valido'?'green':'amber'));
}
function personalCertificates(){
 const state=readSuite(),certificates=portalCourses.flatMap(course=>learningEditions(state,course).filter(edition=>edition.certificate).map(edition=>courseCertificate(course,edition)));
 return certificates.join('')||specialPanel('Certificazioni',portalEmpty('Gli attestati vengono registrati al superamento del quiz finale.'));
}
function learningCourses(id){
 const state=readSuite(),course=portalCourses.find(item=>item.id===id);
 if(id&&!course)return portalEmpty('Corso non disponibile.');
 if(!course)return specialPanel('La mia formazione',portalRows(portalCourses.map(item=>{
  const edition=learningEditions(state,item).at(-1);
  return actionRow('book','',item.title,edition.lessons.length+' di '+item.lessons.length+' lezioni · Scadenza '+portalDate(edition.due),
   portalBadge(edition.certificate?learningState(edition):'Assegnato'),'crescita/formazione/'+item.id);
 })),suiteLink('richieste-formazione','Richiedi formazione'));
 const editions=learningEditions(state,course),edition=editions.at(-1),allDone=course.lessons.every(([id])=>edition.lessons.includes(id));
 const lessons=course.lessons.map(([key,title,text])=>{
  const done=edition.lessons.includes(key);
  return '<details><summary>'+portalEscape(title)+' '+portalBadge(done?'Completata':'Da completare',done?'green':'')+'</summary><div class="portal-lesson"><p>'+portalEscape(text)+'</p>'+
   (done?'':learningControl('lesson','Completa modulo',course,edition,key))+'</div></details>';
 }).join('');
 let quizBody='';
 if(edition.certificate)quizBody=courseCertificate(course,edition);
 else quizBody=specialPanel('Quiz finale','<p>Verifica interna AGIC: il quiz rilascia un attestato dimostrativo di completamento, valido 365 giorni. Per la certificazione Microsoft occorre sostenere l’esame ufficiale.</p>'+
  (edition.attempts.length?'<p>Ultimo tentativo del '+portalDate(edition.attempts.at(-1).date)+' · Da ripetere</p>':'')+
  (allDone?learningControl('quiz',edition.attempts.length?'Riprova quiz':'Inizia quiz',course,edition):'<p>Completa le lezioni per accedere al quiz.</p>'));
 const renewal=learningState(edition)==='Scaduto'?specialPanel('Rinnovo',learningControl('renew','Richiedi rinnovo',course,edition)):'';
 return portalBack('crescita/formazione','Torna alla formazione')+specialPanel(course.title,'<p>Scadenza '+portalDate(edition.due)+'</p>'+
  portalProgress(edition.lessons.length,course.lessons.length,'Moduli completati')+'<div class="portal-org">'+lessons+'</div>',portalBadge(edition.lessons.length+' di '+course.lessons.length+' moduli'))+quizBody+renewal+
  (editions.length>1?specialPanel('Edizioni precedenti',suiteList(editions.slice(0,-1).filter(item=>item.certificate).map(item=>'Attestato del '+portalDate(item.certificate.issued)+' · '+learningState(item)))):'');
}
function withLearningEdition(course,editionId,mutation){
 return suiteCommit(state=>{
  if(role!=='employee')throw Error('Operazione disponibile nella tua area personale.');
  const editions=editableEditions(state,course),edition=editions.at(-1);
  if(!edition||edition.id!==editionId)throw Error('L’iscrizione è cambiata. Riapri il corso.');
  return mutation(edition,editions,state);
 });
}
document.addEventListener('click',event=>{
 const button=event.target.closest('[data-learning]');
 if(!button||role!=='employee'||page!=='crescita'||section!=='formazione')return;
 const {course:id,edition,lesson,learning:action}=button.dataset;
 const course=portalCourses.find(item=>item.id===id);
 if(!course||id!==detail)return;
 if(action==='quiz'){
  const quiz=growthQuizzes[id];
  const fields='<fieldset><legend>'+portalEscape(quiz.question)+'</legend>'+quiz.answers.map((answer,i)=>'<label><input type="radio" name="answer" required value="'+i+'"> '+portalEscape(answer)+'</label>').join('')+'</fieldset>';
  openSuiteDialog('Quiz finale',fields,'Verifica risposta',form=>withLearningEdition(course,edition,current=>{
   if(!form.has('answer'))throw Error('Seleziona una risposta.');
   const passed=gradeLearningQuiz(current,course,Number(form.get('answer')));
   return {message:passed?'Quiz superato. Attestato disponibile.':'Risposta errata. Rivedi le lezioni e riprova.'};
  }));
 }else if(action==='lesson'){
  withLearningEdition(course,edition,current=>completeLearningLesson(current,course,lesson))
   .then(()=>{render();peopleAnnounce('Modulo completato.');}).catch(error=>peopleAnnounce(error.message));
 }else if(action==='renew'){
  openSuiteDialog('Richiedi rinnovo','<p>Il rinnovo sarà sottoposto al responsabile e a HR per l’assegnazione del posto.</p>','Invia richiesta',()=>withLearningEdition(course,edition,(current,editions,state)=>{
   if(learningState(current)!=='Scaduto')throw Error('Questo attestato non è scaduto.');
   if(ownRecords('richieste-formazione',state).some(row=>row.data.renewal===current.certificate.id&&row.status!=='Respinta'))throw Error('Esiste già una richiesta di rinnovo per questo attestato.');
   const row={id:suiteId(),owner:'employee',status:'In approvazione',revision:0,history:[],
    data:{title:course.title,date:TimeVision.today,fee:0,motivation:'Rinnovo certificazione',renewal:current.certificate.id}};
   recordEvent(row,'Rinnovo richiesto');appendRecord(state,'richieste-formazione',row);
   return {href:'#moduli/richieste-formazione/'+row.id,message:'Rinnovo inviato.'};
  }));
 }
});
const growthRequests=suiteWorkflows.get('richieste-formazione');
const assignTraining=growthRequests.steps.find(item=>item.to==='Assegnata');
const checkTrainingSeat=assignTraining.apply;
assignTraining.apply=function(row,data,state){
 checkTrainingSeat(row,data,state);
 const course=portalCourses.find(item=>item.title===row.data.title);
 if(!course)throw Error('Il corso non appartiene al catalogo.');
 const editions=editableEditions(state,course),prior=editions.at(-1);
 if(row.data.renewal&&row.data.renewal!==prior.certificate?.id)throw Error('Questa richiesta riguarda un’edizione precedente.');
 if(learningState(prior)==='Scaduto'){
  editions.push({id:row.id,version:'1',lessons:[],due:row.data.date,attempts:[],certificate:null});
 }
 row.data.edition=editions.at(-1).id;
};
growthRequests.extras=row=>{
 const course=portalCourses.find(item=>item.title===row.data.title);
 return role==='employee'&&course&&row.status==='Assegnata'?'<a class="text-link" href="#crescita/formazione/'+course.id+'">Apri il corso assegnato</a>':'';
};
function courseHasCertificate(course){
 return learningEditions(readSuite(),course).some(item=>Boolean(item.certificate));
}
const firstExpectations=[
 {job:'Consulente Business Central',skill:'Processi ERP',level:3,description:'Descrivere i cicli acquisti e vendite, comprese le eccezioni.'},
 {job:'Consulente Business Central',skill:'Business Central',level:3,description:'Configurare e verificare i flussi concordati.'}
];
function expectationsAt(person,day,state){
 const records=ownRecords('catalogo-competenze',state).filter(row=>row.status==='Pubblicata'&&row.data.job===person.job&&row.data.date<=day)
  .sort((a,b)=>a.data.date.localeCompare(b.data.date));
 const active=new Map(firstExpectations.filter(item=>item.job===person.job).map(item=>[item.skill,{...item,date:'2026-09-01'}]).filter(([,item])=>item.date<=day));
 for(const row of records)active.set(row.data.title,{job:row.data.job,skill:row.data.title,level:row.data.level,date:row.data.date,description:row.data.description});
 return [...active.values()];
}
defineFlow('catalogo-competenze','18','Catalogo delle competenze',{
 view:['hr','manager'],create:['hr'],item:'aspettativa',display:['title','job','level','date'],
 description:'Definisci il livello atteso per ruolo e decorrenza sulla scala da 1 a 5.',
 fields:[field('title','Competenza'),choice('job','Ruolo professionale',()=>[...new Set(portalPeople.map(item=>item.job))]),field('level','Livello atteso','number',{min:1,max:5,integer:true}),effectiveDate,field('description','Comportamento atteso','textarea')],
 beforeCreate(data,state){if(ownRecords('catalogo-competenze',state).some(row=>row.data.job===data.job&&row.data.title===data.title&&row.data.date===data.date))throw Error('Esiste già una versione per ruolo e decorrenza.');},
 steps:[step('Bozza','Pubblicata','Pubblica aspettativa',['hr'])]
});
const growthEvidence=suiteWorkflows.get('evidenze');
growthEvidence.fields[0]=choice('title','Competenza',()=>[...new Set([...portalPerson('francesco').skills,...expectationsAt(portalPerson('francesco'),TimeVision.today,readSuite()).map(item=>item.skill)])]);
const verifyEvidence=growthEvidence.steps.find(item=>item.to==='Verificata');
verifyEvidence.fields=[field('score','Livello osservato (scala 1–5)','number',{min:1,max:5,integer:true}),field('assessment','Valutazione','textarea')];
verifyEvidence.apply=(row,values,state)=>{
 const person=portalPerson(row.data.person||'francesco');
 const expectation=expectationsAt(person,TimeVision.today,state).find(item=>item.skill===row.data.title);
 row.data.assessmentSnapshot={job:person.job,scale:'1–5',expected:expectation?.level??null,effective:expectation?.date??null,reviewed:TimeVision.today,reviewer:role};
 Object.assign(row.data,values);
};
function skillOverview(person,state){
 const available=expectationsAt(person,TimeVision.today,state);
 const rows=ownRecords('evidenze',state).filter(row=>(row.data.person||'francesco')===person.id);
 const rowsFor=skill=>rows.filter(row=>row.data.title===skill);
 const active=available.length?suiteTable('Livelli di competenza',['Competenza','Atteso','Ultima valutazione','Comportamento atteso'],available.map(item=>{
  const recent=rowsFor(item.skill).filter(row=>row.status==='Verificata'&&row.data.score!=null).sort((a,b)=>b.data.assessmentSnapshot.reviewed.localeCompare(a.data.assessmentSnapshot.reviewed))[0];
  return [portalEscape(item.skill),item.level+' / 5',recent?recent.data.score+' / 5':'Da valutare',portalEscape(item.description)];
 })):portalEmpty('Aspettative di ruolo non configurate per '+person.job+'.');
 const history=suiteList(rows.map(row=>{
  const data=row.data,snapshot=data.assessmentSnapshot;
  const measure=snapshot?' · '+snapshot.job+' · Scala '+snapshot.scale+' · Osservato '+data.score+' · Atteso '+(snapshot.expected??'non configurato'):'';
  return recordLink('evidenze',row,data.title)+'<span>'+portalEscape(portalDate(data.date)+' · '+row.status+measure)+'</span><p>'+portalEscape(data.assessment||data.evidence||'')+'</p>';
 }));
 return specialPanel('Competenze di '+portalEscape(person.name),active)+specialPanel('Evidenze e valutazioni',history,role==='employee'?suiteLink('evidenze','Proponi evidenza'):'');
}
defineScreen('matrice-competenze','18','Matrice competenze',['manager','hr'],id=>{
 const state=readSuite(),allowed=portalPeople.filter(person=>role==='hr'||person.manager==='giulia');
 if(id){
  const person=allowed.find(item=>item.id===id);
  return person?portalBack('moduli/matrice-competenze','Torna alla matrice')+skillOverview(person,state):suiteNoAccess();
 }
 return specialPanel('Persone e livelli attesi',suiteTable('Matrice competenze',['Persona','Ruolo','Competenze attese','Evidenze verificate'],allowed.map(person=>{
  const expectations=expectationsAt(person,TimeVision.today,state),verified=ownRecords('evidenze',state).filter(row=>(row.data.person||'francesco')===person.id&&row.status==='Verificata');
  return ['<a class="portal-inline-link" data-record-open href="#moduli/matrice-competenze/'+person.id+'">'+portalEscape(person.name)+'</a>',portalEscape(person.job),expectations.length||'Da configurare',verified.length];
 })),suiteLink('catalogo-competenze','Catalogo competenze'));
});
defineScreen('attestati','19','Registro delle certificazioni',peopleRoles,()=>{
 const state=readSuite(),person=portalPerson('francesco');
 if(role==='employee')return personalCertificates();
 const records=portalCourses.flatMap(course=>learningEditions(state,course).filter(item=>item.certificate).map(item=>[
  portalEscape(person.name),portalEscape(item.certificate.title),portalDate(item.certificate.issued),portalDate(item.certificate.expires),learningState(item)
 ]));
 return specialPanel('Attestati rilasciati',suiteTable('Registro attestati',['Persona','Corso','Rilascio','Scadenza','Stato'],records),suiteLink('richieste-formazione','Iscrizioni e rinnovi'));
});
peoplePages.crescita=(section,id)=>{
 const tabs=[['formazione','Formazione'],['certificazioni','Certificazioni'],['obiettivi','Obiettivi'],['competenze','Competenze'],['incontri','Incontri 1:1']];
 const views={formazione:learningCourses,certificazioni:personalCertificates,obiettivi:goals,competenze:()=>skillOverview(portalPerson('francesco'),readSuite()),incontri:meetings};
 const active=Object.hasOwn(views,section)?section:'formazione';
 return peopleWorkspace('Crescita e obiettivi','Formazione, competenze e sviluppo professionale.',portalTabs('crescita',tabs,active),views[active](id));
};
