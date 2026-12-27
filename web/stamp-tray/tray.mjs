import {inspect,maxBytes} from '../image.mjs';
import {makeZip} from '../privacy.mjs';
import {settings,separate,physical,readGauge,inside,postmark,inventory,catalogue,filename} from './model.mjs';
import {drawSample,sample,ruler} from './sample.mjs';

const $=id=>document.getElementById(id);
const scan=$('sheet'), preview=$('crop');
const canvas=()=>document.createElement('canvas');
const context=node=>node.getContext('2d',{willReadFrequently:true});
const deg=Math.PI/180;
const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
const round=x=>Math.round(x*10)/10;
let source,synthetic=false,ratio,boxes=[],selected=0;
let light=false,cut=settings.threshold,marks=[],point=null,mode='',busy=false,changed=false;
const editable=['x','y','w','h','angle'], names=['label','office','date','notes'];
const current=()=>boxes[selected];
function notify(message,error=false) {
  $('status').textContent=message;
  $('status').classList.toggle('error',error);
}
function canReplace(){
  return !busy && (!changed || confirm('Replace the current crops and notes? Save a ZIP first if you want to keep them.'));
}
function pixelScale(){
  const mm=$('mm').valueAsNumber;
  if(marks.length!==2 || !Number.isFinite(mm) || !$('mm').validity.valid) return 0;
  return Math.hypot(marks[0].x-marks[1].x,marks[0].y-marks[1].y)/mm;
}
function compose(target,box,maxSide){
  const scale=Math.min(1,maxSide/Math.max(box.w,box.h));
  target.width=Math.max(1,Math.round(box.w*scale));
  target.height=Math.max(1,Math.round(box.h*scale));
  const c=context(target);
  if (!c) throw Error('This crop exceeds the available canvas memory. Try a smaller crop.');
  c.save();c.translate(target.width/2,target.height/2);
  c.scale(scale,scale);c.rotate(-box.angle*deg);
  c.drawImage(source,-box.x,-box.y);c.restore();
  return scale;
}
function measure(box){
  const ppm=pixelScale();
  box.size=physical(box,ppm);
  box.top=box.side='';
  box.axes=[];
  if(!ppm)return;
  const node=canvas(), factor=compose(node,box,2600), c=context(node);
  // Read just the outer strips. Marks are drawn only on the preview.
  for(const axis of ['top','left']){
    const top=axis==='top';
    const data=c.getImageData(0,0,top?node.width:Math.min(node.width,800),top?Math.min(node.height,800):node.height);
    const result=readGauge(data,axis,light,cut,ppm*factor);
    if(!result || result.value<=0)continue;
    box[top?'top':'side']=result.value;
    box.axes.push({top,holes:result.holes.map(x=>x/factor)});
  }
  node.width=1;
}
function showGauge(box){
  const factor=compose(preview,box,840), c=context(preview);
  const r=Math.max(1,Math.min(preview.width,preview.height)/95);
  for(const {top,holes} of box.axes){
    for(const x of holes){
      c.beginPath();c.arc(top?x*factor:r+1,top?r+1:x*factor,r,0,2*Math.PI);
      c.fillStyle='#37ffff';c.fill();c.strokeStyle='#032f50';c.stroke();
    }
  }
  $('size').textContent=box.size||box.w+' × '+box.h+' px';
  for(const id of ['top','left']) {
    const value=box[id==='top'?'top':'side'];
    $(id).textContent=value!==''?'≈ '+value:'—';
  }
  $('reading').textContent=!box.size?'Mark a ruler to estimate sizes and perforations.':
    box.axes.length===2?'Cyan dots mark estimated holes. Check with a physical gauge.':
    'A dash means too few clear, evenly spaced holes. Try a tighter crop.';
}
function paint(){
  const c=context(scan);
  c.fillStyle=light?'white':'#1b2437';c.fillRect(0,0,scan.width,scan.height);
  c.drawImage(source,0,0,scan.width,scan.height);
  const line=Math.max(1,scan.width/400);
  boxes.forEach((box,i)=>{
    c.save();c.translate(box.x*ratio,box.y*ratio);c.rotate(box.angle*deg);
    c.lineWidth=line;c.strokeStyle=i===selected?'#ffce60':box.checked?'#63f5c1':'#acc7da';
    const w=box.w*ratio,h=box.h*ratio;
    c.strokeRect(-w/2-line,-h/2-line,w+line*2,h+line*2);
    c.restore();
    const radius=6.5*line;
    const tx=clamp((box.x-box.w/2)*ratio,radius,scan.width-radius);
    const ty=clamp((box.y-box.h/2)*ratio,radius,scan.height-radius);
    c.fillStyle=i===selected?'#ffce60':box.checked?'#63f5c1':'#e6eefa';
    c.beginPath();c.arc(tx,ty,radius,0,Math.PI*2);c.fill();
    c.fillStyle='#1b2437';c.font='bold '+(line*(i>=99?5:6.8))+'px system-ui';c.textAlign='center';c.textBaseline='middle';
    c.fillText(i+1,tx,ty);
  });
  function mark(p){
    c.fillStyle='#b43442';c.strokeStyle='white';c.lineWidth=line;
    c.beginPath();c.arc(p.x*ratio,p.y*ratio,line*3,0,Math.PI*2);c.fill();c.stroke();
  }
  if(mode!=='ruler' && marks.length===2){
    c.strokeStyle='#952b46';c.lineWidth=line;
    c.beginPath();c.moveTo(marks[0].x*ratio,marks[0].y*ratio);
    c.lineTo(marks[1].x*ratio,marks[1].y*ratio);c.stroke();
    marks.forEach(mark);
  }
  if(point)mark(point);
}
function pickMode(next=''){
  mode=next;point=null;paint();
  for(const id of ['add','ruler'])$(id).setAttribute('aria-pressed',String(mode===id));
  $('undo').hidden=!mode;
  $('instruction').textContent=mode==='add'?'Tap the first corner of a new crop.':
    mode==='ruler'?'Tap a tick at one end of the scanned ruler.':
    'Tap a stamp to inspect it. '+(synthetic?'The sample includes a 100 mm ruler.':'Choose Mark ruler to set the scale.');
}
function identify(box){
  const raw=box.date.trim(), dateOkay=/^\d{4}(-\d{2}(-\d{2})?)?$/.test(raw);
  const iso=raw+({4:'-01-01',7:'-01',10:''}[raw.length]||'');
  const valid=!raw || (dateOkay && !isNaN(Date.parse(iso)) && new Date(iso).toISOString().slice(0,10)===iso);
  $('dateNote').textContent=valid?'':'Use a year, YYYY-MM or YYYY-MM-DD. The finder will search by place alone.';
  const link=postmark(box.office, valid?raw:'');
  if(link)$('lookup').href=link;else $('lookup').removeAttribute('href');
  $('lookup').hidden=!link;
}
function captions(){
  const album=$('album');
  album.replaceChildren();
  boxes.forEach((box,i)=>{
    const fig=document.createElement('figure'), cap=document.createElement('figcaption');
    const heading=document.createElement('strong'), details=document.createElement('small');
    heading.textContent=(i+1)+' · '+(box.label||'Untitled');
    details.textContent=[box.office,box.date,box.size,box.top?'Top ≈ '+box.top:'',box.side?'Left ≈ '+box.side:'',box.checked?'Checked':'Draft',box.notes].filter(Boolean).join(' · ');
    const choose=document.createElement('button');
    choose.textContent='Inspect '+(i+1);choose.onclick=()=>select(i,true);
    cap.append(heading,details);
    fig.append(box.thumb,cap,choose);album.append(fig);
  });
  const done=boxes.filter(x=>x.checked).length;
  $('summary').textContent=done+' of '+boxes.length+' checked · '+(synthetic?'Illustrated sample · ':'')+
    (pixelScale()?'Estimates per 20 mm. Check against a physical gauge.':'No ruler scale set.');
  for(const id of ['print','csv','bundle'])$(id).disabled=!boxes.length;
}
function select(i,jump=false){
  selected=i;pickMode();
  $('numbers').replaceChildren();
  const n=boxes.length,box=current();
  $('count').textContent=n+(n===1?' crop':' crops');
  $('index').textContent=n?'Crop '+(i+1)+' / '+n:'Your crop';
  $('prev').disabled=$('next').disabled=n<2;
  $('choice').hidden=!n;$('empty').hidden=!!n;
  $('clearScale').disabled=!marks.length;
  $('scale').textContent=pixelScale()?pixelScale().toFixed(2)+' px/mm':marks.length?'Enter a valid length':'Scale unset';
  $('add').disabled=$('applyBox').disabled=n>=settings.maxItems;
  boxes.forEach((entry,j)=>{
    const b=document.createElement('button');
    b.textContent=j+1;
    b.classList.toggle('done',entry.checked);
    b.setAttribute('aria-label','Inspect crop '+(j+1));
    b.setAttribute('aria-pressed',String(j===i));
    b.onclick=()=>select(j,true);
    $('numbers').append(b);
  });
  if(box){
    for(const key of [...editable,...names])$(key).value=box[key];
    $('checked').checked=box.checked;
    showGauge(box);identify(box);
  }
  captions();
  if(jump && matchMedia('(max-width: 860px)').matches)document.querySelector('.card').scrollIntoView({block:'start'});
}
function entry(rect,example){
  const item={...rect,original:{...rect},label:example?.label||'',office:example?.office||'',
    date:example?.date||'',notes:'',checked:false,id:'tray-'+crypto.randomUUID(),thumb:canvas()};
  measure(item);compose(item.thumb,item,280);
  return item;
}
function redetect(){
  light=$('backing').value==='light';cut=$('cut').valueAsNumber;
  const c=context(scan);c.clearRect(0,0,scan.width,scan.height);
  c.drawImage(source,0,0,scan.width,scan.height);
  const result=separate(c.getImageData(0,0,scan.width,scan.height),ratio,cut,light);
  boxes=result.boxes.map(rect=>{
    // Associate examples only when the expected centre is inside the box.
    const match=synthetic?sample.find((_,i)=>inside(rect,240+480*(i%3),226+432*Math.floor(i/3))):null;
    return entry(rect,match);
  });
  select(0);
  notify((synthetic?'Six illustrated stamps · Fictional cancellations. Try the two Langley Prairie dates below.':
    'Local scan · '+source.width+' × '+source.height+' px. Review all crops before exporting.')+
    (result.skipped?' Showing the largest '+settings.maxItems+' objects.':''));
  $('progress').textContent='';
  changed=false;
}
function load(image,example){
  if(source?.close)source.close();
  source=image;synthetic=example;
  marks=example?ruler:[];
  $('pointError').textContent='';
  $('limits').textContent='Pixels from the top left. X runs from 0 to '+source.width+' and Y from 0 to '+source.height+'.';
  for(const id of ['x1','y1','x2','y2']){
    $(id).max=id[0]==='x'?source.width:source.height;
    $(id).value=example?ruler[Number(id[1])-1][id[0]]:'';
  }
  $('mm').value='100';
  $('cut').value=settings.threshold;$('cutValue').textContent=$('cut').value;
  $('backing').value='dark';$('story').hidden=!example;
  ratio=Math.min(1,settings.scanSide/Math.max(image.width,image.height));
  scan.width=Math.max(1,Math.round(image.width*ratio));scan.height=Math.max(1,Math.round(image.height*ratio));
  redetect();
}
function rescale(){
  for(const b of boxes)measure(b);
  changed=true;select(selected);
}
scan.onclick=e=>{
  const r=scan.getBoundingClientRect();
  const here={x:(e.clientX-r.left)/r.width*source.width,y:(e.clientY-r.top)/r.height*source.height};
  if(!mode){
    const i=boxes.findIndex(b=>inside(b,here.x,here.y));
    if(i>=0)select(i,true);
    return;
  }
  if(!point){
    point=here;paint();
    $('instruction').textContent=mode==='add'?'Now tap the opposite corner.':'Tap the far tick, then enter the length in millimetres.';
    return;
  }
  for(const key of ['x','y']){
    $(key+1).value=round(point[key]);
    $(key+2).value=round(here[key]);
  }
  applyPoints(here);
};
function applyPoints(here){
  const dx=Math.abs(here.x-point.x),dy=Math.abs(here.y-point.y);
  if(mode==='ruler'){
    if(Math.hypot(dx,dy)<10){$('pointError').textContent=$('instruction').textContent='Choose a more distant tick.';return}
    marks=[point,here];rescale();$('mm').focus();$('mm').select();
  }else{
    if(dx<5 || dy<5){$('pointError').textContent=$('instruction').textContent='Choose a larger rectangle.';return}
    const rect={x:round((here.x+point.x)/2),y:round((here.y+point.y)/2),w:Math.round(dx),h:Math.round(dy),angle:0};
    boxes.push(entry(rect));changed=true;select(boxes.length-1,true);
  }
  $('pointError').textContent='';
}
for(const kind of ['applyRuler','applyBox'])$(kind).onclick=()=>{
  const fields=['x1','y1','x2','y2'].map($);
  if(fields.some(input=>!input.validity.valid || !input.value)){
    $('pointError').textContent='Enter four coordinates inside the scan.';return;
  }
  const [x,y,x2,y2]=fields.map(input=>input.valueAsNumber);
  mode=kind==='applyBox'?'add':'ruler';
  point={x,y};
  applyPoints({x:x2,y:y2});
};
$('mm').onchange=rescale;
$('clearScale').onclick=()=>{marks=[];rescale()};
for(const id of ['ruler','add'])$(id).onclick=()=>{
  pickMode(mode===id?'':id);
  if(mode && scan.getBoundingClientRect().top<0)scan.scrollIntoView({block:'start'});
};
$('undo').onclick=()=>pickMode();
$('cut').oninput=()=>$('cutValue').textContent=$('cut').value;
$('detect').onclick=()=>{if(canReplace())redetect()};
$('prev').onclick=()=>select((selected+boxes.length-1)%boxes.length);
$('next').onclick=()=>select((selected+1)%boxes.length);
for(const id of names)$(id).oninput=()=>{
  changed=true;current()[id]=$(id).value;
  identify(current());captions();
};
$('checked').onchange=()=>{
  current().checked=$('checked').checked;changed=true;
  $('numbers').children[selected].classList.toggle('done',current().checked);
  paint();captions();
};
function correct(rect){
  const b=current(), max=Math.max(source.width,source.height);
  Object.assign(b,rect);
  b.x=clamp(round(b.x),0,source.width);b.y=clamp(round(b.y),0,source.height);
  b.w=clamp(Math.round(b.w),1,max);b.h=clamp(Math.round(b.h),1,max);
  b.angle=clamp(round(b.angle),-180,180);
  b.checked=false;changed=true;
  measure(b);compose(b.thumb,b,280);select(selected);
}
for(const id of editable)$(id).onchange=()=>{
  const value=$(id).valueAsNumber;
  if(Number.isFinite(value))correct({[id]:value});else $(id).value=current()[id];
};
$('rotate').onclick=()=>{
  const b=current();correct({w:b.h,h:b.w,angle:b.angle<-90?b.angle+270:b.angle-90});
};
$('expand').onclick=()=>correct({w:current().w+4,h:current().h+4});
$('revert').onclick=()=>correct(current().original);
$('remove').onclick=()=>{
  if(!confirm('Remove this crop and its notes?'))return;
  boxes.splice(selected,1);changed=true;
  select(Math.max(0,Math.min(selected,boxes.length-1)));
};
function lock(value){
  busy=value;
  document.querySelector('.bench').inert=value;
  document.querySelector('.pack').inert=value;
  $('open').disabled=$('sample').disabled=value;
}
async function open(file){
  if(!file || !canReplace())return;
  lock(true);
  try{
    if(file.size>Math.min(maxBytes,settings.maxInput*1048576))throw Error('Scan too large. Choose a smaller JPEG or PNG.');
    inspect(await file.arrayBuffer());
    const image=await createImageBitmap(file,{imageOrientation:'from-image'});
    load(image,false);
  }catch(e){
    notify('The scan could not open. '+e.message,true);
  }finally{lock(false)}
}
$('limit').textContent=settings.maxInput;
$('file').onchange=e=>{open(e.target.files[0]);e.target.value=''};
$('open').onclick=()=>$('file').click();
$('sample').onclick=()=>{if(canReplace())load(drawSample(),true)};
window.addEventListener('dragover',e=>e.preventDefault());
window.addEventListener('drop',e=>{e.preventDefault();open(e.dataTransfer.files[0])});

