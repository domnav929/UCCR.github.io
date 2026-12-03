/* Database-backed public directory, keyed by immutable bot and member IDs. */
window.UCCRDirectoryV2=(()=>{
 const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const enc=encodeURIComponent;
 const today=()=>{const d=new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")};
 const memberLink=m=>'<a href="members.html?member='+enc(m.slug)+'">'+esc(m.name)+'</a>';
 const botLink=b=>"bot.html?bot="+enc(b.slug);
 const rankLink=id=>"plants-rankings.html#profile/"+enc(id);
 const status=m=>({current:"Current member",alumni:"Alumni",unconfirmed:"Builder — membership pending"})[m.membership_status]||"Builder";
 const terms=m=>m.terms.map(t=>t.position+" · "+t.academic_start_year+"–"+String(t.academic_start_year+1).slice(-2)).join(" / ");
 const section=(h,list,render)=>list.length?'<section class="member-group"><h2 class="section-title">'+esc(h)+'</h2><div class="directory-grid">'+list.map(render).join("")+'</div></section>':"";
 function install(d){
  const rankMap=new Map(d.result.rankings.map(b=>[b.bot_id,b]));
  const current=Plants.currentRankings(d.result.rankings,today()),cur=new Map(current.map(b=>[b.bot_id,b]));
  const photo=(id,kind="card")=>{
   const row=d.botMap.get(id),name=d.botName(id),s=row&&window.UCCRRobotRecords?.image(row),cl="directory-visual directory-visual--"+kind;
   return s?'<div class="'+cl+'"><img src="'+esc(s)+'" alt="'+esc(name)+'" loading="lazy"></div>':'<div class="'+cl+' directory-placeholder" role="img" aria-label="No photo available for '+esc(name)+'"><span>PHOTO PENDING</span></div>';
  };
  const ownersText=id=>d.owners(id).map(memberLink).join(", ")||"Builder not listed";
  const profileLinks=(id,active)=>'<div class="profile-links"><strong>Builders:</strong> '+ownersText(id)+(d.botMap.has(id)?' · <a href="'+botLink(d.botMap.get(id))+'">Robot details</a>':'')+(active&&d.botMap.has(id)?' · <a href="pits.html#plant-'+enc(id)+'">View in the Pit</a>':'')+'</div>';
  const helper={isPlant:id=>rankMap.has(id)||d.botMap.get(id)?.competition_class==="plants",photo,profileLinks,ownersText};
  window.UCCRDirectory=helper;
  const record=b=>rankMap.has(b.id)?rankMap.get(b.id).w+"–"+rankMap.get(b.id).l:b.competition_class==="plants"?"No rated fights":window.UCCRRobotRecords?.record(b)||"Record not available";
  const avatar=m=>m.image_path?'<img class="member-avatar" src="'+esc(window.UCCR.mediaUrl(m.image_path))+'" alt="'+esc(m.name)+'" loading="lazy">':'<div class="member-avatar">'+esc(m.name.split(/\s+/).slice(0,2).map(n=>n[0]).join(""))+'</div>';
  const detailLink=b=>rankMap.has(b.id)?rankLink(b.id):botLink(b);
  const tile=b=>'<div class="member-robot"><a href="'+detailLink(b)+'">'+photo(b.id,"thumb")+'<span>'+esc(b.name)+'</span></a></div>';
  const card=m=>'<article class="directory-card member-card"><div class="member-card-heading">'+avatar(m)+'<div><h3>'+memberLink(m)+'</h3><p class="directory-label">'+esc(terms(m)||status(m))+'</p></div></div>'+(m.bio?'<p>'+esc(m.bio)+'</p>':'')+'<h4>Robots</h4>'+(m.robots.length?'<div class="member-robot-grid">'+m.robots.map(tile).join("")+'</div>':'<p class="muted">No robots listed.</p>')+'</article>';
  const robotCard=b=>'<article id="plant-'+enc(b.id)+'" class="directory-card plant-card"><a class="directory-photo-link" href="'+detailLink(b)+'">'+photo(b.id)+'</a><div class="directory-card-body"><h3><a href="'+detailLink(b)+'">'+esc(b.name)+'</a></h3><p class="member-bot-record"><strong>Record:</strong> '+esc(record(b))+'</p>'+(cur.has(b.id)?'<p>Current rank #'+cur.get(b.id).rank+'</p>':rankMap.has(b.id)?'<p>Historical rank #'+rankMap.get(b.id).rank+'</p>':'')+'<p>'+ownersText(b.id)+'</p><a class="directory-action" href="'+detailLink(b)+'">Robot profile →</a></div></article>';
  const roster=document.getElementById("plants-roster");
  if(roster)roster.innerHTML=current.filter(b=>d.botMap.has(b.bot_id)).map(b=>robotCard(d.botMap.get(b.bot_id))).join("")||'<p class="directory-empty">No published robots have a rated fight in the current activity window.</p>';
  const host=document.getElementById("member-directory");
  if(host){
   const input=document.getElementById("member-search"),wanted=new URLSearchParams(location.search).get("member");
   if(wanted){
    document.body.classList.add("member-profile");const eyebrow=document.querySelector(".page-head .eyebrow");
    if(eyebrow){const back=document.createElement("a");back.href="members.html";back.className="back-link member-profile-back";back.textContent="All Members";eyebrow.replaceWith(back)}
    input.hidden=true;document.querySelector('label[for="member-search"]')?.setAttribute("hidden","");
    const m=d.members.find(x=>x.slug===wanted||x.id===wanted);
    if(!m)host.textContent="Member profile not available.";
    else{
     document.title="UCCR | "+m.name;document.querySelector(".page-head h1").textContent=m.name;document.querySelector(".page-head .lead").textContent=[status(m),terms(m),m.major,m.graduation_year?"Class of "+m.graduation_year:""].filter(Boolean).join(" · ");
     host.innerHTML='<section class="member-group member-about"><h2 class="section-title">About</h2>'+(m.image_path?avatar(m):'')+'<p>'+esc(m.bio||"No biography has been supplied yet.")+'</p></section><section class="member-group member-profile-robots"><h2 class="section-title">Robots</h2><div class="directory-grid">'+(m.robots.map(robotCard).join("")||'<p>No robots listed.</p>')+'</div></section>';
    }
   }else{
    function show(){
     const q=input.value.trim().toLowerCase();const list=d.members.filter(m=>[m.name,terms(m),...m.robots.map(b=>b.name)].join(" ").toLowerCase().includes(q));
     const years=[...new Set(list.flatMap(m=>m.terms.map(t=>t.academic_start_year)))].sort((a,b)=>b-a);
     const leadership=years.map(y=>section(y+"–"+String(y+1).slice(-2)+" Leadership",list.filter(m=>m.terms.some(t=>t.academic_start_year===y)),card)).join("");
     const ordinary=list.filter(m=>!m.terms.length&&m.membership_status==="current"),unknown=list.filter(m=>!m.terms.length&&m.membership_status==="unconfirmed"),alumni=list.filter(m=>m.membership_status==="alumni");
     host.innerHTML=leadership+section("Current Members",ordinary,card)+section("Builders — membership status pending",unknown,card)+section("Alumni",alumni,card)||'<p class="directory-empty">'+(d.members.length?"No matching members.":"Member profiles have not been published yet.")+'</p>';
    }
    input.addEventListener("input",show);show();
   }
  }
  const site=document.getElementById("site-bot-members");
  if(site){const slug=new URLSearchParams(location.search).get("bot"),bot=[...d.botMap.values()].find(b=>b.slug===slug);if(bot&&d.owners(bot.id).length){site.innerHTML=ownersText(bot.id);document.getElementById("site-bot-builders").hidden=false}}
  let target;try{target=document.getElementById(decodeURIComponent(location.hash.slice(1)))}catch{}if(target)requestAnimationFrame(()=>target.scrollIntoView());
  return helper;
 }
 function start(){return UCCRSiteData.shared(window.UCCR?.client).then(install).catch(err=>{for(const id of ["plants-roster","member-directory"]){const host=document.getElementById(id);if(host)host.textContent="Unable to load the directory. Please refresh to retry."}console.warn("[UCCR] Directory unavailable",err);return null})}
 return {start,install};
})();