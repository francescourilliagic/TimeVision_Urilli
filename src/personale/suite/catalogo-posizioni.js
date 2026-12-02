// Family → function → position → level. Published rules apply from their own effective dates.
const professionPath=position=>[position.family,position.function||position.family,position.title,position.level];
const professionDepth=['Famiglia','Funzione','Ruolo','Livello'];
const professionTopics=['Competenze','Responsabilità','Condizioni di lavoro'];
const professionPositions=suiteWorkflows.get('posizioni');
professionPositions.fields.splice(2,0,field('function','Funzione professionale','text',{optional:true}));
const professionPriorCheck=professionPositions.beforeCreate;
const professionArchiveCheck=orgArchivePosition.apply;
orgArchivePosition.apply=(row,values,state)=>{
 professionArchiveCheck(row,values,state);
 row.data.archivedDate=orgAsOf();
};
professionPositions.beforeCreate=(data,state)=>{
 // A position can have several levels with the same date.
 const same=ownRecords('posizioni',state).filter(row=>row.data.family===data.family&&(row.data.function||row.data.family)===(data.function||data.family)&&row.data.level===data.level);
 professionPriorCheck(data,{...state,tables:{...state.tables,posizioni:same}});
};
function professionRulePath(data){return data.path.slice(0,professionDepth.indexOf(data.depth)+1);}
function professionMatch(left,right){return left.length<=right.length&&left.every((v,i)=>v===right[i]);}
function professionRulesAt(pos,date,state=readSuite()){
 const path=professionPath(pos),candidates=ownRecords('regole-professionali',state).filter(row=>row.status==='Pubblicata'&&row.data.date<=date&&professionMatch(professionRulePath(row.data),path));
 const out=new Map();
 for(const topic of professionTopics){
  const available=candidates.filter(r=>r.data.topic===topic).sort((a,b)=>professionRulePath(a.data).length-professionRulePath(b.data).length||a.data.date.localeCompare(b.data.date));
  if(available.length)out.set(topic,available);
 }
 return out;
}
defineFlow('regole-professionali','03','Regole e aspettative professionali',{
 view:['hr','manager','recruiter','director'],create:['hr'],item:'regola',display:['title','topic','depth','date'],
 description:'Pubblica una regola per famiglia, funzione, ruolo o livello. Una regola più specifica prevale per lo stesso ambito.',
 fields:[field('title','Nome regola'),choice('position','Posizione di riferimento',orgPositions),choice('depth','Applica a',professionDepth),choice('topic','Ambito',professionTopics),field('value','Aspettativa','textarea'),effectiveDate],
 beforeCreate(data,state){
  const pos=ownRecords('posizioni',state).find(r=>r.id===data.position&&r.status==='Attiva');
  if(!pos||!orgValidDate(data.date)||data.date<pos.data.date)throw Error('Seleziona una posizione attiva alla decorrenza della regola.');
  data.path=professionPath(pos.data);
 },
 steps:[step('Bozza','Pubblicata','Pubblica regola',['hr'],{apply(row,_,state){
  const d=row.data,path=professionRulePath(d),position=ownRecords('posizioni',state).find(r=>r.id===d.position);
  if(!position||position.status!=='Attiva')throw Error('La posizione di riferimento è stata archiviata.');
  if(ownRecords('regole-professionali',state).some(r=>r.status==='Pubblicata'&&r.data.date===d.date&&r.data.topic===d.topic&&r.data.depth===d.depth&&professionMatch(path,professionRulePath(r.data))))throw Error('Esiste già una regola pubblicata per questo nodo, ambito e decorrenza.');
 }}),step('Bozza','Annullata','Annulla bozza',['hr'])],
 extras:row=>`<p>Nodo selezionato · ${portalEscape(professionRulePath(row.data).join(' / '))}</p>`
});
function professionRulesTable(pos,date,state){
 const sets=professionRulesAt(pos,date,state);
 const rows=[];
 for(const [topic,ordered] of sets)for(const row of ordered.toReversed()){
  const d=row.data,active=row===ordered.at(-1),path=professionRulePath(d);
  rows.push([portalEscape(topic),portalEscape(d.value),portalEscape(professionDepth[path.length-1]+' · '+path.at(-1)),portalDate(d.date),active?(path.length===4?'Regola del livello':'Ereditata'):'Superata nel nodo']);
 }
 return rows.length?suiteTable('Confronto delle aspettative',['Ambito','Aspettativa','Origine','Decorrenza','Applicazione'],rows):portalEmpty('Nessuna regola pubblicata per questo percorso alla data selezionata.');
}
let professionSelection=[];
function professionTree(id){
 const day=orgDateMemory.get('professioni')||orgAsOf(),state=readSuite();
 const published=ownRecords('posizioni',state).filter(row=>row.data.date<=day&&(row.status==='Attiva'||row.status==='Archiviata'&&row.data.archivedDate>day));
 const nodes=new Map();
 for(const row of published){
  const id=JSON.stringify(professionPath(row.data)),current=nodes.get(id);
  if(!current||row.data.date>current.data.date)nodes.set(id,row);
 }
 const entries=[...nodes.values()].sort((a,b)=>professionPath(a.data).join(' / ').localeCompare(professionPath(b.data).join(' / '),'it'));
 if(id){
  const chosen=entries.find(row=>row.id===id);
  if(!chosen)return portalBack('moduli/albero-professionale','Torna all’albero')+portalEmpty('Il livello non è attivo alla data selezionata.');
  const p=chosen.data;
  return portalBack('moduli/albero-professionale','Torna all’albero')+specialPanel(portalEscape(p.title+' · '+p.level),orgFields([['Famiglia',p.family],['Funzione',p.function||p.family],['Ruolo',p.title],['Livello',p.level],['Versione dal',portalDate(p.date)],['Competenze del profilo',p.expectation]]))+
   specialPanel('Aspettative e provenienza',professionRulesTable(p,day,state)+orgLinks([['#moduli/regole-professionali','Apri registro regole']]));
 }
 const valid=entries.some(row=>professionMatch(professionSelection,professionPath(row.data)));
 if(!valid)professionSelection=[];
 const selected=professionSelection;
 const depth=selected.length;
 const subset=entries.filter(row=>professionMatch(selected,professionPath(row.data)));
 const groups=new Map();
 if(depth<4)for(const row of subset){
  const value=professionPath(row.data)[depth];
  if(!groups.has(value))groups.set(value,[]);
  groups.get(value).push(row);
 }
 const node=(path,label,caption,current=false)=>`<button type="button" class="tv-org-node" data-profession-path="${portalEscape(JSON.stringify(path))}" ${current?'aria-current="true"':''}><span class="tv-org-node-name"><small>${portalEscape(caption)}</small><strong>${portalEscape(label)}</strong></span></button>`;
 const ancestors=selected.map((value,index)=>node(selected.slice(0,index+1),value,professionDepth[index],index===depth-1));
 const root=node([],'Percorsi professionali','Struttura professionale',depth===0);
 const levelOrder=['Junior','Experienced Analyst','Consultant','Team Leader','Manager','Partner','Senior Partner'];
 const orderedGroups=[...groups].sort(([a],[b])=>depth===3?(levelOrder.includes(a)?levelOrder.indexOf(a):99)-(levelOrder.includes(b)?levelOrder.indexOf(b):99):a.localeCompare(b,'it'));
 const children=orderedGroups.map(([value,rows])=>node([...selected,value],value,professionDepth[depth]+' · '+rows.length+' '+(rows.length===1?'posizione':'posizioni')));
 const leaf=depth===4?subset[0]:null;
 const tree=`<div class="tv-org-tree tv-profession-tree"><div class="tv-org-ancestors">${depth?root+ancestors.slice(0,-1).join(''):''}</div><div class="tv-org-current">${depth?ancestors.at(-1):root}</div>
 ${children.length?'<div class="tv-org-branch"><h3>'+professionDepth[depth]+'</h3><div class="tv-org-children">'+children.join('')+'</div></div>':''}
 ${leaf?'<div class="portal-actions tv-profession-actions"><a class="primary" href="#moduli/albero-professionale/'+portalEscape(leaf.id)+'">Apri profilo professionale</a></div>':''}</div>`;
 return specialPanel('Famiglie, funzioni, ruoli e livelli',orgAsOfInput('professioni',day)+(entries.length?tree:portalEmpty('Nessuna posizione attiva alla data selezionata.')));

}
defineScreen('albero-professionale','03','Albero professionale',['hr','manager','recruiter','director'],professionTree);
professionPositions.summary=()=>'';

document.addEventListener('click',event=>{
 const button=event.target.closest('[data-profession-path]');
 if(!button)return;
 professionSelection=JSON.parse(button.dataset.professionPath);
 render();
 document.querySelector('.tv-profession-tree [aria-current="true"]')?.focus({preventScroll:true});
});
