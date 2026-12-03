/* Shared, explicit V2 data source. No legacy fallback on a database error. */
const UCCRSiteData=(()=>{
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
  const resolveBot=value=>{if(names.has(value))return value;const q=String(value??"").trim().toLowerCase();const hits=new Set([...names].filter(([id,name])=>name.toLowerCase()===q||botMap.get(id)?.slug===q).map(([id])=>id));return hits.size===1?[...hits][0]:null};
  return {payload,botMap,memberMap,members,owners,botName,eventName,resolveBot,result:plants.result,rows:plants.result.rows};
 }
 let request;
 async function load(client){if(!client?.rpc)throw Error("Database not configured");const r=await client.rpc("uccr_public_site_snapshot");if(r?.error)throw Error(r.error.message);return validate(r?.data)}
 function shared(client){if(!request)request=load(client);return request}
 return {validate,load,shared};
})();
