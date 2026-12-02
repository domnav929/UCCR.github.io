/* Shared read-only member and robot directory. */
(function(){
"use strict";
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const enc=encodeURIComponent;
const result=Plants.run(window.UCCR_PLANTS_MATCHES);
const today=()=>{const d=new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")};
const current=()=>Plants.currentRankings(result.rankings,today());
const canonical=s=>s==="Lil Riot"?"Mini Riot":s;
const isPlant=s=>result.rankings.some(b=>b.name===canonical(s));
const members=(window.UCCR_MEMBERS||[]).filter(m=>m&&m.id&&m.name&&m.published===true);
const bots=m=>Array.isArray(m.bots)?m.bots:[];
const owners=(type,id)=>members.filter(m=>bots(m).some(b=>b.type===type&&(type==="plants"?canonical(b.name)===canonical(id):b.slug===id)));
const anchor=n=>"plant-"+enc(n);
const memberLink=m=>'<a href="members.html#member-'+enc(m.id)+'">'+esc(m.name)+'</a>';
const ownersText=(type,id)=>{const o=owners(type,id);return o.length?o.map(memberLink).join(", "):"Builder not listed"};
const rankLink=n=>"plants-rankings.html#profile/"+enc(n);
const profileLinks=(name,active)=>'<div class="profile-links"><strong>Builders:</strong> '+ownersText("plants",name)+(active?' · <a href="pits.html#'+anchor(name)+'">View in the Pit</a>':'')+' · <a href="members.html">Member directory</a></div>';
window.UCCRDirectory={isPlant,profileLinks};
const roster=document.getElementById("plants-roster");
if(roster){const all=current();roster.innerHTML=all.map(b=>'<article id="'+esc(anchor(b.name))+'" class="directory-card"><div class="directory-label">Current rank</div><div class="directory-rank">#'+b.rank+'</div><h3><a href="'+rankLink(b.name)+'">'+esc(b.name)+'</a></h3><p>'+b.w+'–'+b.l+' record · '+(b.provisional?'Provisional':'Established')+'</p><p>'+ownersText("plants",b.name)+'</p><a class="directory-action" href="'+rankLink(b.name)+'">Robot profile →</a></article>').join("")||'<p class="directory-empty">No robots have a recorded fight in the current activity window.</p>';const decoded=location.hash.slice(1);const target=document.getElementById(decoded);if(target)requestAnimationFrame(()=>target.scrollIntoView());}
const host=document.getElementById("member-directory");
if(host){const input=document.getElementById("member-search");const show=()=>{const q=input.value.trim().toLowerCase();const filtered=members.filter(m=>[m.name,m.role,...bots(m).map(b=>b.name||b.slug)].join(" ").toLowerCase().includes(q));host.innerHTML=filtered.map(m=>'<article id="member-'+esc(enc(m.id))+'" class="directory-card"><h3>'+esc(m.name)+'</h3>'+(m.role?'<p class="directory-label">'+esc(m.role)+'</p>':'')+(m.bio?'<p>'+esc(m.bio)+'</p>':'')+'<h4>Robots</h4><ul>'+bots(m).filter(b=>b.type==="plants"?isPlant(b.name):b.type==="site"&&b.slug).map(b=>'<li><a href="'+(b.type==="plants"?rankLink(canonical(b.name)):"bot.html?bot="+enc(b.slug))+'">'+esc(b.name||b.slug)+'</a></li>').join("")+'</ul></article>').join("")||'<p class="directory-empty">'+(members.length?'No matching members.':'Member profiles and builder assignments have not been published yet.')+'</p>';};input.addEventListener("input",show);show();}
const site=document.getElementById("site-bot-members");if(site){const slug=new URLSearchParams(location.search).get("bot");const matched=owners("site",slug);if(matched.length){site.innerHTML=matched.map(memberLink).join(", ");document.getElementById("site-bot-builders").hidden=false;}}
})();