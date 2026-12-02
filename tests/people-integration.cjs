const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const http=require('node:http');
const path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=path.resolve(__dirname,'../dist');
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.pdf':'application/pdf'};
const server=http.createServer(async (request,response)=>{
 try{
  const url=new URL(request.url,'http://localhost');
  const filename=url.pathname.endsWith('/')?url.pathname+'index.html':url.pathname;
  const file=path.resolve(root,'.'+decodeURIComponent(filename));
  if(!file.startsWith(root+path.sep))throw Error('Invalid path');
  response.setHeader('Content-Type',types[path.extname(file)]||'application/octet-stream');
  const source=await fs.readFile(file);
  if(path.basename(file)==='people-workspace.js'){
   // Expose the entitlement registry in the test server only.
   const audit='window.navigationAudit=()=>[...new Set([...suiteWorkflows.values(),...suiteSpecial.values()].filter(module=>canViewModule(module)).map(module=>canonicalMenuPath("moduli/"+module.id)))];';
   return response.end(source.toString().replace(/\}\)\(\);\s*$/,audit+'})();'));
  }
  response.end(source);
 }catch{response.statusCode=404;response.end();}
});

(async()=>{
 await new Promise((resolve,reject)=>server.once('error',reject).listen(0,'127.0.0.1',resolve));
 const origin='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({channel:process.env.PLAYWRIGHT_CHANNEL||'chrome',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:900}});
  const errors=[];page.on('pageerror',error=>{errors.push(error.message);console.error(error.stack);});
  page.setDefaultTimeout(6500);
  await page.goto(origin+'/index.html');
  await page.locator('#home-performance').waitFor();
  const trend=page.locator('.monthly-trend');
  assert.equal(await trend.locator('.line-axis text').last().textContent(),'100%');
  assert.ok(Number(await trend.locator('.line-target').getAttribute('y1'))>Number(await trend.locator('.line-grid line').last().getAttribute('y1')));
  assert.equal(await trend.locator('.line-series').count(),1);
  assert.match(await trend.locator('.line-charge-value').textContent(),/^[\d,.]+%$/);
  assert.match(await trend.locator('.line-uncharge-value').textContent(),/^[\d,.]+%$/);
  for(const width of [1440,1080]){
   await page.setViewportSize({width,height:900});
   await page.waitForFunction(()=>{
    const svg=document.querySelector('#monthly-trend svg');
    if(!svg)return false;
    const transform=svg.getScreenCTM();
    return Math.abs(transform.a-transform.d)<.01&&Math.abs(svg.viewBox.baseVal.width-svg.clientWidth)<1;
   });
  }
  await page.setViewportSize({width:1440,height:900});
  const roleButton=page.locator('.tv-role .tv-select-trigger');
  await roleButton.click();
  await page.getByRole('listbox').getByRole('option',{name:'Responsabile',exact:true}).click();
  await page.getByRole('heading',{name:'Il mio team',exact:true}).waitFor();
  await page.selectOption('#role','prehire');
  const completeStep=page.getByRole('button',{name:'Completa passo',exact:true}).first();
  await completeStep.waitFor();
  assert.match(await completeStep.evaluate(el=>getComputedStyle(el).backgroundImage),/linear-gradient/);
  await completeStep.click();
  const confirmStep=page.locator('#suite-dialog [type=submit]');
  assert.match(await confirmStep.evaluate(el=>getComputedStyle(el).backgroundImage),/linear-gradient/);
  await page.locator('#suite-dialog').getByRole('button',{name:'Annulla',exact:true}).click();
  await page.selectOption('#role','manager');

  await roleButton.click();
  await page.keyboard.press('Escape');
  assert.equal(await roleButton.getAttribute('aria-expanded'),'false');
  await roleButton.click();
  await page.getByRole('listbox').getByRole('option',{name:'Dipendente',exact:true}).click();
  await page.evaluate(()=>location.hash='crescita/incontri');
  await page.getByRole('button',{name:'Prepara 1:1',exact:true}).click();
  const meeting=page.locator('#people-dialog');
  assert.equal(await meeting.getByRole('button',{name:'Chiudi',exact:true}).locator('svg path').count(),1);
  assert.match(await meeting.locator('[type=submit]').evaluate(el=>getComputedStyle(el).backgroundImage),/linear-gradient/);
  await meeting.getByRole('button',{name:'Chiudi',exact:true}).click();
  assert.equal(await meeting.isVisible(),false);
  await page.evaluate(()=>location.hash='moduli/carte');
  await page.locator('[data-suite-create]').click();
  const cardForm=page.locator('#suite-dialog');
  assert.equal(await cardForm.getByRole('button',{name:'Chiudi',exact:true}).locator('svg path').count(),1);
  await cardForm.locator('.tv-select-trigger').first().click();
  await page.getByRole('listbox').getByRole('option',{name:'Virtuale di progetto',exact:true}).click();
  await cardForm.locator('.tv-date-trigger:not(.tv-select-trigger)').click();
  const calendar=cardForm.locator('.tv-calendar-popover');
  await calendar.locator('[data-calendar-date]:not(:disabled)').first().click();
  assert.ok(await cardForm.locator('input[name=due]').inputValue());
  await cardForm.getByRole('button',{name:'Annulla'}).click();
  await page.evaluate(()=>location.hash='stats');
  await page.locator('#home-performance').waitFor();
  await page.selectOption('#role','project');
  await page.locator('#tv-navigation').getByRole('link',{name:'Sviluppo e formazione',exact:true}).first().click();
  await page.getByRole('table',{name:'Registro sondaggi'}).waitFor();
  await page.locator('[data-project-survey-search]').fill('Clima');
  await page.getByRole('link',{name:'Clima e modalità di lavoro',exact:true}).click();
  await page.getByRole('button',{name:'Risultati',exact:true}).click();
  await page.getByRole('heading',{name:'Quale modalità di lavoro preferisci?'}).waitFor();
  assert.equal(await page.locator('[data-project-survey-search]').inputValue(),'Clima');
  await page.getByRole('link',{name:'Formazione',exact:true}).click();
  await page.locator('.table-wrap[aria-label="Sviluppo delle persone assegnate"]').waitFor();
  await page.getByText('Viola Greco',{exact:true}).first().waitFor();
  await page.selectOption('#role','employee');
  await page.evaluate(()=>location.hash='stats');
  await page.locator('#home-performance').waitFor();
  await page.evaluate(()=>location.hash='documenti');
  const lastDoc=page.getByRole('link',{name:/Verbale di consegna dotazioni/});
  await lastDoc.hover();
  const bottomEdge=await lastDoc.evaluate(row=>[
   row.closest('.panel').getBoundingClientRect().bottom-row.getBoundingClientRect().bottom,
   getComputedStyle(row).borderBottomLeftRadius,
   getComputedStyle(row).borderBottomWidth
  ]);
  assert.deepEqual(bottomEdge,[1,'13px','0px']);
  await page.evaluate(()=>location.hash='documenti/personali/contract');
  await page.getByRole('region',{name:'Dettaglio',exact:true}).getByRole('link',{name:/Apri PDF/}).waitFor();
  await page.getByRole('region',{name:'Elenco',exact:true}).getByRole('link',{name:/Contratto di lavoro/}).waitFor();
  const selectedDoc=page.locator('.tv-operational-list a.action-row[aria-current="page"]');
  await selectedDoc.hover();
  assert.equal(await selectedDoc.evaluate(el=>getComputedStyle(el).borderTopLeftRadius),'0px');
  assert.equal(await selectedDoc.evaluate(el=>getComputedStyle(el).boxShadow),'none');
  await page.getByRole('link',{name:'Chiudi dettaglio',exact:true}).click();
  assert.equal(await page.locator('.tv-operational-inspector').count(),0);
  await page.evaluate(()=>location.hash='stats');
  await page.locator('#home-performance').waitFor();
  await page.evaluate(()=>location.hash='absences');
  const absenceRow=page.locator('.desktop-record-table tbody tr').first();
  await absenceRow.hover();
  const absenceFill=await absenceRow.evaluate(row=>getComputedStyle(row).backgroundColor);
  assert.notEqual(absenceFill,'rgba(0, 0, 0, 0)');
  assert.match(await absenceRow.getAttribute('class'),/tv-record-row/);
  await absenceRow.locator('td').nth(1).click();
  await page.locator('.desktop-inspector').waitFor();
  await page.evaluate(()=>location.hash='moduli/sondaggi');
  const survey=page.locator('.suite-list > li.tv-record-row').first();
  await survey.click();
  await page.locator('.tv-operational-inspector').waitFor();

  await page.evaluate(()=>location.hash='persone');
  const davide=page.getByRole('row').filter({hasText:'Davide Costa'});
  await davide.hover();
  assert.equal(await davide.evaluate(row=>getComputedStyle(row).backgroundColor),absenceFill);
  await davide.click();
  await page.locator('.tv-operational-inspector').getByRole('heading',{name:'Davide Costa'}).waitFor();
  await page.evaluate(()=>location.hash='persone/onboarding');
  const onboarding=page.locator('a.action-row[href^="#persone/onboarding/"]').first();
  await onboarding.hover();
  const geometry=await onboarding.evaluate(row=>{
   const panel=row.closest('.panel').getBoundingClientRect(),box=row.getBoundingClientRect();
   return [box.left-panel.left,panel.right-box.right,getComputedStyle(row).backgroundColor];
  });
  assert.deepEqual(geometry,[1,1,absenceFill]);
  await page.evaluate(()=>location.hash='persone/organigramma');
  await page.locator('.tv-org-children').getByRole('link',{name:/Francesco Urilli/}).click();
  await page.locator('.tv-org-ancestors').getByRole('link',{name:/Giulia Rossi/}).waitFor();
  await page.locator('.tv-org-ancestors').getByRole('link',{name:/Giulia Rossi/}).click();
  await page.getByRole('heading',{name:/Riporti diretti/}).waitFor();
  await page.getByRole('link',{name:'Apri scheda persona'}).click();
  await page.locator('.tv-operational-inspector').getByRole('heading',{name:'Giulia Rossi'}).waitFor();
  await page.evaluate(()=>location.hash='stats');
  await page.locator('#home-performance').waitFor();
  const base=await page.evaluate(()=>{
   const totals=TimeVisionData.chargeability(db,2026);
   return {total:totals.annual.percent,day:homeReferenceDay(),entries:db.entries.map(item=>item.id),nov:totals.months[10]};
  });
  assert.ok(base.nov.projects.some(row=>row.project==='Assenze approvate'&&row.hours===10));
  assert.match(await page.locator('#home-performance').innerText(),/Dalle ore del Timesheet/);
  assert.ok(await page.locator('#home-performance .metric-main strong').first().innerText());
  await page.getByRole('link',{name:'Cerca funzioni',exact:true}).click();
  await page.getByRole('heading',{name:'Cerca funzioni'}).waitFor();
  const snapshot=await page.evaluate(()=>{
   const db=TimeVision.snapshot(),report=TimeVision.chargeability(2026);
   return {total:report.annual.percent,entries:db.entries.map(item=>item.id),day:TimeVision.today,
    clients:TimeVisionData.clients.map(item=>item.id),regions:document.querySelector('#role').length};
  });
  assert.deepEqual(snapshot.entries,base.entries);
  assert.equal(snapshot.day,base.day);
  assert.equal(snapshot.total,base.total);
  assert.ok(snapshot.clients.includes('blueice'));assert.equal(snapshot.regions,14);
  const roles=await page.locator('#role option').evaluateAll(nodes=>nodes.map(n=>n.value));
  for(const [actor,module] of [['manager','performance'],['hr','performance'],['it','inventario']]){
   await page.selectOption('#role',actor);
   await page.evaluate(id=>{location.hash='moduli/'+id;},module);
   const register=page.locator(`[data-workspace-route="moduli/${module}"] .panel > .table-wrap tr.tv-record-row`).first();
   await register.hover();
   const edges=await register.evaluate(row=>{
    const panel=row.closest('.panel').getBoundingClientRect(),box=row.getBoundingClientRect();
    return [box.left-panel.left,panel.right-box.right,getComputedStyle(row).backgroundColor];
   });
   assert.deepEqual(edges,[1,1,absenceFill],actor+' '+module);
  }
  await page.getByRole('link',{name:'Cerca funzioni',exact:true}).click();
  await page.selectOption('#role','hr');
  await page.evaluate(()=>location.hash='moduli/albero-professionale');
  for(const name of ['Business Central','Consulente Business Central','Consultant']){
   await page.locator('.tv-profession-tree .tv-org-children').getByRole('button',{name:new RegExp(name)}).first().click();
   if(name==='Business Central')await page.locator('.tv-profession-tree .tv-org-children').getByRole('button',{name:/Finance e Operations/}).click();
  }
  await page.getByRole('link',{name:'Apri profilo professionale'}).click();
  await page.getByRole('heading',{name:'Aspettative e provenienza'}).waitFor();
  await page.getByRole('link',{name:'Torna all’albero',exact:true}).click();
  await page.getByRole('link',{name:'Cerca funzioni',exact:true}).click();
  const stamp=await page.evaluate(()=>performance.timeOrigin);
  let checked=0;
  for(const actor of roles){
   await page.selectOption('#role',actor);
   const audit=await page.evaluate(()=>{
    const rail='#tv-navigation nav a, #tv-navigation .web-account[href]';
    const links=[...document.querySelectorAll(rail)];
    const sidebarPaths=links.map(link=>link.hash);
    const seen=new Set(),duplicates=[],restricted=[],unselected=[];
    const destinations=new Set();
    for(const hash of sidebarPaths){
     if(seen.has(hash))duplicates.push(hash);
     seen.add(hash);
     const anchor=[...document.querySelectorAll(rail)].find(link=>link.hash===hash);
     anchor.click();
     if(!document.querySelector('#content h1')||document.querySelector('#content h1').textContent==='Accesso limitato')restricted.push(hash);
     if(!document.querySelector('#tv-navigation a[aria-current="page"]'))unselected.push(hash);
     const tabs=[...document.querySelectorAll('.tv-contextual-tabs a')].map(tab=>tab.hash);
     for(const tab of tabs.length?tabs:[hash]){
      if(destinations.has(tab))duplicates.push(tab);
      destinations.add(tab);
      if(tabs.length){
       [...document.querySelectorAll('.tv-contextual-tabs a')].find(link=>link.hash===tab).click();
       if(!document.querySelector('#content h1')||document.querySelector('#content h1').textContent==='Accesso limitato')restricted.push(tab);
       if(document.querySelector('.tv-contextual-tabs a[aria-current="page"]')?.hash!==tab)unselected.push(tab);
      }
     }
    }
    const alerts=document.querySelector('#web-topbar a[href="#moduli/notifiche"]');
    if(alerts)destinations.add(alerts.hash);
    const missing=window.navigationAudit().filter(route=>!destinations.has('#'+route));
    return {duplicates,restricted,unselected,missing,count:destinations.size};
   });
   assert.deepEqual(audit.duplicates,[],actor+' duplicate routes');
   assert.deepEqual(audit.restricted,[],actor+' unavailable routes');
   assert.deepEqual(audit.unselected,[],actor+' unselected routes');
   assert.deepEqual(audit.missing,[],actor+' missing capabilities');
   assert.equal(await page.locator('#tv-navigation .tv-domains').count(),0);
   await page.locator('#tv-navigation .web-account').click();
   await page.locator('#content h1').waitFor();
   assert.equal(await page.getByRole('heading',{name:'Accesso limitato'}).count(),0,actor+' account');
   if(actor!=='employee'){
    await page.getByRole('link',{name:'Preferenze',exact:true}).click();
    await page.locator('[data-account-setting="appearance"]').selectOption('dark');
    assert.equal(await page.locator('html').evaluate(el=>el.classList.contains('dark-mode')),true);
    await page.locator('[data-account-setting="appearance"]').selectOption('light');
   }
   checked+=audit.count;
  }
  console.log('Menu: '+roles.length+' ruoli, '+checked+' destinazioni verificate.');
  assert.equal(await page.evaluate(()=>performance.timeOrigin),stamp);
  await page.selectOption('#role','employee');
  await page.locator('#tv-navigation').getByRole('link',{name:'Timesheet',exact:true}).click();
  assert.equal(await page.locator('#tv-navigation a[href="#timesheet"]').count(),1);
  await page.locator('#tv-navigation').getByRole('link',{name:'Le mie richieste di acquisto',exact:true}).click();
  await page.getByRole('heading',{name:'Le mie richieste di acquisto',exact:true}).waitFor();
  await page.locator('#tv-navigation').getByRole('link',{name:'Assenze',exact:true}).click();
  await page.getByRole('navigation',{name:'Viste della sezione'}).getByRole('link',{name:'Saldi ferie, permessi e banca ore'}).click();
  await page.getByRole('heading',{name:'Saldi ferie, permessi e banca ore',exact:true}).first().waitFor();
  assert.equal(await page.locator('#tv-navigation a[href="#absences"]').getAttribute('aria-current'),'page');
  await page.getByRole('link',{name:'Cerca funzioni',exact:true}).click();
  await page.selectOption('#role','hr');
  await page.locator('#suite-area-search').fill('recruiting');
  await page.getByRole('link',{name:/Recruiting e ATS/}).click();
  await page.getByRole('heading',{name:'Pipeline candidati'}).waitFor();

  await page.selectOption('#role','manager');
  await page.goto(origin+'/people/index.html#approvazioni/absence/l1');
  const currentRole=await page.locator('#role').inputValue();
  if(currentRole!=='manager')await page.selectOption('#role','manager');
  await page.evaluate(()=>location.hash='approvazioni/absence/l1');
  await page.getByRole('button',{name:'Approva',exact:true}).click();
  await page.getByRole('dialog',{name:'Conferma approvazione'}).getByRole('button',{name:'Conferma approvazione'}).click();
  await page.locator('.portal-detail').getByText('Approvata',{exact:true}).waitFor();

  await page.reload();
  await page.locator('.portal-detail').getByText('Approvata',{exact:true}).waitFor();
  await page.selectOption('#role','employee');
  await page.goto(origin+'/index.html?day=2026-11-23#timesheet');
  await page.locator('.web-timesheet-table').waitFor();
  for(const width of [1440,1920,2560]){
   await page.setViewportSize({width,height:990});
   const edges=await page.locator('.desktop-timesheet-workspace').evaluate(grid=>{
    const screen=grid.closest('.screen').getBoundingClientRect();
    const box=grid.getBoundingClientRect();
    return [innerWidth-screen.right,box.left-screen.left,screen.right-box.right];
   });
   assert.deepEqual(edges,[0,20,20],width+' px');
  }
  await page.setViewportSize({width:1440,height:900});
  const overtime=await page.evaluate(()=>({day:date,billing:tvDayHourTotals(date),absence:dayAccounting(date).absenceHours}));
  assert.deepEqual(overtime,{day:'2026-11-23',billing:{total:8,chargeable:0,unchargeable:8},absence:8});
  assert.ok(await page.locator('.desktop-approved-absence').count()>0);
  assert.equal(await page.locator('[data-summary-type="unchargeable"] [data-summary-day="2026-11-23"]').getAttribute('data-hours'),'8');

  await page.goto(origin+'/people/index.html#statistiche');
  await page.getByRole('heading',{name:'Ore e chargeability'}).waitFor();
  await page.locator('#charge-month').selectOption('10');
  const leave=page.locator('.charge-detail-layout').getByRole('link',{name:'Assenze approvate'});
  await leave.waitFor();
  await leave.click();
  await page.locator('.web-timesheet-table').waitFor();
  assert.equal(await page.evaluate(()=>date),'2026-11-18');
  assert.equal(await page.evaluate(()=>db.absences.find(item=>item.id==='l1').status),'Approvata');
  await page.goto(origin+'/index.html?day=2026-11-11#timesheet');
  await page.locator('[data-desktop-entry="e1"]').click();
  await page.locator('[name="hours"]').fill('1');
  await page.getByRole('link',{name:'Cerca funzioni',exact:true}).click();
  await page.getByRole('dialog').getByRole('button',{name:'Rimani qui',exact:true}).click();
  assert.ok(page.url().includes('/index.html#timesheet'));
  assert.equal(await page.locator('[name="hours"]').inputValue(),'1');
  await page.getByRole('link',{name:'Cerca funzioni',exact:true}).click();
  await page.getByRole('dialog').getByRole('button',{name:'Continua senza salvare',exact:true}).click();
  await page.getByRole('heading',{name:'Cerca funzioni'}).waitFor();
  assert.equal(await page.evaluate(()=>TimeVision.snapshot().entries.find(item=>item.id==='e1').hours),2);

  await page.setViewportSize({width:390,height:844});
  await page.getByRole('button',{name:'Apri navigazione'}).click();
  await page.getByRole('link',{name:'Documenti',exact:true}).click();
  await page.getByRole('heading',{name:'Documenti',exact:true}).waitFor();
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  assert.equal(await page.locator('.web-sidebar').isVisible(),false);
  await page.goBack();await page.getByRole('heading',{name:'Cerca funzioni'}).waitFor();
  if(process.env.TV_LEGACY_TESTS){
   for(const file of ['test-daily-summary.js','test-daily-summary-dark.js']){
    const original=await browser.newPage({viewport:{width:1440,height:900}});
    original.on('pageerror',error=>errors.push(error.message));
    await original.goto(origin+'/index.html');
    await original.locator('#home-performance').waitFor();
    const check=JSON.parse(await original.evaluate(await fs.readFile(path.join(process.env.TV_LEGACY_TESTS,file),'utf8')));
    assert.deepEqual(check.failures||check.results.filter(item=>!item.ok),[],file);
    await original.close();
   }
  }
  assert.deepEqual(errors,[]);
  console.log('OK: menu, dati condivisi, approvazione, classificazione Timesheet e link al giorno.');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;}).finally(()=>server.close());
