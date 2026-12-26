'use strict';
/* 喵喵帳本：畫面在這裡，資料只在使用者自己的 Google 試算表和這支手機 */
const $=i=>document.getElementById(i),KEY='ledger.link',DATA='ledger.data';
const get=k=>{try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}},set=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const rid=()=>crypto.randomUUID?crypto.randomUUID():Date.now()+'-'+Math.random().toString(36).slice(2);
/** 只接受 Google Apps Script 的帳本網址 */
const readLink=s=>{const m=String(s).trim().match(/^(https:\/\/script\.google\.com\/(?:a\/macros\/[\w.-]+\/|macros\/)s\/[\w-]+\/exec)\?v=([a-f0-9]{32})$/);return m?{url:m[1],key:m[2]}:null};
let link=get(KEY);
/* 四季：3～5月春、6～8月夏、9～11月秋、12～2月冬。點右上角可以先看其他季節，重開會回到當季 */
const SEA=[['spring','春','#bfd9f9'],['summer','夏','#8fd6f5'],['autumn','秋','#f5c39b'],['winter','冬','#aebdee']];
let sea=[3,3,0,0,0,1,1,1,2,2,2,3][+new Intl.DateTimeFormat('en',{timeZone:'Asia/Taipei',month:'numeric'}).format()-1];
const season=()=>{const s=SEA[sea];document.body.dataset.season=s[0];document.querySelector('meta[name=theme-color]').content=s[2];$('sea').textContent=s[1];$('sea').setAttribute('aria-label','目前是'+s[1]+'天，點一下換季節')};season();
$('sea').onclick=()=>{sea=(sea+1)%4;season()};
const call=async(op,more,to=link)=>{let r;
  try{const q=await fetch(to.url+'?app=1',{method:'POST',credentials:'omit',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({op,key:to.key,...more}),signal:AbortSignal.timeout(40000)});r=JSON.parse(await q.text())}
  catch(e){$('net').textContent=navigator.onLine?'現在連不上帳本，畫面是上次的資料。':'沒有網路，畫面是上次的資料。';throw e}
  if(!r.ok){const e=new Error(r.error);e.said=r.error||'帳本沒有回應。';throw e}
  $('net').textContent='';return r};
