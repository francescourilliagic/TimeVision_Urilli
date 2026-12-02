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
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:1000}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{window.motionCalls=[];const original=Element.prototype.animate;Element.prototype.animate=function(frames,options){window.motionCalls.push({cls:this.className,frames,duration:options?.duration});return original.call(this,frames,options);};});
  await page.goto('http://127.0.0.1:'+server.address().port+'/');
  await page.evaluate(()=>location.hash='persone/directory');await page.locator('.tv-motion-indicator').first().waitFor();
  await page.getByRole('link',{name:'Organigramma',exact:true}).click();await page.locator('.tv-bu-lane').first().waitFor();
  assert(await page.evaluate(()=>motionCalls.some(call=>String(call.cls).includes('tv-motion-indicator'))));
  const summary=page.locator('.tv-bu-lane summary').first();await summary.click();await page.waitForFunction(()=>!document.querySelector('.tv-bu-lane').open);await summary.click();
  await page.getByRole('link',{name:'Directory',exact:true}).click();
  await page.locator('a[href="#persone/directory/davide"]').first().click();await page.locator('.tv-operational-inspector').waitFor();
  await page.waitForFunction(()=>motionCalls.some(call=>String(call.cls).includes('tv-operational-inspector')));
  await page.evaluate(()=>location.hash='crescita/incontri');await page.getByRole('button',{name:'Prepara 1:1',exact:true}).click();
  const dialog=page.locator('#people-dialog');await dialog.locator('[name=agenda]').fill('Verifica motion e conferma del salvataggio');
  await page.getByText('Da salvare',{exact:true}).waitFor();
  await dialog.locator('select[name=person]').selectOption('giulia');
  await dialog.locator('input[name=date]').evaluate(el=>{el.value='2026-12-04';el.dispatchEvent(new Event('input',{bubbles:true}));});
  await dialog.locator('input[name=time]').fill('11:30');
  await dialog.getByRole('button',{name:'Salva incontro',exact:true}).click();
  await page.getByText('Salvato',{exact:true}).waitFor();
  assert(await page.evaluate(()=>JSON.parse(localStorage.getItem('timevision-people-demo-v1')).meetings.some(r=>r.agenda==='Verifica motion e conferma del salvataggio')));
  await page.evaluate(()=>location.hash='persone/organigramma');await page.locator('.tv-bu-lane').first().waitFor();
  await page.locator('[data-org-as-of]').first().evaluate(el=>el.tvDateButton.click());
  await page.locator('.tv-calendar-popover:popover-open').waitFor();
  assert(await page.locator('.tv-calendar-popover:popover-open').evaluate(el=>getComputedStyle(el).animationName.includes('tv-web-popover')));
  await page.keyboard.press('Escape');
  const count=await page.evaluate(()=>motionCalls.length);await page.waitForTimeout(300);assert((await page.evaluate(()=>motionCalls.length))<=count+2,'no animation loop');
  await page.evaluate(()=>{const next=structuredClone(db);next.settings.motion='reduce';TimeVisionWorkspace.save(next);applyAccessibilityPreferences();});
  const localStart=await page.evaluate(()=>motionCalls.length);
  await page.getByRole('link',{name:'Directory',exact:true}).click();await page.locator('a[href="#persone/directory/davide"]').first().click();await page.locator('.tv-operational-inspector').waitFor();
  assert.equal(await page.evaluate(()=>motionCalls.length),localStart);
  await page.evaluate(()=>{const next=structuredClone(db);next.settings.motion='system';TimeVisionWorkspace.save(next);applyAccessibilityPreferences();});
  // Reduced motion removes spatial effects, while state and controls still work.
  await page.emulateMedia({reducedMotion:'reduce'});await page.waitForTimeout(30);
  const reducedStart=await page.evaluate(()=>motionCalls.length);
  await page.getByRole('link',{name:'Directory',exact:true}).click();await page.locator('a[href="#persone/directory/davide"]').first().click();await page.locator('.tv-operational-inspector').waitFor();
  assert.equal(await page.evaluate(()=>motionCalls.length),reducedStart);
  // A failed storage write must never produce a success confirmation or alter stored data.
  await page.evaluate(()=>{window.beforeFailedSave=localStorage.getItem(TimeVisionData.KEY);window.originalStorageWrite=Storage.prototype.setItem;Storage.prototype.setItem=function(key,value){if(key===TimeVisionData.KEY)throw new DOMException('Quota','QuotaExceededError');return originalStorageWrite.call(this,key,value);};});
  await assert.rejects(()=>page.evaluate(()=>TimeVisionWorkspace.save(structuredClone(db))));
  await page.getByText('Salvataggio non riuscito',{exact:true}).waitFor();
  assert(await page.evaluate(()=>localStorage.getItem(TimeVisionData.KEY)===beforeFailedSave));
  await page.evaluate(()=>{Storage.prototype.setItem=originalStorageWrite;});
  assert.deepEqual(errors,[]);
  console.log('OK: tab indicator, pannello laterale, alberi, calendario, salvataggio reale/errore, interruzione e movimento ridotto.');
 }finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
})().catch(error=>{console.error(error);process.exitCode=1;});
