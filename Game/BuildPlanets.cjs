const fs=require('fs'), z=require('zlib');
function decode(file){
 const b=fs.readFileSync(file), chunks=[],w=b.readUInt32BE(16),h=b.readUInt32BE(20),n=b[25]===6?4:3,stride=w*n+1;
 for(let i=8;i<b.length;i+=12+b.readUInt32BE(i))if(b.toString('ascii',i+4,i+8)=='IDAT')chunks.push(b.subarray(i+8,i+8+b.readUInt32BE(i)));
 const d=z.inflateSync(Buffer.concat(chunks));
 for(let y=0;y<h;y++){
 const i=y*stride,t=d[i];
 for(let x=1;x<stride;x++){
 const a=x>n?d[i+x-n]:0,u=y?d[i+x-stride]:0,c=y&&x>n?d[i+x-stride-n]:0,p=a+u-c,l=Math.abs(p-a),m=Math.abs(p-u),k=Math.abs(p-c);
 d[i+x]+=t===0?0:t===1?a:t===2?u:t===3?(a+u)>>1:l<=m&&l<=k?a:m<=k?u:c;
 }}
 return {w,h,pixel(x,y){const i=stride*Math.floor(y)+n*Math.floor(x)+1;return d.subarray(i,i+n)}}
}
function encode(file,w,h,d){
 const num=i=>{const b=Buffer.alloc(4);b.writeUInt32BE(i);return b};
 function chunk(name,data){const b=Buffer.concat([Buffer.from(name),data]);return Buffer.concat([num(data.length),b,num(z.crc32(b))])}
 fs.writeFileSync(file,Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',Buffer.concat([num(w),num(h),Buffer.from([8,6,0,0,0])])),chunk('IDAT',z.deflateSync(d)),chunk('IEND',Buffer.alloc(0))]))
}
const names=['Ember','Cinder','Verdant','Juno','Metropolis','Frost','Vast','Drift'];

const src=decode('Images/Planets/Planet_Surfaces.png');
const S=240,N=32,W=S*16,stride=W*4+1,atlas=Buffer.alloc(stride*W);
const {sin,cos,hypot,floor,max,min,PI,atan2,asin,sqrt}=Math,tau=2*PI;
const clamp=v=>max(0,min(1,v));
let seed=3894;
const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const grid=Float32Array.from({length:65536},rand);
function noise(u,v){
 const x=floor(u),y=floor(v),a=u-x,b=v-y,i=(x&255)+256*(y&255);
 return (grid[i]*(1-a)+grid[(i+1)&65535]*a)*(1-b)+(grid[(i+256)&65535]*(1-a)+grid[(i+257)&65535]*a)*b;
}
const meta={image:'Planets_Animated.png',cell:S,columns:16,frames:N,planets:{}};
const palette=[[255,68,4],[174,110,239],[83,212,255],[187,108,255],[50,157,255],[78,208,255],[201,52,255],[83,147,255]];
for(let id=0;id<8;id++){
 const name=names[id],R=id===3?83:111,baseX=[229,672,1115,1557][id%4],baseY=id<4?219:662;
 meta.planets[name]={row:id*2,radius:R,seconds:[4,6,8,6,5,6,5,6][id]};
 const pixels=[];
 for(let iy=0;iy<S;iy++)for(let ix=0;ix<S;ix++){
  const x=(ix+.5-S/2)/R,y=(iy+.5-S/2)/R,r=hypot(x,y);
  if(r>1)continue;
  const z=sqrt(1-r*r),color=src.pixel(baseX+198.5*x,baseY+198.5*y);
  const a=atan2(x,z),b=asin(y);
  pixels.push({ix,iy,x,y,r,z,a,b,c:color,l:rand()*tau});
 }
 const rocks=Array.from({length:26},()=>[rand()*tau/8,1.19+rand()*.28,rand()*.14-.07,1+rand()*3.2]);
 for(let f=0;f<N;f++){
  const t=tau*f/N,bx=f%16*S+S/2,by=(2*id+floor(f/16))*S+S/2;
  function dot(x,y,c,op=1,alpha=255){
   const u=Math.round(x)+S/2,v=Math.round(y)+S/2;
   if(u<0||u>=S||v<0||v>=S)return;
   const k=(by+v-S/2)*stride+(bx+u-S/2)*4+1;
   for(let j=0;j<3;j++)atlas[k+j]=min(255,max(0,atlas[k+j]*(1-op)+c[j]*op));
   atlas[k+3]=alpha;
  }
  function shine(x,y,r,c,p){
   for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++){
    const d=hypot(i,j)/r;
    if(d<1&&hypot(x+i,y+j)<R-1)dot(x+i,y+j,c,p*(1-d)**2);
   }
  }
  for(const {ix,iy,x,y,r,z,a,b,c,l} of pixels){
   let red=c[0],green=c[1],blue=c[2];
   if(id===0||id===1){
    const hot=clamp((red-blue-30)/130);
    const pulse=sin(12*x+7*y-t*2)+.55*sin(22*y-8*x+t*3);
    red+=hot*pulse*43;green+=hot*pulse*73;blue+=hot*pulse*14;
   }
   if(id===1||id===2||id===3||id===5){
    // Weather travels over the visible hemisphere on tilted latitude bands.
    const lat=b+x*(id===2?.18:.43),u=4*a-t+lat*1.6;
    const h=12+lat*13+sin(2*u+lat*4)*.38;
    const p=30+cos(u)*3.1,q=30+sin(u)*3.1+h;
    const n=noise(p,q)*.54+noise(p*2,q*2)*.28+noise(p*6,q*5)*.18;
    const opacity=clamp((n-.51)*5)*clamp(z*3)*(id===1?.59:id===5?.48:.73)*(id===3?clamp(.65-y*2):1);
    const light=(.77-.18*y-.16*x)*(.68+.39*n);
    red+=(light*(id===1?184:240)-red)*opacity;
    green+=(light*(id===1?166:250)-green)*opacity;
    blue+=(light*255-blue)*opacity;
   }
   if(id===3||id===6){
    // Spiral bands of plasma rotating at different speeds around the storm eye.
    const dx=id===3?(x-.16)*1.95:x,dy=id===3?(y-.65+.39*(x-.16))*4.2:y+.025;
    const rr=hypot(dx,dy),ang=atan2(dy,dx);
    const mask=clamp((1-rr)*5)*clamp((rr-.035)*10);
    const arm=ang*3+rr*10-t*2+.32*sin(ang*5+rr*17-t);
    const light=mask*(.72*Math.pow(.5+.5*cos(arm),5)+.28*Math.pow(.5+.5*sin(ang*6+rr*32-t*3),4));
    red+=light*139;green+=light*96;blue+=light*195;
   }
   if(id===4||id===7){
    const light=clamp((red-blue)/90)*(.62*sin(l+2*t)+.38*cos(t*3+x*13));
    red+=light*78;green+=light*97;blue+=light*42;
   }
   if(id===5){
    const ice=clamp((blue-red-50)/130)*(.5+.5*cos(13*y+7*x-t*2));
    green+=ice*67;blue+=ice*28;
   }
   dot(ix-S/2,iy-S/2,[red,green,blue],1,255*clamp((1-r)*R+.5));
  }

  if(id===3){
   // An inclined orbital belt, depth tested against the globe.
   for(let j=0;j<8;j++)for(const [a,d,dy,size] of rocks){
    const ang=a+(j*tau+t)/8,u=cos(ang)*d*R,v=(sin(ang)*d*.225+dy)*R;
    const x=.934*u+.357*v,y=-.357*u+.934*v;
    for(let i=-4;i<=4;i++)for(let k=-4;k<=4;k++){
     if(sin(ang)<0&&hypot(x+i,y+k)<R)continue;
     if(hypot(i,k*.9)>size)continue;
     const c=(i+k)/size;
     dot(x+i,y+k,c<-.55?[255,235,195]:c<-.15?[213,173,140]:c<.6?[116,84,86]:[40,27,51]);
    }
   }
  }
  if(id===4||id===7){
   for(let i=0;i<8;i++){
    const a=t+i*tau/8;
    const x=R*.78*cos(a),y=R*(.085+.08*sin(a)+.045*cos(3*a));
    shine(x,y,7,[255,209,94],1);
   }
  }
  if(id===7){
   for(let i=0;i<160;i++){
    const a=PI*i/160;
    const x=R*(.06+.79*cos(a)),y=R*(.08-.66*sin(a));
    const k=.48+.45*sin(a*6-t*2);
    shine(x,y,4,[123,219,255],k);
    if(i%40===20){
     for(let q=0;q<32;q++)shine(x+q*.5,y-q*1.35+sin(q*.7+t)*2,3,[184,112,255],k);
    }
   }
  }
  if(id===0||id===1||id===5){
   for(let j=0;j<12;j++){
    const k=Math.pow(.5+.5*cos(t*2+j*2.39),12);
    const x=R*.75*cos(j*4.12),y=R*.67*sin(j*6.86);
    shine(x,y,id===5?9:17,id===0?[255,146,17]:id===1?[218,181,255]:[203,255,255],k);
   }
  }
 }
}
encode('Images/Planets/Planets_Animated.png',W,W,atlas);
fs.writeFileSync('Images/Planets/Planets_Animated.json',JSON.stringify(meta,null,2));

