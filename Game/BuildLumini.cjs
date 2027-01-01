// Build the Lumini cycles with Node 22+ from the Game directory.
// Each pose is drawn from curved outlines and a travelling wave along the spine.
const fs = require('node:fs'), z = require('node:zlib');
const { sin, cos, PI, floor, ceil, min, max, hypot, exp } = Math;
const tau = PI * 2;
function png(file,w,h,pixels) {
  function word(n) { const b=Buffer.alloc(4); b.writeUInt32BE(n); return b; }
  function chunk(name,data) {
    const b=Buffer.concat([Buffer.from(name),data]);
    return Buffer.concat([word(data.length),b,word(z.crc32(b))]);
  }
  const header=Buffer.concat([word(w),word(h),Buffer.from([8,6,0,0,0])]);
  const rows=Buffer.alloc((4*w+1)*h);
  for(let y=0;y<h;y++) pixels.copy(rows,y*(w*4+1)+1,y*w*4,(y+1)*w*4);
  fs.writeFileSync(file,Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),
    chunk('IHDR',header),chunk('IDAT',z.deflateSync(rows)),chunk('IEND',Buffer.alloc(0))]));
}
const gold=[255,196,110], ivory=[255,253,207], violet=[124,55,209],
      hot=[255,141,148], ice=[113,217,255], pink=[251,162,255], white=[255,255,255];
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const smooth=x=>min(1,max(0,x));
function pose(w,h,t,fish) {
  const scale=fish?0.25:1, rgba=Buffer.alloc(w*h*4);
  function paint(x,y,col,alpha) {
    if(x<0||x>=w||y<0||y>=h||alpha<=0)return;
    const k=4*(y*w+x), prev=rgba[k+3]/255*(1-alpha), a=prev+alpha;
    for(let i=0;i<3;i++) rgba[k+i]=Math.round((col[i]*alpha+rgba[k+i]*prev)/a);
    rgba[k+3]=Math.round(255*a);
  }
  function dot(x,y,r,col,a=1) {
    for(let j=floor(y-r);j<=ceil(y+r);j++)
    for(let i=floor(x-r);i<=ceil(x+r);i++)
      paint(i,j,col,a*smooth(r+0.5-hypot(i-x,j-y)));
  }
  function point(x,y) {
    const u=smooth((210-x)/146), bend=sin(t-u*2.35);
    const dy=(fish?8:3)*sin(t+.6)+u*u*(fish?27:23)*bend;
    return [(x+u*u*5*bend*bend)*scale, h/2+(y+dy)*scale];
  }
  // Chain cubic Bezier segments in the local coordinates of the spine.
  function path(x,y,...segments) {
    const points=[point(x,y)];
    for(const [a,b,c,d,e,f] of segments) {
      for(let j=1;j<=48;j++){
        const u=j/48,v=1-u;
        const coord=(l,m,n,o)=>v*v*v*l+3*v*v*u*m+3*v*u*u*n+u*u*u*o;
        points.push(point(coord(x,a,c,e),coord(y,b,d,f)));
      }
      x=e; y=f;
    }
    return points;
  }
  function fill(points,color,opacity=1){
    for(let y=0;y<h;y++){
      const xs=[];
      for(let i=0,j=points.length-1;i<points.length;j=i++){
        const [x0,y0]=points[j], [x1,y1]=points[i];
        if((y0>y)!=(y1>y)) xs.push(x0+(x1-x0)*(y-y0)/(y1-y0));
      }
      xs.sort((a,b)=>a-b);
      for(let j=0;j<xs.length;j+=2)for(let x=ceil(xs[j]);x<xs[j+1];x++)
        paint(x,y,typeof color==='function'?color(x/scale,(y-h/2)/scale):color,opacity);
    }
  }
  function line(points,col,width=1,opacity=1,taper=false){
    for(let j=1;j<points.length;j++){
      const [x,y]=points[j-1],[u,v]=points[j],n=max(1,ceil(hypot(u-x,v-y)));
      const r=width*scale*.5*(taper ? .18+sin(PI*j/points.length) : 1);
      for(let i=0;i<n;i++) dot(x+(u-x)*i/n,y+(v-y)*i/n,r,col,opacity);
    }
  }
  function edge(points,c=ivory,width=1.2) {
    line(points,hot,width*4,.14); line(points,gold,width*2,.4); line(points,c,width);
  }
  // Flowing strands of light peeling off the body.
  for(let i=0;i<(fish?4:9);i++){
    const side=i%2?1:-1, wave=t+i*2.32, y=side*(21+9*sin(i));
    const trail=path(223,y,[174,side*(36+16*sin(wave)),155,side*(27+21*cos(wave)),111,side*27],
      [70,side*(23+17*sin(wave)),47,side*(44+14*cos(wave)),9+i*3,side*(34+12*sin(wave))]);
    const c=[ice,pink,gold,violet][i%4];
    line(trail,c,fish?10:4,.13,true); line(trail,c,fish?4:1.35,.72,true);
  }
  if(fish){
    const tail=path(101,0,[64,-4,45,-45,15,-42],[51,-18,41,12,16,43],[56,38,72,8,101,0]);
    fill(tail,pink,.85);edge(tail,gold,3);
    const body=path(71,0,[146,-6,161,-56,244,-34],[267,-30,286,-14,302,0],
      [270,41,209,46,158,24],[130,11,101,8,71,0]);
    fill(body,(x,y)=>mix(violet,gold,smooth((x-100)/210+y/120)));edge(body,ivory,4);
    line(path(74,0,[154,4,183,-25,285,-3]),ivory,5,1,true);
    const fin=path(210,14,[188,40,161,53,137,47],[176,36,185,10,210,14]);
    fill(fin,ice);edge(fin,ivory,2);
    const [x,y]=point(260,-5);dot(x,y,2,ivory);dot(x,y,1.3,[55,18,98]);
  }else{
    // Far pectoral fin and dorsal ridge.
    const finBeat=sin(t+.9);
    const far=path(225,14,[235,30,216,54+10*finBeat,187,59+12*finBeat],
      [202,44,201,23,200,13]);
    fill(far,violet);edge(far,hot);
    const dorsal=path(183,-17,[157,-24,141,-48,118,-39],[139,-37,128,-17,116,-12]);
    fill(dorsal,violet);edge(dorsal,ice);
    // The flukes pitch out of phase with the peduncle.
    const lift=sin(t-2.6), spread=0.82+.17*cos(t-2.3);
    for(const side of [-1,1]){
      const tip=side*42*spread+9*lift;
      const fluke=path(82,0,[60,side*8,57,tip,18,tip],
        [38,tip*.67,39,side*5,51,0],[61,-side*3,72,0,82,0]);
      fill(fluke,(x,y)=>mix([84,61,206],pink,smooth((68-x)/54)));
      edge(fluke,side===1?ice:pink);
      for(let i=0;i<3;i++)line(path(76,0,[48+i*4,side*9,58,tip*.84,23+i*6,tip*.92]),i===1?ice:ivory,1,.75,true);
    }
    const body=path(61,1,[100,-5,119,-16,158,-23],[197,-34,227,-45,271,-35],
      [289,-31,306,-22,302,-10],[300,11,275,32,237,37],
      [195,45,158,23,125,14],[97,6,77,8,61,5],[58,4,58,2,61,1]);
    fill(body,(x,y)=>{
      const bands=.14*sin(x*.065+y*.13+t)+.08*cos(y*.36-x*.032-t*2);
      const tone=smooth(.2+(x-95)/360+y/140+bands);
      return mix(mix([48,31,144],violet,.45+.35*sin(t+x*.07)),[248,124,206],tone);
    });
    edge(body,ivory,1.6);
    // Pleated lower jaw, mouth seam and crown.
    const jaw=path(302,-13,[273,-13,249,11,227,11],[201,15,184,19,164,22],
      [199,46,260,47,292,10],[298,4,302,-4,302,-13]);
    fill(jaw,(x,y)=>mix([179,72,152],gold,smooth((y+6)/48)),.94);
    for(let i=0;i<10;i++){
      const x=184+9*i;
      line(path(301-i*.7,-11+i*.5,[276-i*.55,3+i,263-i*4,45-i*.7,x,28+7*sin(i*.36)]),ivory,1.2,.82,true);
    }
    edge(path(303,-15,[272,-19,253,6,226,8]),[86,28,105],1.6);
    edge(path(301,-18,[279,-25,245,0,222,6]),gold,1.4);
    line(path(301,-19,[279,-43,235,-41,190,-30]),ivory,4,.85,true);
    for(let i=0;i<9;i++){
      const y=-20+4*i;
      const stream=path(66,3,[108,-3+i,128,y+7*sin(t+i),161,y],
        [188,y-6*cos(t+i),212,y-9,248-i*4,-30+i*3]);
      line(stream,[ice,pink,ivory][i%3],(i%3?1.2:2.4),.6,true);
    }
    const [ex,ey]=point(239,-10);
    line(path(217,-2,[228,-6,232,-20,254,-15]),gold,2,.8,true);
    dot(ex,ey,5.2,gold);dot(ex,ey,4,[55,15,94]);dot(ex+.6,ey-.5,2.1,white);
    const finTip=58+15*finBeat;
    const fin=path(210,12,[204,26,176,finTip,122,finTip-3],
      [163,finTip-16,165,23,189,12],[198,7,205,8,210,12]);
    fill(fin,(x,y)=>mix([100,50,189],hot,smooth((y-10)/54)));
    edge(fin,ivory,1.4);
    for(let i=0;i<4;i++)line(path(204-i*4,13,[187,28,183-i*7,finTip-10,127+i*5,finTip-4]),i===1?ice:gold,1.2,.85,true);
    for(let i=1;i<88;i++){
      const u=(i*.618034)%1,x=73+u*177, y=sin(i*78)*(.2+u)*22-4;
      const [sx,sy]=point(x,y);
      dot(sx,sy,.45+(i%5)*.24,i%3?white:ice,.5+.48*sin(t*2+i));
    }
  }
  // A soft violet bloom around the hand-drawn luminous edges.
  const blur=new Float32Array(w*h);
  for(let k=0;k<blur.length;k++)blur[k]=rgba[4*k+3]/255*rgba[4*k]/255;
  for(const stride of [1,w,1,w]){
    const src=blur.slice(),r=fish?2:6;
    for(let k=0;k<blur.length;k++){
      let total=0;
      for(let j=-r;j<=r;j++)total+=src[k+j*stride]||0;
      blur[k]=total/(2*r+1);
    }
  }
  for(let k=0;k<blur.length;k++) {
    const a=rgba[k*4+3]/255,b=blur[k]*.95*(1-a);
    if(!b)continue;
    for(let i=0;i<3;i++)rgba[k*4+i]=(rgba[k*4+i]*a+[177,93,255][i]*b)/(a+b);
    rgba[k*4+3]=255*(a+b);
  }
  return rgba;
}
for(const fish of [false,true]){
  const w=fish?80:320,h=fish?44:176,n=fish?16:32,cols=8;
  const atlas=Buffer.alloc(w*h*4*n);
  for(let i=0;i<n;i++){
    const tile=pose(w,h,tau*i/n,fish);
    for(let j=0;j<h;j++)tile.copy(atlas,((floor(i/cols)*h+j)*cols+i%cols)*w*4,j*w*4,(j+1)*w*4);
  }
  png('Images/Creatures/Lumini'+(fish?'Fish':'Whale')+'.png',cols*w,n/cols*h,atlas);
}
