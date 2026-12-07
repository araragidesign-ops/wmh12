(() => {
'use strict';
const LOCALES=window.CONCERT_LOCALES;
const $=id=>document.getElementById(id);
const supported=['ja','en','zh-Hans','vi','tl'];
let language='ja',cur=null;
const tr=k=>LOCALES[language][k];
const errors={inst:'errInstrument',name:'errName',aff:'errAffiliation',zip:'errPostal',tel:'errPhone',addr:'errAddress',guard:'errGuardian',mail:'errEmail',consent:'errConsent'};
let invalidKeys=[],invalidMsg={};
const ENDPOINT=((window.WMH12_CONFIG||{}).formEndpoint||'').trim();
let formStatusKey='';
function translate(lang,updateURL=true){
 if(!supported.includes(lang))lang='ja';
 language=lang;document.documentElement.lang=lang;
 document.title=tr('pageTitle');document.querySelector('meta[name="description"]').content=tr('description');
 document.querySelectorAll('[data-i18n]').forEach(el=>{el.innerHTML=tr(el.dataset.i18n)});
 for(const [attr,key] of [['aria-label','i18nAria'],['alt','i18nAlt'],['placeholder','i18nPlaceholder']]){
  document.querySelectorAll(`[data-${key.replace(/[A-Z]/g,m=>'-'+m.toLowerCase())}]`).forEach(el=>el.setAttribute(attr,tr(el.dataset[key])));
 }
 $('language').value=lang;
 const outlets=tr('playguideBody').split(/\s*／\s*|\s+\/\s+/);
 $('ticket-outlets').replaceChildren(...outlets.map(s=>{const li=document.createElement('li');li.textContent=s;return li}));
 invalidKeys.forEach(k=>$('e-'+k).textContent=tr(invalidMsg[k]||errors[k]));
 $('st').textContent='';
 if(formStatusKey)$('fs').textContent=tr(formStatusKey);
 try{localStorage.setItem('wmh12-language',lang)}catch{}
 if(updateURL){try{const u=new URL(location.href);u.searchParams.set('lang',lang);history.replaceState(null,'',u)}catch{}}
}
let initial=new URLSearchParams(location.search).get('lang');
if(!supported.includes(initial)){try{initial=localStorage.getItem('wmh12-language')}catch{}}
translate(initial||'ja',false);
$('language').addEventListener('change',e=>translate(e.target.value));
const INST=['Pic.＆Fl.','Ob.','B♭Cl.','Bass Cl.','A.Sax.','T.Sax.','B.Sax.','Bn.','Tp.','Hr.','Tb.','Euph.','Tuba','S.Bass','Perc.（S.Dr.）'];
INST.forEach(v=>{const o=document.createElement('option');o.value=v;o.textContent=v;$('inst').appendChild(o)});
function route(){
 const hash=(location.hash||'#home').slice(1),aud=hash==='audition'||hash==='apply';
 $('v-home').classList.toggle('on',!aud);$('v-audition').classList.toggle('on',aud);
 if(hash==='home'||hash==='audition')window.scrollTo(0,0);
 else{const el=$(hash);if(el)el.scrollIntoView()}
}
window.addEventListener('hashchange',route);route();
const minor=$('minor');
minor.addEventListener('change',()=>{$('g-guard').hidden=!minor.checked;$('guard').required=minor.checked;if(!minor.checked)$('consent').checked=false});
$('guard').required=false;
// Entries are kept only in page memory. They leave the browser only when the applicant presses the online submit button.
function validate(online){
 invalidKeys=[];invalidMsg={};
 const need=['inst','name','aff','zip','tel','addr'];if(minor.checked)need.push('guard');
 Object.keys(errors).forEach(k=>{$('e-'+k).textContent='';$(k).removeAttribute('aria-invalid')});
 need.forEach(k=>{if(!$(k).value.trim())invalidKeys.push(k)});
 const m=$('mail').value.trim();
 if(m&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(m))invalidKeys.push('mail');
 else if(online&&!m){invalidKeys.push('mail');invalidMsg.mail='errEmailRequired'}
 if(online&&minor.checked&&!$('consent').checked)invalidKeys.push('consent');
 invalidKeys.forEach(k=>{$('e-'+k).textContent=tr(invalidMsg[k]||errors[k]);$(k).setAttribute('aria-invalid','true')});
 if(invalidKeys.length)$(invalidKeys[0]).focus();
 return !invalidKeys.length;
}
function data(){
 const g=k=>$(k).value.trim(),now=new Date();
 const date=new Intl.DateTimeFormat('ja-JP-u-ca-japanese',{era:'long',year:'numeric',month:'long',day:'numeric',timeZone:'Asia/Tokyo'}).format(now);
 return {date,inst:g('inst'),part:g('part'),name:g('name'),kana:g('kana'),aff:g('aff'),minor:minor.checked,guard:minor.checked?g('guard'):'',zip:g('zip'),tel:g('tel'),addr:g('addr'),mail:g('mail')};
}
function wrapText(c,t,x,y,w,lh){let line='';for(const ch of t){if(c.measureText(line+ch).width>w){c.fillText(line,x,y);y+=lh;line=ch}else line+=ch}if(line)c.fillText(line,x,y);return y}
async function draw(d){
 try{await Promise.race([document.fonts.ready,new Promise(resolve=>setTimeout(resolve,1500))])}catch(e){}
 const c=$('cv').getContext('2d');const W=1240,H=1754;
 c.fillStyle='#fff';c.fillRect(0,0,W,H);c.fillStyle='#111';c.strokeStyle='#111';c.textBaseline='alphabetic';
 const S='"Noto Sans JP",sans-serif',M='"Shippori Mincho B1",serif';
 c.font='500 26px '+S;c.fillText("Wako's Music Holiday Concert Vol.12　アメリカ＆日本 国際交流コンサート",100,140);
 c.font='800 60px '+M;c.textAlign='center';c.fillText('オーディション申込書',W/2,250);c.textAlign='right';
 c.font='400 28px '+S;c.fillText('申込日　'+d.date,W-100,320);c.textAlign='left';
 const X=100,TW=W-200,LW=300;let y=360;
 const rows=[
  ['応募楽器名・パート',[d.inst+(d.part?'　（希望パート：'+d.part+'）':'')],110],
  ['受験者氏名',[d.name+(d.kana?'　（'+d.kana+'）':'')],110],
  ['所属・学校・学年',[d.aff],110],
  ['保護者氏名（自署）\n※未成年の方',[d.minor?d.guard:'（成年のため不要）','自署：'],170],
  ['住所',['〒'+d.zip,d.addr],150],
  ['電話番号',[d.tel],100],
  ['メールアドレス',[d.mail||'—'],100]];
 c.lineWidth=2;
 rows.forEach(([lab,vals,h])=>{
  c.strokeRect(X,y,TW,h);c.beginPath();c.moveTo(X+LW,y);c.lineTo(X+LW,y+h);c.stroke();
  c.fillStyle='#f1ede4';c.fillRect(X+1,y+1,LW-2,h-2);c.fillStyle='#111';
  c.font='700 26px '+S;lab.split('\n').forEach((l,i)=>{c.font=(i?'400 22px ':'700 26px ')+S;c.fillText(l,X+20,y+46+i*34)});
  c.font='400 32px '+S;let yy=y+52;
  vals.forEach(v=>{if(v==='自署：'){c.font='400 24px '+S;c.fillStyle='#666';c.fillText('保護者自署：',X+LW+24,y+h-30);c.beginPath();c.moveTo(X+LW+180,y+h-24);c.lineTo(X+TW-30,y+h-24);c.lineWidth=1;c.stroke();c.lineWidth=2;c.fillStyle='#111'}else{yy=wrapText(c,v,X+LW+24,yy,TW-LW-48,42)+46}});
  y+=h;
 });
 y+=70;c.font='700 28px '+S;c.fillText('オーディション',X,y);
 c.font='400 25px '+S;
 ['日時：2027年1月23日（土）13:30〜16:30','場所：ベルウイング武道交流館（三重県名張市蔵持町里2928番地）','受験料：中高生 500円／一般 1,500円（当日持参）','練習会：2月14日（日）、3月7日（日）、3月13日（土）午後','申込締切：2027年1月12日（火）'].forEach((t,i)=>c.fillText(t,X,y+48+i*40));
 y+=48+5*40+40;
 c.fillStyle='#0a0f2e';c.fillRect(X,y,TW,150);c.fillStyle='#f0d68f';c.font='700 28px '+S;c.fillText('送り先　ワコーズミュージックホリデイ実行委員会',X+30,y+50);
 c.fillStyle='#fff';c.font='400 24px '+S;c.fillText('〒518-0625 三重県名張市桔梗が丘5-8-80-1 ミュージックガーデン 米田眞理子方',X+30,y+90);
 c.font='700 30px '+S;c.fillText('TEL＆FAX 0595-66-1608',X+30,y+132);
}

function sheetText(d){return ['【オーディション申込書】Wako’s Music Holiday Vol.12','申込日：'+d.date,'応募楽器：'+d.inst+(d.part?'（希望パート：'+d.part+'）':''),'氏名：'+d.name+(d.kana?'（'+d.kana+'）':''),'所属・学校・学年：'+d.aff,d.minor?'保護者氏名：'+d.guard:'','住所：〒'+d.zip+' '+d.addr,'電話番号：'+d.tel,d.mail?'メール：'+d.mail:''].filter(Boolean).join('\n')}
const smooth=()=>matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth';
function setFormStatus(key,isErr){formStatusKey=key;$('fs').textContent=key?tr(key):'';$('fs').classList.toggle('err-msg',!!isErr)}
// Paper application (post / fax)
$('make').addEventListener('click',async()=>{setFormStatus('');if(!validate(false))return;cur=data();await draw(cur);$('out').classList.add('on');$('st').textContent='';$('out').scrollIntoView({behavior:smooth()})});
// Online application: sent by email through the Google Apps Script web app set in config.js
$('f').addEventListener('submit',async e=>{
 e.preventDefault();setFormStatus('');
 if(!validate(true))return;
 if(!ENDPOINT){setFormStatus('notConfigured',true);return}
 const d=data();
 const body=new URLSearchParams({lang:language,date:d.date,inst:d.inst,part:d.part,name:d.name,kana:d.kana,aff:d.aff,minor:d.minor?'yes':'no',guard:d.guard,consent:d.minor&&$('consent').checked?'yes':'no',zip:d.zip,tel:d.tel,addr:d.addr,mail:d.mail,website:$('website').value});
 const btn=$('send');btn.disabled=true;setFormStatus('sending');
 const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),30000);
 try{
  const res=await fetch(ENDPOINT,{method:'POST',body,signal:ctl.signal});
  const j=await res.json().catch(()=>({}));
  if(!res.ok||!j.ok)throw new Error(j.error||'send');
  setFormStatus('');
  $('done-text').textContent=sheetText(d);
  $('f').hidden=true;$('out').classList.remove('on');
  $('done').classList.add('on');$('done').scrollIntoView({behavior:smooth()});$('done').focus({preventScroll:true});
 }catch(err){setFormStatus('sentFail',true)}
 finally{clearTimeout(timer);btn.disabled=false}
});
$('edit').addEventListener('click',()=>{$('f').scrollIntoView();$('name').focus()});
$('copy').addEventListener('click',async()=>{
 if(!cur)return;
 try{
  if(navigator.clipboard&&window.isSecureContext){await navigator.clipboard.writeText(sheetText(cur))}
  else{const tmp=document.createElement('textarea');tmp.value=sheetText(cur);tmp.style.position='fixed';tmp.style.opacity='0';document.body.appendChild(tmp);tmp.select();const ok=document.execCommand('copy');tmp.remove();if(!ok)throw new Error('copy')}
  $('st').textContent=tr('copied');
 }catch{$('st').textContent=tr('copyFailed')}
});
$('save').addEventListener('click',()=>{
 if(!cur)return;
 $('cv').toBlob(blob=>{
  if(!blob){$('st').textContent=tr('saveFailed');return}
  const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;
  a.download='WMH12_audition_'+cur.name.replace(/[\\/:*?"<>|\s]/g,'')+'.png';
  document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),10000);
  $('st').textContent=tr('saved');
 },'image/png');
});
})();
