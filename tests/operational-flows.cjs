const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');

(async()=>{
 const browser=await chromium.launch({channel:process.env.PLAYWRIGHT_CHANNEL||'chrome',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:900}});
  const errors=[],checks=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.setDefaultTimeout(6500);
  const root=process.argv[2]||pathToFileURL(path.join(__dirname,'../dist/index.html')).href;
  await page.goto(root);
  const dialog=page.locator('#suite-dialog');
  async function open(hash){
   await page.evaluate(hash=>{if(location.hash!==hash)location.hash=hash;},hash);
   await page.waitForFunction(hash=>{
    return location.hash===hash&&document.querySelector('#main')?.dataset.workspaceRoute===hash.slice(1);
   },hash);
  }
  async function selectRole(actor){await page.selectOption('#role',actor);}
  async function go(actor,hash){await selectRole(actor);await open(hash);}
  async function fill(values){
   for(const [name,value] of Object.entries(values)){
    const input=dialog.locator(`[name="${name}"]`);
    if(await input.evaluate(control=>control.tagName)==='SELECT')await input.selectOption(String(value));
    else if(await input.getAttribute('type')==='date')await input.evaluate((control,date)=>{control.value=date;control.dispatchEvent(new Event('input',{bubbles:true}));},String(value));
    else await input.fill(String(value));
   }
  }
  const submit=()=>dialog.locator('button[type=submit]').click();
  async function confirm(action,fields={}){
   await page.getByRole('button',{name:action,exact:true}).click();
   await fill(fields);
   await submit();
   await dialog.waitFor({state:'hidden'});
  }
  async function create(actor,module,values){
   await go(actor,'#moduli/'+module);
   await page.locator('[data-suite-create]').click();
   await fill(values);
   await submit();
   await dialog.waitFor({state:'hidden'});
   await page.waitForFunction(module=>location.hash.startsWith('#moduli/'+module+'/'),module);
   return new URL(page.url()).hash;
  }
  const title=()=>page.locator('#main h1').innerText();
  const has=async (selector,pattern)=>assert.match(await page.locator(selector).innerText(),pattern);

  await go('employee','#moduli/tesoreria');
  assert.equal(await title(),'Accesso limitato');
  await go('prehire','#persone/organigramma');
  assert.equal(await title(),'Accesso limitato');
  await open('#home');
  await page.getByText(/4 di 7 completate/).first().waitFor();
  assert.equal(await page.getByRole('link',{name:'Timesheet',exact:true}).count(),0);
  await go('admin','#moduli/canale');
  assert.equal(await title(),'Accesso limitato');
  checks.push('perimetro su URL diretti e preboarding separato');

  const order=await create('employee','acquisti',{title:'Notebook laboratorio',supplier:'Dispositivi Nord · demo',quantity:8,price:243.45,motivation:'Test di ricezione'});
  await confirm('Invia richiesta');
  assert.equal(await page.getByRole('button',{name:'Approva richiesta',exact:true}).count(),0);
  await go('finance',order);
  await confirm('Approva richiesta');
  await go('procurement',order);
  await confirm('Registra ordine demo');
  await confirm('Registra ricezione',{received:4,deliveryRef:'CONSEGNA-A',date:'2026-11-18'});
  await has('.suite-detail-grid',/Residuo 4/);
  await page.getByRole('button',{name:'Registra ricezione',exact:true}).click();
  await fill({received:5,deliveryRef:'CONSEGNA-B',date:'2026-11-19'});
  await submit();
  await dialog.getByRole('alert').getByText(/supera il residuo/).waitFor();
  await dialog.getByRole('button',{name:'Annulla',exact:true}).click();
  await confirm('Registra ricezione',{received:4,deliveryRef:'CONSEGNA-B',date:'2026-11-19'});
  await has('.suite-detail-grid',/Residuo 0/);
  assert.equal(await page.getByRole('button',{name:'Registra ordine demo',exact:true}).count(),0);
  await open('#moduli/acquisti');
  await page.getByRole('button',{name:'Ordini',exact:true}).click();
  await page.locator('[data-suite-row]').filter({hasText:'Notebook laboratorio'}).waitFor();
  await page.getByRole('button',{name:'Ricezioni',exact:true}).click();
  await page.locator('[data-suite-row]').filter({hasText:'Notebook laboratorio'}).waitFor();
  checks.push('E2E-17 ordine unico, due consegne e residuo verificato');

  const vacancy=await create('recruiter','recruiting',{title:'Ada Fixture',vacancy:'Consulente junior',source:'Pipeline demo'});
  await confirm('Avvia screening');
  await confirm('Passa a colloqui');
  await confirm('Prepara offerta',{deadline:'2026-12-20'});
  await go('hr',vacancy);
  await confirm('Trasferisci al preboarding',{date:'2026-12-22',tutor:'giulia'});
  await page.getByRole('link',{name:'Apri percorso d’ingresso'}).click();
  await page.locator('#main h1').filter({hasText:'Ingressi e preboarding'}).waitFor();
  await has('.suite-detail-grid',/Ada Fixture[\s\S]*Preparazione/);
  checks.push('candidatura trasferita al percorso HR una volta');

  const variation=await create('employee','variazioni-assenze',{title:'l2',change:'Spostamento',from:'2026-11-25',to:'2026-11-25',reason:'Controllo riconciliazione'});
  assert.equal(await page.evaluate(()=>TimeVision.accounting('2026-11-18').absenceHours),2);
  await go('manager',variation);
  await confirm('Approva e aggiorna assenza');
  assert.equal(await page.evaluate(()=>TimeVision.accounting('2026-11-18').absenceHours),0);
  assert.equal(await page.evaluate(()=>TimeVision.accounting('2026-11-25').absenceHours),2);
  assert.equal(await page.getByRole('button',{name:'Approva e aggiorna assenza'}).count(),0);
  checks.push('variazione approvata aggiorna i due giorni senza duplicare ore');

  const exit=await create('hr','uscite',{title:'Uscita',person:'marco',date:'2026-12-21',handover:'Piano HR riservato'});
  await confirm('Attiva piano');
  await go('it',exit);
  assert.equal(await page.getByText('Piano HR riservato',{exact:true}).count(),0);
  await confirm('Registra riconsegna');
  await confirm('Registra esito simulato',{result:'Errore',reference:'ID-SIM-1'});
  await go('hr',exit);
  await has('.suite-detail-grid',/Errore servizi/);
  assert.equal(await page.getByRole('button',{name:'Finalizza piano',exact:true}).count(),0);
  checks.push('E2E-18 errore servizi impedisce finalizzazione offboarding');

  const payment=await create('finance','tesoreria',{title:'Beta Test Srl',account:'Tesoreria EUR · Demo A',amount:100,document:'BETA-D10'});
  await confirm('Sottoponi autorizzazione');
  assert.equal(await page.getByRole('button',{name:'Autorizza simulazione',exact:true}).count(),0);
  await go('director',payment);
  await confirm('Autorizza simulazione');
  await go('finance',payment);
  await confirm('Avvia simulazione');
  await confirm('Registra risposta del simulatore',{result:'Errore simulazione'});
  await has('.suite-detail-grid',/Errore simulazione/);
  await confirm('Registra risposta del simulatore',{result:'Confermata in demo'});
  await has('.suite-detail-grid',/Confermata in demo/);
  assert.equal(await page.getByRole('button',{name:'Avvia simulazione',exact:true}).count(),0);
  checks.push('autorizzazione distinta da simulazione e risultato di tesoreria');

  const incentive=await create('hr','incentivi',{title:'Piano demo 70/30',period:'2026-11',base:3000,weightA:70,weightB:30,payoutA:80,payoutB:40});
  await confirm('Verifica pesi e attiva');
  await go('finance',incentive);
  await confirm('Consolida risultato demo');
  await has('.suite-detail-grid',/Snapshot consolidato · 2\.040,00/);
  checks.push('scheda 44 payout demo 2.040 EUR consolidato');

  await go('hr','#moduli/sondaggi/demo-enps');
  await has('.suite-content',/sotto la soglia/);
  assert.equal(await page.getByText('eNPS',{exact:true}).count(),0);
  await go('employee','#moduli/sondaggi/demo-enps');
  await confirm('Rispondi',{score:10});
  await has('.suite-content',/Risposta registrata/);
  await go('hr','#moduli/sondaggi/demo-enps');
  await has('.suite-metrics',/Risposte\s*3[\s\S]*eNPS\s*33/);
  checks.push('E2E-12 soppressione prima della soglia e aggregazione dopo il voto');

  await go('finance','#moduli/report/demo-report-costi');
  await page.getByRole('button',{name:'Condividi report'}).click();
  await fill({recipient:'manager'});await submit();
  await dialog.getByRole('alert').getByText(/non ha accesso/).waitFor();
  await fill({recipient:'director'});await submit();await dialog.waitFor({state:'hidden'});
  await go('manager','#moduli/report/demo-report-costi');
  assert.equal(await page.getByRole('button',{name:'Esporta riepilogo CSV'}).count(),0);
  await go('director','#moduli/report/demo-report-costi');
  await has('.suite-metrics',/1\.320,00/);
  await go('employee','#moduli/assistente');
  await page.locator('#suite-knowledge input').fill('Verifica tecnica dispositivo');
  await page.getByRole('button',{name:'Cerca nelle fonti'}).click();
  await has('.suite-content',/Fonti insufficienti/);
  await go('it','#moduli/assistente');
  await page.locator('#suite-knowledge input').fill('Verifica tecnica dispositivo');
  await page.getByRole('button',{name:'Cerca nelle fonti'}).click();
  await page.getByRole('link',{name:'Verifica tecnica dispositivo demo'}).waitFor();
  checks.push('E2E-11 ed E2E-13 fonti e report limitati al contesto');

  await go('admin','#moduli/import');
  await confirm('Prepara import',{csv:'id;tipo;etichetta\nBC01;team;Business Central'});
  await has('.suite-content',/1 righe valide/);
  assert.equal(await page.evaluate(()=>(JSON.parse(localStorage.getItem('timevision-factorial-demo-v1')).tables['catalogo-import']||[]).length),0);
  await confirm('Conferma import locale');
  assert.equal(await page.evaluate(()=>(JSON.parse(localStorage.getItem('timevision-factorial-demo-v1')).tables['catalogo-import']||[]).length),1);
  await open('#moduli/import');
  await confirm('Prepara import',{csv:'id;tipo;etichetta\nBC01;team;Business Central'});
  await confirm('Conferma import locale');
  await has('.suite-content',/Già acquisita/);
  assert.equal(await page.evaluate(()=>(JSON.parse(localStorage.getItem('timevision-factorial-demo-v1')).tables['catalogo-import']||[]).length),1);
  checks.push('anteprima non importa, reinvio deduplicato');

  const workflow=await create('admin','workflow',{title:'Dotazione nuova',version:'1',tasks:'order|Predisponi notebook|it|\nverify|Conferma consegna|hr|order'});
  await confirm('Pubblica modello');
  const template=workflow.split('/').at(-1);
  await open('#moduli/esecuzioni');
  await confirm('Avvia processo',{template,reference:'INGRESSO-TEST'});
  await page.waitForFunction(()=>/^#moduli\/esecuzioni\/.+/.test(location.hash));
  const run=new URL(page.url()).hash;
  await go('hr',run);
  await has('.suite-content',/In attesa prerequisiti/);
  await go('it',run);
  await confirm('Completa attività');
  await go('hr',run);
  await confirm('Completa attività');
  await has('.suite-content',/Completata/);
  checks.push('modello workflow pubblicato con prerequisiti e assegnatari');

  const cycle=await create('hr','cicli-retributivi',{title:'Ciclo demo novembre',period:'2026-11',deadline:'2026-12-05'});
  await confirm('Apri raccolta');
  const proposal=await create('manager','revisioni',{title:'Promozione',person:'luca',cycle:cycle.split('/').at(-1),amount:1800,date:'2027-01-01',motivation:'Scenario retributivo demo'});
  await confirm('Modifica bozza',{amount:1950});
  await confirm('Presenta proposta');
  await go('hr',cycle);
  await confirm('Chiudi raccolta e avvia revisione');
  await page.getByRole('button',{name:'Verifica decisioni'}).click();
  await submit();await dialog.getByRole('alert').getByText(/tutti gli esiti/).waitFor();
  await dialog.getByRole('button',{name:'Annulla',exact:true}).click();
  await go('director',proposal);
  await confirm('Approva proposta');
  await go('hr',cycle);
  await confirm('Verifica decisioni');
  await confirm('Finalizza ciclo demo',{confirm:'Verificati'});
  await go('manager',proposal);
  await has('.suite-detail-grid',/Finalizzata in demo[\s\S]*1\.950,00/);
  checks.push('ciclo salariale con esiti obbligatori e finalizzazione distinta');

  const schema=await create('admin','configurabili',{title:'Distanza sede demo',key:'distance_demo',type:'Testo',version:'1',purpose:'Test migrazione'});
  await confirm('Pubblica schema');
  const schemaId=schema.split('/').at(-1);
  await go('hr','#moduli/dati-personalizzati/'+schemaId);
  await confirm('Registra valore',{person:'sara',value:'12'});
  const migration=await create('admin','migrazione-campi',{schema:schemaId,newType:'Numero',version:'2'});
  await confirm('Calcola anteprima');
  await has('.suite-detail-grid',/Valida[\s\S]*12/);
  await confirm('Applica nuova versione');
  const schemas=await page.evaluate(()=>JSON.parse(localStorage.getItem('timevision-factorial-demo-v1')).tables.configurabili.filter(row=>row.data.key==='distance_demo').map(row=>[row.status,row.data.type]));
  assert.deepEqual(schemas,[['Pubblicato','Numero'],['Ritirato','Testo']]);
  const values=await page.evaluate(()=>JSON.parse(localStorage.getItem('timevision-factorial-demo-v1')).tables['dati-personalizzati'].map(row=>row.data.value));
  assert.deepEqual(values,[12,'12']);
  checks.push('migrazione esplicita con nuova versione e storico preservato');

  await go('employee','#moduli/notifiche');
  await confirm('Configura preferenze',{area:'12',enabled:'Nascondi',reminder:'16:30'});
  await confirm('Configura preferenze',{area:'25',enabled:'Nascondi'});
  assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('timevision-factorial-demo-v1')).preferences.employee.hidden),['12','25']);
  await page.evaluate(()=>{
   const state=TimeVision.snapshot(),period=TimeVision.period(TimeVision.today);
   state.periodSubmissions[period.start]={start:period.start,end:period.end,status:'In approvazione',hours:period.recorded};
   localStorage.setItem('timevision-demo-v1',JSON.stringify(state));
  });
  await page.reload();
  await confirm('Prova controllo di chiusura');
  await has('#people-feedback',/Promemoria omesso/);
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('timevision-factorial-demo-v1')).preferences.employee.reminders?.length||0),0);
  checks.push('E2E-14 preferenze indipendenti e promemoria omesso dopo l’invio');

  await go('employee','#moduli/catalogo-non-valido');
  assert.equal(await title(),'Accesso limitato');
  for(const width of [1440,768,390,320]){
   await page.setViewportSize({width,height:920});
   for(const [actor,hash] of [['employee','#moduli'],['hr',vacancy],['procurement',order],['hr','#moduli/sondaggi/demo-enps'],['admin','#moduli/audit']]){
    await go(actor,hash);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,actor+' '+hash+' '+width);
   }
  }
  if(process.env.TV_SCREENSHOTS){
   for(const [actor,hash,width,filename] of [
    ['hr','#moduli',1440,'suite-moduli.png'],
    ['recruiter','#moduli/recruiting',1440,'suite-recruiting.png'],
    ['procurement',order,1440,'suite-ordine.png'],
    ['employee','#moduli',390,'suite-mobile.png']
   ]){
    await page.setViewportSize({width,height:900});
    await go(actor,hash);
    await page.screenshot({path:path.join(process.env.TV_SCREENSHOTS,filename),fullPage:true});
   }
  }
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({checks,errors}));
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
