import { limits, sizes, defaultExtra, exampleTrim } from './config.mjs';
import { paper, presets, sides } from './model.mjs';
import { chart, previewMask, demo, photo } from './draw.mjs';
import { jpeg, zip } from './export.mjs';

const $ = id => document.getElementById(id);
const all = query => document.querySelectorAll(query);
const text = (id, value) => { $(id).textContent = value; };
const size = $('size'), canvas = $('canvas');
const sample = demo();
const key = 'coolcode:printproof:presets-v1';
let step = 'test', view = 'pad', origin = 'Unmeasured';
let files = [], image = sample, failed = new Set(), saved = [];

function status(message='', error=false, target='status') {
  text(target, message);
  $(target).classList.toggle('error',error);
}

for (const [a,b] of sizes) size.add(new Option(a+' × '+b+' in', a+'x'+b));
size.add(new Option('Custom…','custom'));
for (const id of ['short','long']) {
  $(id).min=limits.minInch;
  $(id).max=limits.maxInch;
}
$('extra').value = defaultExtra;
$('extra').max = limits.maxExtra;
for (const side of sides) {
  const label = document.createElement('label');
  label.textContent = side[0].toUpperCase()+side.slice(1)+' (mm)';
  const input = document.createElement('input');
  Object.assign(input,{type:'number',id:side,min:'0',max:String(limits.maxTrim),value:'0',step:'0.1',inputMode:'decimal'});
  label.append(input);
  $('edges').append(label);
}
text('limits', 'JPEG, PNG or WebP. Up to '+limits.maxBatch+' at a time, '+limits.maxFileMB+' MB each. Photos stay in this tab.');
text('example','If 2 is clipped and 3 is whole, enter 3 mm. If no bar survives on an edge, the trim exceeds the '+limits.maxTrim+' mm scale.');

function setup() {
  const dims = size.value === 'custom'
    ? [$('short').valueAsNumber,$('long').valueAsNumber]
    : size.value.split('x').map(Number);
  if (dims[0] > dims[1]) throw new Error('Short side must be no longer than the long side.');
  $('orientation').disabled = dims[0] === dims[1];
  const [width,height] = $('orientation').value === 'Portrait' ? dims : dims.reverse();
  const trim = Object.fromEntries(sides.map(side => [side,$(side).valueAsNumber]));
  return { width, height, trim, extra:$('extra').valueAsNumber, colour:$('colour').value };
}
function sizeLabel(p) { return p.width+' × '+p.height+' in'; }
function describe(p) {
  const {top,right,bottom,left} = p.trim;
  return sizeLabel(p)+' · '+top+' top, '+right+' right, '+bottom+' bottom, '+left+' left (mm)';
}

