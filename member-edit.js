/* Self-service content stays scoped to the member's verified account and builder links. */
(async () => {
  const status = document.querySelector("#member-edit-status");
  const content = document.querySelector("#member-edit-content");
  if (new URLSearchParams(location.search).has("manage")) {
    location.replace("admin.html?section=members");
    return;
  }
  const db = window.UCCR.client;
  if (!v2Ready || !db) {
    status.textContent = "The member editor is unavailable.";
    return;
  }
  let current;
  let user;
  let reviewPhotos={};
  let isOfficer=false;

  function add(parent, tag, text) {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    parent.append(node);
    return node;
  }

  async function rpc(name, params) {
    const {data,error} = await db.rpc(name,params);
    if (error) throw error;
    return data;
  }

  function submit(form, label, action) {
    const button = add(form,"button",label);
    button.className = "btn btn--primary";
    form.addEventListener("submit",async event => {
      event.preventDefault();
      if (button.disabled) return;
      button.disabled = true;
      status.textContent = "Saving…";
      try { await action(); }
      catch (error) { status.textContent = error.message || "Unable to save."; }
      finally { button.disabled = false; }
    });
  }

  async function upload(file,kind,target) {
    const photos=window.UCCREditorPhotos;
    const blob=kind==="bot"?await photos.robotJpeg(file):file;
    const folder=target.is_published?"member-edits":"member-drafts";
    const bucket=target.is_published?"member-profile-photos":photos.draftBucket;
    const path = `${folder}/${user.id}/${kind}/${target.id}/${crypto.randomUUID()}.jpg`;
    const {error} = await db.storage.from(bucket).upload(path,blob,{contentType:"image/jpeg",upsert:false});
    if (error) throw error;
    return path;
  }

  function robotFields(form,target) {
    const records=window.UCCRRobotRecords;
    const fields=new Map();
    function field(label,key,value,max){
      const input=add(add(form,"label",label),"input");
      input.value=value??"";
      input.maxLength=max;
      fields.set(key,[input,input.value]);
      return input;
    }
    field("Robot name","name",target.name,120).required=true;
    if(target.competition_class==="plants"){
      add(form,"small","Plant fight records update from reviewed tournament results.");
    }else{
      const record=field("Fight record (wins-losses)","record",records.record(target),20);
      record.placeholder="10-4";
    }
    field("Short label","tag",target.tag,120);
    field("Roster summary","summary",target.summary,400);

    const details=add(form,"details");
    add(details,"summary","Specifications");
    const specList=add(details,"div");
    const specRows=[];
    function addSpec(spec={}){
      const row=add(specList,"div");
      row.className="robot-spec-row";
      const name=add(add(row,"label","Specification"),"input");
      name.value=spec.key??"";
      name.maxLength=80;
      const value=add(add(row,"label","Value"),"input");
      value.value=spec.value??"";
      value.maxLength=300;
      const remove=add(row,"button","Remove");
      remove.type="button";
      remove.addEventListener("click",()=>row.remove());
      specRows.push({row,name,value});
    }
    for(const spec of target.specs??[])if(!records.isRecordKey(spec.key))addSpec(spec);
    const readSpecs=()=>specRows.filter(({row})=>row.isConnected)
      .map(({name,value})=>({key:name.value.trim(),value:value.value.trim()}))
      .filter(spec=>spec.key||spec.value);
    const originalSpecs=JSON.stringify(readSpecs());
    const addButton=add(details,"button","Add specification");
    addButton.type="button";
    addButton.addEventListener("click",()=>addSpec());
    return () => {
      const fieldsToSave={};
      for(const [key,[input,original]] of fields){
        if(input.value!==original)fieldsToSave[key]=input.value.trim();
      }
      const specs=readSpecs();
      if(JSON.stringify(specs)!==originalSpecs){
        if(specs.some(spec=>!spec.key||!spec.value||records.isRecordKey(spec.key))) {
          throw Error("Give each specification a name and value. Enter fight results in the Fight record field.");
        }
        fieldsToSave.specs=specs;
      }
      if(fieldsToSave.record && !/^\d{1,5}[-–]\d{1,5}([-–]\d{1,5})?$/.test(fieldsToSave.record)){
        throw Error("Enter the fight record as wins-losses, for example 10-4.");
      }
      return fieldsToSave;
    };
  }

  function editor(parent,target,kind) {
    const section = add(parent,"section");
    add(section,"h2",target.name);
    const coverPath=window.UCCRRobotRecords.coverPath;
    const fallback=coverPath(reviewPhotos[kind==="member"?"members":"bots"]?.get(target.slug));
    if (target.image_path||fallback) {
      const image = add(section,"img");
      image.className=kind==="member"?"editable-photo editable-photo--portrait":"editable-photo";
      image.alt=target.name;
      function useFallback() {
        if (fallback && image.getAttribute("src")!==fallback) image.src=fallback;
        else image.remove();
      }
      image.addEventListener("error",useFallback);
      if (window.UCCREditorPhotos.isPrivate(target.image_path)) {
        window.UCCREditorPhotos.privateUrl(db,target.image_path).then(url=>{image.src=url},useFallback);
      } else image.src=window.UCCR.mediaUrl(coverPath(target.image_path))||fallback;
    }
    const form=add(section,"form");
    const readRobot=kind==="bot"?robotFields(form,target):null;
    const bio=add(add(form,"label",kind==="member"?"Bio":"Robot description"),"textarea");
    const originalText=(kind==="member"?target.bio:target.description)??"";
    bio.value=originalText;
    bio.maxLength=2000;
    bio.rows=5;
    const photo=add(add(form,"label",kind==="member"?"Upload profile photo":"Upload robot photo"),"input");
    photo.type="file";
    photo.accept="image/*,.heic,.heif";
    add(form,"small",target.is_published?"Choose a photo you have permission to share publicly.":"Your photo stays private until an officer publishes this profile.");
    submit(form,kind==="member"?"Save profile":"Save robot",async () => {
      let selected=photo?.files[0];
      const changedText=bio.value!==originalText ? bio.value : null;
      const fields=readRobot?readRobot():{};
      if (!selected&&changedText===null&&!Object.keys(fields).length) {
        status.textContent="No changes to save.";
        return;
      }
      if (selected&&kind==="member") {
        selected=await window.UCCRPortraitFrame(selected);
        if (!selected) {
          status.textContent="Photo framing canceled.";
          return;
        }
      }
      const path=selected ? await upload(selected,kind,target) : null;
      const revision={p_target:target.id,p_expected_updated_at:target.updated_at,p_image_path:path};
      if (readRobot) {
        if(changedText!==null)fields.description=changedText;
        current=await rpc("uccr_save_linked_robot",{...revision,p_fields:fields});
      } else current=await rpc("uccr_save_member_content",{...revision,p_kind:kind,p_bio:changedText});
      render();
      status.textContent=kind==="member"?"Profile saved.":"Robot saved.";
    });
    if(kind==="bot"&&target.slug){
      const link=add(section,"a","Add shared photos in Galleries");
      link.href="gallery.html?submit="+encodeURIComponent(target.slug);
    }
  }

  function render() {
    content.replaceChildren();
    if (!current) {
      add(content,"p","An officer can link your sign-in to your member profile.");
      return;
    }
    editor(content,current,"member");
    if(current.slug){
      add(content,"a","Preview your saved profile").href="members.html?member="+encodeURIComponent(current.slug)+"&preview=draft";
      if(isOfficer&&!current.is_published){
        const actions=add(content,"p");
        add(actions,"a","Open publishing controls").href="admin.html?section=members&edit="+encodeURIComponent(current.slug);
      }
    }
    if (current.bots.length) add(content,"h2","Your robots");
    for (const robot of current.bots) editor(content,robot,"bot");
  }

  try {
    const {data,error}=await db.auth.getUser();
    user=data?.user;
    if (error || !user || !user.email_confirmed_at) {
      status.textContent="Sign in to edit your profile.";
      add(content,"a","Member sign-in").href="resources-login.html";
      return;
    }
    const [profile,officer,photos]=await Promise.all([
      rpc("uccr_member_edit_state"),rpc("is_site_admin"),window.UCCREditorPhotos.review()
    ]);
    current=profile;
    reviewPhotos=photos;
    isOfficer=officer===true;
    if(isOfficer)window.UCCRAdminNavigation?.setSession?.(db,user);
    document.querySelector("#member-return-to-admin").hidden=officer!==true;
    render();
    status.textContent="";
  } catch (error) {
    status.textContent=error.message || "The member editor is unavailable.";
  }
})();
