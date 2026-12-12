/* Pure admin list helpers. Explicit classes take priority over legacy labels. */
const UCCRAdminLists=(()=>{
 const clean=v=>String(v??"").trim().toLowerCase();
 const normalized=v=>clean(v).replace(/[\s_.-]+/g,"");
 const label=key=>({plants:"Plants","1lb":"1 lb (non-Plants)","3lb":"3 lb","12lb":"12 lb",other:"Other",unknown:"Unspecified"})[key]||(/^\d+(?:\.\d+)?lb$/.test(key)?key.replace("lb"," lb"):key);
 function botClass(b){
  const explicit=clean(b.competition_class);
  if(explicit)return explicit;
  const specs=Array.isArray(b.specs)?b.specs:[];
  const weight=specs.find(s=>["weightclass","class","division"].includes(normalized(s.key)))?.value;
  const raw=clean(weight||b.tag);
  if(/\bplants?\b|plastic\s+antweight/.test(raw))return "plants";
  const m=raw.match(/(?:^|\s)(\d+(?:\.\d+)?)\s*(?:lbs?\.?|pounds?)\b/);
  return m?Number(m[1])+"lb":"unknown";
 }
 const classOrder=k=>k==="plants"?-1:/^\d+(?:\.\d+)?lb$/.test(k)?parseFloat(k):k==="other"?1e6:1e7;
 const compareClass=(a,b)=>classOrder(a)-classOrder(b)||a.localeCompare(b);
 function botList(rows,{search="",classFilter="all",sort="name",group=true}={}){
  const q=clean(search);
  const filtered=rows.filter(b=>(classFilter==="all"||botClass(b)===classFilter)&&(!q||[b.name,b.slug,b.tag,b.summary,label(botClass(b)),b.roster_status].some(v=>clean(v).includes(q))));
  const name=(a,b)=>String(a.name||"").localeCompare(String(b.name||""),undefined,{numeric:true,sensitivity:"base"})||String(a.id).localeCompare(String(b.id));
  const order=(a,b)=>(Number(a.sort_order)||0)-(Number(b.sort_order)||0)||name(a,b);
  filtered.sort(sort==="site"?order:sort==="name-desc"?(a,b)=>name(b,a):name);
  if(!group)return [{key:"all",label:"All robots",rows:filtered}];
  const groups=new Map();for(const b of filtered){const k=botClass(b);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(b)}
  return [...groups].sort(([a],[b])=>compareClass(a,b)).map(([key,rows])=>({key,label:label(key),rows}));
 }
 const sitePhotos = [
  {key:"home-news",label:"Home · Competition update",image:"images/workshop-1600.jpg",alt:"A UCCR member working on a robot in the shop",id:"d94a3939-58b2-40d4-a36b-000000000001"},
  {key:"pillar-teamwork",label:"Home · Teamwork",image:"images/team-800.jpg",alt:"The UCCR team together with their robots",id:"d94a3939-58b2-40d4-a36b-000000000002"},
  {key:"pillar-education",label:"Home · Education",image:"images/ben-800.jpg",alt:"A member fabricating robot parts in the shop",id:"d94a3939-58b2-40d4-a36b-000000000003"},
  {key:"pillar-competition",label:"Home · Competition",image:"images/winning-800.jpg",alt:"UCCR members accepting a competition prize",id:"d94a3939-58b2-40d4-a36b-000000000004"},
  {key:"sponsor-pitch",label:"Sponsorship · Where it goes",image:"images/ben-1600.jpg",alt:"A UCCR member fabricating robot parts",id:"d94a3939-58b2-40d4-a36b-000000000005"}
 ].map(placement=>({...placement,slot:"site:"+placement.key}));
 const galleryLabel=k=>({hero:"Homepage hero",pillar:"Homepage mission cards",feature:"Other photos"})[k]||(k.startsWith("album:")?k.slice(6):k);
 function galleryGroups(rows){
  const m=new Map([["album:Club photos",[]],["hero",[]],["pillar",[]],["feature",[]]]);
  for(const r of rows){const k=r.slot||"feature";if(!m.has(k))m.set(k,[]);m.get(k).push(r)}
  return [...m].map(([key,rows])=>({key,label:galleryLabel(key),rows}));
 }
 function albumKey(name){const n=String(name??"").trim().replace(/\s+/g," ");if(!n||n.length>80||/[\u0000-\u001f\u007f]/.test(n))throw Error("Enter an album name of 1–80 characters.");return "album:"+n;}
 return {botClass,botList,label,compareClass,galleryGroups,galleryLabel,albumKey,sitePhotos};
})();
