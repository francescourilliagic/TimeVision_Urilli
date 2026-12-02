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
 const enhance=()=>document.querySelectorAll(candidates).forEach(row=>{
  const target=recordControl(row);row.classList.toggle('tv-record-row',!!target);
  if(target){row.tabIndex=0;row.setAttribute('aria-label','Apri '+target.textContent.trim());}
 });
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
