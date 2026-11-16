const systemMotion=window.matchMedia('(prefers-reduced-motion: reduce)');
const systemTransparency=window.matchMedia('(prefers-reduced-transparency: reduce)');
function startupView(){return db.settings.startPage==='timesheet'?'timesheet':'stats';}
function initialDay(){const day=new Date();return day.getFullYear()+'-'+String(day.getMonth()+1).padStart(2,'0')+'-'+String(day.getDate()).padStart(2,'0');}
function transparencyMode(){return db.settings.transparency||(typeof db.settings.reduceTransparency==='boolean'?(db.settings.reduceTransparency?'reduce':'full'):'system');}
function reduceMotionEnabled(){const mode=db.settings.motion||'system';return mode==='reduce'||mode==='system'&&(window.timeVisionPlatform?.reduceMotion??systemMotion.matches);}
function applyAccessibilityPreferences(){
 const mode=transparencyMode(),reduce=mode==='reduce'||mode==='system'&&(window.timeVisionPlatform?.reduceTransparency??systemTransparency.matches);
 document.documentElement.classList.toggle('reduce-transparency',reduce);
 document.documentElement.classList.toggle('reduce-motion',reduceMotionEnabled());
 updateInterfaceScale();
}
systemMotion.addEventListener('change',applyAccessibilityPreferences);
systemTransparency.addEventListener('change',applyAccessibilityPreferences);
window.addEventListener('timevision-platform-change',()=>{applyAccessibilityPreferences();if(screen==='app-info')render();});
function settingsSelect(label,id,rows,value){return '<label class="field"><span>'+label+'</span><select id="'+id+'">'+options(rows,value,label)+'</select></label>';}
function settingsLink(label,action,detail=''){return '<button class="list-link" data-action="'+action+'"><span class="grow"><strong>'+label+'</strong>'+(detail?'<small>'+detail+'</small>':'')+'</span>'+icon('chevron')+'</button>';}
function settingsSection(title,body){return '<section class="settings-section"><h2>'+title+'</h2><div class="settings-group">'+body+'</div></section>';}
function settingsView(){
 const sizeLabel={system:'Segui sistema',standard:'Standard',large:'Grande',larger:'Molto grande'}[db.settings.textSize||'standard'];
 const appearance=settingsSelect('Aspetto','setting-appearance',[['system','Automatico (sistema)'],['light','Chiaro'],['dark','Scuro']],db.settings.appearance||'system')
 +settingsSelect('Lingua','setting-language',[['it','Italiano'],['en','English'],['de','Deutsch']],db.settings.language||'it')
 +settingsLink('Dimensione testo','text-settings',sizeLabel)
 +settingsSelect('Effetti di trasparenza','setting-transparency-mode',[['system','Segui sistema'],['full','Attivi'],['reduce','Ridotti']],transparencyMode())
 +settingsSelect('Animazioni','setting-motion',[['system','Segui sistema'],['reduce','Ridotte']],db.settings.motion||'system');
 const usage=settingsSelect('Schermata iniziale','setting-start-page',[['stats','Home'],['timesheet','Timesheet']],db.settings.startPage||'stats')
 +'<p class="settings-help">La scelta si applica alla prossima apertura dell’app.</p><label class="switch-row"><span>Conferma prima di eliminare<small>Chiedi conferma per attività, spese e richieste.</small></span><input id="setting-confirm-deletion" type="checkbox" '+(db.settings.confirmDeletion!==false?'checked':'')+'></label>';
 return back('Impostazioni')+'<div class="settings-page">'
 +settingsSection('Aspetto e lingua',appearance)
 +settingsSection('Preferenze di utilizzo',usage)
 +settingsSection('Notifiche',settingsLink('Preferenze notifiche','notification-settings','Timesheet, commesse, assenze e spese'))
 +settingsSection('Supporto e informazioni',settingsLink('Guida e assistenza','support')+settingsLink('Informazioni sull’app','app-info')+settingsLink('Ambiente dimostrativo','demo-settings','Dati di test e ripristino'))+'</div>';
}
function textSettingsView(){
 return back('Dimensione testo')+'<div class="settings-page"><section class="settings-group">'
 +settingsSelect('Dimensione testo','setting-text-size',[['standard','Standard'],['large','Grande'],['larger','Molto grande']],db.settings.textSize||'standard')
 +'<p class="settings-help">Puoi scegliere la dimensione del testo dell’app. Anche lo zoom del browser resta disponibile.</p></section><section class="settings-section text-preview"><h2>Anteprima</h2><p class="text-preview-title">La tua quindicina</p><p class="text-preview-body">24 di 80 ore registrate</p><p class="settings-help">Le dimensioni si applicano a tutta l’app.</p></section></div>';
}
function appInfoView(){
 const info=window.timeVisionPlatform||{};
 return back('Informazioni sull’app')+'<div class="settings-page"><h2>TimeVision</h2><dl class="settings-info"><div><dt>Versione</dt><dd data-i18n="off">'+esc(info.version||'1.0')+(info.build?' ('+esc(info.build)+')':'')+'</dd></div><div><dt>Ambiente</dt><dd>Dimostrativo</dd></div></dl><p class="small muted">Prototipo locale. Le modifiche sono salvate solo in questo browser. Nessun collegamento al gestionale TimeVision.</p></div>';
}
function demoSettingsView(){
 return back('Ambiente dimostrativo')+'<div class="settings-page"><p class="small muted">Ore, spese e richieste sono salvate su questo dispositivo. Gli invii sono simulati.</p><section class="settings-section"><h2>Dati di test</h2><p class="small muted">Ripristina ore, spese, richieste e preferenze iniziali. Questa operazione riguarda soltanto il prototipo nel browser.</p><button class="secondary danger settings-reset" data-action="reset">'+icon('refresh')+' Ripristina dati di test</button></section><p class="small muted">'+(storageAvailable?'Salvataggio locale attivo.':'Salvataggio non disponibile: verifica le impostazioni del browser.')+'</p></div>';
}
function notificationSettingsView(){
 const groups=[['Timesheet',['periodApproved']],['Commesse',['projectEnabled']],['Assenze',['vacationApproved','permitApproved']],['Spese',['expenseAccepted']]];
 return back('Notifiche')+'<p class="notification-intro">Scegli quali aggiornamenti vuoi ricevere.</p><div class="settings-page">'+groups.map(([title,keys])=>settingsSection(title,notificationTypes.filter(([key])=>keys.includes(key)).map(([key,label])=>'<label class="switch-row"><span>'+label+'</span><input type="checkbox" data-notification="'+key+'" '+(db.settings.notifications?.[key]!==false?'checked':'')+'></label>').join(''))).join('')+'</div><p class="small muted">Puoi modificare queste preferenze in qualsiasi momento.</p>';
}
function saveSettingControl(el){
 const keys={'setting-start-page':['startPage',['stats','timesheet']],'setting-text-size':['textSize',['system','standard','large','larger']],'setting-motion':['motion',['system','reduce']],'setting-transparency-mode':['transparency',['system','full','reduce']],'setting-confirm-deletion':['confirmDeletion',null]};
 const entry=keys[el.id];if(!entry)return false;
 const [key,values]=entry,previous=db.settings[key],next=structuredClone(db),top=$('.screen')?.scrollTop||0;
 if(values&&!values.includes(el.value))return true;
 next.settings[key]=values?el.value:el.checked;
 try{persist(next);applyAccessibilityPreferences();render();$('.screen').scrollTop=top;}
 catch(error){if(values)el.value=previous??(key==='transparency'?transparencyMode():values[0]);else el.checked=previous!==false;toast(error.message);}
 return true;
}
function deleteFormRecord(){
 if(draft.kind==='hours'&&periodLocked(db.entries.find(e=>e.id===editId)?.date||date)){toast('La quindicina è in approvazione: ore in sola lettura.');go('main');return;}
 const key={hours:'entries',expense:'expenses',absence:'absences',permission:'permissions'}[draft.kind],record=db[key]?.find(x=>x.id===editId);
 if(!record)return;
 if(draft.kind==='expense'&&periodLocked(record.date)||['absence','permission'].includes(draft.kind)&&record.status!=='Bozza'){toast('Documento in sola lettura');return;}
 const next=structuredClone(db);next[key]=next[key].filter(x=>x.id!==editId);
 try{persist(next);go(draft.kind==='permission'?'permissions':'main');toast('Registrazione eliminata');}catch(error){toast(error.message);}
}
function deleteEntryRecord(id){
 const x=db.entries.find(x=>x.id===id);if(!x||periodLocked(x.date)){closeEntrySheet();return;}
 try{const next=structuredClone(db);next.entries=next.entries.filter(x=>x.id!==id);persist(next);closeEntrySheet(()=>{render();toast('Attività eliminata · ore disponibili aggiornate');});}catch(error){$('.entry-sheet-error').textContent=translateUI(error.message);}
}
const settingsLanguageRows = "Aspetto e lingua|Appearance and language|Darstellung und Sprache\nDimensione testo|Text size|Textgröße\nSegui sistema|Follow system|Systemeinstellungen verwenden\nStandard|Standard|Standard\nGrande|Large|Groß\nMolto grande|Extra large|Sehr groß\nEffetti di trasparenza|Transparency effects|Transparenzeffekte\nAttivi|Enabled|Aktiviert\nRidotti|Reduced|Reduziert\nAnimazioni|Animations|Animationen\nRidotte|Reduced|Reduziert\nPreferenze di utilizzo|Usage preferences|Nutzungseinstellungen\nSchermata iniziale|Start screen|Startbildschirm\nLa scelta si applica alla prossima apertura dell’app.|This choice applies the next time you open the app.|Diese Auswahl gilt beim nächsten Start der App.\nConferma prima di eliminare|Confirm before deleting|Vor dem Löschen bestätigen\nChiedi conferma per attività, spese e richieste.|Ask for confirmation for activities, expenses and requests.|Bestätigung für Tätigkeiten, Ausgaben und Anträge anfordern.\nPreferenze notifiche|Notification preferences|Benachrichtigungseinstellungen\nTimesheet, commesse, assenze e spese|Timesheet, projects, leave and expenses|Zeiterfassung, Projekte, Abwesenheiten und Ausgaben\nSupporto e informazioni|Support and information|Hilfe und Informationen\nGuida e assistenza|Help and support|Anleitung und Hilfe\nInformazioni sull’app|About the app|Über die App\nAmbiente dimostrativo|Demo environment|Demo-Umgebung\nDati di test e ripristino|Demo data and reset|Testdaten und Zurücksetzen\nCon “Segui sistema” il testo segue le dimensioni scelte nelle impostazioni del dispositivo.|Choose the app text size. Browser zoom remains available.|Wähle die Textgröße der App. Der Browserzoom bleibt verfügbar.\nAnteprima|Preview|Vorschau\nLe dimensioni si applicano a tutta l’app.|The size applies throughout the app.|Die Größe gilt für die gesamte App.\nVersione|Version|Version\nAmbiente|Environment|Umgebung\nDimostrativo|Demo|Demo\nOre, spese e richieste sono salvate su questo dispositivo. Gli invii sono simulati.|Hours, expenses and requests are stored on this device. Submissions are simulated.|Stunden, Ausgaben und Anträge werden auf diesem Gerät gespeichert. Das Einreichen wird simuliert.".split('\n').map(row=>row.split('|'));
