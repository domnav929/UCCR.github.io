/* Authenticated resource library. Verify session before reading resources. */
const UCCRResources=(()=>{
 const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 function safeUrl(value){try{const u=new URL(value);return ["https:","http:"].includes(u.protocol)?u.href:null}catch{return null}}
 function card(r){
  const url=safeUrl(r.url),file=typeof r.file_path==="string"&&r.file_path.trim()?r.file_path:null;
  const inner='<div class="resource-icon"><i class="'+esc(r.icon||"fa-solid fa-file-lines")+'" aria-hidden="true"></i></div><h3>'+esc(r.title)+'</h3><p>'+esc(r.description)+'</p>';
  const actions=(url?'<a class="btn btn--ghost btn--sm" href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">Open resource</a>':'')+(file?'<button class="btn btn--ghost btn--sm" type="button" data-resource-file="'+esc(file)+'">Download file</button>':'');
  return '<article class="resource-card'+(actions?'':' resource-card--pending')+'">'+inner+(actions?'<div class="resource-actions">'+actions+'</div>':'<p class="resource-availability">No documents available yet</p>')+'</article>';
 }
 const placeholders=[
 {title:"Build guides",description:"CAD standards, assembly checklists, and design review templates.",icon:"fa-solid fa-screwdriver-wrench"},
 {title:"Competition prep",description:"Safety checklists, pit flow, and match readiness steps.",icon:"fa-solid fa-flag-checkered"},
 {title:"Training library",description:"Onboarding docs, skills training, and workshop resources.",icon:"fa-solid fa-graduation-cap"}
 ];
 async function start(doc,db,loc){
  const host=doc.getElementById("resource-list"),status=doc.getElementById("resource-status"),logout=doc.getElementById("logout-button"),admin=doc.getElementById("officer-dashboard");
  logout.addEventListener("click",async()=>{
   logout.disabled=true;status.textContent="Signing out…";
   try{if(db){const r=await db.auth.signOut();if(r.error)throw r.error}loc.href="resources-login.html"}
   catch(e){status.textContent="Sign-out failed. Please try again.";logout.disabled=false}
  });
  try{
   if(!db){loc.href="resources-login.html";return}
   const r=await db.auth.getUser();const user=r.data?.user;
   if(r.error||!user||!(user.email_confirmed_at||user.confirmed_at)){loc.href="resources-login.html";return}
   const editor=doc.getElementById("member-editor");
   if(editor&&typeof stageOK!=="undefined")editor.hidden=!stageOK;
   const officer=await db.rpc("is_site_admin");
   admin.hidden=!(officer.data===true&&!officer.error);
   const records=await db.from("resources").select("id,title,description,icon,url,file_path").eq("is_published",true).order("sort_order",{ascending:true});
   if(records.error||!Array.isArray(records.data))throw Error("Resources unavailable");
   host.innerHTML=(records.data.length?records.data:placeholders).map(card).join("");
   status.textContent=records.data.length?"":"No resources have been published yet. These are planned categories.";
  }catch(e){host.textContent="Unable to load resources. Refresh to try again.";status.textContent="Resource library unavailable."}
  host.addEventListener("click",async e=>{
   const button=e.target.closest("[data-resource-file]");if(!button||button.disabled)return;
   button.disabled=true;status.textContent="Preparing download…";
   try{
    const r=await db.storage.from("resource-files").createSignedUrl(button.dataset.resourceFile,60,{download:true});
    if(r.error||!safeUrl(r.data?.signedUrl))throw Error("Download unavailable");
    loc.href=r.data.signedUrl;status.textContent="Download requested.";
   }catch(e){status.textContent="Download unavailable. Ask an officer to verify the file."}
   finally{button.disabled=false}
  });
 }
 return {card,start};
})();
if(typeof document!=="undefined")UCCRResources.start(document,window.uccrSupabase,window.location);
