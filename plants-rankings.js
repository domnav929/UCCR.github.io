/* Public rankings; no database writes or local data imports. */
(async function(){
const dbMode=window.UCCR_RELEASE?.databaseV2===true;
const host=document.querySelector("#plants-app");
let shared=null; if(dbMode){host.textContent="Loading rankings…";try{shared=await UCCRSiteData.shared(window.UCCR?.client);if(!await window.UCCRDirectoryReady)throw Error("Directory unavailable");}catch(err){host.textContent="Rankings unavailable. Refresh to retry.";console.warn("[UCCR]",err);return;}}
const original=dbMode?shared.rows:window.UCCR_PLANTS_MATCHES;let dataset=original, result=dbMode?shared.result:Plants.run(dataset), page='rankings', selected='', search='', status='all', sorting='score', scope='current', pairA=result.rankings[0]?.name||"",pairB=(result.rankings[2]||result.rankings[1]||result.rankings[0])?.name||"";
const botName=id=>dbMode?shared.botName(id):id,eventName=id=>dbMode?shared.eventName(id):id,eventKey=(e,i)=>dbMode?e.event:String(i),findEvent=id=>dbMode?result.events.find(e=>e.event===id):result.events[Number(id)];
const app=document.querySelector('#plants-app'),nav=document.querySelector('#plants-tabs');const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));const num=n=>Math.round(n), signed=n=>`${n>=0?'+':''}${num(n)}`, cls=n=>n>=0?'positive':'negative', percent=b=>`${Math.round(100*b.w/(b.w+b.l))}%`, find=n=>result.rankings.find(b=>b.name===n), robot=n=>`<button class="robot" data-robot="${esc(n)}">${esc(botName(n))}</button>`, stat=(v,l)=>`<div class="stat"><strong>${esc(v)}</strong><span>${esc(l)}</span></div>`, title=(k,h,p)=>`<div class="eyebrow">${esc(k)}</div><h1>${esc(h)}</h1><p class="muted">${esc(p)}</p>`, table=(heads,rows)=>`<div class="tablewrap"><table><thead><tr>${heads.map(h=>`<th${h[0]==='!'?' class="num"':''}>${esc(h.replace(/^!/,''))}</th>`).join('')}</tr></thead><tbody>${rows.join('')||'<tr><td colspan="'+heads.length+'">No results.</td></tr>'}</tbody></table></div>`, cells=(...v)=>'<tr>'+v.map(x=>`<td${typeof x==='object'?' class="num"':''}>${typeof x==='object'?x.v:x}</td>`).join('')+'</tr>', n=v=>({v}), options=(values,current)=>values.map(x=>`<option value="${esc(x)}" ${x===current?'selected':''}>${esc(botName(x))}</option>`).join('');
let disconnectBracket;
function render(){disconnectBracket?.();disconnectBracket=null;nav.innerHTML='<a href="plants-info.html">How it works</a>'+[['rankings','Rankings'],['matchup','Matchup'],['events','Events'],['rivals','Rivals'],['lab','Rating lab']].map(([id,label])=>`<button data-page="${id}" class="${page===id||(page==='profile'&&id==='rankings')||(page==='event'&&id==='events')||(page==='rivalry'&&id==='rivals')?'active':''}" aria-pressed="${page===id||(page==='profile'&&id==='rankings')||(page==='event'&&id==='events')||(page==='rivalry'&&id==='rivals')}">${label}</button>`).join('');if(page==='rankings')rankings();else if(page==='profile')profile();else if(page==='matchup')matchup();else if(page==='events')events();else if(page==='event')eventPage();else if(page==='rivals')rivalsPage();else if(page==='rivalry')rivalryPage();else lab();}
const today=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;};
const fmtDate=d=>d?new Intl.DateTimeFormat('en-US',{year:'numeric',month:'short',...(d.length===10?{day:'numeric'}:{}),timeZone:'UTC'}).format(new Date(d.length===7?d+'-01T00:00:00Z':d+'T00:00:00Z')):'Date unknown';
const activeBots=()=>Plants.currentRankings(result.rankings,today());
const activity=b=>Plants.activity(b,today());
function scopedBots(){return scope==='current'?activeBots():result.rankings;}
function filteredBots(){return scopedBots().filter(b=>botName(b.name).toLowerCase().includes(search.toLowerCase())&&(status==='all'||(status==='provisional'?b.provisional:!b.provisional))).sort((a,b)=>sorting==='rating'?b.r-a.r:sorting==='wins'?b.w-a.w:sorting==='winrate'?b.w/(b.w+b.l)-a.w/(a.w+a.l):a.rank-b.rank);}

