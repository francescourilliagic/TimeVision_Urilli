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
   const audit=`window.demoAudit={roles:suiteRoles,people:portalPeople,courses:portalCourses,state:readSuite,seed:seedDecemberDemo,personal:readPeopleStore,act:(module,id,to,values={})=>{const m=suiteWorkflows.get(module),r=ownRecords(module).find(r=>r.id===id);return transitionFlowRecord(m,id,r.revision,m.steps.find(t=>t.to===to&&t.from.includes(r.status)),new Map(Object.entries(values)));},workflows:()=>[...suiteWorkflows.values()].map(m=>({id:m.id,fields:m.fields.map(f=>({id:f.id,optional:f.optional})),rows:ownRecords(m.id)})),routes:()=>[...new Set([...suiteWorkflows.values(),...suiteSpecial.values()].filter(m=>canViewModule(m)).flatMap(m=>[canonicalMenuPath('moduli/'+m.id),...ownRecords(m.id).filter(r=>canSeeRecord(m,r)).map(r=>canonicalMenuPath('moduli/'+m.id+'/'+r.id))]))]};`;
   return response.end(source.toString().replace(/\}\)\(\);\s*$/,audit+'})();'));
  }
  response.end(source);
 }catch{response.statusCode=404;response.end();}
});


(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:'+server.address().port+'/');
  await page.waitForFunction(()=>window.demoAudit);
  const initial=await page.evaluate(()=>{
   const a=window.demoAudit,s=a.state(),copy=structuredClone(s),changed=a.seed(copy);
   return {people:a.people.length,sites:[...new Set(a.people.map(p=>p.location))],tables:Object.fromEntries(Object.entries(s.tables).map(([k,v])=>[k,v.length])),edition:s.preferences.demoEdition,idempotent:!changed&&JSON.stringify(copy)===JSON.stringify(s),missing:a.workflows().flatMap(m=>m.rows.flatMap(r=>m.fields.filter(f=>!f.optional&&(r.data[f.id]==null||r.data[f.id]==='')).map(f=>m.id+'/'+r.id+'/'+f.id)))};
  });
  assert(initial.people>=30);assert(initial.sites.includes('Bologna'));assert(initial.idempotent);
  // Legacy fixtures are intentionally retained. Every newly seeded record has its required fields.
  assert.deepEqual(initial.missing.filter(x=>x.includes('/agic26-')),[]);
  let visited=0;
  if(!process.env.DEMO_QUICK)for(const actor of Object.keys(await page.evaluate(()=>window.demoAudit.roles))){
   await page.selectOption('#role',actor);
   const routes=await page.evaluate(()=>window.demoAudit.routes());
   for(const route of routes){
    await page.evaluate(hash=>{location.hash='#'+hash},route);
    await page.waitForTimeout(12);
    const text=await page.locator('#main').innerText();
    assert(!/NaN|undefined|Invalid Date/.test(text),actor+' '+route+' invalid displayed data');
    visited++;
   }
  }
  assert.deepEqual(errors,[]);
  const before=await page.evaluate(()=>JSON.stringify(window.demoAudit.state()));
  await page.reload();await page.waitForFunction(()=>window.demoAudit);
  assert.equal(await page.evaluate(()=>JSON.stringify(window.demoAudit.state())),before);
  // An existing customized record survives an edition migration and a browser reload.
  await page.evaluate(()=>{const s=window.demoAudit.state();s.tables.kudos.find(r=>r.id==='agic26-kudos-0').data.message='Messaggio personalizzato';delete s.preferences.demoEdition;localStorage.setItem('timevision-factorial-demo-v1',JSON.stringify(s));});
  await page.reload();await page.waitForFunction(()=>window.demoAudit);
  assert.equal(await page.evaluate(()=>window.demoAudit.state().tables.kudos.find(r=>r.id==='agic26-kudos-0').data.message),'Messaggio personalizzato');
  assert.deepEqual(errors,[]);
  await page.selectOption('#role','hr');
  await page.evaluate(()=>location.hash='moduli/sondaggi/agic26-lavoro');
  await page.getByText('Valutazione media',{exact:true}).waitFor();
  await page.getByText('8 / 10',{exact:true}).waitFor();
  await page.evaluate(()=>location.hash='moduli/albero-professionale');
  for(const label of ['Business Central','Finance e Operations','Consulente Business Central'])await page.locator('.tv-profession-tree .tv-org-children button').filter({has:page.locator('strong',{hasText:label})}).first().click();
  assert.deepEqual(await page.locator('.tv-profession-tree .tv-org-children strong').allTextContents(),['Junior','Experienced Analyst','Consultant','Team Leader','Manager','Partner','Senior Partner']);
  if(process.env.DEMO_SCREEN_DIR){
   for(const [actor,route,name] of [['employee','persone/organigramma','organigramma'],['project','area/crescita/formazione','formazione'],['hr','moduli/organico','organico']]){
    await page.selectOption('#role',actor);await page.evaluate(hash=>location.hash=hash,route);
    await page.setViewportSize({width:1920,height:1080});await page.waitForTimeout(100);
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),name+' overflow');
    await page.screenshot({path:path.join(process.env.DEMO_SCREEN_DIR,'timevision-demo-'+name+'.png')});
   }
  }
  const act=async(actor,module,id,to,values={})=>{await page.selectOption('#role',actor);await page.evaluate(async({module,id,to,values})=>window.demoAudit.act(module,id,to,values),{module,id,to,values});};
  await act('manager','rettifiche-presenza','agic26-rettifica-orario','Accolta');
  await act('manager','cambi-turno','agic26-cambio','Approvato');
  await act('manager','variazioni-assenze','agic26-ferie','Applicata');
  await act('hr','rettifiche','agic26-sede','Accolta');
  await act('hr','struttura','agic26-struttura','Confermata');
  await act('finance','revisioni-spese','agic26-spesa','Approvata');
  await act('procurement','acquisti','agic26-ordine-notebook','Ricevuta completa',{received:'1',deliveryRef:'DDT-DEMO-013',date:'2026-12-02'});
  await act('manager','performance','agic26-performance-0','In calibrazione',{score:'4'});
  await act('hr','performance','agic26-performance-0','Risultati pubblicati');
  await act('employee','firme','agic26-firma-dotazioni','In attesa');
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({actions:10,people:initial.people,tables:initial.tables,visited,errors,idempotent:true,preservesEdits:true}));
 }finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
})().catch(error=>{console.error(error);process.exitCode=1;});
