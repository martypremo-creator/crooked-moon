{
const $=i=>document.getElementById(i);
const N=['Vander','Godfried','Lucy','Lyla','Husk','Herkulee'],T=[0,3],PCS=[1,2,4,5];
// Trick rules follow the published game; "how" is what the DM does at a real table.
const M={
 read:{n:'Hard Read',s:'Insight',d:'Before their turn, one opponent has to show them their dice. Nobody else sees.'},
 deft:{n:'Deft Hands',s:'Sleight of Hand',d:'Before their turn, they turn one of their own dice to any number.'},
 sly:{n:'Sly Reveal',s:'Stealth',d:'They show their dice to one opponent, who can choose to show theirs back.'},
 poker:{n:'Poker Face',s:'Deception',d:'When someone calls liar on them, they roll Deception against 15, or the caller’s Wisdom score if that is higher. If they make it, the caller has to take it back.'},
 daring:{n:'Daring Dicer',s:'Dice set',d:'Right after rolling, they turn as many of their own dice as they like to any number.'},
 luck:{n:'Fated Luck',s:'Anyone',d:'Before their turn, they reroll all their own dice.'}};
const DEF={tips:true,slow:false,both:false,real:false,cheat:true,has:{1:['read'],2:[],4:[],5:['read','deft','poker']}};
let O;try{O={...DEF,...JSON.parse(localStorage.getItem('liarsdice')||'{}')}}catch{O={...DEF}}
O.has={...DEF.has,...O.has};
const save=()=>{try{localStorage.setItem('liarsdice',JSON.stringify(O))}catch{}};
const WIS={3:16},DEC={5:7};// Lyla's Wisdom beats the usual 15; Deception bonus off the sheet, others assumed +5
let G,tm,shown='';
const rnd=n=>Math.floor(Math.random()*n),d6=()=>1+rnd(6),roll=n=>Array.from({length:n},d6).sort();
const w=(d,f)=>d===f||d===1,cnt=(a,f)=>a.filter(d=>w(d,f)).length,sum=a=>a.reduce((x,y)=>x+y,0);
const W='zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty'.split(' ');
const wd=n=>W[n]||String(n),bt=b=>`${wd(b.q)} ${b.f}${b.q===1?'':'s'}`,cap=s=>s[0].toUpperCase()+s.slice(1);
const tot=()=>sum(G.n),alive=()=>N.map((_,i)=>i).filter(i=>G.n[i]),nx=i=>{do i=(i+1)%6;while(!G.n[i]);return i};
const mine=i=>i===0||(i===3&&O.both),team=i=>T.includes(i);
const atLeast=(n,k)=>{if(k<=0)return 1;if(k>n)return 0;let s=0,c=1;for(let x=0;x<=n;x++){if(x)c=c*(n-x+1)/x;if(x>=k)s+=c*(1/3)**x*(2/3)**(n-x)}return Math.min(1,s)};
const known=i=>team(i)?G.d[0].concat(G.d[3]):G.d[i].concat(...Object.values(G.k[i]));
const chance=(i,q,f)=>{const k=known(i);return atLeast(tot()-k.length,q-cnt(k,f))};
const low=f=>G.b?(f>G.b.f?G.b.q:G.b.q+1):1,ok=(q,f)=>f>=2&&f<=6&&q>=low(f)&&q<=tot();
const raises=()=>{const r=[];for(let f=2;f<=6;f++)for(let k=0;k<(G.b?2:tot());k++)if(ok(low(f)+k,f))r.push({q:low(f)+k,f});return r};
function best(i){let r=raises().map(x=>({...x,p:chance(i,x.q,x.f)}));if(!r.length)return null;
 if(!G.b){const g=r.filter(x=>x.p>.8);return(g.length?g:r).sort((a,b)=>b.q-a.q||b.p-a.p)[0]}
 return r.sort((a,b)=>b.p-a.p||a.q-b.q)[0]}
const log=t=>{G.log.unshift(t);G.log.length=Math.min(G.log.length,80)};
const has=(i,m)=>O.cheat&&PCS.includes(i)&&G.u[i]>0&&G.n[i]>0&&(m==='luck'||O.has[i].includes(m));

function fresh(){clearTimeout(tm);G={n:[5,5,5,5,5,5],u:[0,3,3,0,3,3],log:[],r:0,over:null};deal(0)}
function deal(s){G.r++;Object.assign(G,{b:null,say:[],trail:[],rev:null,card:null,sig:null,moved:false,noCall:false,wait:false,turn:G.n[s]?s:nx(s)});
 G.d=G.n.map(roll);G.k=N.map(()=>({}));
 G.enter=O.real?T.filter(i=>mine(i)&&G.n[i]):[];G.enter.forEach(i=>G.d[i]=[]);
 log(`Round ${G.r}. ${tot()} dice on the table.`);
 const dare=PCS.filter(i=>has(i,'daring')&&Math.random()<.4);
 dare.forEach(i=>{const f=[2,3,4,5,6].sort((a,b)=>cnt(G.d[i],b)-cnt(G.d[i],a))[0];G.d[i]=G.d[i].map(()=>f);G.u[i]--;note(i,'daring')});
 if(dare.length)show('daring',`${dare.map(i=>N[i]).join(' and ')} used Daring Dicer`,'They just turned some of their dice to whatever they wanted. Expect a big bid they can back up.',null);
 pick();draw();go()}
const note=(i,m)=>{const t=`${N[i]} uses ${M[m].n}.`;G.trail.push(t);log(t)};
function show(m,h,t,next){G.card={h,t,next}}
function pick(){if(!mine(G.turn))return;const b=best(G.turn);G.s=b?{q:b.q,f:b.f}:null;if(!G.b&&G.r===1&&G.turn===0)G.s={q:2,f:2}}
function go(){clearTimeout(tm);if(G.over||G.enter.length||G.rev||G.card||mine(G.turn))return;
 if(O.slow&&G.n[0]){if(!G.wait){G.wait=true;draw()}return}
 tm=setTimeout(()=>bot(G.turn),G.n[0]||O.both?1700:600)}

// A party member in trouble may spend a trick before acting.
function trick(i){if(G.moved||!PCS.includes(i)||!O.cheat||!G.u[i])return false;
 const b=best(i),call=G.b&&!G.noCall?1-chance(i,G.b.q,G.b.f):0,hope=Math.max(b?b.p:0,call);
 if(hope>.68||Math.random()>.55)return false;
 const f=b?b.f:G.b?G.b.f:6,opt=[];
 if(has(i,'read'))opt.push('read');if(has(i,'deft')&&G.d[i].some(d=>!w(d,f)))opt.push('deft');
 if(has(i,'sly'))opt.push('sly');if(cnt(G.d[i],f)*3<G.n[i])opt.push('luck');
 if(!opt.length)return false;const m=opt[rnd(opt.length)],foes=alive().filter(j=>j!==i&&!G.k[i][j]);
 if((m==='read'||m==='sly')&&!foes.length)return false;
 G.u[i]--;G.moved=true;note(i,m);const n=N[i];let t='';
 if(m==='read'){const j=G.b&&foes.includes(G.b.by)?G.b.by:foes[rnd(foes.length)];G.k[i][j]=[...G.d[j]];
  t=team(j)?`${n} picked ${N[j]}. At the table, tip ${N[j]}’s cup so only ${n} can see. They now know those dice.`:`${n} picked ${N[j]}, who has to show them their dice. You don’t get to see.`}
 if(m==='deft'){const x=G.d[i].findIndex(d=>!w(d,f));G.d[i][x]=f;G.d[i].sort();t=`${n} turned one of their dice to a new number. You don’t know which. It probably helps the number they bid next.`}
 if(m==='luck'){G.d[i]=roll(G.n[i]);G.k.forEach(k=>delete k[i]);t=`${n} didn’t like their dice and rolled them all again. Forget anything you guessed about their hand.`}
 if(m==='sly'){const p=foes.filter(j=>!team(j)),j=(p.length?p:foes)[0];
  if(team(j)){t=`${n} showed ${N[j]} their dice: ${G.d[i].join(', ')}. You can show yours back or refuse. Here ${N[j]} just grins and refuses.`}
  else{G.k[i][j]=[...G.d[j]];G.k[j][i]=[...G.d[i]];t=`${n} and ${N[j]} showed each other their dice. They’re working together this round.`}}
 show(m,`${n} used ${M[m].n}`,t,null);draw();return true}

function bot(i){if(G.turn!==i||G.rev||G.card||G.over||G.enter.length)return;G.wait=false;
 if(trick(i))return;
 const b=best(i),foe=G.b&&!(team(i)&&team(G.b.by)),p=G.b?chance(i,G.b.q,G.b.f):1;
 if(i===3&&G.sig){const s=G.sig;G.sig=null;
  if(s==='call'&&foe&&!G.noCall)return call(i);
  if(s!=='call'&&ok(low(s),s)&&chance(3,low(s),s)>.1)return bid(i,low(s),s);
  log('Lyla shakes her head at your signal and plays it her way.')}
 if(G.b&&!G.noCall&&(!b||(foe?p<.26+Math.random()*.14:p<.02)))return call(i);
 let m=b;if(!G.b&&Math.random()<.5)m={q:Math.max(1,b.q-1),f:b.f};
 else if(G.b&&Math.random()<.2){const r=raises().sort((x,y)=>chance(i,y.q,y.f)-chance(i,x.q,x.f));m=r[Math.min(2,r.length-1)]}
 bid(i,m.q,m.f)}
function bid(i,q,f){if(G.turn!==i||G.rev||G.card||G.enter.length||!ok(q,f))return;
 G.b={q,f,by:i};const t=`${N[i]} bids ${bt(G.b)}.`;G.say[i]=cap(bt(G.b));G.trail.push(t);log(t);
 G.turn=nx(i);G.moved=G.noCall=G.wait=false;pick();draw();go()}
function call(i){const b=G.b;if(!b||G.turn!==i||G.rev||G.card||G.noCall)return;const j=b.by;
 G.say[i]='Liar!';const t=`${N[i]} calls liar on ${N[j]}.`;G.trail.push(t);log(t);
 if(has(j,'poker')&&raises().length&&chance(j,b.q,b.f)<.5){G.u[j]--;note(j,'poker');
  const r=1+rnd(20),m=DEC[j]??5,dc=Math.max(15,WIS[i]||0),win=r+m>=dc;
  const roll=`They rolled ${r} plus ${m} for ${r+m}, against ${dc}.`;
  if(win){G.noCall=true;show('poker',`${N[j]} used Poker Face, and it worked`,`${roll} ${N[i]} loses their nerve and takes back the challenge. Now ${N[i]} has to bid higher.`,()=>{G.say[i]='Backs down';pick()})}
  else show('poker',`${N[j]} tried Poker Face and failed`,`${roll} The challenge stands, so every cup comes up.`,()=>reveal(i));
  draw();return}
 reveal(i)}
function reveal(i){const b=G.b,per=G.d.map(a=>cnt(a,b.f)),c=sum(per),good=c>=b.q,l=good?i:b.by;G.n[l]--;
 const t=`There ${c===1?'is':'are'} ${wd(c)}, and the bid was ${bt(b)}. ${good?`The bid was true, so ${N[l]} loses a die for calling it.`:`The bid was too high, so ${N[l]} loses a die.`}${G.n[l]?'':` ${N[l]} is out.`}`;
 G.rev={t,l,per,c};G.trail.push(t);log(t);const a=alive();
 if(a.every(team))G.over='Your side wins! The party owes their king.';else if(!a.some(team))G.over='The party wins. You owe them double pay.';
 draw()}

const PIP={1:[4],2:[2,6],3:[2,4,6],4:[0,2,6,8],5:[0,2,4,6,8],6:[0,2,3,5,6,8]};
const die=(d,c='')=>`<svg class="die ${c}" viewBox="0 0 30 30" role="img" aria-label="${d||'hidden die'}"><rect width="30" height="30" rx="6" fill="${d?'#d5c6a2':'#2a1730'}"/><rect width="30" height="27" rx="6" fill="${d?'#f1e8d2':'#6d4a7d'}"/>${d?PIP[d].map(p=>`<circle cx="${7.5+p%3*7.5}" cy="${6.5+Math.floor(p/3)*7}" r="${d===1?4.2:2.7}" fill="${d===1?'#c8452f':'#241a12'}"/>`).join(''):''}</svg>`;
const CUP=`<svg class="cup" viewBox="0 0 60 56" aria-hidden="true"><ellipse cx="30" cy="50" rx="28" ry="6" fill="#2a1730"/><path d="M15 4h30l8 44a23 6 0 0 1-46 0z" fill="#6b4526"/><path d="M34 4h11l8 44q-4 4-13 5z" fill="#3f2817"/><path d="M11 30h38l1.500 7h-41z" fill="#e2b04a"/></svg>`;
const hit=d=>G.rev?(w(d,G.b.f)?'k':'n'):G.b&&O.tips&&w(d,G.b.f)?'k':'';
function risk(p){return p>=.75?'safe':p>=.45?'risky':'bluff'}
function coach(){if(!O.tips||G.over||G.card)return'';
 if(G.enter.length)return'<p>Roll your real dice behind your hand, then tap in what you got.</p>';
 if(G.rev)return`<p><b>How that added up.</b> ${N.map((n,i)=>G.d[i].length?`${n} ${G.rev.per[i]}`:'').filter(Boolean).join(', ')}. That makes ${G.rev.c}. The outlined dice are the ones that counted, and the 1s are wild.</p>`;
 const k=G.d[0].concat(G.d[3]);if(!k.length)return'';
 const me=mine(G.turn),u=tot()-k.length,f=me&&G.s?G.s.f:G.b?G.b.f:2,h=cnt(k,f),safe=h+Math.floor(u/4),mid=h+Math.round(u/3);
 let a='';
 if(me&&!G.b)a=G.r===1?'Open small. Vander always starts with two 2s.':'You start this round. Anything marked safe is fine.';
 else if(me){const b=best(G.turn),p=chance(G.turn,G.b.q,G.b.f),pc=x=>Math.round(x*100),mate=team(G.b.by);
  if(b&&G.noCall)a=`You can’t call liar this time, so raise to ${bt(b)}.`;
  else if(b&&(mate||b.p>=1-p))a=`Raise to ${bt(b)}. ${b.p>.95?'It’s almost certainly true.':`It’s true about ${pc(b.p)} times in 100.`}${G.s&&b.q>cnt(k,b.f)+Math.floor(u/4)?' That’s past the safe number, but it beats calling.':''}${mate?' Don’t call liar on your own partner.':''}`;
  else a=`Call liar. ${cap(bt(G.b))} ${p<.05?'is almost certainly a lie.':`is only true about ${pc(p)} times in 100.`}`}
 const top=[2,3,4,5,6].sort((x,y)=>cnt(k,y)-cnt(k,x))[0];
 return`${a?`<h2>${a}</h2>`:''}<div class="sum"><span><strong>${h}</strong>${f}s you and Lyla hold, counting 1s</span><i>+</i><span><strong>${Math.floor(u/4)}</strong>safe guess for the ${u} dice you can’t see</span><i>=</i><span><strong>${safe}</strong>${f}s is a safe bid</span></div>
 <p>A bid counts every cup, not just yours, so the numbers get big. About one hidden die in three will match, and counting only one in four keeps you safe. ${cap(wd(mid))} ${f}s is about a coin flip. Well past that, call liar.</p><p>Your best number together is <b>${top}s</b>. You hold ${wd(cnt(k,top))}.</p>`}
function actions(){
 if(G.card)return`<div class="card"><h2>${G.card.h}</h2><p>${G.card.t}</p></div><div class="row"><button class="go" data-a="ok">Got it</button></div>`;
 if(G.over)return'<div class="row"><button class="go" data-a="new">New game</button></div>';
 if(G.enter.length){const i=G.enter[0];return`<p><b>${N[i]}’s dice.</b> Tap ${G.n[i]}. You have ${G.d[i].length} so far.</p><div class="faces six">${[1,2,3,4,5,6].map(f=>`<button data-a="die" data-v="${f}" aria-label="${f}">${die(f)}</button>`).join('')}</div><div class="row"><button data-a="undo" ${G.d[i].length?'':'disabled'}>Undo</button></div>`}
 if(G.rev)return`<div class="row"><button class="go" data-a="next">Next round. ${G.n[G.rev.l]?N[G.rev.l]:N[nx(G.rev.l)]} starts.</button></div>`;
 if(!mine(G.turn))return G.wait?`<div class="row"><button class="go" data-a="step">See what ${N[G.turn]} does</button></div>`:'';
 const s=G.s,who=N[G.turn],b=G.b,why=!b?'You’re first, so you can bid anything.':`You have to beat <b>${N[b.by]}’s ${bt(b)}</b>. Bid ${b.f<6?`${wd(b.q)} of a bigger number, or `:''}${b.q<tot()?`${wd(b.q+1)} or more of any number`:'nothing higher in count'}${G.noCall?'.':', or call liar.'}`;
 return`<p><b>${who}’s turn.</b> ${why}</p>${s?`<div class="faces">${[2,3,4,5,6].map(f=>{const q=low(f),y=q<=tot();return`<button data-a="f" data-v="${f}" aria-pressed="${s.f===f}" ${y?'':'disabled'} aria-label="${f}s, from ${q}">${die(f)}<span>${y?`from ${q}`:'too high'}${O.tips&&y?`<br>${risk(chance(G.turn,q,f))}`:''}</span></button>`}).join('')}</div>
 <div class="row step"><button data-a="q" data-v="-1" aria-label="Fewer" ${s.q>low(s.f)?'':'disabled'}>−</button><output>${s.q}</output><button data-a="q" data-v="1" aria-label="More" ${s.q<tot()?'':'disabled'}>+</button></div>`:''}
 <div class="row">${s?`<button class="go" data-a="bid">Bid ${bt(s)}</button>`:''}<button class="liar" data-a="liar" ${b&&!G.noCall?'':'disabled'}>${G.noCall?'You can’t call liar now':b?`Call ${N[b.by]} a liar`:'Nothing to call yet'}</button></div>`}
function signal(){if(O.both||!G.n[0]||!G.n[3]||G.rev||G.over||G.enter.length||G.card)return'';const p=v=>`aria-pressed="${G.sig===v}"`;
 return`<h2>Signal Lyla under the table</h2><p>${G.sig?(G.sig==='call'?'Lyla will call liar on her next turn, unless the bid is yours.':`Lyla will push ${G.sig}s on her next turn if she can.`)+' Tap again to cancel.':'Pick a number for her to push, or tell her to call liar. Leave it alone and she plays her own game.'}</p><div class="faces six">${[2,3,4,5,6].map(f=>`<button data-a="sig" data-v="${f}" ${p(f)} aria-label="Push ${f}s">${die(f)}<span>Push</span></button>`).join('')}<button data-a="sig" data-v="call" ${p('call')}>Call<br>liar</button></div>`}
function draw(){
 const seat=i=>{const last=G.b&&G.b.by===i,on=G.turn===i&&!G.rev&&!G.over;
  return`<div class="seat ${on?'on':''} ${G.d[i].length||G.n[i]?'':'out'}">${G.rev?'':CUP}<b>${N[i]}</b><div class="dice">${G.d[i].map(d=>G.rev?die(d,hit(d)):die(0)).join('')}</div><small class="${last?'last':''}">${last&&G.say[i]!=='Liar!'?`Last bid: ${bt(G.b)}`:G.say[i]||(G.n[i]?'':'Out')}</small>${O.cheat&&PCS.includes(i)&&G.n[i]?`<small class="left">${G.u[i]} trick${G.u[i]===1?'':'s'} left</small>`:''}</div>`};
 const mid=`<div id="mid2"></div>`;
 $('seats').innerHTML=[2,3,4,1].map(seat).join('')+mid+seat(5);
 $('mid2').innerHTML=G.b?`<div class="bid">${G.b.q}<span>×</span>${die(G.b.f)}</div><p>${N[G.b.by]} bid this</p>`:'<p style="text-align:center;padding-top:24px">No bid yet</p>';
 $('mid').innerHTML=`<p>${G.over?`<b>${G.over}</b> ${G.rev.t}`:G.rev?G.rev.t:G.card?'Hold on. Somebody is up to something.':G.enter.length?'Tap in your dice to start the round.':mine(G.turn)?`<b>${N[G.turn]}, it’s your turn.</b>`:`${N[G.turn]} is next.`} </p>`;
 $('hand').innerHTML=T.map(i=>`<div><h3>${i?'Lyla’s dice':'Your dice'}</h3>${G.d[i].length?`<div class="dice">${G.d[i].map(d=>die(d,hit(d))).join('')}</div>`:`<p style="text-align:center">${G.enter.includes(i)?'Waiting for your roll':'Out of dice'}</p>`}</div>`).join('');
 $('act').innerHTML=actions();$('coach').innerHTML=coach();$('sig').innerHTML=signal();
 $('trail').innerHTML=G.trail.map(l=>`<li>${l}</li>`).join('')||'<li>Nobody has bid yet.</li>';$('log').innerHTML=G.log.map(l=>`<li>${l}</li>`).join('');
 const key=[G.r,!!G.card,!!G.rev,mine(G.turn)].join();if(key!==shown&&shown&&(G.card||G.rev||mine(G.turn)))$('act').scrollIntoView({block:'nearest'});shown=key}
function who(){$('who').innerHTML=PCS.map(i=>`<div><b>${N[i]}</b><div class="row">${Object.keys(M).filter(m=>m!=='luck').map(m=>`<button data-a="has" data-i="${i}" data-m="${m}" aria-pressed="${O.has[i].includes(m)}">${M[m].n} <small>(${M[m].s})</small></button>`).join('')}</div></div>`).join('')}

const A={new:fresh,next:()=>deal(G.rev.l),step:()=>{G.wait=false;bot(G.turn)},
 ok(){const n=G.card.next;G.card=null;if(n)n();draw();go()},
 q(v){G.s.q=Math.max(low(G.s.f),Math.min(tot(),G.s.q+ +v));draw()},
 f(v){G.s={f:+v,q:low(+v)};draw()},bid(){bid(G.turn,G.s.q,G.s.f)},liar(){call(G.turn)},
 sig(v){v=v==='call'?v:+v;G.sig=G.sig===v?null:v;draw()},
 die(v){const i=G.enter[0];G.d[i].push(+v);if(G.d[i].length===G.n[i]){G.d[i].sort();G.enter.shift();pick()}draw();go()},
 undo(){G.d[G.enter[0]].pop();draw()}};
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled)return;const a=b.dataset.a;
 if(b.id==='new')fresh();else if(b.id==='in'){$('gate').close();save();try{localStorage.setItem('liarsdice-dm','1')}catch{}}
 else if(a==='has'){const l=O.has[b.dataset.i],m=b.dataset.m;O.has={...O.has,[b.dataset.i]:l.includes(m)?l.filter(x=>x!==m):[...l,m]};save();who()}
 else if(A[a])A[a](b.dataset.v)});
for(const k of ['tips','slow','both','real','cheat']){const el=$('o-'+k);el.checked=O[k];el.onchange=()=>{O[k]=el.checked;save();
 if(k==='real'&&!el.checked&&G.enter.length){G.enter.forEach(i=>G.d[i]=roll(G.n[i]));G.enter=[]}
 else if((k==='real'||k==='both')&&O.real&&!G.b&&!G.rev&&!G.over&&!G.card){G.enter=T.filter(i=>mine(i)&&G.n[i]);G.enter.forEach(i=>G.d[i]=[])}
 else if(k==='both'&&!el.checked&&G.enter.includes(3)){G.enter=G.enter.filter(i=>i!==3);G.d[3]=roll(G.n[3])}
 G.wait=false;G.sig=null;pick();draw();go()}}
$('tricks').innerHTML=Object.values(M).map(m=>`<div><dt>${m.n} (${m.s})</dt><dd>${m.d}</dd></div>`).join('');
who();fresh();
let dm;try{dm=localStorage.getItem('liarsdice-dm')}catch{}
if(!dm){$('gate').addEventListener('cancel',e=>e.preventDefault());$('gate').showModal()}
window.LD={get G(){return G},O,bot,best,chance,act:A,go,tot,raises,mine};
}