const start=D=>{
const keepData=()=>set(DATA,D);
$('hello').hidden=true;$('app').hidden=false;
const n=x=>Math.round(x).toLocaleString('en-US'),neg=x=>(x<0?'−$':'$')+n(Math.abs(x)),esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const sh=(s,k)=>{const a=s.split('-').map(Number);return new Date(Date.UTC(a[0],a[1]-1,a[2]+k)).toISOString().slice(0,10)};
/* 每個分類：底色、圖示（40×40 貼紙風） */
/* 分類圖示由帳本程式提供，這裡只留備用的星星 */
const STARI=['#ece6f7','<path d="m20 5 4.500 9.500 10.500 1.300-7.700 7.200 2 10.300L20 28.200l-9.300 5.100 2-10.300L5 15.800l10.500-1.300z" fill="#ffdf86"/>'];const I=()=>(D.ui&&D.ui.icons)||{};
const ic=c=>`<svg viewBox="0 0 40 40" fill="none" stroke="#4a3a6e" stroke-width="2.200" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${(I()[c]||I().其他||STARI)[1]}</svg>`,co=c=>(I()[c]||I().其他||STARI)[0];
const bar=(v,m,x)=>`<div class="t"><i class="${x?'x':''}" style="width:${m>0?Math.max(0,Math.min(100,v/m*100)):0}%"></i></div>`;
const STAR='<svg viewBox="0 0 40 40"><ellipse cx="20" cy="26" rx="13" ry="11.500"/><ellipse cx="5.500" cy="16" rx="4" ry="5"/><ellipse cx="14.500" cy="7.500" rx="4.200" ry="5.500"/><ellipse cx="25.500" cy="7.500" rx="4.200" ry="5.500"/><ellipse cx="34.500" cy="16" rx="4" ry="5"/></svg>';
const draw=()=>{const s=D.state,ov=s.left<0,p=s.week?Math.max(0,Math.min(1,s.left/s.week)):0;
$('left').textContent='$'+n(Math.max(0,s.left));$('bal').style.transform=`translateY(${(1-p)*95}px)`;
$('ld').innerHTML=ov?`這週多花 $${n(-s.left)}<br>週一重新起飛`:`到週日還有 ${s.days} 天<br>一天約 $${n(s.left/s.days)}`;
const card=(c,l,tot,sub,big)=>`<div class="f${big?' big':''}" style="--c:${co(c)}">${ic(c)}<div><div>${esc(c)}</div><div class="a">${l<0?'超過 $'+n(-l):'$'+n(l)}</div>${bar(l<0?1:l,l<0?1:tot,l<0)}<div class="s">${sub}</div></div></div>`;
$('funds').innerHTML=(D.reserve[1]?card('預備金',D.reserve[0],D.reserve[1],'存到 $'+n(D.reserve[1])+' 就達標',1):'')+Object.entries(s.funds).filter(([c])=>!(D.ui.hide||[]).includes(c)).map(([c,f])=>card(c,f.total-f.used,f.total,(f.how=='年'?'全年 $':'每月 $')+n(f.budget))).join('');
const ym=s.today.slice(0,7),dy={};D.log.filter(r=>r[4]!='自動'&&r[3]!='收入').forEach(r=>dy[r[0]]=1);
const dn=new Date(Date.UTC(+ym.slice(0,4),+ym.slice(5),0)).getUTCDate(),fd=(new Date(ym+'-01T00:00:00Z').getUTCDay()+6)%7;let c=0;
$('bs').innerHTML=Array.from({length:dn},(_,i)=>{const d=ym+'-'+String(i+1).padStart(2,'0');if(dy[d])c++;return`<div class="st${dy[d]?' on':''}${d==s.today?' now':''}"${i?'':` style="grid-column:${fd+1}"`}>${STAR}<b>${i+1}</b></div>`}).join('');
$('bt').textContent=`${+ym.slice(5)}月踩了 ${c} 個腳印`;$('sk2').textContent=D.streak>1?`連續 ${D.streak} 天了。漏掉的日子，補記也算。`:'有記帳或回「沒花」，那天就會多一個腳印。';
const t=f=>D.log.filter(r=>r[0].startsWith(ym)&&f(r[3])).reduce((a,r)=>a+r[2],0),inc=t(c=>c=='收入'),sv=t(c=>c=='存款投資'),ou=t(c=>c!='收入'&&c!='存款投資');
$('mh').textContent=+ym.slice(5)+'月的收支';$('su').innerHTML=[['收入',inc,'var(--mint)'],['支出',ou,'var(--pink)'],['存款',sv,'var(--sky)'],['還剩',inc-ou-sv,'var(--butter)']].map(x=>`<div style="--c:${x[2]}">${x[0]}<b>${neg(x[1])}</b></div>`).join('');
const keep=$('m').value,ms=[...new Set([ym,...D.log.map(r=>r[0].slice(0,7))])].sort().reverse(),yrs=[...new Set(ms.map(x=>x.slice(0,4)))];
$('m').innerHTML=ms.map(x=>`<option value="${x}">${x.slice(0,4)}年${+x.slice(5)}月</option>`).join('')+yrs.map(y=>`<option value="${y}">${y}年累計</option>`).join('');$('m').value=[...ms,...yrs].includes(keep)?keep:ym;stat();
const wk=Array.from({length:8},(_,i)=>{const a=sh(s.mon,-7*i),b=sh(a,6);return[+a.slice(5,7)+'/'+ +a.slice(8)+'起',D.log.filter(r=>r[0]>=a&&r[0]<=b&&(s.how[r[3]]||'週')=='週').reduce((t,r)=>t+r[2],0)]}),wm=Math.max(s.week,...wk.map(x=>x[1]));
$('wk').innerHTML=wk.map((x,i)=>`<div class="r k"><span>${i?x[0]:'本週'}</span>${bar(x[1],wm,x[1]>s.week)}<b>${n(x[1])}</b></div>`).join('');
$('bl').innerHTML=D.bills.map(b=>`<div class="e">${ic(b[3]||'其他')}<div>${esc(b[1])}<div class="s">${+b[0].slice(5,7)}月${+b[0].slice(8)}日</div></div><b>${b[2]?'$'+n(b[2]):''}</b></div>`).join('')||'目前沒有。'};
const stat=()=>{const k=$('m').value,L=D.log.filter(r=>r[0].startsWith(k)),c={};L.filter(r=>r[4]!='自動'&&r[3]!='收入').forEach(r=>c[r[3]]=(c[r[3]]||0)+r[2]);
const e=Object.entries(c).filter(x=>x[1]).sort((a,b)=>b[1]-a[1]),au=L.filter(r=>r[4]=='自動'&&r[3]!='收入').reduce((t,r)=>t+r[2],0);
$('mt').textContent=neg(e.reduce((t,x)=>t+x[1],0));$('mn').textContent=au?`另有自動記錄的固定支出 $${n(au)}`:'';
$('cs').innerHTML=e.map(x=>`<div class="r">${ic(x[0])}<span>${esc(x[0])}</span>${bar(x[1],e[0][1])}<b>${n(x[1])}</b></div>`).join('')||'還沒有紀錄。';
const g={};L.filter(r=>r[3]=='收入').forEach(r=>g[r[1]]=(g[r[1]]||0)+r[2]);const ge=Object.entries(g).sort((a,b)=>b[1]-a[1]);
$('it').textContent=neg(ge.reduce((t,x)=>t+x[1],0));$('is').innerHTML=ge.map(x=>`<div class="e">${ic('收入')}<div>${esc(x[0])}</div><b>+$${n(x[1])}</b></div>`).join('')||'還沒有收入。到「今天」切換成收入，點一下就能帶出金額。';
$('lt').textContent=k.length==4?k+'年的紀錄（最近150筆）':(+k.slice(5))+'月的紀錄';
$('ls').innerHTML=L.slice().sort((a,b)=>a[0]<b[0]?1:-1).slice(0,150).map(r=>`<button class="e" data-id="${esc(r[6])}">${ic(r[3])}<div>${esc(r[1])}<div class="s">${r[0].slice(5).replace('-','/')}・${esc(r[3])}${r[5]?'・'+esc(r[5]):''}${r[4]=='自動'?'・自動':''}</div></div><b>${r[3]=='收入'?'+$'+n(r[2]):neg(r[2])}</b></button>`).join('')||'還沒有紀錄。'};
$('m').onchange=stat;
let mode='out';
const chips=()=>{const o=mode=='out'?((D.ui&&D.ui.chips)||[]).map(x=>[x[0],x[1],x[0]]):[...D.income.map(x=>[x[0]+' '+n(x[1]),'收入',x[0]+' '+x[1]]),['其他','收入','']];
$('ch').innerHTML=o.map(x=>`<button type="button" data-t="${esc(x[2])}">${ic(x[1])}${esc(x[0])}</button>`).join('');$('say').placeholder=mode=='out'?'午餐120 飲料55':'代課800';document.querySelectorAll('#sg button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.k==mode))};
$('sg').onclick=e=>{const k=e.target.dataset.k;if(k&&k!=mode){mode=k;$('say').value='';chips()}};chips();
let pend=null;
const send=async t=>{$('go').disabled=true;$('rep').className='';$('rep').textContent='記錄中…';
if(!pend||pend.t!==t)pend={t,id:rid()}; // 同一句重送時沿用編號，帳本不會記兩次
try{const r=await call('say',{text:t,id:pend.id});pend=null;D=r.data;keepData();$('say').value='';$('rep').textContent=r.reply;$('rep').className='pop';draw();chips()}
catch(e){$('say').value=t.replace(/^收入 /,'');$('rep').textContent=e.said||'沒有連上，這筆還沒確認記到。有網路後再按一次「記一筆」，不會重複記。'}
$('go').disabled=false};
$('ch').onclick=e=>{const b=e.target.closest('button');if(!b||$('go').disabled)return;if(b.dataset.t=='沒花')return send('沒花');const i=$('say');i.value=mode=='in'?b.dataset.t:(i.value.trim()+' '+b.dataset.t).trim();i.focus()};
$('f').onsubmit=e=>{e.preventDefault();const t=$('say').value.trim();if(t&&!$('go').disabled)send(mode=='in'&&!/^(收入|設定)/.test(t)?'收入 '+t:t)};
let cur=null,sure=0,last=Date.now();
$('ls').onclick=e=>{const b=e.target.closest('[data-id]');cur=b&&D.log.find(r=>r[6]==b.dataset.id);if(!cur)return;
$('ec').innerHTML=(cur[3]=='收入'?['收入']:D.cats).map(c=>`<option>${esc(c)}</option>`).join('');$('ei').value=cur[1];$('ea').value=cur[2];$('ec').value=cur[3];$('ed').value=cur[0];sure=0;$('edl').textContent='刪除';$('eer').textContent='';$('dg').showModal()};
const edit=ch=>{const bs=[...document.querySelectorAll('.ac button')],lock=v=>bs.forEach(b=>b.disabled=v);lock(true);$('eer').textContent='儲存中…';
call('edit',{id:cur[6],ch}).then(r=>{lock(false);D=r.data;keepData();$('dg').close();draw()}).catch(e=>{lock(false);$('eer').textContent=e.said||'沒有連上，請再試一次。'})};
$('ef').onsubmit=e=>{e.preventDefault();edit({item:$('ei').value,amt:$('ea').value,cat:$('ec').value,date:$('ed').value})};
$('edl').onclick=()=>{if(sure)return edit({del:true});sure=1;$('edl').textContent='再按一次刪除'};$('ecl').onclick=()=>$('dg').close();
const refresh=async()=>{if($('dg').open||$('go').disabled)return;last=Date.now();try{const r=await call('data');if($('dg').open||$('go').disabled)return;D=r.data;keepData();draw();chips()}catch(e){if(e.said)$('net').textContent=e.said}};
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&Date.now()-last>30000)refresh()});addEventListener('online',refresh);
document.querySelector('nav').onclick=e=>{const v=e.target.dataset.v;if(v==null)return;document.querySelectorAll('.view').forEach((x,i)=>x.classList.toggle('on',i==v));document.querySelectorAll('nav button').forEach((x,i)=>x.setAttribute('aria-pressed',i==v));scrollTo(0,0)};
draw();
refresh();
};
const connect=async(l,first)=>{const b=$('lgo');b.disabled=true;$('lmsg').textContent='連接中…';
  try{const r=await call('data',{},l);link=l;set(KEY,l);set(DATA,r.data);if(first)start(r.data);else location.reload()}
  catch(e){$('lmsg').textContent=e.said||'連不上帳本。請確認網路，還有帳本程式已經更新成新版本。'}
  b.disabled=false};
