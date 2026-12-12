/* Database-backed public directory, keyed by immutable bot and member IDs. */
window.UCCRDirectoryV2=(()=>{
 const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const enc=encodeURIComponent;
 const today=()=>{const d=new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")};
 const memberLink=m=>'<a href="members.html?member='+enc(m.slug)+'">'+esc(m.name)+'</a>';
 const botLink=b=>"bot.html?bot="+enc(b.slug);
 const rankLink=id=>"plants-rankings.html#profile/"+enc(id);
 const status=m=>({current:"Current member",alumni:"Alumni",unconfirmed:"Builder"})[m.membership_status]||"Builder";
 const leadershipRole=m=>{
  const latest=Math.max(...m.terms.map(t=>t.academic_start_year));
  return m.review_role||[...new Set(m.terms.filter(t=>t.academic_start_year===latest).map(t=>t.position))].join(" / ");
 };
 const leadershipOrder=["president","vice president","treasurer","media head"];
 const leadershipPriority=role=>{
  const positions=role.toLowerCase().split(" / ");
  const index=leadershipOrder.findIndex(position=>positions.includes(position));
  return index===-1?leadershipOrder.length:index;
 };
 const section=(h,list,render)=>list.length?'<section class="member-group"><h2 class="section-title">'+esc(h)+'</h2><div class="directory-grid">'+list.map(render).join("")+'</div></section>':"";
 function install(d,draft){
  const rankMap=new Map(d.result.rankings.map(b=>[b.bot_id,b]));
  const current=Plants.currentRankings(d.result.rankings,today()),cur=new Map(current.map(b=>[b.bot_id,b]));
  const photo=(id,kind="card")=>{
   const row=d.botMap.get(id),name=d.botName(id),cl="directory-visual directory-visual--"+kind;
   return '<div class="'+cl+'">'+window.UCCRRobotRecords.cover(row,name)+'</div>';
  };
  const ownersText=id=>d.owners(id).map(memberLink).join(", ")||"Builder not listed";
  const profileLinks=(id,active)=>'<div class="profile-links"><strong>Builders:</strong> '+ownersText(id)+((active||d.payload.review_history||d.botMap.get(id)?.roster_status==="alumni")&&UCCRSiteData.showInPit(d.botMap.get(id))?' · <a href="pits.html#plant-'+enc(id)+'">View in the Pit</a>':'')+'</div>';
  const helper={isPlant:id=>rankMap.has(id)||d.botMap.get(id)?.competition_class==="plants",photo,profileLinks,ownersText,
   gallery:(host,id)=>window.UCCRProfileGallery?.mount(host,"bot",d.botMap.get(id)?.slug)};
  window.UCCRDirectory=helper;
  const record=b=>rankMap.has(b.id)?rankMap.get(b.id).w+"–"+rankMap.get(b.id).l:b.competition_class==="plants"?"No rated fights":window.UCCRRobotRecords?.record(b)||"Record not available";
  const avatar=(m,profile=false)=>m.image_path?'<img class="member-avatar'+(profile?' member-avatar--profile':'')+'" src="'+esc(window.UCCR.mediaUrl(m.image_path))+'" alt="'+esc(m.name)+'"'+(profile?'':' loading="lazy"')+'>':'<div class="member-avatar">'+esc(m.name.split(/\s+/).slice(0,2).map(n=>n[0]).join(""))+'</div>';
  const detailLink=b=>b.competition_class==="plants"?rankLink(b.id):botLink(b);
  const listedRobots=m=>m.robots.filter(b=>!b.is_archived);
  const tile=b=>'<div class="member-robot"><a href="'+detailLink(b)+'">'+photo(b.id,"thumb")+'<span>'+esc(b.name)+'</span></a></div>';
  const card=m=>{
   const robots=listedRobots(m);
   return '<article class="directory-card member-card"><div class="member-card-heading">'+avatar(m)+'<div><h3>'+memberLink(m)+'</h3><p class="directory-label">'+esc(leadershipRole(m)||status(m))+'</p></div></div>'+(m.bio?'<p>'+esc(m.bio)+'</p>':'')+'<h4>Robots</h4>'+(robots.length?'<div class="member-robot-grid">'+robots.map(tile).join("")+'</div>':'<p class="muted">No robots listed.</p>')+'</article>';
  };
  const robotCard=b=>'<article id="plant-'+enc(b.id)+'" class="directory-card plant-card"><a class="directory-photo-link" href="'+detailLink(b)+'">'+photo(b.id)+'</a><div class="directory-card-body"><h3><a href="'+detailLink(b)+'">'+esc(b.name)+'</a></h3><p class="member-bot-record"><strong>Record:</strong> '+esc(record(b))+'</p>'+(cur.has(b.id)?'<p>Current rank #'+cur.get(b.id).rank+'</p>':rankMap.has(b.id)?'<p>Historical rank #'+rankMap.get(b.id).rank+'</p>':'')+'<p>'+ownersText(b.id)+'</p><a class="directory-action" href="'+detailLink(b)+'">Robot profile →</a></div></article>';
  function renderPitGroup(id,eligible){
   const list=document.getElementById(id);
   if(!list)return;
   const bots=[...d.botMap.values()].filter(b=>UCCRSiteData.showInPit(b)&&eligible(b));
   if(bots.length){
    list.innerHTML=bots.map(robotCard).join("");
    list.closest("section").hidden=false;
   }
  }
  const notAlumni=b=>UCCRSiteData.showInPit(b)&&b.roster_status!=="alumni";
  renderPitGroup("inactive-robot-list",b=>b.roster_status==="inactive"&&b.competition_class!=="plants"&&!b.review_noncombat);
  renderPitGroup("alumni-robot-list",b=>b.roster_status==="alumni");
  const roster=document.getElementById("plants-roster");
  if(roster&&typeof v2Ready!=="undefined"&&v2Ready){
   const nav=roster.previousElementSibling;
   if(nav?.classList.contains("directory-nav")&&!nav.querySelector('[href="tournament.html"]')){
    const link=document.createElement("a");
    link.className="btn btn--ghost";
    link.href="tournament.html";
    link.textContent="Live tournaments";
    nav.append(link);
   }
  }
  if(roster)roster.innerHTML=current.map(b=>d.botMap.get(b.bot_id)).filter(notAlumni).map(robotCard).join("")||'<p class="directory-empty">No robots are listed in the current Plants roster.</p>';
  if(roster&&d.payload.review_history){
   const imported=[...d.botMap.values()].filter(b=>b.competition_class==="plants"&&notAlumni(b)).sort((a,b)=>a.name.localeCompare(b.name));
   const intro=roster.closest("section")?.querySelector(".lead");
   if(intro)intro.textContent="Browse "+imported.length+" Plants robots, including current competitors and past registrations.";
   const search=document.createElement("input");
   search.type="search";search.className="directory-search";search.placeholder="Search Plants robots…";
   search.setAttribute("aria-label","Search Plants robots");
   roster.before(search);
   const show=()=>{const q=search.value.trim().toLowerCase();roster.innerHTML=imported.filter(b=>b.name.toLowerCase().includes(q)).map(robotCard).join("")||"<p>No matching robots.</p>";};
   search.addEventListener("input",show);show();
   const projects=[...d.botMap.values()].filter(b=>b.review_noncombat&&notAlumni(b));
   if(projects.length)roster.insertAdjacentHTML("afterend",section("Non-combat robots",projects,robotCard));
  }
  const host=document.getElementById("member-directory");
  if(host){
   const input=document.getElementById("member-search"),wanted=new URLSearchParams(location.search).get("member");
   if(!wanted&&typeof v2Ready!=="undefined"&&v2Ready){
    const edit=document.createElement("a");
    edit.className="btn btn--ghost";
    edit.href="member-edit.html";
    edit.textContent="Edit your profile";
    host.before(edit);
   }
   if(wanted){
    document.body.classList.add("member-profile");const eyebrow=document.querySelector(".page-head .eyebrow");
    if(eyebrow){const back=document.createElement("a");back.href="members.html";back.className="back-link member-profile-back";back.textContent="All Members";eyebrow.replaceWith(back)}
    input.hidden=true;document.querySelector('label[for="member-search"]')?.setAttribute("hidden","");
    const saved=d.members.find(x=>x.slug===wanted||x.id===wanted);
    let m=saved;
    if(draft){
     const bots=draft.bots.map(bot=>{
      const reference=[...d.botMap.values()].find(candidate=>candidate.id===bot.id||candidate.slug===bot.slug);
      return {...reference,...bot,image_path:bot.image_path||reference?.image_path};
     });
     for(const bot of bots)d.botMap.set(bot.id,bot);
     m={...saved,...draft,terms:saved?.terms??[],robots:bots};
    }
    if(!m)host.textContent="Member profile not available.";
    else{
     document.title="UCCR | "+m.name;document.querySelector(".page-head h1").textContent=m.name;document.querySelector(".page-head .lead").textContent=[leadershipRole(m)||status(m),m.major,m.graduation_year?"Class of "+m.graduation_year:""].filter(Boolean).join(" · ");
     const robots=listedRobots(m);
     const plants=robots.filter(b=>b.competition_class==="plants");
     const combat=robots.filter(b=>b.competition_class!=="plants"&&!b.review_noncombat&&!b.review_unclassified);
     const other=robots.filter(b=>b.review_unclassified&&!b.review_noncombat);
     const projects=robots.filter(b=>b.review_noncombat);
     host.innerHTML=(draft?'<p class="directory-preview-note">Private preview · <a href="member-edit.html">Back to editing</a></p>':'')+
      (m.image_path||m.bio?'<section class="member-group member-about"><h2 class="section-title">About</h2>'+(m.image_path?avatar(m,true):'')+(m.bio?'<p>'+esc(m.bio)+'</p>':'')+'</section>':'')+
      (section("Full combat robots",combat,robotCard)+section("Plant robots",plants,robotCard)+section("Non-combat robots",projects,robotCard)+section("Robots",other,robotCard)||'<p>No robots listed.</p>');
     window.UCCRProfileGallery?.mount(host,"member",m.slug);
    }
   }else{
    function show(){
     const q=input.value.trim().toLowerCase();const list=d.members.filter(m=>[m.name,leadershipRole(m),...listedRobots(m).map(b=>b.name)].join(" ").toLowerCase().includes(q));
     const leaders=list.filter(m=>leadershipRole(m)).sort((a,b)=>leadershipPriority(leadershipRole(a))-leadershipPriority(leadershipRole(b)));
     const other=list.filter(m=>!leadershipRole(m));
     host.innerHTML=section("Leadership",leaders,card)+section("Current Members",other.filter(m=>m.membership_status==="current"),card)+
      section("Builders",other.filter(m=>m.membership_status==="unconfirmed"),card)+section("Alumni",other.filter(m=>m.membership_status==="alumni"),card)||
      '<p class="directory-empty">'+(d.members.length?"No matching members.":"Member profiles have not been published yet.")+'</p>';
    }
    input.addEventListener("input",show);show();
   }
  }
  let target;try{target=document.getElementById(decodeURIComponent(location.hash.slice(1)))}catch{}if(target)requestAnimationFrame(()=>target.scrollIntoView());
  return helper;
 }
 async function ownDraft(db){
  const params=new URLSearchParams(location.search);
  const wanted=params.get("member");
  if(typeof stageOK==="undefined"||!stageOK||!wanted||params.get("preview")!=="draft")return null;
  try{
   if(!(await db.auth.getSession()).data.session)return null;
   const {data,error}=await db.rpc("uccr_member_edit_state");
   if(error||data?.slug!==wanted)return null;
   async function imagePath(path){
    if(!window.UCCREditorPhotos.isPrivate(path))return path;
    return window.UCCREditorPhotos.privateUrl(db,path).catch(()=>null);
   }
   const path=await imagePath(data.image_path);
   const bots=await Promise.all(data.bots.map(async bot=>({...bot,image_path:await imagePath(bot.image_path)})));
   return {name:data.name,slug:data.slug,bio:data.bio,bots,...(path?{image_path:path}:{})};
  }catch{return null}
 }
 function start(){
  const db=window.UCCR?.client;
  return Promise.all([UCCRSiteData.shared(db),ownDraft(db)]).then(([data,draft])=>install(data,draft))
   .catch(err=>{for(const id of ["plants-roster","member-directory"]){const host=document.getElementById(id);if(host)host.textContent="Unable to load the directory. Please refresh to retry."}console.warn("[UCCR] Directory unavailable",err);return null});
 }
 return {start,install};
})();
