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
   const audit=`window.unitAudit={units:businessUnits,team:managedPeople,unit:()=>managerBusinessUnit,state:readSuite,visible:id=>ownRecords(id).filter(r=>canSeeRecord(suiteWorkflows.get(id),r)),create:(id,values)=>createFlowRecord(suiteWorkflows.get(id),new Map(Object.entries(values))),act:(id,rowId,to)=>{const m=suiteWorkflows.get(id),r=ownRecords(id).find(r=>r.id===rowId);return transitionFlowRecord(m,rowId,r.revision,m.steps.find(t=>t.to===to),new Map());}}`;
   return response.end(source.toString().replace(/\}\)\(\);\s*$/,audit+'})();'));
  }
  response.end(source);
 }catch{response.statusCode=404;response.end();}
});


(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1600,height:1000}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:'+server.address().port+'/');await page.waitForFunction(()=>window.unitAudit);
  await page.selectOption('#role','manager');
  for(const [unit] of await page.evaluate(()=>window.unitAudit.units)){
   await page.selectOption('[data-manager-unit]',unit);
   const check=await page.evaluate(()=>{
    const a=window.unitAudit,team=a.team(),ids=team.map(p=>p.id);
    return {unit:a.unit(),team:team.map(p=>p.team),goals:a.visible('obiettivi-team').map(r=>r.data.businessUnit),training:a.visible('richieste-formazione').map(r=>ids.includes(r.data.person)),performance:a.visible('performance').map(r=>r.data.businessUnit)};
   });
   assert(check.team.length>0&&check.team.every(x=>x===unit));assert(check.goals.length===1&&check.goals.every(x=>x===unit));assert(check.training.length>0&&check.training.every(Boolean));assert(check.performance.length>0&&check.performance.every(x=>x===unit));
   for(const module of ['obiettivi-team','richieste-formazione','performance','matrice-competenze','attestati','report']){
    await page.evaluate(module=>location.hash='moduli/'+module,module);await page.waitForTimeout(30);
    assert(!/NaN|undefined|Invalid Date/.test(await page.locator('#main').innerText()),unit+' '+module);
   }
   await assert.rejects(()=>page.evaluate(()=>window.unitAudit.create('richieste-formazione',{title:'Fondamenti di Business Central',person:window.unitAudit.unit()==='CRM'?'francesco':'crm-consultant',date:'2026-12-15',fee:'100',motivation:'Test perimetro'})));
  }
  await page.selectOption('[data-manager-unit]','CRM');
  await page.evaluate(()=>location.hash='moduli/obiettivi-team/agic26-team-goal-0');await page.getByRole('heading',{name:'Accesso limitato'}).waitFor();
  await assert.rejects(()=>page.evaluate(()=>window.unitAudit.act('obiettivi-team','agic26-team-goal-0','Concluso')));
  await page.evaluate(()=>location.hash='moduli/richieste-formazione');
  await page.evaluate(()=>window.unitAudit.create('richieste-formazione',{title:'Dynamics 365 CRM · Sales e Customer Service',person:'crm-consultant',date:'2026-12-15',fee:'200',motivation:'Laboratorio del team CRM'}));
  assert.equal(await page.evaluate(()=>window.unitAudit.visible('richieste-formazione').at(0).data.businessUnit),'CRM');
  await page.selectOption('#role','hr');
  assert.equal(await page.evaluate(()=>window.unitAudit.visible('obiettivi-team').length),4);
  await page.evaluate(()=>location.hash='moduli/albero-professionale');await page.locator('.tv-bu-lane').first().waitFor();
  assert.equal(await page.locator('.tv-bu-lane').count(),4);
  const levels=await page.locator('.tv-bu-lane').first().locator('.tv-bu-level h4').allTextContents();
  assert.deepEqual(levels,['Senior Partner','Partner','Manager','Team Leader','Consultant','Experienced Analyst','Junior']);
  const colors=await page.locator('.tv-bu-lane>summary').evaluateAll(nodes=>nodes.map(el=>getComputedStyle(el).color));assert.equal(new Set(colors).size,4);
  await page.locator('.tv-company-chart').screenshot({path:'/tmp/timevision-business-unit-careers.png'});
  await page.locator('.tv-bu-lane summary').first().click();assert.equal(await page.locator('.tv-bu-lane').first().getAttribute('open'),null);await page.locator('.tv-bu-lane summary').first().click();
  await page.evaluate(()=>location.hash='persone/organigramma');await page.locator('.tv-bu-lane').first().waitFor();
  await page.locator('.tv-company-chart').screenshot({path:'/tmp/timevision-business-unit-org.png'});
  await page.locator('.tv-bu-bc a[href="#persone/organigramma/giulia"]').click();
  await page.locator('.tv-org-tree').waitFor();await page.getByRole('heading',{name:/Riporti diretti/}).waitFor();
  for(const width of [1440,1024,390]){
   await page.setViewportSize({width,height:900});await page.evaluate(()=>location.hash='moduli/albero-professionale');await page.waitForTimeout(50);
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'overflow at '+width);
  }
  await page.setViewportSize({width:1440,height:1000});
  await page.evaluate(()=>document.documentElement.classList.add('dark-mode'));
  const contrasts=await page.locator('.tv-bu-lane>summary').evaluateAll(nodes=>{
   const lum=color=>{const values=color.match(/[\d.]+/g).slice(0,3).map(Number).map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;});return values[0]*.2126+values[1]*.7152+values[2]*.0722;};
   return nodes.map(el=>{const s=getComputedStyle(el),a=lum(s.color),b=lum(s.backgroundColor);return (Math.max(a,b)+.05)/(Math.min(a,b)+.05);});
  });
  assert(contrasts.every(ratio=>ratio>=4.5),'dark BU labels contrast');
  await page.locator('.tv-bu-level').last().scrollIntoViewIfNeeded();
  await page.screenshot({path:'/tmp/timevision-business-unit-bottom.png'});
  await page.screenshot({path:'/tmp/timevision-business-unit-careers-dark.png',fullPage:true});
  assert.deepEqual(errors,[]);
  console.log('OK: quattro perimetri BU, formazione per collaboratore, obiettivi e performance separati, rifiuto accesso/azioni fuori perimetro, HR trasversale, alberi e layout 390–1600px.');
 }finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
})().catch(error=>{console.error(error);process.exitCode=1;});
