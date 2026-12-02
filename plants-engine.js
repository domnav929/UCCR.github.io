/* Glicko-2, event-batched. All ratings are computed from immutable fight results. */
const Plants = (() => {
 const SCALE=173.7178, start=()=>({r:1500,rd:350,sigma:.06}), g=p=>1/Math.sqrt(1+3*p*p/Math.PI**2), logistic=x=>1/(1+Math.exp(-x));
 function update(player, games, tau=.5) {
  const mu=(player.r-1500)/SCALE, phi=player.rd/SCALE, s=player.sigma;
  if (!games.length) return {...player,rd:Math.min(350,SCALE*Math.sqrt(phi*phi+s*s))};
  let inv=0, sum=0;
  for(const {op,score} of games){const gj=g(op.rd/SCALE), e=logistic(gj*(mu-(op.r-1500)/SCALE)); inv+=gj*gj*e*(1-e); sum+=gj*(score-e);}
  const v=1/inv, delta=v*sum, a=Math.log(s*s);
  const f=x=>{const ex=Math.exp(x);return ex*(delta*delta-phi*phi-v-ex)/(2*(phi*phi+v+ex)**2)-(x-a)/(tau*tau)};
  let A=a,B;
  if(delta*delta>phi*phi+v) B=Math.log(delta*delta-phi*phi-v); else {let k=1;while(f(a-k*tau)<0){if(++k>1000)throw Error('Volatility bracket failed');}B=a-k*tau;}
  let fa=f(A),fb=f(B),k=0;
  while(Math.abs(B-A)>1e-6){if(++k>1000)throw Error('Volatility convergence failed');const C=A+(A-B)*fa/(fb-fa),fc=f(C);if(fc*fb<=0){A=B;fa=fb;}else fa/=2; B=C;fb=fc;}
  const sigma=Math.exp(A/2), pre=Math.sqrt(phi*phi+sigma*sigma), next=1/Math.sqrt(1/(pre*pre)+1/v);
  return {r:1500+SCALE*(mu+next*next*sum),rd:Math.min(350,SCALE*next),sigma};
 }
 function probability(a,b){return logistic(g(Math.hypot(a.rd,b.rd)/SCALE)*(a.r-b.r)/SCALE);}
 const eloProb=(a,b)=>logistic(Math.LN10*(a-b)/400);
 function parseCSV(text){const lines=text.replace(/^\uFEFF/,'').trim().split(/\r?\n/);const split=line=>{let fields=[],s='',q=false;for(let i=0;i<line.length;i++){let c=line[i];if(c==='"'){if(q&&line[i+1]==='"'){s+='"';i++;}else q=!q;}else if(c===','&&!q){fields.push(s);s='';}else s+=c;}fields.push(s);return fields;};const headers=split(lines.shift());for(const key of ['event','stage','stage_match_number','winner','loser'])if(!headers.includes(key))throw Error('Missing CSV column: '+key);return lines.filter(x=>x.trim()).map((line,i)=>{const vals=split(line);const row=Object.fromEntries(headers.map((h,j)=>[h,vals[j]?.trim()||'']));return {...row,id:i+1,method:row.method||'unknown'};});}
 function normalize(rows){const ids=new Set();return rows.map((raw,i)=>{const row={...raw,id:i+1,winner:raw.winner==='Lil Riot'?'Mini Riot':raw.winner,loser:raw.loser==='Lil Riot'?'Mini Riot':raw.loser,method:raw.method||'unknown'};if(!row.event||!row.stage||!row.stage_match_number||!row.winner||!row.loser||row.winner===row.loser)throw Error('Invalid match '+(i+1));const key=JSON.stringify([row.event,row.stage,row.stage_match_number]);if(ids.has(key))throw Error('Duplicate event/stage/match ID: '+key);ids.add(key);return row;});}
 // Date-only calendar arithmetic. Month-only dates use the last possible day
 // for eligibility; no invented day is displayed or stored.
 const isoDate=d=>d.toISOString().slice(0,10);
 function dateBounds(value){
  if(!value)return null;
  if(!/^\d{4}-\d{2}(-\d{2})?$/.test(value))throw Error('Invalid event_date: '+value);
  const [y,m,d]=value.split('-').map(Number);
  if(y<1000||m<1||m>12)throw Error('Invalid event_date: '+value);
  const end=new Date(Date.UTC(y,m,0)).getUTCDate();
  if(d!==undefined&&(d<1||d>end))throw Error('Invalid event_date: '+value);
  const pad=n=>String(n).padStart(2,'0');
  return {first:value.length===7?value+'-01':value,last:value.length===7?value+'-'+pad(end):value};
 }
 function sixMonthCutoff(today){
  const [y,m,d]=today.split('-').map(Number),target=new Date(Date.UTC(y,m-7,1));
  const days=new Date(Date.UTC(target.getUTCFullYear(),target.getUTCMonth()+1,0)).getUTCDate();
  target.setUTCDate(Math.min(d,days));return isoDate(target);
 }
 function activity(bot,today){
  const cutoff=sixMonthCutoff(today), dates=bot.fights.map(f=>f.event_date).filter(Boolean).filter(d=>dateBounds(d).first<=today).sort((a,b)=>dateBounds(b).last.localeCompare(dateBounds(a).last));
  const latest=dates[0]||'', bounds=dateBounds(latest), unknown=bot.fights.some(f=>!f.event_date);
  const active=dates.some(d=>dateBounds(d).last>=cutoff);
  return {active,latest,cutoff,uncertain:active&&bounds.first<cutoff,unknown:!active&&unknown};
 }
 function currentRankings(rankings,today){return rankings.filter(b=>activity(b,today).active).map((b,i)=>({...b,rank:i+1}));}
 function run(raw,{tau=.5,mode='event',initialRD=350,eloK=32}={}){
  const rows=normalize(raw).filter(m=>m.method!=='forfeit'), eventDates=new Map();for(const row of rows){if(row.event_date){dateBounds(row.event_date);if(eventDates.has(row.event)&&eventDates.get(row.event)!==row.event_date)throw Error('Conflicting event dates: '+row.event);eventDates.set(row.event,row.event_date);}}for(const row of rows)row.event_date=eventDates.get(row.event)||'';const events=[...new Set(rows.map(x=>x.event))], bots=new Map(), summaries=[], predictions=[];
  const ensure=n=>{if(!bots.has(n))bots.set(n,{name:n,r:1500,rd:initialRD,sigma:.06,elo:1500,w:0,l:0,opponents:new Set(),events:new Set(),history:[],fights:[]});return bots.get(n);};
  const snapshot=b=>({r:b.r,rd:b.rd,sigma:b.sigma,elo:b.elo,played:b.w+b.l});
  const sorted=()=>[...bots.values()].sort((a,b)=>(b.r-2*b.rd)-(a.r-2*a.rd)||a.name.localeCompare(b.name));
  for(const event of events){const fights=rows.filter(x=>x.event===event);fights.forEach(m=>{ensure(m.winner);ensure(m.loser);});const before=new Map([...bots].map(([n,b])=>[n,snapshot(b)]));const ranksBefore=new Map(sorted().map((b,i)=>[b.name,i+1]));const active=new Set(fights.flatMap(m=>[m.winner,m.loser]));
   const batches=mode==='fight'?fights.map(m=>[m]):[fights];
   for(const batch of batches){const pre=new Map([...bots].map(([n,b])=>[n,snapshot(b)])), games=new Map(),eloDelta=new Map();
    for(const m of batch){const a=pre.get(m.winner),b=pre.get(m.loser),p=probability(a,b),ep=eloProb(a.elo,b.elo);const seen=a.played>0&&b.played>0;predictions.push({...m,p,ep,seen});for(const [n,op,score,other] of [[m.winner,b,1,m.loser],[m.loser,a,0,m.winner]]){if(!games.has(n))games.set(n,[]);games.get(n).push({op,score});const bot=ensure(n);bot[score?'w':'l']++;bot.opponents.add(other);bot.events.add(event);bot.fights.push({...m,won:!!score,opponent:other});}const d=eloK*(1-ep);eloDelta.set(m.winner,(eloDelta.get(m.winner)||0)+d);eloDelta.set(m.loser,(eloDelta.get(m.loser)||0)-d);}
    for(const [n,b] of bots){if(mode==='event'||games.has(n))Object.assign(b,update(pre.get(n),games.get(n)||[],tau));b.elo+=eloDelta.get(n)||0;}
   }
   // In sequential sensitivity mode, inactivity is applied once per missed event, not per unrelated fight.
   if(mode==='fight')for(const [n,b] of bots)if(!active.has(n))Object.assign(b,update(snapshot(b),[],tau));
   const ranksAfter=new Map(sorted().map((b,i)=>[b.name,i+1]));
   const changes=[...active].map(n=>{const b=bots.get(n),d=b.r-before.get(n).r;return {name:n,delta:d,r:b.r,rd:b.rd,w:fights.filter(m=>m.winner===n).length,l:fights.filter(m=>m.loser===n).length};}).sort((a,b)=>b.delta-a.delta);
   for(const [n,b] of bots) {b.history.push({event,r:b.r,rd:b.rd,score:b.r-2*b.rd,rank:ranksAfter.get(n),attended:active.has(n)});if(active.has(n))b.lastDelta=b.r-before.get(n).r;b.rankChange=ranksBefore.get(n)-ranksAfter.get(n);}
   summaries.push({event,date:eventDates.get(event)||'',fights,changes,participants:active.size});
  }
  const rankings=sorted().map((b,i)=>{let streak=0;const last=b.fights.at(-1)?.won;for(let j=b.fights.length-1;j>=0&&b.fights[j].won===last;j--)streak++;return {...b,rank:i+1,score:b.r-2*b.rd,provisional:b.w+b.l<8||b.opponents.size<4,streak:last?streak:-streak,peak:Math.max(1500,...b.history.map(h=>h.r))};});
  return {rankings,events:summaries,predictions,rows};
 }
 function metrics(pred,key){const n=pred.length;if(!n)return {n,brier:null,logloss:null,accuracy:null,decisive:0};const p=pred.map(x=>key==='coin'?.5:x[key]);const decisive=p.filter(x=>Math.abs(x-.5)>1e-10);return {n,brier:p.reduce((s,x)=>s+(1-x)**2,0)/n,logloss:p.reduce((s,x)=>s-Math.log(Math.max(1e-12,x)),0)/n,accuracy:decisive.length?decisive.filter(x=>x>.5).length/decisive.length:null,decisive:decisive.length};}
 function rivals(bot){const map=new Map();for(const m of bot.fights){const x=map.get(m.opponent)||{name:m.opponent,w:0,l:0};x[m.won?'w':'l']++;map.set(m.opponent,x);}return [...map.values()].filter(x=>x.w+x.l>=2).sort((a,b)=>b.w+b.l-a.w-a.l||Math.abs(a.w-a.l)-Math.abs(b.w-b.l)||a.name.localeCompare(b.name));}
 function archetype(bot){const wins=bot.fights.filter(x=>x.won),known=wins.filter(x=>['ko','tapout','decision','technicality'].includes(x.method));if(known.length<9||known.length!==wins.length)return 'Unclassified';const share=m=>known.filter(x=>x.method===m).length/known.length;if(share('technicality')>.6)return 'Deus Ex Machina';if(share('decision')>.5)return 'Strategist';if(share('ko')>1/3)return 'Executioner';if(share('tapout')>1/3)return 'Damage Engine';return 'Well-Rounded';}
 return {start,update,probability,parseCSV,normalize,run,metrics,rivals,archetype,dateBounds,sixMonthCutoff,activity,currentRankings};
})();
if(typeof module!=='undefined')module.exports=Plants;
