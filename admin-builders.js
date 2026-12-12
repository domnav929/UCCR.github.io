/* Existing admin shell: assign any number of robots to any member. */
window.UCCRBuilderUI=(()=>{
 const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 async function all(db,table,columns,order,filter){
  const rows=[];
  for(let n=0;n<20000;n+=200){
   let q=db.from(table).select(columns).order(order,{ascending:true}).range(n,n+199);
   if(filter)q=q.eq(...filter);
   const r=await q;if(r.error||!Array.isArray(r.data))throw Error(r.error?.message||"Incomplete data");
   rows.push(...r.data);if(r.data.length<200)return rows;
  }
  throw Error("Too many records; narrow query");
 }
 async function mount(host,db){
  const root=document.createElement("div");root.className="builder-admin";host.replaceChildren(root);root.textContent="Loading builder assignments…";
  try{
   const [allMembers,allBots]=await Promise.all([all(db,"uccr_members","id,name,slug,is_published","id"),all(db,"bots","id,name,slug,is_published,merged_into_bot_id","id")]);
   if(!root.isConnected)return;
   const members=allMembers.filter(member=>!member.slug.startsWith("qa-fixture-"));
   const bots=allBots.filter(bot=>!bot.merged_into_bot_id&&!/^(qa-fixture-|rehearsal-review-)/.test(bot.slug));
   const editableBotIds=new Set(bots.map(bot=>bot.id));
   const alpha=(a,b)=>a.name.localeCompare(b.name)||a.id.localeCompare(b.id);members.sort(alpha);bots.sort(alpha);
   if(!members.length){root.textContent="Create a member profile first.";return}
   root.innerHTML='<label class="f">Member<select class="input" data-member>'+members.map(m=>'<option value="'+esc(m.id)+'">'+esc(m.name+" · "+m.slug+(m.is_published?"":" (draft)"))+'</option>').join("")+'</select></label><p class="f-hint">A robot may have multiple builders. Unpublished profiles and assignments remain hidden from public pages.</p><label class="f">Filter robots<input class="input" data-filter type="search" placeholder="Search robots"></label><div data-list class="builder-list"></div><button class="btn btn--primary" data-save disabled type="button">Save builder assignments</button><p data-status role="status"></p>';
   const sel=root.querySelector("[data-member]"),list=root.querySelector("[data-list]"),filter=root.querySelector("[data-filter]"),btn=root.querySelector("[data-save]"),msg=root.querySelector("[data-status]");
   let expected=[],ready=false,serial=0;
   function showFilter(){const q=filter.value.toLowerCase().trim();for(const label of list.querySelectorAll("[data-label]"))label.hidden=!label.dataset.label.includes(q)}
   async function load(){
    const run=++serial;ready=false;btn.disabled=true;msg.textContent="Loading…";list.textContent="";
    try{
     const rows=await all(db,"uccr_member_bots","bot_id","bot_id",["member_id",sel.value]);
     if(run!==serial||!root.isConnected)return;
     expected=rows.map(r=>r.bot_id);const chosen=new Set(expected);
     list.innerHTML=bots.map(b=>'<label data-label="'+esc((b.name+" "+b.slug).toLowerCase())+'"><input type="checkbox" value="'+esc(b.id)+'"'+(chosen.has(b.id)?" checked":"")+'><span>'+esc(b.name)+' <small>'+esc(b.slug+(b.is_published?"":" · Draft"))+'</small></span></label>').join("");
     showFilter();ready=true;btn.disabled=false;msg.textContent=expected.length+" assigned robots.";
    }catch(e){if(run===serial)msg.textContent=e.message}
   }
   sel.addEventListener("change",load);filter.addEventListener("input",showFilter);
   btn.addEventListener("click",async()=>{
    if(!ready)return;const memberId=sel.value;
    const ids=[...expected.filter(id=>!editableBotIds.has(id)),...Array.from(list.querySelectorAll("input:checked"),x=>x.value)];
    btn.disabled=true;sel.disabled=true;list.querySelectorAll("input").forEach(x=>x.disabled=true);msg.textContent="Saving…";
    try{
     const r=await db.rpc("uccr_replace_member_bots",{p_member_id:memberId,p_expected:expected,p_bot_ids:ids});
     if(r.error||!Array.isArray(r.data))throw Error(r.error?.message||"No confirmed save response");
     expected=r.data;msg.textContent="Saved "+expected.length+" builder assignments.";
    }catch(e){msg.textContent=e.message}
    finally{sel.disabled=false;btn.disabled=false;list.querySelectorAll("input").forEach(x=>x.disabled=false)}
   });
   await load();
  }catch(e){if(root.isConnected)root.textContent="Builder editor unavailable: "+e.message}
 }
 return {mount,all};
})();
