// Tray coordinates refer to the orientation-corrected source, in pixels.
// Positive angles run clockwise. Never resample the source during edits.
export const settings = {
  maxItems: 120, scanSide: 1400, minFraction: 0.022, maxRatio: 3.2,
  minHoles: 7, minPitch: 7, maxSpread: 0.18, threshold: 90,
  maxInput: 48, maxPixels: 24000000, maxSide: 8192, maxOutput: 128,
};
const rad = angle => angle * Math.PI / 180;
const round = n => Math.round(n * 10) / 10;
const bright = (data, i) => (data[i]*3 + data[i+1]*6 + data[i+2]) * data[i+3] / 2550;
export function physical(box, pixelsPerMM) {
  if (!(pixelsPerMM > 0)) return '';
  return [box.w,box.h].map(n=>round(n/pixelsPerMM)).join(' × ')+' mm';
}
export function inside(box, x, y) {
  const c = Math.cos(rad(box.angle)), s = Math.sin(rad(box.angle));
  x -= box.x; y -= box.y;
  return Math.abs(x*c+y*s)<=box.w/2 && Math.abs(y*c-x*s)<=box.h/2;
}

// Minimum area enclosing rectangle over the extrema of each occupied column.
// A coarse pass followed by a finer pass avoids bias toward a square's diagonal.
function bounds(points) {
  let best;
  function attempt(angle) {
    const c = Math.cos(rad(angle)), s = Math.sin(rad(angle));
    let l=Infinity, t=Infinity, r=-Infinity, b=-Infinity;
    for (let k=0; k<points.length; k+=2) {
      const x=points[k]*c+points[k+1]*s, y=points[k+1]*c-points[k]*s;
      if(x<l) l=x; if(x>r) r=x;
      if(y<t) t=y; if(y>b) b=y;
    }
    const area=(r-l)*(b-t);
    if (!best || area<best.area) {
      best = {area, angle:round(angle), w:r-l+1, h:b-t+1,
        x:((r+l)*c-(t+b)*s)/2+.5, y:((r+l)*s+(t+b)*c)/2+.5};
    }
  }
  for(let a=-44; a<=44; a+=2) attempt(a);
  const start=best.angle;
  for(let i=-10;i<=10;i++) attempt(start+i/5);
  return best;
}

export function separate({width:w,height:h,data}, scale, threshold, light=false) {
  const pixels=w*h, mask=new Uint8Array(pixels), queue=new Uint32Array(pixels);
  const min=Math.max(8,Math.round(Math.min(w,h)*settings.minFraction));
  const minY=new Int32Array(w), maxY=new Int32Array(w), boxes=[];
  for(let i=0;i<pixels;i++) {
    const value=bright(data,4*i);
    mask[i]=data[4*i+3]>=128 && (light ? value<255-threshold : value>threshold);
  }
  // Flood only the exposed backing. Dark ink islands enclosed by a paper
  // border belong to a stamp, even if the design matches the backing.
  let end=0;
  function exterior(i){ if(!mask[i]){queue[end++]=i;mask[i]=2} }
  for(let x=0;x<w;x++){exterior(x);exterior(pixels-w+x)}
  for(let y=0;y<h;y++){exterior(y*w);exterior((y+1)*w-1)}
  for(let k=0;k<end;k++){
    const i=queue[k], x=i%w;
    if(x>0)exterior(i-1);
    if(x+1<w)exterior(i+1);
    if(i>=w)exterior(i-w);
    if(i+w<pixels)exterior(i+w);
  }
  for(let i=0;i<pixels;i++) mask[i]=mask[i]!==2;
  const add=(n,i)=>{ if(mask[i]){queue[n++]=i; mask[i]=0} return n };
  for(let start=0;start<pixels;start++) {
    if(!mask[start])continue;
    let n=add(0,start), left=w, right=-1;
    for(let k=0;k<n;k++) {
      const i=queue[k], x=i%w;
      left=Math.min(x,left);right=Math.max(x,right);
      if(x>0)n=add(n,i-1);
      if(x+1<w)n=add(n,i+1);
      if(i>=w)n=add(n,i-w);
      if(i+w<pixels)n=add(n,i+w);
    }
    if(n<min*min*.35 || right-left+1<min) continue;
    minY.fill(h,left,right+1); maxY.fill(-1,left,right+1);
    for(let k=0;k<n;k++) {
      const i=queue[k], x=i%w, y=Math.floor(i/w);
      minY[x]=Math.min(y,minY[x]); maxY[x]=Math.max(y,maxY[x]);
    }
    const points=[];
    for(let x=left;x<=right;x++) points.push(x,minY[x],x,maxY[x]);
    const rect=bounds(points), short=Math.min(rect.w,rect.h);
    if(short<min || Math.max(rect.w,rect.h)/short>settings.maxRatio ||
      rect.area>pixels*.96 || n/rect.area<.17) continue;
    boxes.push({x:round(rect.x/scale),y:round(rect.y/scale),angle:rect.angle,
      w:Math.ceil((rect.w+3)/scale),h:Math.ceil((rect.h+3)/scale),area:rect.area});
  }
  // Retain the largest objects in clutter. Order the tray line by line.
  boxes.sort((a,b)=>b.area-a.area);
  const skipped=Math.max(0,boxes.length-settings.maxItems);
  boxes.splice(settings.maxItems);
  const ordered=[];
  while(boxes.length){
    boxes.sort((a,b)=>a.y-b.y);
    const line=boxes[0].y+boxes[0].h/2;
    const group=boxes.splice(0,boxes.filter(b=>b.y<line).length);
    ordered.push(...group.sort((a,b)=>a.x-b.x));
  }
  return {boxes:ordered,skipped};
}