function render() {
  status();
  $('dimensions').hidden = size.value !== 'custom';
  text('result','');
  text('quality','');
  $('batch').hidden=files.length<2;
  $('queue').hidden=!files.length;
  $('clear').hidden=image===sample;
  $('single').disabled=$('chart').disabled=$('next').disabled=$('enlarge').disabled=true;
  $('batch').disabled=$('manage').disabled=true;
  $('canvas').hidden=true;
  text('key','');
  text('spec','');
  text('advice','');
  text('type','Check settings');
  text('current',origin);
  try {
    const invalid = [...all('input[type=number]')].find(el => !el.closest('[hidden]') &&
      (!Number.isFinite(el.valueAsNumber) || !el.validity.valid));
    if (invalid) {
      throw new Error('Enter '+invalid.min+' to '+invalid.max+' for '+invalid.parentNode.firstChild.textContent.toLowerCase()+'.');
    }
    const p = setup(), page = paper(p);
    const label = sizeLabel(p);
    $('manage').disabled=false;
    let caption = label+' · '+page.width+' × '+page.height+' px';
    text('spec',caption);
    text('current',origin+' · '+label);
    if (step === 'pad') {
      text('summary',origin+' · '+describe(p));
      text('type',files.length ? 'Photo '+($('photos').selectedIndex+1)+' / '+files.length : image===sample ? 'Sample picture' : 'Photo Lab edit');
      if (image === null) throw new Error('Cannot open that photo. Choose a different photo or clear the selection.');
      const layout=photo(canvas,image,p,view);
      const b=layout.border;
      const loss=layout.loss.toFixed(1);
      const borders=b.top.toFixed(1)+' mm above, '+b.right.toFixed(1)+' mm right, '+b.bottom.toFixed(1)+' mm below and '+b.left.toFixed(1)+' mm left';
      const result='Fill could crop '+loss+'% of the picture. The estimated border after trim is '+borders+'.';
      if (origin==='Unmeasured' || origin==='Sample trim') {
        text('advice','Use Measure to enter your lab’s trim before printing.');
      }
      text('result',result);
      text('quality',layout.ppi<limits.ppi
        ? 'Enlarging this picture gives about '+layout.ppi+' pixels per inch. Fine detail may look soft.'
        : 'Output at '+limits.ppi+' pixels per inch. The original stays untouched.');
      text('key',view==='jpeg' ? 'No preview marks' : (sides.some(s => p.trim[s]>0) ? 'Red = estimated trim' : 'No trim entered'));
      $('single').disabled=false;
      $('batch').disabled=failed.size>0;
      text('single',image!==sample ? 'Save padded JPEG ↓' : 'Save padded sample ↓');
      text('batch','Download all '+files.length+' as ZIP ↓');
      if (failed.size) status('One or more photos could not open. Choose a new set to export all.',true);
      caption += '. '+result;
    } else {
      chart(canvas,p);
      text('type',step==='test'?'Test chart':'Trim preview');
      text('key',limits.ppi+' ppi');
      if (step==='measure') {
        previewMask(canvas,page.visible);
        text('key',sides.some(s => p.trim[s]>0) ? 'Red = estimated trim' : 'No trim entered');
        caption += '. '+describe(p);
      } else caption += '. Each edge has bars starting at 0 through '+limits.maxTrim+' mm.';
      $('next').disabled=$('chart').disabled=false;
    }
    canvas.setAttribute('aria-label',caption);
    canvas.hidden=false;
    $('enlarge').disabled=false;
    return true;
  } catch (err) {
    status(err.message,true);
    return false;
  }
}
function setStep(to) {
  if (!render() && !(step==='pad' && !image && Number.isFinite($('extra').valueAsNumber) && $('extra').validity.valid)) {
    const bad = [...all('input[type=number]')].find(el => !el.closest('[hidden]') &&
      (!Number.isFinite(el.valueAsNumber) || !el.validity.valid));
    (bad || $('status')).scrollIntoView({block:'center'});
    bad?.focus();
    return;
  }
  step = to;
  for (const button of all('[data-step]')) {
    const active = button.dataset.step===step;
    $(button.dataset.step).hidden=!active;
    button.setAttribute('aria-pressed',String(active));
  }
  document.querySelector('.comparison').hidden=step!=='pad';
  render();
  const tab=document.querySelector('[data-step="'+step+'"]');
  tab.focus({preventScroll:true});
  if ($('work').getBoundingClientRect().top<0) $('work').scrollIntoView();
}
function setTrim(trim, label) {
  for (const side of sides) $(side).value=trim?.[side] ?? 0;
  origin=label;
  render();
}
for (const b of all('[data-step]')) b.onclick=()=>setStep(b.dataset.step);
for (const b of all('[data-view]')) b.onclick=()=>{
  view=b.dataset.view;
  for (const option of all('[data-view]')) option.setAttribute('aria-pressed',String(option===b));
  render();
};
for (const id of ['size','orientation','short','long']) $(id).oninput=()=>setTrim(null,'Unmeasured');
for (const id of ['extra','colour']) $(id).oninput=render;
for (const side of sides) $(side).oninput=()=>{ origin='Entered trim'; render(); };
$('sample').onclick=()=>setTrim(exampleTrim,'Sample trim');
$('zero').onclick=()=>setTrim(null,'Zero trim');
$('try').onclick=()=>{
  if (!render()) return;
  setTrim(exampleTrim,'Sample trim');
  setStep('pad');
};
$('next').onclick=()=>setStep('pad');

$('enlarge').onclick=()=>{
  const copy=$('detail');
  copy.width=canvas.width;
  copy.height=canvas.height;
  copy.getContext('2d').drawImage(canvas,0,0);
  copy.setAttribute('aria-label',canvas.getAttribute('aria-label'));
  $('big').showModal();
  const scroller=copy.parentElement;
  scroller.scrollTop=0;
  scroller.scrollLeft=(scroller.scrollWidth-scroller.clientWidth)/2;
};
$('big').onclose=()=>{ $('detail').width=$('detail').height=1; };

function showSaved(index=0) {
  $('saved').replaceChildren();
  saved.forEach(p=>$('saved').add(new Option(p.name+' · '+sizeLabel(p))));
  if (!saved.length) $('saved').add(new Option('No presets yet'));
  $('saved').selectedIndex = index;
  $('saved').disabled=$('load').disabled=$('remove').disabled=!saved.length;
}
function updateSaved(rows, message) {
  try {
    localStorage.setItem(key,JSON.stringify(rows));
    saved=rows;
    showSaved();
    status(message,false,'feedback');
  } catch {
    status('Cannot save presets. Check browser storage permissions or available space.',true,'feedback');
  }
}
$('manage').onclick=()=>{
  const p=setup();
  text('values',origin+' · '+describe(p)+'. Extra inset '+p.extra+' mm.');
  $('name').value='';
  status('',false,'feedback');
  $('save').disabled=false;
  try { saved=presets(localStorage.getItem(key)); }
  catch {
    saved=[];
    $('save').disabled=true;
    status('Presets are unavailable or incompatible. Your stored data was left untouched.',true,'feedback');
  }
  showSaved();
  $('labs').showModal();
};
$('save').onclick=()=>{
  const name=$('name').value.trim();
  if (!name || saved.some(p=>p.name===name)) {
    return status('Give this preset a new, distinct name.',true,'feedback');
  }
  updateSaved([{name,...setup()},...saved],'Saved in this browser.');
};
$('remove').onclick=()=>{
  const i=$('saved').selectedIndex;
  if (confirm('Delete “'+saved[i].name+'” from this browser?')) {
    updateSaved(saved.filter((_,n)=>n!==i),'Preset deleted.');
  }
};
$('load').onclick=()=>{
  const p=saved[$('saved').selectedIndex];
  const short=Math.min(p.width,p.height), long=Math.max(p.width,p.height);
  size.value=sizes.some(([a,b])=>a===short && b===long) ? short+'x'+long : 'custom';
  $('short').value=short;
  $('long').value=long;
  $('orientation').value=p.width<p.height?'Portrait':'Landscape';
  $('extra').value=p.extra;
  $('colour').value=p.colour;
  $('labs').close();
  setTrim(p.trim,p.name);
  setStep('pad');
};

