/* A record row delegates to its existing detail control. Other actions stay independent. */
(() => {
 const candidates='.desktop-record-table tbody tr,.tv-hr tbody tr,.suite-list > li,.suite-pipeline article';
 const interactive='a[href],button,input,select,textarea,summary,[role="button"],[contenteditable="true"]';
 const primary='.desktop-record-name,[data-record-open]';
 const recordControl=row=>{
  const controls=[...row.querySelectorAll(interactive)];
  const target=controls.find(control=>control.matches(primary));
  if(!target||target.matches(':disabled,[aria-disabled="true"]'))return null;
  const duplicate=control=>(target.matches('a[href]')&&control.matches('a[href]')&&control.getAttribute('href')===target.getAttribute('href'))||(control.matches('.desktop-open')&&['data-detail','data-desktop-expense'].some(attribute=>target.hasAttribute(attribute)&&control.getAttribute(attribute)===target.getAttribute(attribute)));
  return controls.every(control=>control===target||duplicate(control))?target:null;
 };
 const chevron='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg>';
 const enhance=()=>{
  document.querySelectorAll('.tv-hr table').forEach(table=>{
   const rows=[...table.querySelectorAll(':scope>tbody>tr')];
   const eligible=rows.length&&rows.every(row=>recordControl(row));
   if(eligible){
    table.classList.add('tv-record-table-std');
    const existing=rows.every(row=>row.querySelector('.decision-open,.desktop-open,[data-record-chevron]'));
    if(!existing){
     const reuseLastCell=table.matches('.desktop-record-table')&&rows.every(row=>row.lastElementChild?.matches('td')&&row.lastElementChild.children.length===1&&row.lastElementChild.firstElementChild?.matches('svg'));
     if(!reuseLastCell){const heading=document.createElement('th');heading.scope='col';heading.className='tv-record-action-cell';heading.innerHTML='<span class="portal-sr-only">Dettaglio</span>';heading.querySelector('span').textContent='Dettaglio';table.querySelector('thead tr')?.append(heading);}
     for(const row of rows){const target=recordControl(row),cell=reuseLastCell?row.lastElementChild:document.createElement('td'),control=target.cloneNode(false);cell.className='tv-record-action-cell';control.className='tv-record-open';control.setAttribute('data-record-chevron','');control.setAttribute('aria-label','Apri '+target.textContent.trim());control.innerHTML=chevron;cell.replaceChildren(control);if(!reuseLastCell)row.append(cell);}
    }
    rows.forEach(row=>{const control=row.querySelector('.decision-open,.desktop-open,[data-record-chevron]');if(control){control.classList.add('tv-record-open');control.parentElement.classList.add('tv-record-action-cell');}});
   }
   const headers=[...table.querySelectorAll(':scope>thead>tr>th')];
   headers.forEach((header,index)=>{
    const cells=rows.map(row=>row.children[index]).filter(Boolean);
    const numeric=/importo|prezzo|valore|costo|costi|quantit|fte|posti|residuo|scostamento|^piano$|^consuntivo$|^totale$|^posizioni$/i.test(header.textContent.trim())&&cells.length&&cells.every(cell=>!cell.textContent.trim()||/^[−—–\d\s.,%€h]+(?:FTE|annuo previsto)?$/i.test(cell.textContent.trim()));
    if(numeric){header.classList.add('tv-numeric');cells.forEach(cell=>cell.classList.add('tv-numeric'));}
   });
  });
  document.querySelectorAll(candidates).forEach(row=>{
   const target=recordControl(row);row.classList.toggle('tv-record-row',!!target);
   if(target){row.tabIndex=0;row.setAttribute('aria-label','Apri '+target.textContent.trim());row.dataset.recordKeyboard='true';}
   else if(row.dataset.recordKeyboard){row.removeAttribute('tabindex');row.removeAttribute('aria-label');delete row.dataset.recordKeyboard;}
  });
 };
 document.addEventListener('keydown',event=>{if(event.key!=='Enter'||event.target.closest(interactive))return;const row=event.target.closest('.tv-record-row');if(row){event.preventDefault();recordControl(row)?.click();}});
 new MutationObserver(records=>{
  if(records.some(record=>[...record.addedNodes].some(node=>node.nodeType===1)))enhance();
 }).observe(document.body,{childList:true,subtree:true});
 enhance();
 document.addEventListener('click',event=>{
  if(event.defaultPrevented||event.button||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey||
   event.target.closest(interactive)||!window.getSelection()?.isCollapsed)return;
  const row=event.target.closest('.tv-record-row');
  if(row)recordControl(row)?.click();
 });
})();
