/* Tournament editor request contract. No direct table writes. */
const UCCRCompetitionAdmin=(()=>{
 const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
 const need=(ok,m)=>{if(!ok)throw Error(m)};
 const str=v=>String(v??"").trim();
 const positive=v=>Number.isSafeInteger(Number(v))&&Number(v)>0;
 function rateResolved(matches,bots){
  const known=new Set(bots.filter(bot=>bot.competition_class==="plants").map(bot=>bot.id));
  return matches.map(match=>match.result_status==="unreviewed"&&
    known.has(match.winner_bot_id)&&known.has(match.loser_bot_id)&&match.winner_bot_id!==match.loser_bot_id
    ? {...match,result_status:"rated"} : match);
 }
 function build(event,matches,original,action,reason,bots){
  need(["save_draft","publish","correct"].includes(action),"Invalid action");
  need(original?.is_published?action==="correct":action!=="correct","Published events require explicit correction");
  need(action==="save_draft"||str(reason),"Enter a publication or correction reason");
  const e={slug:str(event.slug),name:str(event.name),rating_order:Number(event.rating_order),event_date:str(event.event_date)||null,date_precision:event.date_precision,source:str(event.source)||null,external_event_id:str(event.external_event_id)||null};
  need(/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(e.slug)&&e.name&&positive(e.rating_order),"Enter an event name, URL slug and positive rating order");
  need(!original||e.slug===original.slug,"Existing event slug is immutable");
  need(!e.external_event_id||e.source,"External event ID requires a source");
  need(["unknown","month","day"].includes(e.date_precision),"Choose date precision");
  if(e.date_precision==="unknown")need(!e.event_date,"Unknown date must be blank");
  else{
   need(e.event_date&&/^\d{4}-\d{2}-\d{2}$/.test(e.event_date),"Enter an ISO date");
   const d=new Date(e.event_date+"T00:00:00Z");
   need(Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===e.event_date,"Invalid calendar date");
   if(e.date_precision==="month")need(e.event_date.endsWith("-01"),"Use the first of the month for month-only dates");
  }
  const known=new Set(bots.filter(b=>b.competition_class==="plants").map(b=>b.id));
  const keys=new Set(),orders=new Set(),ext=new Set(),ids=new Set();
  const rows=matches.map((m,i)=>{
   const r={...(m.id?{id:m.id}:{}),stage:str(m.stage),stage_match_number:str(m.stage_match_number),display_order:Number(m.display_order),winner_bot_id:m.winner_bot_id,loser_bot_id:m.loser_bot_id,result_status:m.result_status,external_match_id:str(m.external_match_id)||null};
   need(r.stage&&r.stage_match_number&&positive(r.display_order),"Match "+(i+1)+": missing stage, number or order");
   need(known.has(r.winner_bot_id)&&known.has(r.loser_bot_id)&&r.winner_bot_id!==r.loser_bot_id,"Match "+(i+1)+": select two distinct Plants");
   need(["unreviewed","rated","forfeit","void"].includes(r.result_status),"Invalid review status");
   const k=JSON.stringify([r.stage,r.stage_match_number]);
   need(!keys.has(k)&&!orders.has(r.display_order),"Duplicate stage/match number or display order");keys.add(k);orders.add(r.display_order);
   if(r.external_match_id){need(!ext.has(r.external_match_id),"Duplicate external match ID");ext.add(r.external_match_id)}
   if(r.id){need(uuid.test(r.id)&&!ids.has(r.id),"Invalid or duplicate match UUID");ids.add(r.id)}
   return r;
  });
  need(rows.length<=5000,"Too many matches");
  if(action!=="save_draft"){need(rows.every(r=>r.result_status!=="unreviewed"),"Use Mark resolved fights as rated or set the remaining match statuses before publishing");need(rows.some(r=>r.result_status==="rated"),"At least one rated match is required")}
  const prev=new Set((original?.matches||[]).map(m=>m.id));
  need([...prev].every(k=>ids.has(k))&&[...ids].every(k=>prev.has(k)),"Preserve all existing match IDs; mark obsolete results void");
  return {p_event_id:original?.id||null,p_expected_revision:original?.revision??0,p_action:action,p_event:e,p_matches:rows,p_reason:str(reason)};
 }
 async function save(client,payload){
  const r=await client.rpc("uccr_save_plant_event",payload);
  if(r?.error||!r?.data?.event||!Array.isArray(r.data.matches))throw Error(r?.error?.message||"No confirmed save response");
  return r.data;
 }
 return {build,rateResolved,save};
})();
if(typeof module!=="undefined")module.exports=UCCRCompetitionAdmin;
