const assert=require('node:assert/strict');
const crypto=require('node:crypto');
const provenance=JSON.parse(require('node:fs').readFileSync(require('node:path').join(__dirname,'../src/kokonut/PROVENANCE.json'),'utf8'));
assert.equal(crypto.createHash('sha256').update(require('node:fs').readFileSync(require('node:path').join(__dirname,'../src/kokonut/vendor/save-status.original.tsx'))).digest('hex'),provenance.source_sha256);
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
  const origin='http://127.0.0.1:'+server.address().port;
  await page.goto(origin+'/');await page.evaluate(()=>location.hash='crescita/incontri/agic26-meeting-finance');
  const host=page.locator('[data-kokonut-meeting="agic26-meeting-finance"]'),editor=host.getByRole('textbox',{name:'Punti da discutere'});
  await editor.waitFor();
  assert(await host.evaluate(el=>Object.keys(el).some(key=>key.startsWith('__reactContainer'))),'real React root');
  assert.equal(await host.getByRole('button',{name:/Go offline|Go online/}).count(),0);
  const before=await page.evaluate(()=>TimeVisionKokonutMeetings.read('agic26-meeting-finance').agenda);
  const text='Revisione Finance Business Central: riconciliazioni, IVA e risultati UAT.';
  await editor.fill(text);await host.getByRole('status').filter({hasText:'Da salvare'}).waitFor();
  assert.equal(await page.evaluate(()=>TimeVisionKokonutMeetings.read('agic26-meeting-finance').agenda),before);
  await page.waitForFunction(text=>TimeVisionKokonutMeetings.read('agic26-meeting-finance').agenda===text,text);
  await host.getByRole('status').filter({hasText:'Salvato'}).waitFor();
  assert.match(await host.innerText(),/parole/);
  await page.waitForTimeout(350);await page.screenshot({path:'/tmp/timevision-kokonut-save-status.png'});
  // Cmd/Ctrl+S commits the real agenda immediately.
  await editor.fill('Salvataggio rapido da tastiera');await editor.press('Control+s');
  await page.waitForFunction(()=>TimeVisionKokonutMeetings.read('agic26-meeting-finance').agenda==='Salvataggio rapido da tastiera');
  // Leaving before the debounce expires preserves the latest text.
  await editor.fill('Nota conservata cambiando pagina');
  await page.getByRole('link',{name:'Chiudi dettaglio',exact:true}).click();
  assert.equal(await page.evaluate(()=>TimeVisionKokonutMeetings.read('agic26-meeting-finance').agenda),'Nota conservata cambiando pagina');
  await page.evaluate(()=>location.hash='crescita/incontri/agic26-meeting-finance');await editor.waitFor();assert.equal(await editor.inputValue(),'Nota conservata cambiando pagina');
  // A quota error keeps the old committed value and an editable local draft.
  await page.evaluate(()=>{window.originalWrite=Storage.prototype.setItem;Storage.prototype.setItem=function(key,value){if(key==='timevision-people-demo-v1')throw new DOMException('Quota','QuotaExceededError');return originalWrite.call(this,key,value);};});
  await editor.fill('Test del salvataggio non riuscito');
  await host.getByRole('status').filter({hasText:'Salvataggio non riuscito'}).waitFor();
  assert.equal(await page.evaluate(()=>TimeVisionKokonutMeetings.read('agic26-meeting-finance').agenda),'Nota conservata cambiando pagina');
  assert.equal(await editor.inputValue(),'Test del salvataggio non riuscito');
  await page.evaluate(()=>Storage.prototype.setItem=originalWrite);
  await host.getByRole('button',{name:'Riprova',exact:true}).click();
  await page.waitForFunction(()=>TimeVisionKokonutMeetings.read('agic26-meeting-finance').agenda==='Test del salvataggio non riuscito');
  await page.reload();await editor.waitFor();assert.equal(await editor.inputValue(),'Test del salvataggio non riuscito');
  for(const width of [1440,1024,390]){await page.setViewportSize({width,height:900});assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));}
  await page.setViewportSize({width:1440,height:1000});await page.evaluate(()=>document.documentElement.classList.add('dark-mode'));
  await page.waitForTimeout(400);
  await page.screenshot({path:'/tmp/timevision-kokonut-save-status-dark.png'});
  await page.emulateMedia({reducedMotion:'reduce'});await editor.fill('Verifica movimento ridotto');await editor.press('Control+s');
  await page.waitForFunction(()=>TimeVisionKokonutMeetings.read('agic26-meeting-finance').agenda==='Verifica movimento ridotto');
  // Closed meetings remain read-only.
  await page.evaluate(()=>location.hash='crescita/incontri/agic26-meeting-bi');await page.waitForTimeout(100);
  assert.equal(await page.locator('[data-kokonut-meeting]').count(),0);
  assert.deepEqual(errors,[]);
  console.log('OK: componente originale React/Motion, autosave reale, tastiera, navigazione rapida, errore/riprova, persistenza, sola lettura, layout e movimento ridotto.');
 }finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
})().catch(error=>{console.error(error);process.exitCode=1;});
