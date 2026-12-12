/* Optional tags for an existing club album photo. Batch uploads need no tags. */
window.UCCRAdminGalleryTags=(()=>{
  function add(host,tag,text) {
    const node=document.createElement(tag);
    if(text)node.textContent=text;
    host.append(node);
    return node;
  }
  function mount(host,db,photo) {
    const panel=add(host,"details");
    panel.className="gallery-tag-editor";
    add(panel,"summary","Tag robots and builders");
    const status=add(panel,"p");
    status.setAttribute("role","status");
    let loaded=false,loading=false;
    panel.addEventListener("toggle",async ()=>{
      if(!panel.open||loaded||loading)return;
      loading=true;
      status.textContent="Loading profile tags…";
      try {
        const all=window.UCCRBuilderUI.all;
        const [robots,members,tags]=await Promise.all([
          all(db,"bots","id,name,slug,is_published","name"),
          all(db,"uccr_members","id,name,slug,is_published","name"),
          all(db,"gallery_profile_tags","id,bot_id,member_id","id",["gallery_id",photo.id])
        ]);
        if(!panel.isConnected)return;
        let expected=tags.map(tag=>tag.id).sort();
        const message=add(panel,"p","Tags appear on published profiles when the photo is published.");
        message.className="f-hint";
        const searchLabel=add(panel,"label","Filter robots and builders");
        const search=add(searchLabel,"input");
        search.type="search";
        search.className="input";
        const lists=add(panel,"div");
        lists.className="gallery-tag-lists";
        for(const [heading,items,key] of [["Robots",robots,"bot"],["Builders",members,"member"]]){
          const selected=new Set(tags.map(tag=>tag[key+"_id"]).filter(Boolean));
          const group=add(lists,"fieldset");
          add(group,"legend",heading);
          const options=add(group,"div");
          options.className="gallery-tag-options";
          for(const item of items){
            if(/^(qa-fixture-|rehearsal-review-)/.test(item.slug)&&!selected.has(item.id))continue;
            const label=add(options,"label");
            const checkbox=add(label,"input");
            checkbox.type="checkbox";
            checkbox.value=item.id;
            checkbox.dataset.kind=key;
            checkbox.checked=selected.has(item.id);
            add(label,"span",item.name+(item.is_published?"":" · Draft"));
            label.dataset.search=(item.name+" "+item.slug).toLowerCase();
          }
        }
        search.addEventListener("input",()=>{
          for(const label of lists.querySelectorAll("[data-search]")){
            label.hidden=!label.dataset.search.includes(search.value.trim().toLowerCase());
          }
        });
        const save=add(panel,"button","Save tags");
        save.type="button";
        save.className="btn btn--ghost";
        panel.append(status);
        save.addEventListener("click",async ()=>{
          save.disabled=true;
          status.textContent="Saving tags…";
          const chosen=kind=>[...lists.querySelectorAll(`[data-kind="${kind}"]:checked`)].map(input=>input.value);
          try {
            const {data,error}=await db.rpc("uccr_set_gallery_profile_tags",{
              p_gallery_id:photo.id,p_bot_ids:chosen("bot"),p_member_ids:chosen("member"),p_expected_ids:expected
            });
            if(error)throw error;
            expected=data;
            status.textContent="Photo tags saved.";
          } catch(error){status.textContent=error.message||"Unable to save tags.";}
          finally {save.disabled=false;}
        });
        status.textContent="";
        loaded=true;
      }catch(error){status.textContent=error.message||"Unable to load tags.";}
      finally{loading=false;}
    });
  }
  return {mount};
})();
