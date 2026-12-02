import {createRoot, type Root} from 'react-dom/client';
import {MotionConfig} from 'motion/react';
import SaveStatus, {Pill, type State} from './components/save-status';

declare global {interface Window {TimeVisionKokonutMeetings:{read:(id:string)=>{agenda:string,closed:boolean}|null;save:(id:string,text:string)=>void};}}
const draftKey='timevision-kokonut-drafts-v1';
const mounts=new Map<HTMLElement,{root:Root,id:string,pending:string|null}>();
const reduce=()=>matchMedia('(prefers-reduced-motion: reduce)').matches||document.documentElement.classList.contains('reduce-motion');
function drafts(){try{return JSON.parse(localStorage.getItem(draftKey)||'{}');}catch{return {};}}
function stage(id:string,text:string){const data=drafts();data[id]=text;localStorage.setItem(draftKey,JSON.stringify(data));}
function commit(id:string,text:string){window.TimeVisionKokonutMeetings.save(id,text);try{const data=drafts();delete data[id];localStorage.setItem(draftKey,JSON.stringify(data));}catch{/* The actual meeting was already committed. */}}
function flush(){for(const value of mounts.values())if(value.pending!==null){commit(value.id,value.pending);value.pending=null;}}
let status:State|null=null,statusRoot:Root|null=null,statusHost:HTMLElement|null=null,expiry:number|undefined,fresh:number|undefined;
function globalStatus(){
 const fullEditor=document.querySelector('[data-kokonut-meeting]');
 const parent=document.querySelector('#web-topbar .topbar-actions');
 if(!status||fullEditor||!parent){if(statusHost){statusRoot?.unmount();statusHost.remove();statusHost=null;statusRoot=null;}return;}
 if(!statusHost?.isConnected){statusRoot?.unmount();statusHost=document.createElement('span');statusHost.id='tv-save-status';statusHost.dataset.kokonutSaveStatus='original-pill';parent.prepend(statusHost);statusRoot=createRoot(statusHost);}
 statusHost.classList.toggle('dark-mode',document.documentElement.classList.contains('dark-mode'));
 statusHost.dataset.state=status.kind==='editing'?'dirty':status.kind;
 statusRoot?.render(<MotionConfig reducedMotion={reduce()?'always':'user'}><Pill state={status} now={Date.now()}/></MotionConfig>);
}
function show(state:State){clearTimeout(expiry);clearTimeout(fresh);status=state;globalStatus();if(state.kind==='saved'){fresh=window.setTimeout(()=>{if(status?.kind==='saved'){status={...status,fresh:false};globalStatus();}},1600);expiry=window.setTimeout(()=>{status=null;globalStatus();},3500);}}
window.addEventListener('timevision:saved',()=>show({kind:'saved',at:Date.now(),fresh:true}));
window.addEventListener('timevision:save-error',()=>show({kind:'error'}));
document.addEventListener('input',event=>{const el=event.target as HTMLElement;if(!el.closest('[data-kokonut-save-status]')&&!el.matches('input[type=search]')&&el.closest('#edit-form,#people-form,#suite-dialog form'))show({kind:'editing'});});
function refresh(){
 for(const [host,value] of mounts)if(!host.isConnected){if(value.pending!==null){try{commit(value.id,value.pending);}catch{/* Draft remains available on returning to the editor. */}}value.root.unmount();mounts.delete(host);}
 for(const host of document.querySelectorAll<HTMLElement>('[data-kokonut-meeting]')){
  host.classList.toggle('dark-mode',document.documentElement.classList.contains('dark-mode'));
  if(mounts.has(host))continue;
  const id=host.dataset.kokonutMeeting!,record=window.TimeVisionKokonutMeetings?.read(id);if(!record||record.closed)continue;
  const savedDraft=drafts()[id],initial=typeof savedDraft==='string'?savedDraft:record.agenda;
  host.replaceChildren();const root=createRoot(host),entry={root,id,pending:initial!==record.agenda?initial:null};mounts.set(host,entry);
  root.render(<SaveStatus title="Punti da discutere" defaultText={initial} initialDirty={initial!==record.agenda} idleMs={700} className="tv-kokonut-editor" reducedMotion={reduce()?'always':'user'} onTextChange={text=>{entry.pending=text;stage(id,text);}} onSave={async text=>{commit(id,text);if(entry.pending===text)entry.pending=null;}}/>);
 }
 if(status?.kind==='editing'&&!document.querySelector('#edit-form,dialog[open] form'))status=null;
 globalStatus();
}
let queued=false;
new MutationObserver(records=>{if(records.every(record=>(record.target as HTMLElement).closest?.('[data-kokonut-save-status]')))return;if(!queued){queued=true;queueMicrotask(()=>{queued=false;refresh();});}}).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['open']});
// Commit pending text before the existing navigation or close handlers run.
document.addEventListener('click',event=>{const target=event.target as HTMLElement;if(target.closest('[data-kokonut-meeting]')||!target.closest('a,button'))return;try{flush();}catch{event.preventDefault();event.stopImmediatePropagation();}},true);
document.addEventListener('change',event=>{if((event.target as HTMLElement).id==='role')try{flush();}catch{event.preventDefault();event.stopImmediatePropagation();}},true);
window.addEventListener('beforeunload',event=>{try{flush();}catch{event.preventDefault();event.returnValue='';}});
new MutationObserver(refresh).observe(document.documentElement,{attributes:true,attributeFilter:['class']});
refresh();
