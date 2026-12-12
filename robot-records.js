/* Read display information from the existing published bots rows.
   No writes, and never substitute a rankings record for an external competition record. */
(function(){
"use strict";
const norm=s=>String(s??"").toLowerCase().replace(/[^a-z0-9]/g,"");
const recordKeys=new Set(["record","careerrecord","competitionrecord","matchrecord","fightrecord","winlossrecord","wl","winloss","winslosses","overallrecord","tournamentrecord","combatrecord"]);
const restoredCovers=[
 ["1791328059994-sidewinder-hero-949-4202ms.png","sidewinder.png"],
 ["1795569948151-img-2955-2.jpg","bigturong.jpg"],
 ["1795555002538-ragebait-1775248882.jpg","catomizer.png"],
 ["1795557188944-junkyarddawg-1775243607.jpg","scrap-cat.png"]
];
const restoredCoverPaths=new Map(restoredCovers.flatMap(([stored,file])=>[
 ["bots/"+stored,"images/robot-covers/"+file.replace(/\\.[^.]+$/,"-1280.jpg")],
 ["images/review-robots/"+file,"images/robot-covers/"+file.replace(/\\.[^.]+$/,"-1280.jpg")]
]));
function coverPath(path){
 if(typeof path!=="string")return path;
 const stored=path.replace(/^https:\/\/[^/]+\/storage\/v1\/object\/public\/media\//,"");
 return restoredCoverPaths.get(stored)||path;
}
const specs=r=>Array.isArray(r?.specs)?r.specs:[];
const isRecordKey=key=>recordKeys.has(norm(key));
const recordSpec=r=>specs(r).find(x=>isRecordKey(x?.key)&&String(x?.value??"").trim());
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
 const p=coverPath(r?.image_path);
 if(typeof p!=="string"||!p.trim()||p.startsWith("data:image/svg+xml"))return "";
 return window.UCCR?.mediaUrl?window.UCCR.mediaUrl(p):p;
}
const escapeAttribute=value=>String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function missingPhoto(name,label="Photo unavailable"){
 const placeholder=document.createElement("span");
 placeholder.className="robot-photo-placeholder";
 placeholder.setAttribute("role","img");
 placeholder.setAttribute("aria-label","No photo available for "+name);
 placeholder.textContent=label;
 return placeholder;
}
function cover(r,name=r?.name,lazy=true){
 const fallback=coverPath(r?.review_image_path)||"";
 const source=image(r)||fallback;
 if(!source)return missingPhoto(name,"Photo pending").outerHTML;
 const framing=r?.cover_framing;
 const framingAttributes=framing&&(!Object.hasOwn(framing,"source")||framing.source===r.image_path)
  ? window.UCCRSitePhotoFrame?.attributes(framing)||"" : "";
 return '<img data-robot-cover src="'+escapeAttribute(source)+'" alt="'+escapeAttribute(name)+'"'+
  (fallback&&fallback!==source?' data-robot-cover-fallback="'+escapeAttribute(fallback)+'"':"")+
  framingAttributes+(lazy?' loading="lazy"':"")+'>';
}
document.addEventListener("error",event=>{
 const target=event.target;
 if(!target.matches?.("img[data-robot-cover]"))return;
 const fallback=target.dataset.robotCoverFallback;
 if(fallback){
  delete target.dataset.robotCoverFallback;
  target.src=fallback;
 }else target.replaceWith(missingPhoto(target.alt));
},true);
window.UCCRRobotRecords={norm,record,recordSpec,isRecordKey,image,cover,coverPath};
})();
