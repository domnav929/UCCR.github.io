/* Read display information from the existing published bots rows.
   No writes, and never substitute a rankings record for an external competition record. */
(function(){
"use strict";
const norm=s=>String(s??"").toLowerCase().replace(/[^a-z0-9]/g,"");
const recordKeys=new Set(["record","careerrecord","competitionrecord","matchrecord","fightrecord","winlossrecord","wl","winloss","winslosses","overallrecord","tournamentrecord","combatrecord"]);
const specs=r=>Array.isArray(r?.specs)?r.specs:[];
const recordSpec=r=>specs(r).find(x=>recordKeys.has(norm(x?.key))&&String(x?.value??"").trim());
const pair=(w,l)=>w!==null&&w!==undefined&&w!==""&&l!==null&&l!==undefined&&l!==""&&Number.isInteger(Number(w))&&Number(w)>=0&&Number.isInteger(Number(l))&&Number(l)>=0?String(Number(w))+"–"+String(Number(l)):"";
function record(r){
 if(!r)return "";
 const s=recordSpec(r);
 if(s)return String(s.value).trim();
 for(const v of [r.record,r.competition_record,r.career_record,r.fight_record]){
  if(typeof v==="string"&&v.trim())return v.trim();
  if(v&&typeof v==="object"){const p=pair(v.wins??v.w,v.losses??v.l);if(p)return p;}
 }
 return pair(r.wins??r.w,r.losses??r.l);
}
function image(r){
 const p=r?.image_path;
 if(typeof p!=="string"||!p.trim()||p.startsWith("data:image/svg+xml"))return "";
 return window.UCCR?.mediaUrl?window.UCCR.mediaUrl(p):p;
}
window.UCCRRobotRecords={norm,record,recordSpec,image};
})();