(()=>{'use strict';
const endpoint='https://script.google.com/macros/s/AKfycbzTY-4mLhsfXF9E2-0C-40TVx4KGbD_EhLqi0NDYz9a1skfymRd0OmQPXKyTuPBaDaDuw/exec';
const key='zg-feedback-draft-v1';
const themed=!!document.getElementById('root');
const dialog=document.createElement('dialog');
dialog.className=themed?'v-picker-dialog v-surface--panel zg-feedback-dialog':'zg-feedback-home';
dialog.innerHTML='<div class="v-picker-scroll"><form id="zg-feedback-form" class="material-save-form"><h2>Обратная связь</h2><label class="v-field">Тип обращения<span class="v-select" data-field-state="ready"><span class="v-select-leading" aria-hidden="true">≡</span><select name="type"><option value="bug">Ошибка</option><option value="ux">Неудобство</option><option value="suggestion">Предложение</option></select><span class="v-select-caret" aria-hidden="true"></span></span></label><label class="v-field">Описание<textarea class="v-input" name="description" required maxlength="5000" rows="5" placeholder="Что произошло или что улучшить?"></textarea></label><p class="v-field-description">К отчёту приложатся настройки игры и параметры экрана. Не указывайте личные данные детей.</p><p role="status"></p></form></div><div class="v-picker-actions"><button class="v-control-button v-button v-button--primary" data-size="standard" type="submit" form="zg-feedback-form">Отправить</button><button class="v-control-button v-button v-button--secondary" data-size="standard" type="button" data-close>Закрыть</button></div>';
const style=document.createElement('style');style.textContent=`
.zg-feedback-trigger{color:#b43b3b!important;border-color:currentColor!important;background:transparent!important;box-shadow:none!important;cursor:pointer}
.zg-feedback-trigger::before,.zg-feedback-trigger::after{display:none!important}
.zg-feedback-trigger svg{width:100%;height:100%}
.zg-feedback-trigger:not(.v-icon-button){display:inline-grid;place-items:center;width:44px;height:44px;padding:9px;border:1.5px solid;border-radius:13px}
.zg-feedback-dialog{width:min(540px,calc(100vw - 2*var(--v-viewport-gap)));font:inherit}
.zg-feedback-dialog textarea{resize:vertical;font:inherit;color:inherit}
.zg-feedback-dialog h2{margin:0;color:inherit}
.zg-feedback-home{width:min(500px,90vw);max-height:90vh;overflow:auto;border:2px solid #8ba8b9;border-radius:26px;padding:24px;background:#fffdf3;color:#304b60;font:inherit;box-shadow:inset 0 0 0 5px #fffaf0,0 8px 20px #304b6026}
.zg-feedback-home::backdrop{background:#15202266}
.zg-feedback-home label,.zg-feedback-home select,.zg-feedback-home textarea{display:block;width:100%;margin:8px 0;font:inherit}
.zg-feedback-home select,.zg-feedback-home textarea{border:1px solid #8ba8b9;border-radius:12px;padding:10px;background:#fffdf3;color:inherit}
.zg-feedback-home .v-select-leading,.zg-feedback-home .v-select-caret{display:none}
.zg-feedback-home .v-picker-actions{display:flex;gap:12px;justify-content:center}
.zg-feedback-home button{font:inherit;padding:10px 18px;border:1px solid #8ba8b9;border-radius:12px;background:#fffdf3;color:inherit;cursor:pointer}
.zg-feedback-home button[type=submit]{background:#304b60;color:#fffdf3}
`;document.head.append(style);
const form=dialog.querySelector('form'),status=dialog.querySelector('[role=status]'),send=dialog.querySelector('[type=submit]');let report=null,pausedByUs=false;
function save(){try{localStorage.setItem(key,JSON.stringify(report));return true}catch{return false}}
function snapshot(){const game=new URLSearchParams(location.search).get('game')||'';let prefs={};try{prefs=JSON.parse(localStorage.getItem('zabavograd.game.v1.'+game)||'{}')}catch{}
const allowed=['mode','learning','filters','pairs','rounds','theme','preview','timed','seconds','withLives','lifeCount','lifeMode','captions','difficulty','format','formats','backStyle','task','settings'];
const settings=Object.fromEntries(allowed.filter(k=>Object.hasOwn(prefs,k)).map(k=>[k,prefs[k]]));
const active=!!document.querySelector('.game-active');const pause=document.querySelector('.toolbar-pause');
return {id:crypto.randomUUID(),page:location.pathname,section:game?(active?'Игра':'Настройки'):'Главная',game,mode:settings.mode,task:settings.learning?.exercise?.task||settings.task,materialSettings:{filters:settings.filters,learning:settings.learning,formats:settings.formats},gameSettings:settings,gameState:{started:active,pauseLabel:pause?.getAttribute('aria-label')},timer:{enabled:settings.timed,seconds:settings.seconds},viewport:innerWidth+'x'+innerHeight,screen:screen.width+'x'+screen.height,browser:navigator.userAgent,context:{fullscreen:!!document.fullscreenElement,devicePixelRatio:devicePixelRatio}}}
function openFeedback(){if(dialog.open)return;let draft;try{draft=JSON.parse(localStorage.getItem(key)||'null')}catch{}report=draft||snapshot();form.elements.type.value=report.type||'bug';form.elements.description.value=report.description||'';status.textContent=draft?'Восстановлено неотправленное обращение.':'';const host=document.querySelector('.v-game-screen')||document.fullscreenElement||document.body;host.append(dialog);const pause=document.querySelector('.game-active .toolbar-pause');pausedByUs=!!pause&&!pause.disabled&&pause.getAttribute('aria-label')==='Пауза';if(pausedByUs)pause.click();dialog.showModal();if(!draft)fetch(new URL('release.json',location.href),{cache:'no-store'}).then(r=>r.json()).then(v=>{if(report&&!draft)report.version=v.source_commit}).catch(()=>{});};
form.oninput=()=>{if(!report)report=snapshot();report.type=form.elements.type.value;report.description=form.elements.description.value;save()};
dialog.querySelector('[data-close]').onclick=()=>dialog.close();
dialog.addEventListener('close',()=>{if(pausedByUs){const p=document.querySelector('.toolbar-pause');if(p?.getAttribute('aria-label')==='Продолжить')p.click()}pausedByUs=false});
form.onsubmit=async e=>{e.preventDefault();if(!report)report=snapshot();report.type=form.elements.type.value;report.description=form.elements.description.value.trim();if(!report.description)return;const saved=save();send.disabled=true;status.textContent='Отправляем…';try{const response=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'text/plain'},body:JSON.stringify(report),signal:AbortSignal.timeout(20000)});const result=await response.json();if(!result.ok||result.id!==report.id)throw Error('not confirmed');try{localStorage.removeItem(key)}catch{}report=null;form.reset();status.textContent='Отчёт получен. Спасибо!';}catch{status.textContent=saved?'Не удалось подтвердить отправку. Черновик сохранён, повторите попытку.':'Не удалось отправить. Не закрывайте форму и повторите попытку.'}finally{send.disabled=false}};
document.body.append(dialog);document.addEventListener('click',e=>{if(e.target instanceof Element&&e.target.closest('[data-zg-feedback]'))openFeedback()});document.addEventListener('fullscreenchange',()=>{if(!dialog.open)(document.querySelector('.v-game-screen')||document.fullscreenElement||document.body).append(dialog)});
})();