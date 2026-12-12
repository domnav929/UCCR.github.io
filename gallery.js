/* Public photo albums. Drafts are excluded explicitly and by RLS. */
const UCCRPhotoGallery=(()=>{
 function group(rows){
  const albums=new Map();
  for(const r of rows){if(!r.is_published||!String(r.slot).startsWith("album:")||!r.image_path)continue;const label=r.slot.slice(6);if(!albums.has(label))albums.set(label,[]);albums.get(label).push(r);}
  return [...albums].map(([label,photos])=>({label,photos:photos.sort((a,b)=>(a.sort_order||0)-(b.sort_order||0)||String(a.id).localeCompare(String(b.id)))}));
 }
 async function load(client){
  if(!client)throw Error("Gallery unavailable");
  const rows=[];const size=200;
  for(let offset=0;;offset+=size){
   const r=await client.from("gallery").select("id,slot,image_path,caption,alt,is_published,sort_order").eq("is_published",true).like("slot","album:%").order("slot").order("sort_order").order("id").range(offset,offset+size-1);
   if(r.error)throw Error(r.error.message);
   if(!Array.isArray(r.data))throw Error("Invalid gallery response");
   rows.push(...r.data);if(r.data.length<size)break;
  }
  return group(rows);
 }
 return {group,load};
})();
if(typeof module!=="undefined")module.exports=UCCRPhotoGallery;
if(typeof document!=="undefined")(async()=>{
 const host=document.getElementById("gallery-content"),dialog=document.getElementById("gallery-lightbox");
 if(!host||!dialog)return;
 const make=(tag,text,cls)=>{const el=document.createElement(tag);if(text)el.textContent=text;if(cls)el.className=cls;return el};
 let albums=[],current=null,position=0;
 const image=document.getElementById("lightbox-photo"),caption=document.getElementById("lightbox-caption"),count=document.getElementById("lightbox-count");
 function show(){if(!current)return;const p=current.photos[position];image.src=UCCR.mediaUrl(p.image_path);image.alt=p.alt||p.caption||"Photo from "+current.label;caption.textContent=p.caption||"";count.textContent=current.label+" · "+(position+1)+" / "+current.photos.length;dialog.querySelectorAll("[data-step]").forEach(x=>x.disabled=current.photos.length<2)}
 function step(delta){if(!current)return;position=(position+delta+current.photos.length)%current.photos.length;show()}
 dialog.querySelector(".lightbox-close").onclick=()=>dialog.close();
 dialog.querySelectorAll("[data-step]").forEach(b=>b.onclick=()=>step(Number(b.dataset.step)));
 dialog.addEventListener("keydown",e=>{if(e.key==="ArrowRight"){e.preventDefault();step(1)}else if(e.key==="ArrowLeft"){e.preventDefault();step(-1)}});
 dialog.addEventListener("close",()=>{image.removeAttribute("src");current=null});
 try{
  albums=await UCCRPhotoGallery.load(window.UCCR?.client);
  const wanted=new URLSearchParams(location.search).get("photo");
  host.replaceChildren();
  if(!albums.length){host.append(make("p","No photo albums have been published yet.","gallery-empty"));return;}
  for(const album of albums){
   const section=make("section",null,"public-album");section.append(make("h2",album.label),make("p",album.photos.length+" photos","gallery-count"));
   const grid=make("div",null,"public-photo-grid");
   let displayed=0;
   const more=make("button","Show more photos","btn btn--ghost");
   more.type="button";
   function appendPage(){
    const end=Math.min(displayed+48,album.photos.length);
    for(let i=displayed;i<end;i++){
     const photo=album.photos[i],button=make("button",null,"public-photo");
     button.type="button";button.dataset.photoId=photo.id;button.setAttribute("aria-label","View photo "+(i+1)+" of "+album.label);
     const img=make("img");img.loading="lazy";img.decoding="async";img.src=UCCR.mediaUrl(photo.image_path);img.alt=photo.alt||photo.caption||"Photo from "+album.label;button.append(img);
     button.onclick=()=>{current=album;position=i;show();dialog.showModal()};
     grid.append(button);
    }
    displayed=end;more.hidden=displayed>=album.photos.length;
   }
   more.onclick=appendPage;section.append(grid,more);appendPage();host.append(section);
  }
  for(const album of albums){
   const match=album.photos.findIndex(photo=>photo.id===wanted);
   if(match>=0){current=album;position=match;show();dialog.showModal();break;}
  }
 }catch(err){host.replaceChildren(make("p","Gallery unavailable. Please refresh to retry.","gallery-empty"));console.warn("[UCCR] gallery",err)}
})();