const ratingReadout=b=>'<span class="rating-readout '+(b.provisional?'rating-provisional':'rating-established')+'" title="'+(b.provisional?'Provisional: fewer than 8 fights or 4 opponents':'Established: at least 8 fights and 4 opponents')+'">'+num(b.r)+'<small> ± '+num(b.rd)+'</small></span>';
const scopeRecord=b=>b.w+'–'+b.l;
const median=values=>{const s=[...values].sort((a,b)=>a-b),i=Math.floor(s.length/2);return s.length?num(s.length%2?s[i]:(s[i-1]+s[i])/2):'—'};
const miniStat=(v,label,sub)=>'<div class="summary-metric"><span>'+esc(label)+'</span><strong>'+esc(v)+'</strong><small>'+esc(sub)+'</small></div>';
function rankings(){
 const pool=scopedBots(),active=activeBots(),cutoff=Plants.sixMonthCutoff(today()),bots=filteredBots(),established=pool.filter(b=>!b.provisional).length;
 app.innerHTML='<div class="ranking-heading"><div>'+title('INTERNAL COMPETITION · 1 LB PLANTS','Plants leaderboard','Ratings based on competitive results and uncertainty.')+'</div><a class="method-link" href="plants-info.html">How rankings work →</a></div>'+
 '<div class="leader-controls"><div class="view-toggle" role="group" aria-label="Ranking period"><button data-scope="current" aria-pressed="'+(scope==='current')+'">Current</button><button data-scope="all" aria-pressed="'+(scope==='all')+'">All-time</button></div><span class="muted">'+(scope==='current'?'Active since '+esc(fmtDate(cutoff)):'All rated competitors')+'</span></div>'+
 '<div class="ranking-summary">'+miniStat(pool.length,'Ranked robots','in this view')+miniStat(pool.length?num(Math.max(...pool.map(b=>b.r))):'—','Highest rating','raw rating')+miniStat(median(pool.map(b=>b.r)),'Median rating','pool midpoint')+miniStat(established,'Established','experience threshold')+'</div>'+
 '<section class="leaderboard-panel"><div class="leaderboard-top"><div><h2>Leaderboard</h2><p class="muted">Sorted by rating − 2 × RD. Career records in both views.</p></div><div class="ranking-legend"><span class="legend-dot established"></span> Established '+established+' <span class="legend-dot provisional"></span> Provisional '+(pool.length-established)+'</div></div>'+
 '<div class="toolbar"><input aria-label="Search robots" id="search" type="search" placeholder="Search robots…" value="'+esc(search)+'"><select id="status" aria-label="Ranking status"><option value="all">All statuses</option><option value="established" '+(status==='established'?'selected':'')+'>Established</option><option value="provisional" '+(status==='provisional'?'selected':'')+'>Provisional</option></select><select id="sorting" aria-label="Sort leaderboard">'+[['score','Rank order'],['rating','Raw rating'],['wins','Wins'],['winrate','Win rate']].map(([v,l])=>'<option value="'+v+'" '+(v===sorting?'selected':'')+'>'+l+'</option>').join('')+'</select></div>'+
 '<p id="leader-count" class="muted leader-count" aria-live="polite">Showing '+bots.length+' of '+pool.length+' robots</p><div id="leaderTable">'+leaderTable(bots)+'</div><div class="leader-footer"><span>RD = rating deviation. Established: 8 fights and 4 distinct opponents.</span><a href="plants-info.html">Why rank and rating differ →</a></div></section>'+
 '<p class="ranking-source muted">'+result.rows.length+' fights · '+result.events.length+' tournaments · '+(dbMode&&!shared.payload.review_history?'Published results only':'Preliminary historical data; review pending')+'</p>';
}
function leaderTable(bots){
 return '<div class="tablewrap"><table class="leaderboard-table"><thead><tr><th scope="col">#</th><th scope="col">Robot</th><th scope="col" class="num">Rating <span class="rd-head">± RD</span></th><th scope="col" class="num">Record</th><th scope="col" class="num optional-col">Win %</th><th scope="col" class="num optional-col">Rank score</th></tr></thead><tbody>'+
 (bots.length?bots.map(b=>{const a=activity(b);return '<tr><td class="rank-number">'+b.rank+'</td><td><div class="rank-robot-cell">'+window.UCCRDirectory.photo(b.name,"rank")+'<div>'+robot(b.name)+'<div class="robot-meta">'+(b.provisional?'Provisional':'Established')+(!a.active?' · '+(a.unknown?'Date unknown':'Inactive'):'')+'</div></div></div></td><td class="num">'+ratingReadout(b)+'</td><td class="num record-value">'+scopeRecord(b)+'</td><td class="num optional-col">'+percent(b)+'</td><td class="num optional-col score-value">'+num(b.score)+'</td></tr>'}).join(''):'<tr><td colspan="6">No matching robots.</td></tr>')+'</tbody></table></div>';
}
function plot(b){const pts=[{event:'Debut',r:1500,rd:350},...b.history],min=Math.floor(Math.min(...pts.map(p=>p.r-p.rd))/100)*100,max=Math.ceil(Math.max(...pts.map(p=>p.r+p.rd))/100)*100;const x=i=>46+i* (580-65)/Math.max(1,pts.length-1),y=v=>170-(v-min)/(max-min)*145;return `<svg class="plot" viewBox="0 0 600 207" role="img" aria-label="Rating history with uncertainty">${[0,1,2,3,4].map(i=>{let t=min+(max-min)*i/4;return `<line x1="46" x2="575" y1="${y(t)}" y2="${y(t)}" stroke="var(--line)"/><text x="40" y="${y(t)+4}" text-anchor="end" font-size="11" fill="var(--muted)">${num(t)}</text>`}).join('')}<polygon points="${pts.map((p,i)=>`${x(i)},${y(p.r+p.rd)}`).concat(pts.map((p,i)=>`${x(i)},${y(p.r-p.rd)}`).reverse()).join(' ')}" fill="var(--red)" opacity=".13"/><polyline points="${pts.map((p,i)=>`${x(i)},${y(p.r)}`).join(' ')}" stroke="var(--red)" stroke-width="3" fill="none"/>${pts.map((p,i)=>`<circle cx="${x(i)}" cy="${y(p.r)}" r="4" fill="var(--red)"><title>${esc(eventName(p.event))}: ${num(p.r)} ± ${num(p.rd)}</title></circle><text x="${x(i)}" y="191" fill="var(--muted)" text-anchor="middle" font-size="10">${i===0?'Debut':'Event '+(result.events.findIndex(e=>e.event===p.event)+1)}</text>`).join('')}</svg>`;}

