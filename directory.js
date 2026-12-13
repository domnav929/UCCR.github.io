/* Shared member, robot, and photo directory. A private preview may supply additional data before this script runs. */
(function(){
"use strict";
if(window.UCCR_RELEASE?.databaseV2===true){window.UCCRDirectoryReady=window.UCCRDirectoryV2.start();return;}
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const enc=encodeURIComponent;
const result=Plants.run(window.UCCR_PLANTS_MATCHES);
const today=()=>{const d=new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")};
const current=()=>Plants.currentRankings(result.rankings,today());
const key=s=>String(s??"").toLowerCase().replace(/[^a-z0-9]/g,"");
const canonical=s=>key(s)==="lilriot"?"Mini Riot":(result.rankings.find(b=>key(b.name)===key(s))?.name||s);
const isPlant=s=>result.rankings.some(b=>b.name===canonical(s));
const members=(window.UCCR_REVIEW_MEMBERS||window.UCCR_MEMBERS||[]).filter(m=>m&&m.id&&m.name&&m.published===true);
const bots=m=>Array.isArray(m.bots)?m.bots:[];
const owners=(type,id)=>members.filter(m=>bots(m).some(b=>b.type===type&&(type==="plants"?canonical(b.name)===canonical(id):key(b.slug)===key(id))));
const anchor=n=>"plant-"+enc(n);
const memberUrl=m=>"members.html?member="+enc(m.id);
const memberLink=m=>'<a href="'+memberUrl(m)+'">'+esc(m.name)+'</a>';
const ownersText=(type,id)=>{const o=owners(type,id);return o.length?o.map(memberLink).join(", "):"Builder not listed"};
const rankLink=n=>"plants-rankings.html#profile/"+enc(n);
const photos=Object.assign({"robocat":"images/robocat-800.jpg","secator":"images/secator-800.jpg","8900n113":"images/plants/8900n113.webp","beebo":"images/plants/beebo.webp","bert":"images/plants/bert.webp","dan":"images/plants/dan.webp","goomba":"images/plants/goomba.webp","minimike":"images/plants/minimike.webp","noconstraints":"images/plants/noconstraints.webp","treb":"images/plants/treb.webp","wabbitjr":"images/plants/wabbit-jr.webp","whirligig":"images/plants/whirligig.webp","zach":"images/plants/zach.webp","balboni":"images/plants/balboni.webp","crazyx":"images/plants/crazy-x.webp","exodus":"images/plants/exodus.webp","midnightsun":"images/plants/midnight-sun.webp"},window.UCCR_BOT_PHOTOS||{},window.UCCR_REVIEW_PHOTOS||{});
const siteRows=new Map();
const siteRow=b=>siteRows.get(key(b.slug))||siteRows.get(key(b.name));
const photo=(name,kind="card",row=null)=>{const s=window.UCCRRobotRecords?.image(row)||photos[key(name)],cl="directory-visual directory-visual--"+kind;return s?'<div class="'+cl+'"><img src="'+esc(s)+'" alt="'+esc(name)+'" loading="lazy"></div>':'<div class="'+cl+' directory-placeholder" role="img" aria-label="No photo available for '+esc(name)+'"><span>PHOTO PENDING</span></div>'};
const profileLinks=(name,active)=>'<div class="profile-links"><strong>Builders:</strong> '+ownersText("plants",name)+(active?' · <a href="pits.html#'+anchor(name)+'">View in the Pit</a>':'')+' · <a href="members.html">Member directory</a></div>';
window.UCCRDirectory={isPlant,profileLinks,photo,ownersText};
const roster=document.getElementById("plants-roster");
if(roster){const all=current();roster.innerHTML=all.map(b=>'<article id="'+esc(anchor(b.name))+'" class="directory-card plant-card"><a class="directory-photo-link" href="'+rankLink(b.name)+'">'+photo(b.name)+'</a><div class="directory-card-body"><div class="directory-label">Current rank #'+b.rank+'</div><h3><a href="'+rankLink(b.name)+'">'+esc(b.name)+'</a></h3><p>'+b.w+'–'+b.l+' record · '+(b.provisional?'Provisional':'Established')+'</p><p>'+ownersText("plants",b.name)+'</p><a class="directory-action" href="'+rankLink(b.name)+'">Robot profile →</a></div></article>').join("")||'<p class="directory-empty">No robots have a recorded fight in the current activity window.</p>';const target=document.getElementById(location.hash.slice(1))||document.getElementById(decodeURIComponent(location.hash.slice(1)));if(target)requestAnimationFrame(()=>target.scrollIntoView());}
const host=document.getElementById("member-directory");
if(host){const input=document.getElementById("member-search");
const robotTile=b=>{const label=b.name||b.slug;const url=b.type==="plants"&&isPlant(label)?rankLink(canonical(label)):b.type==="site"?"bot.html?bot="+enc(b.slug):null;return '<div class="member-robot">'+(url?'<a href="'+url+'">':'')+photo(label,"thumb",b.type==="site"?siteRow(b):null)+'<span>'+esc(label)+'</span>'+(url?'</a>':'')+'</div>'};
const card=m=>'<article id="member-'+esc(enc(m.id))+'" class="directory-card member-card"><div class="member-card-heading"><div class="member-avatar">'+esc(m.name.split(/\s+/).slice(0,2).map(n=>n[0]).join(""))+'</div><div><h3>'+memberLink(m)+'</h3>'+(m.role?'<p class="directory-label">'+esc(m.role)+' · 2027–28</p>':'')+'</div></div>'+(m.bio?'<p>'+esc(m.bio)+'</p>':'')+'<h4>Robots</h4>'+(bots(m).length?'<div class="member-robot-grid">'+bots(m).map(robotTile).join("")+'</div>':'<p class="muted">No robots listed.</p>')+'</article>';
const section=(heading,list)=>list.length?'<section class="member-group"><h2 class="section-title">'+esc(heading)+'</h2><div class="directory-grid">'+list.map(card).join("")+'</div></section>':'';
const show=()=>{const q=input.value.trim().toLowerCase();const filtered=members.filter(m=>[m.name,m.role,...bots(m).map(b=>b.name||b.slug)].join(" ").toLowerCase().includes(q));const alpha=(a,b)=>a.name.localeCompare(b.name);const officers=filtered.filter(m=>m.role&&m.status!=="Alumni");const others=filtered.filter(m=>!m.role&&m.status==="Current member").sort(alpha);const alumni=filtered.filter(m=>m.status==="Alumni").sort(alpha);const unknown=filtered.filter(m=>m.status!=="Current member"&&m.status!=="Alumni"&&!m.role).sort(alpha);host.innerHTML=section("2027–28 Leadership",officers)+section("Current Members",others)+section("Builders — membership status pending",unknown)+section("Alumni",alumni)||'<p class="directory-empty">'+(members.length?'No matching members.':'Member profiles and builder assignments have not been published yet.')+'</p>';};const wanted=new URLSearchParams(location.search).get("member");
const renderDetail=()=>{
 document.body.classList.add("member-profile");
 const eyebrow=document.querySelector(".page-head .eyebrow");
 if(eyebrow){const back=document.createElement("a");back.href="members.html";back.className="back-link member-profile-back";back.textContent="All Members";eyebrow.replaceWith(back);}
 input.hidden=true;document.querySelector('label[for="member-search"]')?.setAttribute("hidden","");
 const m=members.find(x=>x.id===wanted);
 if(!m){host.innerHTML='<p class="directory-empty">Member profile not available.</p>';}
 else{
 document.title="UCCR | "+m.name;
 const heading=document.querySelector(".page-head h1");if(heading)heading.textContent=m.name;
 const lead=document.querySelector(".page-head .lead");if(lead)lead.textContent=[m.status==="Pending"?"Builder":m.status,m.role?m.role+" · 2027–28":""].filter(Boolean).join(" · ");
 const body=bots(m).map(b=>{
  const name=b.name||b.slug,rank=b.type==="plants"?result.rankings.find(x=>x.name===canonical(name)):null;
  const row=b.type==="site"?siteRow(b):null;
  const url=rank?rankLink(rank.name):b.type==="site"?"bot.html?bot="+enc(row?.slug||b.slug):null;
  const cur=rank&&current().find(x=>x.name===rank.name);
  const record=rank?rank.w+"–"+rank.l:window.UCCRRobotRecords?.record(row)||"";
  return '<article class="directory-card plant-card">'+(url?'<a class="directory-photo-link" href="'+url+'">':'')+photo(name,"card",row)+(url?'</a>':'')+'<div class="directory-card-body"><h3>'+(url?'<a href="'+url+'">'+esc(name)+'</a>':esc(name))+'</h3><p class="member-bot-record">'+(record?'<strong>Record:</strong> '+esc(record):'Record not available')+'</p>'+(rank?'<p class="member-bot-rank">'+esc(cur?"Current rank #"+cur.rank:"Historical rank #"+rank.rank)+'</p>':'')+(url?'<a class="directory-action" href="'+url+'">Robot profile →</a>':'')+'</div></article>';
 }).join("");
 host.innerHTML='<section class="member-group member-about"><h2 class="section-title">About</h2><p>'+esc(m.bio||"No biography has been supplied yet.")+'</p></section><section class="member-group member-profile-robots"><h2 class="section-title">Robots</h2><div class="directory-grid">'+(body||'<p class="directory-empty">No robots listed.</p>')+'</div></section>';
 }
};
if(wanted)renderDetail();else{input.addEventListener("input",show);show();}
const db=window.UCCR?.client;
if(db&&window.UCCR?.configured){
 Promise.resolve(db.from("bots").select("*").eq("is_published",true)).then(res=>{
  if(!Array.isArray(res?.data))return;
  for(const row of res.data){if(row?.slug)siteRows.set(key(row.slug),row);if(row?.name)siteRows.set(key(row.name),row);}
  if(wanted)renderDetail();else show();
 }).catch(err=>console.warn("[UCCR] Published robot details unavailable:",err));
}
const target=document.getElementById(location.hash.slice(1));if(target)requestAnimationFrame(()=>target.scrollIntoView());}
const site=document.getElementById("site-bot-members");if(site){const slug=new URLSearchParams(location.search).get("bot");const matched=owners("site",slug);if(matched.length){site.innerHTML=matched.map(memberLink).join(", ");document.getElementById("site-bot-builders").hidden=false;}}
})();