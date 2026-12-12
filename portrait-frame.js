/* Crop a portrait with a local preview before sending any image bytes. */
window.UCCRPortraitFrame = async function (file) {
  const image = await window.UCCREditorPhotos.bitmap(file);
  const dialog = document.createElement("dialog");
  dialog.className = "portrait-frame";
  dialog.setAttribute("aria-labelledby", "portrait-frame-title");
  dialog.innerHTML = `<form method="dialog">
    <h2 id="portrait-frame-title">Frame profile photo</h2>
    <canvas width="640" height="640" role="img" aria-label="Square profile photo preview"></canvas>
    <label>Zoom <input aria-label="Zoom" type="range" min="1" max="4" step=".02" value="1" autofocus></label>
    <label>Horizontal position <input aria-label="Horizontal position" type="range" min="0" max="100" value="50"></label>
    <label>Vertical position <input aria-label="Vertical position" type="range" min="0" max="100" value="50"></label>
    <div class="portrait-actions">
      <button type="button" class="btn btn--ghost" value="cancel">Cancel</button>
      <button type="button" class="btn btn--primary" value="use">Use this framing</button>
    </div>
  </form>`;
  const canvas=dialog.querySelector("canvas");
  const [zoom,x,y]=dialog.querySelectorAll("input");
  const context=canvas.getContext("2d");
  function draw() {
    const size=Math.min(image.width,image.height)/Number(zoom.value);
    const left=(image.width-size)*Number(x.value)/100;
    const top=(image.height-size)*Number(y.value)/100;
    x.disabled=image.width<=size;
    y.disabled=image.height<=size;
    context.fillStyle="white";
    context.fillRect(0,0,canvas.width,canvas.height);
    context.drawImage(image,left,top,size,size,0,0,canvas.width,canvas.height);
  }
  try {
    dialog.addEventListener("input",draw);
    const choice=new Promise(resolve=>{
      for (const button of dialog.querySelectorAll("button")) {
        button.addEventListener("click",()=>resolve(button.value),{once:true});
      }
      dialog.addEventListener("cancel",event=>{
        event.preventDefault();
        resolve("cancel");
      },{once:true});
    });
    document.body.append(dialog);
    draw();
    dialog.showModal();
    const selected=await choice;
    dialog.close();
    if (selected!=="use") return null;
    const blob=await new Promise(resolve=>canvas.toBlob(resolve,"image/jpeg",.9));
    if (!blob) throw Error("Unable to prepare this photo.");
    return new File([blob],"profile-photo.jpg",{type:blob.type});
  } finally {
    image.close();
    dialog.remove();
  }
};
