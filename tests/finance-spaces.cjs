const assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=process.argv[2];
if(!root)throw Error('Indicare l’indirizzo del server di test');
(async()=>{
 const browser=await chromium.launch({channel:process.env.PLAYWRIGHT_CHANNEL||'chrome'});
 try{
  const context=await browser.newContext({viewport:{width:1440,height:900}});
  const page=await context.newPage(),errors=[];
  context.on('weberror',event=>errors.push(event.error().message));
  page.setDefaultTimeout(7000);
  await page.goto(root);
  await page.evaluate(()=>{
   const next=structuredClone(db);
   next.expenses.find(x=>x.id==='x2').files=[{name:'ricevuta.pdf',type:'application/pdf',size:5,data:'data:application/pdf;base64,JVBERg=='}];
   persist(next);
   location.hash='moduli/revisioni-spese';
  });
  await page.locator('[data-suite-create]').click();
  const dialog=page.locator('#suite-dialog');
  await dialog.locator('[name=expense]').selectOption('x2');
  await dialog.locator('[name=method]').selectOption('Carta aziendale');
  await dialog.locator('[type=submit]').click();
  await page.getByRole('link',{name:'ricevuta.pdf'}).waitFor();
  const review=await page.evaluate(()=>location.hash);
  await page.selectOption('#role','finance');
  await page.getByRole('button',{name:'Approva giustificativo'}).waitFor();
  await page.evaluate(()=>{
   const next=structuredClone(db);
   next.expenses.find(x=>x.id==='x2').files[0].data='data:application/pdf;base64,Y2FiaQ==';
   persist(next);
  });
  async function confirm(action,fields={}){
   await page.getByRole('button',{name:action,exact:true}).click();
   for(const [name,value] of Object.entries(fields))await dialog.locator('[name="'+name+'"]').fill(value);
   await dialog.locator('[type=submit]').click();
  }
  await confirm('Approva giustificativo');
  await dialog.getByRole('alert').getByText(/versione corrente/).waitFor();
  await dialog.getByRole('button',{name:'Annulla'}).click();
  await confirm('Chiedi correzione',{reason:'Ricevuta sostituita'});
  await dialog.waitFor({state:'hidden'});
  await page.selectOption('#role','employee');
  await confirm('Ripresenta giustificativo',{note:'Documento aggiornato'});
  await dialog.waitFor({state:'hidden'});
  await page.selectOption('#role','finance');
  await confirm('Approva giustificativo');
  await dialog.waitFor({state:'hidden'});
  assert.equal(await page.evaluate(()=>location.hash),review);
  assert.match(await page.locator('.suite-detail-grid').innerText(),/Approvata/);
  assert.match(await page.locator('.suite-detail-grid').innerText(),/Esclusa dal rimborso personale/);
  const other=await context.newPage();other.setDefaultTimeout(7000);
  await other.goto(root);
  async function prepare(p,actor){
   await p.selectOption('#role',actor);await p.evaluate(()=>location.hash='servizi/spazi');
   await p.locator('[data-booking-create]').click();
   const f=p.locator('#people-dialog');
   await f.locator('[name=space]').selectOption('roma-atlas');
   await f.locator('[name=date]').evaluate(input=>{input.value='2027-11-16';input.dispatchEvent(new Event('input',{bubbles:true}));});
   await f.locator('[name=start]').fill('10:00');await f.locator('[name=end]').fill('11:00');
   return f;
  }
  const forms=await Promise.all([prepare(page,'employee'),prepare(other,'facilities')]);
  await Promise.all(forms.map(f=>f.locator('[type=submit]').click()));
  const colliding=await Promise.any(forms.map(async f=>{await f.getByRole('alert').getByText(/Spazio occupato/).waitFor();return f;}));
  assert.equal(await colliding.locator('[name=date]').inputValue(),'2027-11-16');
  await colliding.locator('[name=space]').selectOption('roma-aurora');
  await colliding.locator('[type=submit]').click();
  await colliding.waitFor({state:'hidden'});
  const bookings=await page.evaluate(()=>JSON.parse(localStorage.getItem('timevision-people-demo-v1')).bookings);
  const created=bookings.filter(b=>b.date==='2027-11-16');
  assert.equal(created.length,2);assert.equal(new Set(created.map(b=>b.owner)).size,2);
  assert.deepEqual(errors,[]);
  console.log('OK · ricevuta sostituita, correzione sulla stessa pratica, carta esclusa dal rimborso, prenotazioni simultanee con ruoli diversi.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
