/* Decode locally on demand, outside the editor's browser context. */
self.onmessage=async ({data})=>{
  try {
    importScripts("https://cdn.jsdelivr.net/npm/libheif-js@1.23.7/libheif-wasm/libheif-bundle.js");
    const libheif=await self.libheif();
    const images=new libheif.HeifDecoder().decode(new Uint8Array(data));
    if (!images.length) throw Error("No image found");
    const image=images[0];
    const width=image.get_width(),height=image.get_height();
    if (!(width>0&&height>0)||width*height>40000000) throw Error("This photo exceeds 40 megapixels.");
    const pixels=new Uint8ClampedArray(width*height*4);
    const result=await new Promise(resolve=>image.display({data:pixels,width,height},resolve));
    if (!result) throw Error("Photo decoding failed");
    self.postMessage({pixels:result.data,width,height},[result.data.buffer]);
  } catch (error) {
    self.postMessage({error:error.message});
  }
};
