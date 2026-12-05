/* UCCR prediction research v1. Independent of official ranking and public matchup logic.
   All predictions are made before an entire event; outcomes are applied only afterward.
   The candidate family was selected after exploring historical results: historical replay
   is exploratory, even for the rolling selection model. */
const UCCRRatingLab=(()=>{
 const VERSION="research-v1";
 const sigmoid=x=>1/(1+Math.exp(-x));
 const logit=p=>Math.log(Math.max(1e-12,p)/Math.max(1e-12,1-p));
 const models=[
  {id:"coin",label:"50/50 baseline"},
  {id:"glicko",label:"Official Glicko-2"},
  {id:"glicko-half",label:"Glicko-2 · 0.5× log odds"},
  {id:"glicko-quarter",label:"Glicko-2 · 0.25× log odds"},
  {id:"glicko-rd100",label:"Glicko-2 · initial RD 100"},
  {id:"elo32",label:"Elo · K=32"},
  {id:"elo48",label:"Elo · K=48"},
  {id:"win-rate",label:"Smoothed career win rate"},
  {id:"recent-form",label:"Smoothed recent form"},
  {id:"ensemble",label:"Equal-weight conservative ensemble"}
 ];
 const candidates=models.filter(m=>m.id!=="coin").map(m=>m.id);
 const ids=[...models.map(m=>m.id),"rolling"];
 const modelLabel=id=>id==="rolling"?"Rolling model selection":models.find(m=>m.id===id)?.label||id;
 const logOdds=(w,l)=>Math.log((w+4)/(l+4));
 function metrics(rows,id){
  const n=rows.length;
  if(!n)return {n:0,brier:null,logloss:null,correct:0,wrong:0,ties:0,accuracy:null,coverage:null,allFightAccuracy:null};
  let brier=0,loss=0,correct=0,wrong=0,ties=0;
  for(const row of rows){
   const p=row.prob[id];
   if(!Number.isFinite(p)||p<0||p>1)throw Error("Invalid probability: "+id);
   brier+=(1-p)**2;loss-=Math.log(Math.max(p,1e-12));
   if(Math.abs(p-.5)<=1e-10)ties++;else if(p>.5)correct++;else wrong++;
  }
  return {n,brier:brier/n,logloss:loss/n,correct,wrong,ties,accuracy:correct+wrong?correct/(correct+wrong):null,coverage:(correct+wrong)/n,allFightAccuracy:(correct+.5*ties)/n};
 }
 function evaluate(raw,engine){
  const E=engine||Plants;
  const standard=E.run(raw),rd100=E.run(raw,{initialRD:100}),elo48=E.run(raw,{eloK:48});
  const key=p=>JSON.stringify([p.event,p.stage,p.stage_match_number,p.winner,p.loser]);
  const low=new Map(rd100.predictions.map(p=>[key(p),p.p])),elo=new Map(elo48.predictions.map(p=>[key(p),p.ep]));
  const prior=new Map(),rows=[],eventSummaries=[];
  const get=name=>prior.get(name)||{w:0,l:0,rw:0,rl:0};
  const sums=Object.fromEntries(candidates.map(id=>[id,0]));
  let priorN=0;
  const eventPredictions=new Map();
  for(const p of standard.predictions){if(!eventPredictions.has(p.event))eventPredictions.set(p.event,[]);eventPredictions.get(p.event).push(p)}
  for(const e of standard.events){
   // Select by earlier log loss only, after a minimum number of prior matches
   // and at least one non-tied baseline prediction. Stable tie-break by id order.
   const chosen=priorN>=30&&rows.some(r=>Math.abs(r.prob.glicko-.5)>1e-10)?candidates.reduce((a,b)=>sums[b]<sums[a]-1e-10?b:a,candidates[0]):"coin";
   const block=[];
   for(const p of eventPredictions.get(e.event)||[]){
    const a=get(p.winner),b=get(p.loser),g=p.p,half=sigmoid(.5*logit(g)),quarter=sigmoid(.25*logit(g));
    const win=sigmoid(logOdds(a.w,a.l)-logOdds(b.w,b.l)),form=sigmoid(logOdds(a.rw,a.rl)-logOdds(b.rw,b.rl));
    const probs={coin:.5,glicko:g,"glicko-half":half,"glicko-quarter":quarter,"glicko-rd100":low.get(key(p)),elo32:p.ep,elo48:elo.get(key(p)),"win-rate":win,"recent-form":form,ensemble:(half+p.ep+form)/3};
    probs.rolling=probs[chosen];
    const experience=Number(a.w+a.l>0)+Number(b.w+b.l>0);
    block.push({event:e.event,winner:p.winner,loser:p.loser,stage:p.stage,stage_match_number:p.stage_match_number,experience,prob:probs});
   }
   // Nothing from this event may influence predictions in its own block.
   for(const r of block)for(const id of candidates)sums[id]-=Math.log(Math.max(r.prob[id],1e-12));
   for(const a of prior.values()){a.rw*=.5;a.rl*=.5}
   for(const f of e.fights){
    if(!prior.has(f.winner))prior.set(f.winner,{...get(f.winner)});
    if(!prior.has(f.loser))prior.set(f.loser,{...get(f.loser)});
    const a=prior.get(f.winner),b=prior.get(f.loser);a.w++;a.rw++;b.l++;b.rl++;
   }
   eventSummaries.push({event:e.event,n:block.length,chosen,metrics:Object.fromEntries(ids.map(id=>[id,metrics(block,id)]))});
   priorN+=block.length;rows.push(...block);
  }
  return {version:VERSION,rows,events:eventSummaries,models:ids.map(id=>({id,label:modelLabel(id),...metrics(rows,id)})),
   coverage:[0,1,2].map(experience=>({experience,n:rows.filter(r=>r.experience===experience).length})),
   last:eventSummaries.at(-1)||null};
 }
 return {VERSION,models,modelLabel,metrics,evaluate};
})();
if(typeof module!=="undefined")module.exports=UCCRRatingLab;