function profile(){
 const b=find(selected);
 if(!b){
  if(dbMode&&shared.botMap.get(selected)?.competition_class==="plants"){
   app.innerHTML='<button class="back" data-page="rankings">← Leaderboard</button><section class="profile-hero"><div class="profile-image">'+
    window.UCCRDirectory.photo(selected,"profile")+'</div><div class="profile-main">'+
    title("PLANT ROBOT PROFILE",botName(selected),"No rated fights yet.")+window.UCCRDirectory.profileLinks(selected,false)+'</div></section>';
   window.UCCRDirectory.gallery?.(app,selected);
   return;
  }
  page='rankings';render();return;
 }
 const rivals=Plants.rivals(b),a=activity(b),current=activeBots().find(x=>x.name===b.name);
 const latest=b.fights.at(-1);
 app.innerHTML='<button class="back" data-page="rankings">← Leaderboard</button><section class="profile-hero"><div class="profile-image">'+window.UCCRDirectory.photo(b.name,"profile")+'</div><div class="profile-main"><div class="eyebrow">PLANTS ROBOT PROFILE</div><h1>'+esc(botName(b.name))+'</h1><div class="profile-meta"><span class="tag">'+(b.provisional?'Provisional':'Established')+'</span><span>'+ (a.active?'Active':a.unknown?'Activity date unknown':'Inactive')+'</span><span>'+b.events.size+' tournaments</span></div>'+window.UCCRDirectory.profileLinks(b.name,a.active)+'<div class="profile-rating"><div>'+ratingReadout(b)+'<small>Glicko-2 rating</small></div><div><strong>'+(current?'#'+current.rank:'—')+'</strong><small>Current rank</small></div><div><strong>#'+b.rank+'</strong><small>All-time rank</small></div></div><p class="muted">Last dated fight: '+esc(fmtDate(a.latest))+'</p></div></section>'+
 '<div class="ranking-summary profile-summary">'+miniStat(scopeRecord(b),'Career record',b.w+b.l+' rated fights')+miniStat(percent(b),'Win rate',b.opponents.size+' unique opponents')+miniStat(num(b.peak),'Peak rating','Career high')+miniStat(signed(b.lastDelta),'Last rating change',latest?eventName(latest.event):'—')+'</div>'+
 '<div class="profile-content-grid"><section class="panel profile-chart"><h2>Rating history</h2>'+plot(b)+'<p class="muted">Shaded area: ±1 RD. Each point represents a rating period.</p><details class="history-details"><summary>Event-by-event ratings</summary>'+table(['Event','!Rating','!RD','!Rank'],b.history.map(h=>cells(esc(eventName(h.event))+(h.attended?'':' <small>(absent)</small>'),n(num(h.r)),n(num(h.rd)),n('#'+h.rank))))+'</details></section><aside class="panel profile-facts"><h2>Rating details</h2><dl><dt>Rank score</dt><dd>'+num(b.score)+'</dd><dt>Rating deviation</dt><dd>'+num(b.rd)+'</dd><dt>Volatility</dt><dd>'+b.sigma.toFixed(4)+'</dd><dt>Current streak</dt><dd>'+Math.abs(b.streak)+(b.streak>0?' W':' L')+'</dd></dl><a href="plants-info.html">Understand these numbers →</a></aside></div>'+
 '<section class="panel fight-log"><h2>Fight history <span class="sub-count">'+b.fights.length+'</span></h2>'+table(['Event / stage','Opponent','Result'],[...b.fights].reverse().map(f=>cells(esc(eventName(f.event))+'<br><small>'+esc(f.stage)+' #'+esc(f.stage_match_number)+'</small>',robot(f.opponent),'<span class="result-chip '+(f.won?'positive':'negative')+'">'+(f.won?'WIN':'LOSS')+'</span>')))+'</section>'+
 '<section class="panel"><h2>Rivals</h2>'+(rivals.length?table(['Opponent','!Record','History'],rivals.map(r=>cells(robot(r.name),n(r.w+'–'+r.l),rivalryButton(b.name,r.name)))):'<p class="muted">No repeated opponents yet.</p>')+'<small>At least two meetings, ordered by encounters then closeness.</small></section>';
 window.UCCRDirectory.gallery?.(app,b.name);
}
function matchup(){if(!result.rankings.length){app.innerHTML=title("HEAD TO HEAD","Matchup predictor","No published rated robots yet.");return;}const names=result.rankings.map(b=>b.name).sort((a,b)=>botName(a).localeCompare(botName(b)));const a=find(pairA),b=find(pairB);const p=Plants.probability(a,b);const history=a.fights.filter(f=>f.opponent===b.name);app.innerHTML=title('HEAD TO HEAD','Matchup predictor','Compare two robots using their current Glicko-2 estimates.')+`<div class="panel matchup-panel"><div class="two"><div><label for="pairA">Red corner</label><select id="pairA">${options(names,pairA)}</select>${window.UCCRDirectory.photo(a.name,"matchup")}</div><div><label for="pairB">Blue corner</label><select id="pairB">${options(names,pairB)}</select>${window.UCCRDirectory.photo(b.name,"matchup")}</div></div>${a===b?'<p class="callout">Select two different robots.</p>':`<div class="odds"><span>${(p*100).toFixed(1)}%</span><span>${((1-p)*100).toFixed(1)}%</span></div><div class="meter"><div style="width:${p*100}%"></div></div><div class="two"><p>${robot(a.name)}<br><small>${ratingReadout(a)}</small></p><p style="text-align:right">${robot(b.name)}<br><small>${ratingReadout(b)}</small></p></div><small>Symmetric probability approximation using both RDs; not yet calibrated for UCCR.</small>`}</div><div class="panel"><h2>Previous encounters · ${history.filter(f=>f.won).length}–${history.filter(f=>!f.won).length}</h2>${table(['Event','Winner'],history.map(f=>cells(esc(eventName(f.event)),robot(f.winner))))}</div>`;}
function events(){app.innerHTML=title('COMPETITION ARCHIVE','Events','Explore tournament results and rating movements.')+`<div class="event-grid">${result.events.map((e,i)=>({e,i})).reverse().map(({e,i})=>`<button class="eventbutton event-card" data-event="${esc(eventKey(e,i))}"><span class="event-date">${esc(fmtDate(e.date))}</span><strong>${esc(eventName(e.event))}</strong><div class="event-metrics"><span><b>${e.participants}</b> robots</span><span><b>${e.fights.length}</b> fights</span></div><span class="event-cta">View results →</span></button>`).join('')||'<p>No published rated events yet.</p>'}</div>`;}
const eventArchives=new Map();
function groupRecords(fights, entrants){
 const records=new Map(entrants.map(id=>[id,{id,w:0,l:0}]));
 for(const fight of fights){
  for(const id of fight.pair??[fight.winner,fight.loser])if(id&&!records.has(id))records.set(id,{id,w:0,l:0});
  if(fight.winner&&fight.loser){records.get(fight.winner).w++;records.get(fight.loser).l++;}
 }
 const ordered=[...records.values()].sort((a,b)=>b.w-a.w||a.l-b.l||botName(a.id).localeCompare(botName(b.id)));
 return table(["Robot","!Group W–L"],ordered.map(r=>cells(robot(r.id),n(`${r.w}–${r.l}`))));
}
function eventPage(){
 const e=findEvent(selected);
 if(!e){page="events";render();return;}
 if(dbMode&&!eventArchives.has(e.event)){
  const request=UCCR.client.rpc("uccr_get_tournament_archive",{p_event:e.event});
  eventArchives.set(e.event,null);
  request.then(({data,error})=>{
   if(error||!data)return;
   eventArchives.set(e.event,data);
   if(page==="event"&&selected===e.event)render();
  }).catch(()=>{});
 }
 const archive=eventArchives.get(e.event);
 const fights=archive?archive.live_matches.map(match=>({
  stage:match.stage==="playoffs"?"Playoffs":"Group "+match.group,
  stage_match_number:match.key,winner:match.winner,loser:match.winner===match.a?match.b:match.a,
  pair:[match.a,match.b],method:match.method,rated:match.rated,round:match.round,position:match.position
 })):e.fights;
 const {rounds,placements}=UCCREventBracket.build(fights);
 const groups=Map.groupBy(fights.filter(f=>/^group\b/i.test(f.stage)),f=>f.stage);
 const groupStage=groups.size?`<section class="panel"><h2>Group stage</h2><div class="archive-groups">
   ${[...groups].map(([group,groupFights])=>`<section><h3>${esc(group)}</h3>${groupRecords(groupFights,
    archive?.entrants.filter(entrant=>"Group "+entrant.group===group).map(entrant=>entrant.id)??[])}
    <details><summary>Group fights</summary>${table(
    ["Fight","Winner","Opponent"],groupFights.map(f=>cells(esc(f.stage_match_number),
     f.winner?robot(f.winner):"No winner",f.winner?robot(f.loser):f.pair.map(robot).join(" vs ")))
   )}</details></section>`).join("")}</div></section>`:"";
 const names=["Final","Semifinals","Quarterfinals"];
 const card=({fight,index})=>`<article class="archive-match" data-match="${index}">
   <small>${esc(fight.stage)} · Match ${esc(fight.stage_match_number)}</small>
   <div class="archive-winner">${robot(fight.winner)} <span>Won</span></div><div>${robot(fight.loser)}</div></article>`;
 const bracket=rounds.length?`<section class="panel archive-bracket-panel"><h2>Playoff bracket</h2>
   <div class="archive-bracket-scroll" tabindex="0" aria-label="Playoff bracket. Scroll horizontally for later rounds.">
   <div class="archive-bracket">${rounds.map(({depth,nodes})=>`<section><h3>${names[depth]??"Round of "+2**(depth+1)}</h3>
   <div class="archive-bracket-column">${nodes.map(card).join("")}</div></section>`).join("")}</div></div>
   ${placements.length?`<div class="archive-placement"><h3>Placement fights</h3>${placements.map(card).join("")}</div>`:""}</section>`:"";
 app.innerHTML=`<button class="back" data-page="events">← Events</button>`+
   title('COMPETITION RESULTS',eventName(e.event),`${fmtDate(e.date)} · ${archive?.entrants.length??e.participants} robots · ${fights.length} recorded fights`)+bracket+groupStage+
   `<div class="panel"><h2>Rating changes</h2>${table(['Robot','!W–L','!Rating Δ','!New rating'],e.changes.map(b=>cells(robot(b.name),n(`${b.w}–${b.l}`),n(`<span class="${cls(b.delta)}">${signed(b.delta)}</span>`),n(num(b.r)))))}</div>
   <details class="panel"${rounds.length?"":" open"}><summary>Recorded fights (${fights.length})</summary>
   ${table(['Stage','Winner','Opponent'],fights.map(f=>cells(esc(f.stage)+' #'+esc(f.stage_match_number),
    f.winner?robot(f.winner):"No winner",f.winner?robot(f.loser):f.pair.map(robot).join(" vs "))))}</details>`;
 if(rounds.length){
  const graph=app.querySelector(".archive-bracket");
  const cards=Object.fromEntries([...graph.querySelectorAll("[data-match]")].map(node=>[node.dataset.match,node]));
  disconnectBracket=UCCREventBracket.connect(graph,cards,rounds.flatMap(round=>round.nodes));
 }
}
function rivalryButton(a,b){
 return `<button class="robot" data-rivalry="${esc(JSON.stringify([a,b]))}" aria-label="View fights between ${esc(botName(a))} and ${esc(botName(b))}">View fights</button>`;
}
function rivalsPage(){
 const pairs=[];
 for(const b of result.rankings)for(const r of Plants.rivals(b))if(b.name.localeCompare(r.name)<0)pairs.push({a:b.name,b:r.name,w:r.w,l:r.l});
 pairs.sort((a,b)=>b.w+b.l-a.w-a.l||Math.abs(a.w-a.l)-Math.abs(b.w-b.l));
 app.innerHTML=title('REPEAT MATCHUPS','Rivalries','Every pair of robots that has fought at least twice.')+
  `<div class="panel">${table(['Robot A','Robot B','!Meetings','!A–B','History'],pairs.map(r=>cells(robot(r.a),robot(r.b),n(r.w+r.l),n(`${r.w}–${r.l}`),rivalryButton(r.a,r.b))))}</div>`;
}
function rivalryPage(){
 let pair;
 try{pair=JSON.parse(selected);}catch{pair=null;}
 const [a,b]=Array.isArray(pair)&&pair.length===2?pair:[];
 const history=find(a)?.fights.filter(f=>f.opponent===b)??[];
 if(history.length<2){page="rivals";rivalsPage();return;}
 const wins=history.filter(f=>f.won).length;
 app.innerHTML='<button class="back" data-page="rivals">← Rivalries</button>'+
  title("RIVALRY",`${botName(a)} vs ${botName(b)}`,`${history.length} meetings · ${wins}–${history.length-wins}`)+
  `<section class="panel"><h2>Fight history</h2>${table(["Event","Stage","Winner"],[...history].reverse().map(f=>{
   const index=result.events.findIndex(e=>e.event===f.event);
   const label=esc(eventName(f.event));
   const event=index<0?label:`<button class="robot" data-event="${esc(eventKey(result.events[index],index))}">${label}</button>`;
   return cells(event,esc(f.stage)+" #"+esc(f.stage_match_number),robot(f.winner));
  }))}</section>`;
}