function download(name,blob){
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),30000);
}
function record(box,i){
  return {...box,file:filename(i,box.label)};
}
async function renderPNG(item) {
  if(item.w*item.h>settings.maxPixels || Math.max(item.w,item.h)>settings.maxSide)
    throw Error('Crop too large. Reduce the crop to 24 megapixels and 8,192 pixels per side.');
  const target=canvas();
  compose(target,item,settings.maxSide);
  const png=await new Promise(resolve=>target.toBlob(resolve,'image/png'));
  target.width=1;
  if(!png)throw Error('Could not encode the crop. Try a smaller scan.');
  return png;
}
$('single').onclick=async()=>{
  lock(true);
  try{
    const item=record(current(),selected);
    download(item.file,await renderPNG(item));
  }catch(e){notify(e.message,true)}
  finally{lock(false)}
};
$('csv').onclick=()=>download('stamp-tray.csv',new Blob([inventory(boxes.map(record))],{type:'text/csv;charset=utf-8'}));
$('print').onclick=()=>window.print();
$('bundle').onclick=async()=>{
  lock(true);
  const items=boxes.map(record), message=$('progress');
  try{
    const files=[];
    let bytes=0;
    for(const item of items) {
      message.textContent='Preparing '+item.file;
      const blob=await renderPNG(item);
      bytes+=blob.size;
      if(bytes>settings.maxOutput*1048576)throw Error('Archive over '+settings.maxOutput+' MiB. Save individual crops instead.');
      files.push({name:item.file,bytes:new Uint8Array(await blob.arrayBuffer())});
    }
    const encoder=new TextEncoder();
    files.push({name:'stamp-tray.csv',bytes:encoder.encode(inventory(items))});
    files.push({name:'collector-catalogue.json',bytes:encoder.encode(JSON.stringify(catalogue(items),null,2))});
    download('stamp-tray.zip',makeZip(files));
    message.textContent='ZIP prepared with '+items.length+' images, CSV inventory and Collector Catalogue JSON.';
  }catch(e){message.textContent=e.message}
  finally{lock(false)}
};
load(drawSample(),true);
