// Original synthetic fixtures, no customer artwork or upstream sample images.
export const TRACE_SIZE=96;
export function traceFixtures(){
 const w=TRACE_SIZE,h=w,make=(name,pixel)=>{const rgba=new Uint8Array(w*h*4);for(let y=0;y<h;y++)for(let x=0;x<w;x++)rgba.set(pixel(x+.5,y+.5),4*(y*w+x));return {name,w,h,rgba};};
 const empty=[0,0,0,0],ink=[24,20,38,255],violet=[116,73,190,255],cyan=[40,190,190,255],ivory=[240,225,195,255];
 return [
 make("flat shapes",(x,y)=>x>=8&&x<44&&y>=8&&y<50?violet:x>=44&&x<88&&y>=8&&y<50?cyan:x>=18&&x<78&&y>=56&&y<88?ink:empty),
 make("ring and interior hole",(x,y)=>{const r=Math.hypot(x-48,y-48);return r<36&&r>=16?violet:empty;}),
 make("thin contour",(x,y)=>{const r=Math.hypot(x-48,y-48);return r>=31&&r<33?ink:x>=46&&x<49&&y>=18&&y<78?cyan:empty;}),
 make("adjacent curved regions",(x,y)=>{const r=Math.hypot(x-48,y-48);return r>39?empty:x<48+12*Math.sin(y/13)?violet:cyan;}),
 make("layered tattoo motif",(x,y)=>{const r=Math.hypot(x-48,y-45);if(r>38)return empty;if(r>34)return ink;if(Math.hypot(x-34,y-41)<9||Math.hypot(x-62,y-41)<9)return ink;if(y>61&&x>31&&x<65)return ink;if(y<30&&x<43)return ivory;return violet;}),
 make("alpha ramp",(x,y)=>x>=8&&x<88&&y>=12&&y<84?[40,100,230,Math.round((x-8)/80*255)]:empty),
 make("small transparent hole",(x,y)=>Math.hypot(x-48,y-48)<3?empty:violet),
 make("color ramp",(x,y)=>x>=8&&x<88&&y>=12&&y<84?[Math.round(40+2*x),80,Math.round(230-1.6*x),255]:empty)
 ];
}
export function pixelMetrics(reference,actual){
 if(reference.length!==actual.length||reference.length%4)throw Error("Raster size differs.");
 let total=0,intersection=0,union=0,empty=0,falseOpaque=0,alphaSum=0;
 for(let i=0;i<reference.length;i+=4){const a=reference[i+3],b=actual[i+3];const av=a>=128,bv=b>=128;if(av||bv)union++;if(av&&bv)intersection++;if(a===0){empty++;if(b>=128)falseOpaque++;}alphaSum+=Math.abs(a-b);total+=Math.max(Math.abs(a-b),...[0,1,2].map(c=>Math.abs(reference[i+c]*a/255-actual[i+c]*b/255)));}
 const n=reference.length/4;return {meanPremultipliedMaxError:total/n,meanAlphaError:alphaSum/n,alphaIoU:union?intersection/union:1,transparentPixels:empty,falseOpaquePixels:falseOpaque};
}