let labReport=null,labScope="all",forecastScores=null,forecastRequest=null;
function lab(){
 const report=labReport||(labReport=UCCRRatingLab.evaluate(dataset,Plants));
 const models=report.models,official=models.find(m=>m.id==="glicko"),coin=models.find(m=>m.id==="coin");
 const pick=(v,d=4)=>v===null||v===undefined?"—":v.toFixed(d);
 const pct=v=>v===null||v===undefined?"—":(v*100).toFixed(1)+"%";
 const label=id=>UCCRRatingLab.modelLabel(id);
 const scopeRows=labScope==="all"?report.rows:report.rows.filter(r=>r.event===labScope);
 const scored=models.map(m=>({id:m.id,label:m.label,...UCCRRatingLab.metrics(scopeRows,m.id)}));
 const sortable=scored.filter(m=>m.n).sort((a,b)=>a.logloss-b.logloss||a.brier-b.brier);
 const rows=sortable.length?sortable:scored;
 const best=sortable[0];
 if(dbMode&&!forecastRequest){
  forecastRequest=UCCR.client.rpc("uccr_tournament_forecast_scores").then(({data,error})=>{
   forecastScores=error||!Array.isArray(data)?[]:data;
   if(page==="lab")lab();
  }).catch(()=>{forecastScores=[];});
 }
 const prospective=forecastScores?.length?'<section class="panel"><h2>Frozen pre-event forecasts</h2>'+
  table(["Tournament","Model","!Fights","!Brier","!Log loss","!Favorite accuracy","!Coverage","!All-fight accuracy"],
   forecastScores.map(m=>cells(esc(m.name),esc(m.model),n(m.rated_fights),n(pick(m.brier)),
    n(pick(m.log_loss)),n(pct(m.favorite_accuracy)),n(pct(m.coverage)),n(pct(m.expected_accuracy)))))+'</section>':"";
 app.innerHTML=title("EXPERIMENTAL · "+report.version,"Rating lab","Compare models using the information available before each tournament. The official leaderboard and matchup predictor are unchanged.")+
 '<div class="ranking-summary">'+miniStat(report.rows.length,"Rated fights","Included in replay")+miniStat(report.events.length,"Tournaments","Chronological order")+miniStat(report.coverage[2].n,"Both robots known","Prior rated fights")+miniStat(pick(official.logloss),"Official log loss","Lower is better")+'</div>'+
 '<section class="panel"><h2>Historical backtest</h2><p class="muted">This is a research benchmark, not a claim of future accuracy. Every model receives the same matches. Candidate settings were informed by past experiments; do not treat the best historical score as independent validation.</p><label for="labScope">Evaluation window</label><select id="labScope"><option value="all">All tournaments</option>'+report.events.map(e=>'<option value="'+esc(e.event)+'" '+(labScope===e.event?'selected':'')+'>'+esc(eventName(e.event))+'</option>').join("")+'</select>'+
 '<p class="muted" style="margin-top:10px">'+scopeRows.length+' matches'+(best?' · Lowest log loss in this window: '+esc(best.label):' · No published rated matches yet')+'</p>'+
 table(["Model","!Brier ↓","!Log loss ↓","!Favorite accuracy","!Correct / wrong / ties","!Coverage","!All-fight accuracy*"],rows.map(m=>cells(esc(m.label)+(m.id==="glicko"?' <span class="tag">Official</span>':""),n(pick(m.brier)),n(pick(m.logloss)),n(pct(m.accuracy)),n(m.correct+" / "+m.wrong+" / "+m.ties),n(pct(m.coverage)),n(pct(m.allFightAccuracy)))))+
 '<p class="muted" style="margin-top:12px">Brier and log loss include all fights. Favorite accuracy excludes 50/50 predictions; coverage is the proportion with a clear favorite. *All-fight accuracy gives half credit to ties (expected random tie-break accuracy).</p></section>'+
 '<section class="panel"><h2>Event-by-event validation</h2><p class="muted">Rolling selection chooses a fixed candidate based only on earlier events’ log loss, with a 30-fight minimum and at least one non-tied baseline forecast. The candidate family itself was chosen retrospectively.</p>'+
 table(["Tournament","!Fights","!Official Brier","!Official log loss","Rolling choice","!Rolling Brier","!Rolling log loss"],report.events.map(e=>cells(esc(eventName(e.event)),n(e.n),n(pick(e.metrics.glicko.brier)),n(pick(e.metrics.glicko.logloss)),esc(label(e.chosen)),n(pick(e.metrics.rolling.brier)),n(pick(e.metrics.rolling.logloss)))))+'</section>'+
 '<section class="panel"><h2>Prediction coverage</h2><p class="muted">A robot with no rated fights before the event has no individual competitive history.</p>'+
 report.coverage.map(c=>'<div class="lab-coverage"><span>'+["Neither robot known","One robot known","Both robots known"][c.experience]+'</span><div class="lab-bar"><div style="width:'+(report.rows.length?100*c.n/report.rows.length:0)+'%"></div></div><strong>'+c.n+'</strong></div>').join("")+
 '<p class="muted" style="margin-top:12px">Cold starts limit what any rating-only system can predict. Builder and driver history, configuration changes and reliability may help, but require confirmed, time-stamped data before inclusion in public models.</p></section>'+
 '<section class="panel"><h2>Model definitions</h2><p><strong>Glicko-2:</strong> existing event-batched model, starting rating 1500, RD 350, volatility 0.06, τ 0.5. Experimental RD 100 changes only the replay, not official standings.</p><p><strong>Reduced confidence:</strong> scale the official prediction’s log odds by 0.5 or 0.25, retaining the same ordering of favorites.</p><p><strong>Elo:</strong> event-batched updates at K=32 or K=48.</p><p><strong>Win rate and recent form:</strong> compare smoothed log win/loss odds with four pseudo-wins and four pseudo-losses. Recent form halves past counts after each event.</p><p><strong>Ensemble:</strong> mean of half-confidence Glicko-2, Elo K=32, and recent-form probabilities.</p><p><strong>Rolling selection:</strong> chooses from the fixed non-coin candidates using prior event scores only; defaults to 50/50 until enough evidence exists.</p></section>'+
 prospective+'<div class="callout">Research only. '+(dbMode&&!shared.payload.review_history?"Only published, reviewed rated results are included.":"Historical results are preliminary.")+' Freeze model definitions before the next tournament and compare prospective predictions before changing the official model.</div>';
}
function navigate(p,s=''){page=p;selected=s;location.hash=encodeURIComponent(p)+(s?'/'+encodeURIComponent(s):'');render();window.scrollTo(0,0)}
function fromHash(){let p,s;try{[p,s]=location.hash.slice(1).split('/').map(decodeURIComponent)}catch{p='rankings';}if(['rankings','profile','matchup','events','event','rivals','rivalry','lab'].includes(p)){page=p;selected=s||'';}if(page==='profile'&&dbMode)selected=shared.resolveBot(selected)||selected;if(page==='event'&&!findEvent(selected))page='events';render();}
function click(e){const b=e.target.closest('button');if(!b)return;if(b.dataset.scope){scope=b.dataset.scope;render();}else if(b.dataset.robot)navigate('profile',b.dataset.robot);else if(b.dataset.rivalry)navigate('rivalry',b.dataset.rivalry);else if(b.dataset.page)navigate(b.dataset.page);else if(b.dataset.event!==undefined)navigate('event',b.dataset.event);}
document.querySelector('.plants-module').addEventListener('click',click);app.addEventListener('input',e=>{if(e.target.id==='search'){search=e.target.value;const bots=filteredBots();document.querySelector('#leaderTable').innerHTML=leaderTable(bots);document.querySelector('#leader-count').textContent='Showing '+bots.length+' of '+scopedBots().length+' robots';}});app.addEventListener('change',async e=>{let t=e.target;if(t.id==='status'){status=t.value;render();}else if(t.id==='sorting'){sorting=t.value;render();}else if(t.id==='labScope'){labScope=t.value;render();}else if(t.id==='pairA'){pairA=t.value;render();}else if(t.id==='pairB'){pairB=t.value;render();}});window.addEventListener('hashchange',fromHash);fromHash();

})();
