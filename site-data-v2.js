/* Shared, explicit V2 data source. No legacy fallback on a database error. */
const UCCRSiteData=(()=>{
 const pipeBotId="1268c1b6-2251-48d3-a775-2cd3c7d57de7";
 const tommyId="5785bab2-926e-40d2-97f5-858bbb618c9b";
 const tommyName="Tommy Tough Knuckles";
 const showInPit=bot=>Boolean(bot)&&!bot.is_archived&&bot.show_in_pit!==false;
 const isNonCombat=bot=>Boolean(bot)&&(bot.review_noncombat===true||String(bot.tag??"").trim().toLowerCase()==="non-combat");
 const canonicalBotId=id=>id===pipeBotId?tommyId:id;
 function validate(payload){
  if(payload?.schema_version!==1)throw Error("Unsupported site snapshot");
  for(const key of ["bots","members","links","terms"]){
   if(!Array.isArray(payload[key])||payload.counts?.[key]!==payload[key].length)throw Error("Incomplete "+key+" snapshot");
  }
  const index=(rows)=>{const m=new Map();for(const r of rows){if(!r.id||m.has(r.id))throw Error("Duplicate or missing profile ID");m.set(r.id,r)}return m};
  const botMap=index(payload.bots),memberMap=index(payload.members);
  const links=new Set();for(const l of payload.links){const k=l.member_id+"/"+l.bot_id;if(!memberMap.has(l.member_id)||!botMap.has(l.bot_id)||links.has(k))throw Error("Invalid builder association");links.add(k)}
  for(const t of payload.terms)if(!memberMap.has(t.member_id)||!Number.isInteger(t.academic_start_year))throw Error("Invalid leadership term");
  const plants=UCCRPlantsData.validate(payload.plants);
  const names=new Map(payload.plants.bots.map(b=>[b.id,b.name]));
  for(const b of payload.bots)names.set(b.id,b.name);
  const events=new Map(payload.plants.events.map(e=>[e.id,e.name]));
  const members=payload.members.map(m=>({...m,robots:payload.links.filter(l=>l.member_id===m.id).map(l=>botMap.get(l.bot_id)),terms:payload.terms.filter(t=>t.member_id===m.id)}));
  const owners=id=>members.filter(m=>m.robots.some(b=>b.id===id));
  const botName=id=>names.get(id)||id,eventName=id=>events.get(id)||id;
  const resolveBot=value=>{if(names.has(tommyId)&&(value===pipeBotId||/^(?:plants-)?(?:pipebot|tommy\s*tough\s*knu(?:c)?kles)$/.test(String(value??"").trim().toLowerCase())))return tommyId;if(names.has(value))return value;const q=String(value??"").trim().toLowerCase();const hits=new Set([...names].filter(([id,name])=>name.toLowerCase()===q||botMap.get(id)?.slug===q).map(([id])=>id));return hits.size===1?[...hits][0]:null};
  return {payload,botMap,memberMap,members,owners,botName,eventName,resolveBot,result:plants.result,rows:plants.result.rows};
 }
 let request;
 async function addReviewHistory(payload,client){
  if(typeof stageOK==="undefined"||!stageOK||window.UCCR_RELEASE.reviewHistory!==true)return payload;
  const response=await fetch("review-history.json");
  if(!response.ok)throw Error("Preview history unavailable");
  const history=await response.json();
  const bots=new Map(payload.bots.filter(b=>!b.slug.startsWith("qa-fixture-")&&b.id!==pipeBotId).map(b=>[b.id,b]));
  const publishedBotIds=new Set(bots.keys());
  const draftIds=new Set();
  for(const b of [...(history.legacy_bots??[]),...history.bots]){
   if(b.id===pipeBotId)continue;
   const published=bots.get(b.id);
   if(!published){bots.set(b.id,b.id===tommyId?{...b,name:tommyName}:b);draftIds.add(b.id);}
   else if(/^images\/(?:review-robots|plants)\/[\w.-]+$/.test(b.image_path)&&b.image_path!==published.image_path){
    bots.set(b.id,{...published,review_image_path:b.image_path});
   }
  }
  // The local review can show curated drafts. Respect current archive state when officer access permits it.
  if(draftIds.size&&client.auth?.getSession&&client.from){
   const session=await client.auth.getSession().catch(()=>null);
   if(session?.data?.session){
    const result=await client.from("bots").select("id,archived_at").in("id",[...draftIds]);
    for(const row of result.data??[]){
     const bot=bots.get(row.id);
     if(bot&&row.archived_at)bots.set(row.id,{...bot,is_archived:true});
    }
   }
  }
  const members=payload.members.filter(m=>!m.slug.startsWith("qa-fixture-"));
  const publishedMemberIds=new Set(members.map(member=>member.id));
  const memberIdBySlug=new Map(members.map(member=>[member.slug,member.id]));
  const reviewMemberIds=new Map();
  for(const member of history.review_members??[]){
   if(!memberIdBySlug.has(member.slug)){
    members.push(member);
    memberIdBySlug.set(member.slug,member.id);
   }
   reviewMemberIds.set(member.id,memberIdBySlug.get(member.slug));
  }
  const memberIds=new Set(members.map(m=>m.id));
  const builderLinks=new Map();
  function addLink(memberId,botId){
   if(memberIds.has(memberId)&&bots.has(botId)){
    builderLinks.set(memberId+"/"+botId,{member_id:memberId,bot_id:botId});
   }
  }
  for(const link of payload.links)addLink(link.member_id,link.bot_id);
  for(const link of history.review_links??[]){
   const memberId=reviewMemberIds.get(link.member_id)??link.member_id;
   const botId=canonicalBotId(link.bot_id);
   // The public snapshot includes every assignment between published profiles.
   if(publishedMemberIds.has(memberId)&&publishedBotIds.has(botId))continue;
   addLink(memberId,botId);
  }
  const links=[...builderLinks.values()];
  const terms=payload.terms.filter(t=>memberIds.has(t.member_id));
  const publishedEvents=payload.plants.events.filter(event=>!event.name.startsWith("QA Synthetic"));
  const publishedIds=new Set(publishedEvents.map(event=>event.id));
  const events=[...history.events.filter(event=>!publishedIds.has(event.id)),...publishedEvents]
   .sort((a,b)=>a.rating_order-b.rating_order);
  const eventIds=new Set(events.map(e=>e.id));
  const matches=[...history.matches.filter(match=>!publishedIds.has(match.event_id)),
   ...payload.plants.matches.filter(match=>eventIds.has(match.event_id))]
   .map(match=>({...match,winner_bot_id:canonicalBotId(match.winner_bot_id),loser_bot_id:canonicalBotId(match.loser_bot_id)}));
  const identities=new Map([...history.bots,...payload.plants.bots,...bots.values()].map(b=>[b.id,b]));
  const ratedBots=[...new Set(matches.flatMap(m=>[m.winner_bot_id,m.loser_bot_id]))].map(id=>identities.get(id));
  return {...payload,review_history:true,bots:[...bots.values()],members,links,terms,
   counts:{bots:bots.size,members:members.length,links:links.length,terms:terms.length},
   plants:{...payload.plants,bots:ratedBots,events,matches,counts:{bots:ratedBots.length,events:events.length,matches:matches.length}}};
 }
 async function load(client){if(!client?.rpc)throw Error("Database not configured");const r=await client.rpc("uccr_public_site_snapshot");if(r?.error)throw Error(r.error.message);return validate(await addReviewHistory(r?.data,client))}
 function shared(client){if(!request)request=load(client);return request}
 return {validate,load,shared,showInPit,isNonCombat};
})();
