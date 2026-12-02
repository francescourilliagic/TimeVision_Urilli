// I dati di ogni percorso sono una copia del modello al momento dell'assegnazione.
const hireTasks = [
 ['welcome','Indicazioni sul primo giorno','prehire',null,-14,[]],
 ['contact','Conferma del recapito','prehire','hr',-12,['welcome']],
 ['meeting','Appuntamento di benvenuto','tutor',null,-10,[]],
 ['site','Sede e postazione','hr',null,-7,[]],
 ['policy','Lettura del regolamento','prehire','hr',-3,['welcome']],
 ['device','Consegna del notebook','it',null,0,['site']],
 ['orientation','Incontro con il tutor','tutor',null,1,['meeting']]
];
const hireDemoId='demo-ingresso-riva';
function hireSubject(row){
 return row.data.subject || (row.id===hireDemoId?'adele':'');
}
function hireDue(date,offset){
 const d=new Date(date+'T12:00:00Z');
 d.setUTCDate(d.getUTCDate()+offset);
 return d.toISOString().slice(0,10);
}
function buildHireSnapshot(row,state,version='Base 1'){
 const isSeed=row.id===hireDemoId;
 const tasks=hireTasks.map(([id,title,owner,verifier,offset,needs],index)=>{
  const assigned=owner==='prehire'&&hireSubject(row)==='francesco'?'employee':owner;
  const item={id,title,owner:assigned,verifier,needs:[...needs],due:hireDue(row.data.date,offset),status:'Da fare'};
  if(isSeed&&index<4)item.status='Completata';
  if(isSeed&&id==='policy'&&state.preferences.prehire?.includes(2))item.status='In verifica';
  return item;
 });
 if(version==='Inserimento tecnico 2')tasks.push({id:'account',title:'Verifica accesso agli strumenti',owner:'it',
  verifier:null,needs:['device'],due:hireDue(row.data.date,1),status:'Da fare'});
 return {version,tasks,access:'Preboarding',regularFrom:row.data.date};
}
function hireSnapshot(row,state){
 return row.data.journey || buildHireSnapshot(row,state);
}
function assignedHire(row,actor){
 return actor==='prehire'?hireSubject(row)==='adele':actor==='employee'&&hireSubject(row)==='francesco';
}
function viewHire(row,actor){
 if(actor==='hr')return true;
 if(row.status==='Preparazione')return false;
 return assignedHire(row,actor)||['tutor','it'].includes(actor);
}
function taskVisible(row,task,actor){
 if(actor==='hr')return true;
 return (actor==='it'||actor==='tutor'||assignedHire(row,actor))&&(task.owner===actor||task.verifier===actor);
}
function taskReady(snapshot,task){
 return task.needs.every(id=>snapshot.tasks.some(item=>item.id===id&&item.status==='Completata'));
}
function taskCommand(row,snapshot,task,actor){
 if(!viewHire(row,actor)||!taskVisible(row,task,actor)||!taskReady(snapshot,task)||['Completato','Interrotto'].includes(row.status))return '';
 if(task.status==='Da fare'&&task.owner===actor)return 'Completa passo';
 if(task.status==='In verifica'&&task.verifier===actor)return 'Verifica passo';
 return '';
}
function hireChecklist(row,state=readSuite()){
 if(!viewHire(row,role))return suiteNoAccess();
 if(row.status==='Preparazione')return '<p>Assegna il modello per generare attività, responsabili e scadenze.</p>';
 const snapshot=hireSnapshot(row,state);
 const list=snapshot.tasks.filter(task=>taskVisible(row,task,role));
 const showOverall=role==='hr'||assignedHire(row,role);
 const count=showOverall?snapshot.tasks:list;
 const done=count.filter(t=>t.status==='Completata').length;
 return '<h3>'+ (showOverall?'Percorso di ingresso':'Attività assegnate')+'</h3>'+
  '<p>Modello '+portalEscape(snapshot.version)+' · Ingresso '+portalDate(row.data.date)+
  ' · Tutor '+portalEscape(portalPerson(row.data.tutor)?.name||'Da assegnare')+'</p>'+
  portalProgress(done,count.length,showOverall?'Avanzamento del percorso':'Avanzamento delle tue attività')+
  '<p>'+done+' di '+count.length+' completate'+(showOverall?' · Accesso '+portalEscape(snapshot.access):'')+'</p>'+
  suiteList(list.map(task=>{
   const action=taskCommand(row,snapshot,task,role);
   return '<strong>'+portalEscape(task.title)+'</strong>'+portalBadge(task.status,task.status==='Completata'?'green':'')+
    '<p>'+suiteRoles[task.owner]+' · Entro il '+portalDate(task.due)+(task.verifier?' · Verifica '+suiteRoles[task.verifier]:'')+
    (!taskReady(snapshot,task)?' · In attesa dei prerequisiti':'')+'</p>'+
    (task.id==='policy'?'<a class="outline" href="people/documenti/regolamento-esempio.pdf" target="_blank" rel="noopener">Apri regolamento</a>':'')+
    (task.evidence?'<p>'+portalEscape(task.evidence)+'</p>':'')+
    (action?specialButton(action,'hire-task',row.id+'|'+task.id+'|'+row.revision,'primary'):'');
  }));
}
const hireModule=suiteWorkflows.get('ingressi');
Object.assign(hireModule,{
 view:['hr','tutor','it','employee','prehire'],canSee:viewHire,mask:(row,actor)=>actor==='hr'?[]:['note','subject','template'],
 extras:row=>hireChecklist(row),
 steps:[
  step('Preparazione','Preboarding','Assegna percorso',['hr'],{fields:[
   choice('template','Modello',['Base 1','Inserimento tecnico 2']),
   choice('subject','Destinatario nel portale',[['adele','Adele Costa · preassunta'],['francesco','Francesco Urilli · dipendente'],['external','Solo gestione interna']])],
   apply(row,data,state){row.data.subject=data.subject;row.data.journey=buildHireSnapshot(row,state,data.template);}
  }),
  step('Preboarding','Ingresso','Conferma ingresso',['hr']),
  step('Ingresso','In corso','Avvia inserimento',['hr']),
  step('In corso','Completato','Concludi percorso',['hr'],{
   allow:row=>hireSnapshot(row,readSuite()).tasks.every(item=>item.status==='Completata')
  }),
  ...['Preboarding','Ingresso','In corso','Completato'].map(status=>
   step(status,status,'Autorizza accesso regolare',['hr'],{allow:row=>{
    const snapshot=hireSnapshot(row,readSuite());return snapshot.access==='Preboarding'&&TimeVision.today>=snapshot.regularFrom;
   },apply(row,fields,state){
    const snapshot=row.data.journey||=buildHireSnapshot(row,state);
    if(TimeVision.today<snapshot.regularFrom)throw Error('La decorrenza dell’accesso è futura.');
    snapshot.access='Regolare';snapshot.grantedAt=demoNow();
   }})
  )
 ]
});
suiteSpecial.get('preboarding').draw=function(id){
 const state=readSuite();
 const rows=ownRecords('ingressi',state).filter(row=>assignedHire(row,role)&&viewHire(row,role));
 const row=id?rows.find(item=>item.id===id):rows.length===1?rows[0]:null;
 if(row)return specialPanel(portalEscape(row.data.title),hireChecklist(row,state));
 if(id)return suiteNoAccess();
 return specialPanel('I tuoi percorsi',suiteList(rows.map(item=>recordLink('preboarding',item,item.data.title))));
};
suiteSpecialCommands.delete('prehire-task');
suiteCommand('hire-task',key=>{
 const [rowId,taskId,revision]=key.split('|'),state=readSuite();
 const row=ownRecords('ingressi',state).find(item=>item.id===rowId);
 if(!row||!viewHire(row,role))return;
 const snapshot=hireSnapshot(row,state),task=snapshot.tasks.find(item=>item.id===taskId);
 if(!task)return;
 const action=taskCommand(row,snapshot,task,role),actor=role;
 if(!action)return;
 const fields=action==='Verifica passo'?[]:task.id==='device'?[field('evidence','Codice inventario')]:
  task.id==='contact'?[field('evidence','Recapito per il primo giorno')]:[];
 openSuiteDialog(task.title,fields.length?fields.map(item=>inputMarkup(item)).join(''):'<p>Conferma il completamento del passaggio selezionato.</p>',
  action,form=>suiteCommit(latest=>{
   const record=ownRecords('ingressi',latest).find(item=>item.id===rowId);
   if(actor!==role||!record||record.revision!==Number(revision))throw Error('Il percorso è cambiato. Riapri il passo.');
   const current=record.data.journey||=buildHireSnapshot(record,latest),item=current.tasks.find(t=>t.id===taskId);
   if(!item||taskCommand(record,current,item,role)!==action)throw Error('Questo passo non è disponibile.');
   const data=parseSuiteFields(form,fields);
   if(data.evidence)item.evidence=data.evidence;
   item.status=action==='Verifica passo'||!item.verifier?'Completata':'In verifica';
   (item.history||=[]).push({action,actor,at:demoNow()});
   record.revision++;addSuiteEvent(latest,'ingressi',record.id,action);
   return {message:item.status==='In verifica'?'Passo inviato in verifica.':'Passo completato.'};
  }));
});