// Read the first paper pixel at each position on the outer edge of a deskewed crop.
// Complete recesses between teeth create peaks in the resulting depth profile.
export function readGauge({data,width:w,height:h}, axis, light, threshold, pixelsPerMM) {
  if (!(pixelsPerMM>0)) return null;
  const length=axis==='top'?w:h, depth=axis==='top'?h:w;
  const inset=Math.ceil(length*.035), cap=Math.min(128,Math.floor(depth*.16));
  const profile=[];
  for(let i=inset;i<length-inset;i++) {
    let d=0;
    while(d<cap) {
      const offset=4*(axis==='top'?d*w+i:i*w+d);
      const v=bright(data,offset);
      if(data[offset+3]>=128 && (light?v<255-threshold:v>threshold))break;
      d++;
    }
    profile.push(d);
  }
  const sorted=profile.slice().sort((a,b)=>a-b);
  const low=sorted[Math.floor(sorted.length*.15)], high=sorted[Math.floor(sorted.length*.9)];
  if(!(high-low>=2) || high>=cap) return null;
  const line=(low+high)/2, holes=[];
  let left=null;
  for(let i=0;i<profile.length;i++) {
    if(profile[i]>=line) {left??=i; continue}
    if(left!==null && left>0 && i-left>=2) holes.push({p:inset+(left+i-1)/2, size:i-left});
    left=null;
  }
  if(holes.length<settings.minHoles) return null;
  const pitch=(holes.at(-1).p-holes[0].p)/(holes.length-1);
  if(pitch<settings.minPitch || holes.some(({p,size},i)=>
    size>pitch*.85 || (i && Math.abs(p-holes[i-1].p-pitch)>pitch*settings.maxSpread)))return null;
  return {holes:holes.map(h=>h.p),value:round(20*pixelsPerMM/pitch)};
}

export function finderDate(raw) {
  if (!raw) return true;
  if (!/^\d{4}(-\d{2}(-\d{2})?)?$/.test(raw)) return false;
  const iso=raw+({4:'-01-01',7:'-01',10:''}[raw.length]||'');
  return iso>='1700-01-01' && iso<='1981-12-31' && !isNaN(Date.parse(iso)) &&
    new Date(iso).toISOString().slice(0,10)===iso;
}
export function postmark(office, date) {
  const query=new URLSearchParams({name:office.trim()});
  if(date && finderDate(date)) query.set('date',date);
  return office.trim()?'https://coolcode.ca/postmarkplaces/?'+query+'#finder':'';
}
export function filename(i,label) {
  const slug=label.normalize('NFD').replace(/[\u0300-\u036F]/g,'').toLowerCase()
    .replace(/[^a-z0-9]+/g,'-').slice(0,48).replace(/^-|-$/g,'');
  return String(i+1).padStart(3,'0')+'-'+(slug||'stamp')+'.png';
}
export function inventory(items) {
  const headers=['Image','Label','Postmark','Postmark date','Measured size','Top per 20 mm','Left per 20 mm','Notes','Review','Centre x','Centre y','Width px','Height px','Clockwise degrees'];
  const rows=items.map(({file,label,office,date,size,top,side,notes,checked,x,y,w,h,angle})=>
    [file,label,office,date,size,top,side,notes,checked?'Checked':'Draft',x,y,w,h,angle]);
  const cell=v=>{
    const safe=(typeof v==='string' && /^[\s\u0000-\u001f]*[-+=@]/.test(v)?"'":"")+v;
    return '"'+safe.replaceAll('"','""')+'"';
  };
  return [headers,...rows].map(row=>row.map(cell).join(',')).join('\r\n')+'\r\n';
}
export function catalogue(items) {
  return {version:1,entries:items.map(i=>({
    id:i.id,item:i.label||i.file,kind:'Stamp',year:'',qty:'1',cost:'',currency:'CAD',link:'',
    note:[i.file,i.office,i.date,i.size,i.top?'Top gauge ≈ '+i.top:'',i.side?'Left gauge ≈ '+i.side:'',
      i.notes,i.checked?'Checked crop':'Draft crop'].filter(Boolean).join(' · '),
  }))};
}