$('lf').onsubmit=e=>{e.preventDefault();const l=readLink($('lurl').value);if(!l){$('lmsg').textContent='這不是帳本網址。請在 LINE 傳「帳本」，複製整串貼上。';return}connect(l,true)};
/* 從 LINE 點「App」連結進來時，# 後面帶著帳本網址；讀完立刻從網址列清掉 */
const viaHash=readLink(decodeURIComponent(location.hash.slice(1)));
if(location.hash)history.replaceState(null,'',location.pathname);
const old=get(DATA);
if(link&&old)start(old);
if(viaHash&&!(link&&link.url===viaHash.url&&link.key===viaHash.key)){
  if(link&&old){$('app').hidden=true;$('hello').hidden=false;$('lmsg').textContent='這支手機已經連著一本帳本。按「連接」會換成連結裡的這一本。'}
  $('lurl').value=viaHash.url+'?v='+viaHash.key;if(!link)connect(viaHash,true)}
else if(!(link&&old)){$('hello').hidden=false;if(link){$('lurl').value=link.url+'?v='+link.key;connect(link,true)}}
/* 安裝按鈕 */
let ask=null;addEventListener('beforeinstallprompt',e=>{e.preventDefault();ask=e;$('inst').hidden=false});
$('inst').onclick=async()=>{if(!ask)return;ask.prompt();await ask.userChoice;ask=null;$('inst').hidden=true};
addEventListener('appinstalled',()=>$('inst').hidden=true);
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js');