const documentSigner={employee:'francesco',manager:'giulia',hr:'elena'};
const signatureRoles=Object.keys(documentSigner);
const signerOptions=signatureRoles.map(actor=>[documentSigner[actor],portalPerson(documentSigner[actor]).name]);
const documentInfo=id=>portalDocuments.find(item=>item.id===id);
const publishedVersions=(doc,state=readSuite())=>[{version:doc.version,date:doc.date,base:true},...(state.preferences.documentVersions?.[doc.id]||[])];
const activeVersion=(doc,state=readSuite())=>publishedVersions(doc,state).at(-1);
function receiptAt(doc,store=peopleStore,version=activeVersion(doc).version){
 const known=store.documentReceipts?.[doc.id]?.find(item=>item.version===version&&item.person==='francesco');
 return known?.at || (version===doc.version ? store.documents[doc.id] : null) || null;
}
function documentFile(doc,version,download=false){
 const label=download?'Scarica PDF':'Apri PDF';
 if(version.base)return '<a class="outline" href="people/documenti/'+portalEscape(doc.file)+'" '+
  (download?'download':'target="_blank" rel="noopener"')+'>'+label+'</a>';
 return '<button type="button" class="outline" data-version-file="'+portalEscape(doc.id)+'" data-version="'+portalEscape(version.version)+
  '" data-download="'+(download?'true':'false')+'">'+label+'</button>';
}
function signerQueue(row){
 if(Array.isArray(row.data.signatures))return row.data.signatures;
 return [row.data.signer||'francesco',row.data.second].filter(Boolean).map(person=>({person,status:'In attesa'}));
}
function envelopeVisible(row,actor){
 return actor==='hr'||(row.status!=='Da inviare'&&signerQueue(row).some(item=>item.person===documentSigner[actor]));
}
function currentSigner(row,actor){
 return row.status==='In attesa'&&row.data.due>=TimeVision.today&&signerQueue(row).find(item=>item.status!=='Confermata')?.person===documentSigner[actor];
}
const envelopes=suiteWorkflows.get('firme');
const envelopeDoc=row=>documentInfo(row.data.documentId)||portalDocuments.find(doc=>doc.title===row.data.title);
const signatureDocChoices=()=>portalDocuments.filter(doc=>doc.tab!=='cedolini').map(doc=>[doc.title,doc.title+' · v'+activeVersion(doc).version]);
Object.assign(envelopes,{
 title:'Documenti e richieste di firma',item:'richiesta di firma',view:signatureRoles,canSee:envelopeVisible,
 description:'Pubblicazioni, firmatari e ordine delle conferme sui documenti di prova.',
 fields:[choice('title','Documento',signatureDocChoices),field('due','Scadenza','date'),choice('signer','Primo firmatario',signerOptions),
  choice('second','Secondo firmatario',signerOptions,{optional:true})],
 display:['title','due','signer'],
 beforeCreate(data,state){
  if(data.second&&data.second===data.signer)throw Error('Scegli due firmatari diversi.');
  if(data.due<TimeVision.today)throw Error('La scadenza deve essere odierna o futura.');
  const doc=portalDocuments.find(item=>item.title===data.title);
  if(!doc||doc.tab==='cedolini')throw Error('Documento non disponibile.');
  data.documentId=doc.id;data.version=activeVersion(doc,state).version;
 },
 editableStages:['Da inviare'],
 steps:[
  step('Da inviare','In attesa','Avvia sequenza',['hr'],{apply(row,values,state){
   const doc=envelopeDoc(row);
   if(!doc||row.data.version!==activeVersion(doc,state).version)throw Error('Il documento è cambiato. Aggiorna la bozza con la versione pubblicata.');
   if(row.data.due<TimeVision.today)throw Error('La scadenza è trascorsa.');
   row.data.signatures=signerQueue(row);row.data.sentAt=demoNow();
  }}),
  step('In attesa','In attesa','Conferma firma simulata',signatureRoles,{allow:currentSigner,apply(row){
   const seq=row.data.signatures||=signerQueue(row),item=seq.find(s=>s.status!=='Confermata');
   item.status='Confermata';item.at=demoNow();
   return seq.every(s=>s.status==='Confermata')?'Sequenza confermata in simulazione':'In attesa';
  }}),
  step('In attesa','Rifiutata','Rifiuta richiesta',signatureRoles,{allow:currentSigner,fields:[decisionReason],apply(row,data){
   const seq=row.data.signatures||=signerQueue(row),item=seq.find(s=>s.status!=='Confermata');
   item.status='Rifiutata';item.at=demoNow();row.data.reason=data.reason;
  }}),
  step('In attesa','In attesa','Registra errore di verifica',['hr'],{fields:[decisionReason],apply(row,data){
   (row.data.failures||=[]).push({at:demoNow(),reason:data.reason});
  }}),
  step('In attesa','Scaduta','Chiudi richiesta scaduta',['hr'],{allow:row=>row.data.due<TimeVision.today})
 ],
 extras(row){
  const doc=envelopeDoc(row),version=doc&&publishedVersions(doc).find(v=>v.version===row.data.version);
  return '<h3>Ordine dei firmatari</h3>'+suiteList(signerQueue(row).map((item,index)=>
   '<strong>'+(index+1)+'. '+portalEscape(portalPerson(item.person)?.name||item.person)+'</strong>'+portalBadge(item.status)+
   (item.at?'<small>'+portalLabelDate(item.at)+'</small>':'')))+
   '<p>Versione '+portalEscape(row.data.version||'non indicata')+' · Conferme simulate nel portale</p>'+
   (version?documentFile(doc,version):'')+
   (row.data.reason?'<p>Motivo del rifiuto · '+portalEscape(row.data.reason)+'</p>':'')+
   (row.data.failures?.length?'<p>Ultimo errore · '+portalEscape(row.data.failures.at(-1).reason)+'</p>':'');
 },
 summary:()=>role==='hr'?specialPanel('Versioni pubblicate',suiteList(portalDocuments.map(doc=>{
  const version=activeVersion(doc);
  return '<strong>'+portalEscape(doc.title)+'</strong><span>v'+portalEscape(version.version)+'</span>'+
   specialButton('Pubblica versione','publish-version',doc.id);
 }))):''
});
suiteCommand('publish-version',id=>{
 const doc=documentInfo(id);
 if(!doc||role!=='hr')return;
 const previous=activeVersion(doc).version;
 openSuiteDialog('Nuova versione · '+doc.title,
  '<p>Versione attuale '+portalEscape(previous)+'</p>'+inputMarkup(field('version','Numero o codice versione'))+
  '<label>Documento PDF fino a 1 MB<input type="file" name="file" accept="application/pdf,.pdf" required></label>',
  'Pubblica versione',async form=>{
   const file=form.get('file'),version=String(form.get('version')||'').trim();
   if(!version||version.length>60)throw Error('Indica un codice versione da 1 a 60 caratteri.');
   if(!file||!file.size||file.size>1024*1024||await file.slice(0,5).text()!=='%PDF-')throw Error('Seleziona un PDF valido entro 1 MB.');
   const data=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);
    reader.onerror=()=>reject(Error('Impossibile leggere il file.'));reader.readAsDataURL(file);});
   return suiteCommit(state=>{
    if(role!=='hr'||activeVersion(doc,state).version!==previous)throw Error('La versione pubblicata o il contesto è cambiato.');
    if(publishedVersions(doc,state).some(v=>v.version===version))throw Error('Il codice versione è già presente.');
    const versions=state.preferences.documentVersions||={};
    (versions[doc.id]||=[]).push({version,date:TimeVision.today,publishedAt:demoNow(),name:file.name,data});
    addSuiteEvent(state,'firme',doc.id,'Pubblicazione versione '+version);
    return {message:'Versione pubblicata per i destinatari del documento.'};
   });
  });
});
document.addEventListener('click',event=>{
 const control=event.target.closest('[data-version-file]');
 if(!control)return;
 const doc=documentInfo(control.dataset.versionFile);
 if(!doc)return;
 const state=readSuite(),version=publishedVersions(doc,state).find(v=>v.version===control.dataset.version);
 const authorized=role==='hr'||role==='employee'||ownRecords('firme',state).some(row=>
  envelopeDoc(row)?.id===doc.id&&row.data.version===version?.version&&envelopeVisible(row,role));
 if(!authorized||!version?.data)return;
 const binary=atob(version.data.slice(version.data.indexOf(',')+1));
 const bytes=Uint8Array.from(binary,character=>character.charCodeAt(0));
 const object=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'}));
 const link=document.createElement('a');link.href=object;
 if(control.dataset.download==='true')link.download=version.name||'documento.pdf';
 else{link.target='_blank';link.rel='noopener';}
 link.click();setTimeout(()=>URL.revokeObjectURL(object),60000);
});
function documentEnvelopes(doc){
 const rows=ownRecords('firme').filter(row=>envelopeDoc(row)?.id===doc.id&&envelopeVisible(row,role));
 return rows.length?specialPanel('Richieste di firma',suiteList(rows.map(row=>
  recordLink('firme',row,'Versione '+row.data.version+' · '+row.status)))):'';
}
function employeeHireLinks(){
 const rows=ownRecords('ingressi').filter(row=>assignedHire(row,'employee')&&viewHire(row,'employee'));
 return rows.length?specialPanel('Percorsi assegnati da HR',suiteList(rows.map(row=>recordLink('ingressi',row,row.data.title+' · '+row.status)))):'';
}
