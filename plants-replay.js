/* UCCR database replay adapter. Pure: no database calls or writes.
   All calculation keys are immutable UUIDs. Names are presentation only.
   The legacy preview remains unchanged until the database cutover is tested. */
const UCCRReplay = (() => {
 const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
 const id=(v,label)=>{if(typeof v!=="string"||!uuid.test(v))throw Error("Invalid "+label+" UUID");return v.toLowerCase();};
 const positive=(v,label)=>{if(!Number.isSafeInteger(v)||v<1)throw Error("Invalid "+label);return v;};
 const nonempty=(v,label)=>{if(typeof v!=="string"||!v.trim())throw Error("Missing "+label);return v;};
 const index=(rows,label)=>{if(!Array.isArray(rows))throw Error("Missing "+label+" rows");const m=new Map();for(const r of rows){const k=id(r.id,label);if(m.has(k))throw Error("Duplicate "+label+" UUID");m.set(k,r);}return m;};
 function date(e){
  if(e.date_precision==="unknown"&&e.event_date==null)return "";
  if(typeof e.event_date!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(e.event_date))throw Error("Invalid event date");
  Plants.dateBounds(e.event_date);
  if(e.date_precision==="day")return e.event_date;
  if(e.date_precision==="month"&&e.event_date.endsWith("-01"))return e.event_date.slice(0,7);
  throw Error("Invalid event date precision");
 }
 function prepare(snapshot){
  const bots=index(snapshot.bots,"bot"), events=index(snapshot.events,"event"), matches=index(snapshot.matches,"match");
  const eventOrders=new Set(), matchKeys=new Set(), matchOrders=new Set(), externalKeys=new Set();
  const eventDates=new Map();
  for(const [k,e] of events){
   nonempty(e.name,"event name");positive(e.rating_order,"event order");
   if(eventOrders.has(e.rating_order))throw Error("Duplicate event order");
   eventOrders.add(e.rating_order);eventDates.set(k,date(e));
   if(typeof e.is_published!=="boolean")throw Error("Invalid event publication state");
  }
  for(const b of bots.values())nonempty(b.name,"bot name");
  const rows=[];
  for(const [matchId,m] of matches){
   const eventId=id(m.event_id,"event"),winnerId=id(m.winner_bot_id,"winner"),loserId=id(m.loser_bot_id,"loser");
   const e=events.get(eventId);
   if(!e||!bots.has(winnerId)||!bots.has(loserId))throw Error("Missing event or robot reference");
   if(winnerId===loserId)throw Error("Self-match");
   if(bots.get(winnerId).competition_class!=="plants"||bots.get(loserId).competition_class!=="plants")throw Error("Non-Plants match");
   const stage=nonempty(m.stage,"match stage"),number=nonempty(m.stage_match_number,"match number");
   const displayOrder=positive(m.display_order,"match order");
   const mk=JSON.stringify([eventId,stage,number]), mo=JSON.stringify([eventId,displayOrder]);
   if(matchKeys.has(mk)||matchOrders.has(mo))throw Error("Duplicate match identity or order");
   matchKeys.add(mk);matchOrders.add(mo);
   if(m.external_match_id!=null){const ext=JSON.stringify([eventId,nonempty(m.external_match_id,"external match ID")]);if(externalKeys.has(ext))throw Error("Duplicate external match ID");externalKeys.add(ext);}
   if(!["rated","unreviewed","forfeit","void"].includes(m.result_status))throw Error("Unknown result status");
   if(e.is_published&&m.result_status==="unreviewed")throw Error("Published event has unreviewed results");
   if(!e.is_published||m.result_status!=="rated")continue;
   // Never filter rated participants based on profile visibility or roster activity.
   rows.push({event:eventId,event_id:eventId,event_date:eventDates.get(eventId),stage,stage_match_number:number,winner:winnerId,loser:loserId,match_id:matchId,method:"unknown",rating_order:e.rating_order,display_order:displayOrder});
  }
  rows.sort((a,b)=>a.rating_order-b.rating_order||a.display_order-b.display_order);
  return {bots,events,rows};
 }
 function replay(snapshot,options){
  const {bots,events,rows}=prepare(snapshot);
  const result=Plants.run(rows,options);
  // Return stable IDs throughout; add names without replacing any identity key.
  const botName=k=>bots.get(k).name,eventName=k=>events.get(k).name;
  const annotateFight=f=>({...f,winner_id:f.winner,loser_id:f.loser,event_id:f.event,winner_name:botName(f.winner),loser_name:botName(f.loser),event_name:eventName(f.event),...(f.opponent?{opponent_id:f.opponent,opponent_name:botName(f.opponent)}:{})});
  return {
   rankings:result.rankings.map(b=>({...b,bot_id:b.name,display_name:botName(b.name),slug:bots.get(b.name).slug,history:b.history.map(h=>({...h,event_id:h.event,event_name:eventName(h.event)})),fights:b.fights.map(annotateFight)})),
   events:result.events.map(e=>({...e,event_id:e.event,display_name:eventName(e.event),fights:e.fights.map(annotateFight),changes:e.changes.map(c=>({...c,bot_id:c.name,display_name:botName(c.name)}))})),
   rows:result.rows.map(annotateFight),predictions:result.predictions.map(annotateFight)
  };
 }
 return {prepare,replay};
})();
if(typeof module!=="undefined")module.exports=UCCRReplay;