function download(blob,name) {
  const url=URL.createObjectURL(blob), link=document.createElement('a');
  link.href=url;
  link.download=name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
}
async function busy(task) {
  $('work').disabled=true;
  status('Preparing…');
  try { await task(); }
  catch(err) { status(err.message,true); }
  finally { $('work').disabled=false; }
}
async function decode(file) {
  let bitmap;
  try { bitmap=await createImageBitmap(file,{imageOrientation:'from-image'}); }
  catch { throw new Error('This image could not be decoded. Try a JPEG, PNG or WebP photo.'); }
  if (bitmap.width*bitmap.height>limits.maxPhotoMP*1e6) {
    bitmap.close();
    throw new Error('Choose a picture no larger than '+limits.maxPhotoMP+' megapixels.');
  }
  return bitmap;
}
function release() {
  if (image && image!==sample) image.close();
  image=null;
}
async function selectPhoto() {
  const i=$('photos').selectedIndex;
  release();
  try { image=await decode(files[i]); failed.delete(i); }
  catch(err) { failed.add(i); render(); throw err; }
  render();
}
$('photos').onchange=()=>busy(selectPhoto);
$('clear').onclick=()=>{
  release();
  image=sample;
  files=[];
  failed.clear();
  $('photos').replaceChildren();
  render();
};
$('choose').onclick=()=>$('files').click();
$('files').onchange=()=>{
  const next=[...$('files').files];
  $('files').value='';
  if (!next.length) return;
  if (next.length>limits.maxBatch) return status('Select up to '+limits.maxBatch+' images.',true);
  if (next.some(f=>!['image/jpeg','image/png','image/webp'].includes(f.type) || f.size>limits.maxFileMB*1e6)) {
    return status('Select only JPEG, PNG or WebP files up to '+limits.maxFileMB+' MB each.',true);
  }
  files=next;
  failed.clear();
  $('photos').replaceChildren();
  files.forEach((file,i)=>$('photos').add(new Option((i+1)+' · '+file.name)));
  busy(selectPhoto);
};

function filename(p,part) {
  return 'print-proof-'+p.width+'x'+p.height+'-'+part+'.jpg';
}
$('chart').onclick=()=>busy(async()=>{
  const p=setup();
  download(new Blob([await jpeg(canvas)],{type:'image/jpeg'}),filename(p,'chart'));
  status('Test JPEG prepared. When the print arrives, open Measure.');
});
async function exportPhotos(batch) {
  const p=setup();
  const output=document.createElement('canvas');
  const entries=[];
  let total=0;
  const selected=$('photos').selectedIndex;
  for (const i of batch ? files.keys() : [selected]) {
    status('Preparing photo '+(entries.length+1)+' of '+(batch?files.length:1)+'…');
    let source;
    try {
      source=i===selected ? image : await decode(files[i]);
      photo(output,source,p);
      const data=await jpeg(output);
      total+=data.length;
      if (total>limits.maxZipMB*1e6) throw new Error('The batch is too large. Choose fewer pictures.');
      const part=i===-1?(image===sample?'sample':'edit'):String(i+1).padStart(3,'0');
      entries.push({name:filename(p,part),data});
    } catch(err) {
      throw new Error('Photo '+(i+1)+'. '+err.message);
    } finally {
      if (source && source!==image) source.close();
      output.width=output.height=1;
    }
  }
  if (batch) download(zip(entries),'print-proof.zip');
  else download(new Blob([entries[0].data],{type:'image/jpeg'}),entries[0].name);
  status(batch ? 'Prepared a ZIP with '+entries.length+' padded photos.' : 'Padded JPEG prepared without preview marks.');
}
$('single').onclick=()=>busy(()=>exportPhotos(false));
$('batch').onclick=()=>busy(()=>exportPhotos(true));
render();

// This function is called directly by the editor. Only pixels and the
// selected print size cross the frame boundary, never source metadata.
if (window.parent !== window) {
  document.querySelector('.back-editor').hidden = true;
  window.useEditedPhoto = async (canvas, paperSize) => {
    const copy = await createImageBitmap(canvas);
    release();
    image = copy;
    size.value = paperSize;
    $('orientation').value = image.height > image.width ? 'Portrait' : 'Landscape';
    setStep('pad');
  };
}
