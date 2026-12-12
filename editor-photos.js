/* Photo loading shared by the site editor and member self-service. */
window.UCCREditorPhotos=(()=>{
  const draftBucket="member-draft-photos";
  const isPrivate=path=>path?.startsWith("member-drafts/");
  let reviewPhotos;
  async function review() {
    if(typeof stageOK==="undefined"||!stageOK||window.UCCR_RELEASE?.reviewHistory!==true)return {};
    if (!reviewPhotos) reviewPhotos=fetch("review-history.json").then(response=>{
      if (!response.ok) throw Error("Review photos unavailable");
      return response.json();
    }).then(history=>{
      const rows={bots:[...history.bots,...(history.legacy_bots??[])],members:history.review_members??[]};
      return Object.fromEntries(Object.entries(rows).map(([key,records])=>[key,new Map(records
        .filter(record=>/^images\/(plants|review-robots)\/[\w.-]+$/.test(record.image_path))
        .map(record=>[record.slug,record.image_path]))]));
    }).catch(()=>({}));
    return reviewPhotos;
  }
  async function privateUrl(db,path) {
    const result=await db.storage.from(draftBucket).createSignedUrl(path,300);
    if (result.error) throw result.error;
    return result.data.signedUrl;
  }
  async function bitmap(file) {
    if (file.size>20*1024*1024) throw Error("This photo exceeds 20 MB.");
    if (!file.size) throw Error("This file is empty.");
    try { return await createImageBitmap(file); }
    catch {
      if (!/\.hei[cf]$/i.test(file.name)&&!/^image\/hei[cf]/i.test(file.type)) {
        throw Error("This file could not be opened as a photo. Try a JPEG, PNG, or WebP.");
      }
    }
    const bytes=await file.arrayBuffer();
    const worker=new Worker("photo-heif-worker.js");
    try {
      const {pixels,width,height}=await new Promise((resolve,reject)=>{
        worker.onmessage=event=>event.data.error?reject(Error(event.data.error)):resolve(event.data);
        worker.onerror=()=>reject(Error("Photo decoder could not start"));
        worker.postMessage(bytes,[bytes]);
      });
      return await createImageBitmap(new ImageData(pixels,width,height));
    } catch {
      throw Error("This HEIC photo could not be opened. Try saving it as JPEG and uploading it again.");
    } finally { worker.terminate(); }
  }
  async function robotJpeg(file) {
    const image=await bitmap(file);
    try {
      const scale=Math.min(1,1600/Math.max(image.width,image.height));
      const canvas=document.createElement("canvas");
      canvas.width=Math.max(1,Math.round(image.width*scale));
      canvas.height=Math.max(1,Math.round(image.height*scale));
      const context=canvas.getContext("2d");
      context.fillStyle="white";
      context.fillRect(0,0,canvas.width,canvas.height);
      context.drawImage(image,0,0,canvas.width,canvas.height);
      const jpeg=await new Promise(resolve=>canvas.toBlob(resolve,"image/jpeg",.87));
      if(!jpeg)throw Error("Unable to prepare this photo.");
      return jpeg;
    } finally {image.close();}
  }
  return {bitmap,robotJpeg,draftBucket,isPrivate,privateUrl,review};
})();
