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
  const page=await browser.newPage({viewport:{width:1920,height:1080}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:'+server.address().port+'/');
  await page.locator('#home-performance').waitFor();
  const data=await page.evaluate(()=>TimeVisionData.chargeability(db,2026));
  assert(data.months.slice(2).every(m=>m.percent>=80&&m.percent<=93));
  await page.screenshot({path:'/tmp/timevision-history-chargeability.png'});
  let periods=0;
  for(let month=3;month<=11;month++)for(const first of [1,16]){
   const day='2026-'+String(month).padStart(2,'0')+'-'+String(first).padStart(2,'0');
   await page.evaluate(day=>location.hash='timesheet/'+day,day);
   await page.waitForFunction(day=>document.querySelector('[data-matrix-period]')?.dataset.matrixPeriod===day,day);
   const summary=await page.locator('[data-summary-period="total"]').getAttribute('data-hours');
   const expected=await page.evaluate(day=>TimeVisionData.periodBounds(day),day);
   let hours=0;for(let date=new Date(expected.start+'T12:00:00');date<=new Date(expected.end+'T12:00:00');date.setDate(date.getDate()+1))if(![0,6].includes(date.getDay()))hours+=8;
   assert.equal(Number(summary),hours,day+' UI total');
   assert.match(await page.locator('#app').innerText(),/Elaborato/);
   assert(!/NaN|undefined|Invalid Date/.test(await page.locator('#app').innerText()));periods++;
  }
  await page.evaluate(()=>location.hash='timesheet/2026-03-01');
  await page.waitForFunction(()=>document.querySelector('[data-matrix-period]')?.dataset.matrixPeriod==='2026-03-01');
  await page.screenshot({path:'/tmp/timevision-history-timesheet.png'});
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({periods,annual:data.annual.percent,monthly:data.months.slice(2).map(m=>m.percent),errors}));
 }finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
})().catch(error=>{console.error(error);process.exitCode=1;});
