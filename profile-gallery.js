/* Published album photos shared across profile pages. */
window.UCCRProfileGallery=(()=>{
  const photoLink=id=>"gallery.html?photo="+encodeURIComponent(id);
  async function load(kind,slug) {
    if(typeof v2Ready==="undefined"||!v2Ready||!window.UCCR?.client||!slug)return [];
    const {data,error}=await window.UCCR.client.rpc("uccr_profile_gallery",{
      p_kind:kind,p_profile_slug:slug,p_include_draft:stageOK&&window.UCCR_RELEASE?.reviewHistory===true
    });
    return error||!Array.isArray(data)?[]:data;
  }
  async function mount(host,kind,slug) {
    const anchor=document.createComment("Tagged profile photos");
    host.append(anchor);
    let photos;
    try { photos=await load(kind,slug); }catch {photos=[];}
    if(!anchor.isConnected)return;
    if(!photos.length){anchor.remove();return;}
    const section=document.createElement("section");
    section.className="member-group profile-photo-gallery";
    const title=document.createElement("h2");
    title.className="section-title";
    title.textContent="Photo gallery";
    const grid=document.createElement("div");
    grid.className="profile-photo-grid";
    for(const photo of photos){
      const link=document.createElement("a");
      link.href=photoLink(photo.id);
      const image=document.createElement("img");
      image.loading="lazy";
      image.src=window.UCCR.mediaUrl(photo.image_path);
      image.alt=photo.alt||photo.caption||"View photo in the gallery";
      link.append(image);
      grid.append(link);
    }
    section.append(title,grid);
    anchor.replaceWith(section);
  }
  return {load,mount,photoLink};
})();
