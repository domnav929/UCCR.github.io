/* Linked builders submit extra robot photos to the shared Galleries queue. */
(async ()=>{
  const slug=new URLSearchParams(location.search).get("submit");
  if(typeof v2Ready==="undefined"||!v2Ready)return;
  const db=window.UCCR.client;
  const photos=window.UCCREditorPhotos;
  const panel=document.getElementById("gallery-submissions");
  function add(host,tag,text){
    const node=document.createElement(tag);
    if(text)node.textContent=text;
    host.append(node);
    return node;
  }
  if(!slug){
    const submitLink=add(panel,"a","Submit robot photos");
    submitLink.href="gallery.html?submit=1";
    panel.hidden=false;
    return;
  }
  panel.hidden=false;
  const back=add(panel,"a","Back to your profile");
  back.href="member-edit.html";
  const status=add(panel,"p","Checking your linked robot…");
  status.setAttribute("role","status");
  try{
    const {data:auth}=await db.auth.getUser();
    if(!auth?.user?.email_confirmed_at){
      status.textContent="Sign in to submit photos for a robot linked to your account.";
      add(panel,"a","Member sign-in").href="resources-login.html";
      return;
    }
    const {data:member,error}=await db.rpc("uccr_member_edit_state");
    if(error)throw error;
    if(slug==="1"){
      status.textContent=member?.bots.length?"Choose the robot pictured.":"An officer can link your robots to your member profile.";
      for(const robot of member?.bots??[]){
        const row=add(panel,"p");
        add(row,"a",robot.name).href="gallery.html?submit="+encodeURIComponent(robot.slug);
      }
      return;
    }
    const robot=member?.bots.find(bot=>bot.slug===slug);
    if(!robot){status.textContent="That robot is not linked to your profile.";return;}
    add(panel,"h2","Add photos for "+robot.name);
    const form=add(panel,"form");
    const input=add(add(form,"label","Choose gallery photos"),"input");
    input.type="file";
    input.accept="image/*,.heic,.heif";
    input.multiple=true;
    input.required=true;
    const button=add(form,"button","Submit for review");
    button.className="btn btn--primary";
    status.textContent="An officer can publish these photos from Galleries.";
    panel.append(status);
    const uploaded=new Map();
    input.addEventListener("change",()=>uploaded.clear());
    form.addEventListener("submit",async event=>{
      event.preventDefault();
      if(button.disabled)return;
      const files=[...input.files];
      if(files.length>40){status.textContent="Choose up to 40 photos.";return;}
      input.disabled=button.disabled=true;
      try {
        for(const [index,file] of files.entries()){
          if(uploaded.has(index))continue;
          status.textContent=`Preparing photo ${index+1} of ${files.length}…`;
          const jpeg=await photos.robotJpeg(file);
          const path=`member-drafts/${auth.user.id}/bot/${robot.id}/${crypto.randomUUID()}.jpg`;
          const {error:uploadError}=await db.storage.from(photos.draftBucket).upload(path,jpeg,{contentType:"image/jpeg",upsert:false});
          if(uploadError)throw uploadError;
          uploaded.set(index,path);
        }
        const {data,error:saveError}=await db.rpc("uccr_submit_robot_album_photos",{
          p_bot_id:robot.id,p_paths:[...uploaded.values()]
        });
        if(saveError||data?.length!==files.length)throw saveError||Error("Photo submissions could not be confirmed.");
        form.reset();
        uploaded.clear();
        status.textContent=files.length===1?"Photo sent to Galleries for review.":`${files.length} photos sent to Galleries for review.`;
      }catch(error){status.textContent=error.message||"Unable to submit photos.";}
      finally{input.disabled=button.disabled=false;}
    });
  }catch(error){status.textContent=error.message||"Photo submission is unavailable.";}
})();
