/* Staging-only tournament editor, mounted inside the existing authenticated admin shell. */
window.UCCRCompetitionUI=(()=>{
 const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const opts=(values,selected)=>values.map(([v,l])=>'<option value="'+esc(v)+'"'+(v===selected?' selected':'')+'>'+esc(l)+'</option>').join("");
 async function all(db,table,order,eq){
  const data=[];for(let offset=0;;offset+=500){
   let q=db.from(table).select("*").order(order,{ascending:true}).order("id",{ascending:true}).range(offset,offset+499);
   if(eq)q=q.eq(eq[0],eq[1]);
   const r=await q;if(r.error)throw Error(r.error.message);if(!Array.isArray(r.data))throw Error("Missing "+table+" rows");
   data.push(...r.data);if(r.data.length<500)return data;if(data.length>=10000)throw Error("Too many rows; use a smaller query");
  }
 }
 async function mount(host,db){
  host.innerHTML='<div class="empty">Loading tournament editor…</div>';
  const root=document.createElement("div");root.className="competition-admin";
  host.replaceChildren(root);
  const active=()=>root.isConnected;
  try{
   const [allEvents,allBots,aliases]=await Promise.all([all(db,"uccr_plant_events","rating_order"),all(db,"bots","name",["competition_class","plants"]),all(db,"uccr_bot_aliases","id")]);
   if(!active())return;
   const fixtureEvents=new Set(["qa-fixture-event","tournament-60cd2e38-579d-4ffe-8685-1d7f5fea42d6"]);
   const events=allEvents.filter(event=>!fixtureEvents.has(event.slug)).reverse();
   const bots=allBots.filter(bot=>!bot.merged_into_bot_id&&!/^(qa-fixture-|rehearsal-review-)/.test(bot.slug));
   const optionList=selected=>opts([["","New historical event"],...events.map(event=>[
    event.id,event.name+(event.is_published?" · Published":" · Draft")
   ])],selected);
   const eventSelect='<label class="f">Past events<select class="input" data-event>'+optionList(events[0]?.id??"")+'</select></label>';
   root.innerHTML=eventSelect+'<p data-match-count role="status"></p><div data-form></div><p class="auth-message" data-message role="status"></p>';
   const form=root.querySelector("[data-form]"),msg=root.querySelector("[data-message]"),select=root.querySelector("[data-event]");
   const matchCount=root.querySelector("[data-match-count]");
   let original=null, serial=0,busy=false;
   const field=(label,k,v,type="text")=>'<label class="f"><span class="f-label">'+esc(label)+'</span><input class="input" data-ev="'+k+'" type="'+type+'" value="'+esc(v)+'"'+(k==="slug"&&original?' readonly':'')+'></label>';
   const botOptions=v=>opts([["","Select robot"],...bots.map(b=>[b.id,b.name+" · "+b.slug])],v);
   const statusOpts=v=>opts([["unreviewed","Unreviewed"],["rated","Rated fight"],["forfeit","Forfeit (excluded)"],["void","Void (excluded)"]],v);
   const matchRows=()=>[...form.querySelectorAll("[data-match]")];
   const readMatch=tr=>({...tr.dataset.id&&{id:tr.dataset.id},
    ...Object.fromEntries([...tr.querySelectorAll("[data-k]")].map(input=>[input.dataset.k,input.value]))});
   function updateCount(){
    const rows=matchRows();
    const unreviewed=rows.filter(row=>row.querySelector('[data-k="result_status"]').value==="unreviewed").length;
    matchCount.textContent=rows.length||original ? `${rows.length} recorded matches · ${unreviewed} unreviewed` : "";
    const button=form.querySelector("[data-rate-resolved]");
    if(button)button.disabled=!unreviewed;
   }
   function row(m){
    const importHint=(side)=>m[side+"_label"]?'<small class="f-hint">CSV: '+esc(m[side+"_label"])+'</small>':"";
    return '<tr data-match data-id="'+esc(m.id||"")+'"><td><input class="input" aria-label="Stage" data-k="stage" value="'+esc(m.stage||"")+'"></td><td><input class="input" aria-label="Match number" data-k="stage_match_number" value="'+esc(m.stage_match_number||"")+'"></td><td><input type="number" min="1" class="input" aria-label="Display order" data-k="display_order" value="'+esc(m.display_order||"")+'"></td><td><select class="input" aria-label="Winner" data-k="winner_bot_id">'+botOptions(m.winner_bot_id)+'</select>'+importHint("winner")+'</td><td><select class="input" aria-label="Loser" data-k="loser_bot_id">'+botOptions(m.loser_bot_id)+'</select>'+importHint("loser")+'</td><td><select class="input" aria-label="Review status" data-k="result_status">'+statusOpts(m.result_status||"unreviewed")+'</select></td><td><input class="input" aria-label="External match ID" data-k="external_match_id" value="'+esc(m.external_match_id||"")+'"></td><td>'+(m.id?'Retain ID':'<button type="button" class="btn btn--ghost btn--sm" data-remove>Remove</button>')+'</td></tr>';
   }
   function draw(e,rows){
    form.innerHTML='<div class="competition-fields">'+field("Tournament name","name",e.name)+field("URL slug","slug",e.slug)+field("Rating period order","rating_order",e.rating_order,"number")+field("Date (first day for month-only)","event_date",e.event_date,"date")+'<label class="f">Date precision<select class="input" data-ev="date_precision">'+opts([["unknown","Unknown"],["month","Month only"],["day","Exact day"]],e.date_precision)+'</select></label>'+field("Source (optional)","source",e.source)+field("External tournament ID (optional)","external_event_id",e.external_event_id)+'</div><p class="f-hint">Retain saved match IDs. Mark invalid or obsolete matches void. Published history may only be corrected explicitly.</p><div class="competition-scroll"><table><thead><tr>'+["Stage","Match #","Order","Winner","Loser","Review","External ID",""].map(x=>'<th>'+esc(x)+'</th>').join("")+'</tr></thead><tbody data-rows>'+rows.map(row).join("")+'</tbody></table></div><button type="button" class="btn btn--ghost" data-add>Add match</button><details class="csv-import"><summary>Import normalized match CSV</summary><p class="f-hint">One tournament only. Headers: stage, stage_match_number, winner, loser. Optional: event, external_match_id. Preview adds unreviewed rows only; choose UUIDs manually for unresolved names.</p><label class="f">Paste CSV<textarea class="input" data-csv rows="5"></textarea></label><button type="button" class="btn btn--ghost" data-preview-csv>Preview and append rows</button></details><label class="f">Publication / correction reason<textarea class="input" data-reason></textarea></label><div class="competition-actions">'+(original?.is_published?'<button type="button" class="btn btn--primary" data-save="correct">Correct published event</button>':'<button type="button" class="btn btn--ghost" data-save="save_draft">Save draft</button><button type="button" class="btn btn--primary" data-save="publish">Publish reviewed event</button>')+'</div>';
   }
   function bulkControls(){
    form.querySelector(".competition-scroll").insertAdjacentHTML("beforebegin",
     '<div class="competition-actions"><button type="button" class="btn btn--ghost" data-rate-resolved>Mark resolved fights as rated</button></div><p class="f-hint">Imported fights start unreviewed. Mark ordinary fights in bulk and use the row controls for forfeits and voids.</p>');
    updateCount();
   }
   async function load(){
    const run=++serial;form.innerHTML='<div class="empty">Loading…</div>';msg.textContent="";matchCount.textContent="";
    try{
     const e=events.find(e=>e.id===select.value);
     const rows=e?await all(db,"uccr_plant_matches","display_order",["event_id",e.id]):[];
     if(run!==serial||!active())return;
     original=e?{...e,matches:rows}:null;
     draw(e||{name:"",slug:"",rating_order:Math.max(0,...allEvents.map(e=>e.rating_order),...events.map(e=>e.rating_order))+1,date_precision:"unknown"},rows);
     bulkControls();
    }catch(err){if(run===serial&&active()){form.textContent="Unable to load event.";msg.textContent=err.message}}
   }
   select.addEventListener("change",load);
   form.addEventListener("change",event=>{if(event.target.matches('[data-k="result_status"]'))updateCount()});
   form.addEventListener("click",async ev=>{
    const t=ev.target.closest("button");if(!t||busy)return;
    if(t.hasAttribute("data-remove")){t.closest("tr").remove();updateCount();return}
    if(t.hasAttribute("data-add")){const n=Math.max(0,...Array.from(form.querySelectorAll('[data-k="display_order"]'),x=>Number(x.value)||0))+1;form.querySelector("[data-rows]").insertAdjacentHTML("beforeend",row({display_order:n,stage_match_number:String(n)}));updateCount();return}
    if(t.hasAttribute("data-rate-resolved")){
     const elements=matchRows(), rows=elements.map(readMatch), rated=UCCRCompetitionAdmin.rateResolved(rows,bots);
     let changed=0;
     rated.forEach((match,index)=>{
      if(match===rows[index])return;
      elements[index].querySelector('[data-k="result_status"]').value=match.result_status;
      changed++;
     });
     updateCount();
     msg.textContent=changed?`${changed} matches marked rated. Save the draft to keep these changes.`:"Choose a winner and loser for the remaining fights.";
     return;
    }
    if(t.hasAttribute("data-preview-csv")){
     try{
      const existing=Array.from(form.querySelectorAll("[data-match]"),tr=>Object.fromEntries(Array.from(tr.querySelectorAll("[data-k]"),x=>[x.dataset.k,x.value])));
      const parsed=UCCRMatchCSV.preview(form.querySelector("[data-csv]").value,bots,existing,form.querySelector('[data-ev="name"]').value,aliases);
      form.querySelector("[data-rows]").insertAdjacentHTML("beforeend",parsed.rows.map(row).join(""));
      updateCount();
      form.querySelector("[data-csv]").value="";
      msg.textContent=parsed.rows.length+" unreviewed matches added to editor only. "+parsed.issues.length+" unresolved participant names require manual selection.";
     }catch(err){msg.textContent=err.message}
     return;
    }
    const action=t.dataset.save;if(!action)return;
    try{
     const e=Object.fromEntries(Array.from(form.querySelectorAll("[data-ev]"),x=>[x.dataset.ev,x.value]));
     const rows=matchRows().map(readMatch);
     const payload=UCCRCompetitionAdmin.build(e,rows,original,action,form.querySelector("[data-reason]").value,bots);
     if(action!=="save_draft"&&!window.confirm("This will update public ranking history. Continue?"))return;
     busy=true;select.disabled=true;form.querySelectorAll("input,select,textarea,button").forEach(x=>x.disabled=true);msg.textContent="Saving…";
     const saved=await UCCRCompetitionAdmin.save(db,payload);
     if(!active())return;
     const idx=events.findIndex(x=>x.id===saved.event.id);if(idx<0)events.push(saved.event);else events[idx]=saved.event;
     select.innerHTML=optionList(saved.event.id);
     original={...saved.event,matches:saved.matches};draw(saved.event,saved.matches);bulkControls();msg.textContent="Saved revision "+saved.event.revision+".";
    }catch(err){msg.textContent=err.message}
    finally{busy=false;select.disabled=false;form.querySelectorAll("input,select,textarea,button").forEach(x=>x.disabled=false);updateCount()}
   });
   await load();
  }catch(err){if(active())root.textContent="Tournament editor unavailable: "+err.message}
 }
 return {mount};
})();
