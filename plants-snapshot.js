/* Explicit database mode only. No fallback to old match data on error. */
const UCCRPlantsData = (() => {
 function validate(payload) {
  if(!payload||payload.schema_version!==1)throw Error("Unsupported Plants snapshot version");
  for(const key of ["bots","events","matches"]){
   if(!Array.isArray(payload[key])||!Number.isSafeInteger(payload.counts?.[key])||
      payload.counts[key]!==payload[key].length)throw Error("Incomplete Plants snapshot: "+key);
  }
  if(payload.events.some(e=>e.is_published!==true)||payload.matches.some(m=>m.result_status!=="rated"))throw Error("Unexpected nonpublic competition data");
  const result=UCCRReplay.replay(payload);
  if(result.rows.length!==payload.counts.matches||result.rankings.length!==payload.counts.bots)throw Error("Plants replay count mismatch");
  return {snapshot:payload,result};
 }
 async function load(client){
  if(!client||typeof client.rpc!=="function")throw Error("Plants database is not configured");
  const response=await client.rpc("uccr_public_plants_snapshot");
  if(!response||response.error)throw Error("Plants snapshot unavailable: "+(response?.error?.message||"no response"));
  return validate(response.data);
 }
 return {validate,load};
})();
if(typeof module!=="undefined")module.exports=UCCRPlantsData;
