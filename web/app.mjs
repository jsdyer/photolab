import {adjustPixels, histogram, inspect, maxBytes, normalizeCrop} from './image.mjs';
import {printFrame} from './frames.mjs';
import {hasGps, inventoryCsv} from './inventory.mjs';
import {openPrivacy,setPrivacyFiles,clearPrivacy,verifyExport,privacyConfig,cleanEncodedExport} from './privacy-ui.mjs';

const $ = id => document.getElementById(id);
const tones = ['exposure','contrast','saturation','warmth'];
const adjustments = () => Object.fromEntries(tones.map(key => [key, $(key).valueAsNumber]));
function resetTones() {
  for (const key of tones) {
    $(key).value = 0;
    $(key + '-value').value = '0';
  }
  $('compare-tones').checked = false;
}
function cropSize() {
  return Number($('rotate').value) % 180 ? {width:crop.height, height:crop.width} : crop;
}
const cropFields = ['x','y','width','height'];
const formatBytes = bytes => (bytes / (1024 * 1024)).toFixed(2) + ' MiB';
const limitSide = 8192, limitPixels = 24_000_000;
const number = new Intl.NumberFormat('en-CA');
const channels = {luma:'#326742',red:'#9b3b37',green:'#347a4c',blue:'#305a90'};
let photo = null;
let crop = null;
let start = null;
let samplePoint = null;
let generation = 0;
let batchGeneration = 0;
let entries = [];
let pendingPaint = 0;
let analysis = null;
let output = {width:0, height:0};
let exporting = false;

let selectedShape = 'full';
const frameButtons = [...document.querySelectorAll('#shapes [data-frame]')];
function frameFor(shape) {
  return printFrame(photo.bitmap.width, photo.bitmap.height, shape,
    $('portrait').checked, Number($('rotate').value) % 180 !== 0);
}
function updateFrames(shape) {
  selectedShape = shape;
  for (const button of frameButtons) {
    button.setAttribute('aria-pressed', String(button.dataset.frame === selectedShape));
    button.disabled = button.dataset.frame !== 'full' && !frameFor(button.dataset.frame);
  }
}
function applyFrame(shape) {
  if (!photo) return;
  if (shape === 'full') return resetCrop();
  const frame = frameFor(shape);
  if (!frame) {
    updateFrames(null);
    $('frame-size').textContent = 'This shape needs more pixels. Try another shape or orientation.';
    return;
  }
  $('lock').checked = true;
  setCrop(frame,shape);
}
for (const button of frameButtons) button.addEventListener('click', () => applyFrame(button.dataset.frame));
$('portrait').addEventListener('change', () => {
  if (selectedShape && selectedShape !== 'full') applyFrame(selectedShape);
  else if (photo) updateFrames(selectedShape);
});

function jumpTo(id) {
  const section = $(id);
  if (!section.matches('button')) section.tabIndex = -1;
  section.focus({preventScroll:true});
  section.scrollIntoView({block:'start'});
}
for (const button of document.querySelectorAll('[data-jump]')) {
  button.addEventListener('click', () => jumpTo(button.dataset.jump));
}
function status(message, error = false) {
  $('status').textContent = message;
  $('status').classList.toggle('error', error);
}

function writeCrop() {
  for (const field of cropFields) $(field).value = crop[field];
  $('x').max = photo.bitmap.width - 1;
  $('y').max = photo.bitmap.height - 1;
  $('width').max = photo.bitmap.width - crop.x;
  $('height').max = photo.bitmap.height - crop.y;
}

function fitSize(width, height, maxWidth, maxHeight, maxArea = Infinity) {
  const ratio = Math.min(1, maxWidth / width, maxHeight / height, Math.sqrt(maxArea / (width * height)));
  return {width:Math.max(1, Math.floor(width * ratio)),height:Math.max(1,Math.floor(height * ratio))};
}

function writeSize(size) {
  output = size;
  $('out-width').value = output.width;
  $('out-height').value = output.height;
}

function deriveSize(preferred, requested) {
  let width = preferred === 'width' ? requested : output.width;
  let height = preferred === 'height' ? requested : output.height;
  if ($('lock').checked) {
    if (preferred === 'height') width = Math.max(1, Math.round(height * cropSize().width / cropSize().height));
    else height = Math.max(1, Math.round(width * cropSize().height / cropSize().width));
  }
  return fitSize(width, height, limitSide, limitSide, limitPixels);
}

function resetCrop() {
  updateFrames('full');
  crop = {x:0,y:0,width:photo.bitmap.width,height:photo.bitmap.height};
  writeCrop();
  writeSize(fitSize(cropSize().width,cropSize().height,limitSide,limitSide,limitPixels));
  paintSoon();
}

function setCrop(rectangle,shape = null) {
  updateFrames(shape);
  crop = normalizeCrop(rectangle, photo.bitmap.width, photo.bitmap.height);
  writeCrop();
  writeSize(fitSize(cropSize().width,cropSize().height,limitSide,limitSide,limitPixels));
  paintSoon();
}

function clear() {
  clearSample();
  clearPrivacy();
  generation++;
  batchGeneration++;
  entries = [];
  $('collection').hidden = true;
  $('inventory').replaceChildren();
  photo?.bitmap.close();
  photo = null;
  crop = null;
  start = null;
  analysis = null;
  $('file').value = '';
  $('workbench').hidden = true;
  $('stations').hidden = true;
  $('clear').hidden = true;
  for (const id of ['original','preview','histogram']) $(id).width = 1;
  status('Ready.');
}

async function load(filePromise, knownMetadata = null) {
  const ticket = ++generation;
  $('clear').hidden = false;
  status('Opening photo locally…');
  try {
    const file = await filePromise;
    if (file.size > Math.min(maxBytes,privacyConfig().maxFileMiB*1048576)) throw new Error(`Choose an image smaller than ${Math.min(48,privacyConfig().maxFileMiB)} MiB.`);
    const meta = knownMetadata ?? inspect(await file.arrayBuffer());
    const bitmap = await createImageBitmap(file, {imageOrientation:'from-image'});
    if (ticket !== generation) {bitmap.close();return;}
    photo?.bitmap.close();
    photo = {file, meta, bitmap};
    clearSample();
    for (const [axis, extent] of [['x', bitmap.width], ['y', bitmap.height]]) {
      $('pixel-' + axis).max = extent - 1;
      $('pixel-' + axis).value = Math.floor(extent / 2);
    }
    openPrivacy(file);
    start = null;
    for (const button of $('inventory').querySelectorAll('button')) {
      button.setAttribute('aria-pressed', String(entries[Number(button.dataset.index)]?.file === file));
    }
    $('workbench').hidden = false;
    $('stations').hidden = false;
    document.querySelector('[data-jump="collection-heading"]').hidden = $('collection').hidden;
    document.querySelector('[data-jump="bulk-title"]').hidden = !entries.length;
    $('portrait').checked = bitmap.height > bitmap.width;
    $('lock').checked = true;
    $('filename').textContent = file.name;
    $('summary').textContent = meta.format + ' · ' + bitmap.width + ' × ' + bitmap.height + ' px · ' + formatBytes(file.size);
    $('digest').textContent = '';
    $('hash').disabled = !globalThis.crypto?.subtle;
    $('format').value = meta.format === 'PNG' ? 'image/png' : 'image/jpeg';
    $('quality-label').hidden = meta.format === 'PNG';
    resetTones();
    $('rotate').value = '0';
    previousAngle = 0;
    $('mirror').checked = false;
    renderMetadata();
    resetCrop();
    status('Photo opened. Changes apply to the export copy.');
    jumpTo('stations');
  } catch (error) {
    if (ticket === generation) {
      $('clear').hidden = !photo;
      status(error.message || 'The browser could not decode that image.', true);
    }
  }
}

function renderMetadata() {
  const info = photo.meta, exif = info.exif;
  const units = (n, unit) => Number.isFinite(n) && n > 0 ? n + unit : null;
  const exp = exif.exposure > 0 && exif.exposure < 1 ?
    '1/' + Math.round(1 / exif.exposure) + ' s' : units(exif.exposure,' s');
  const gps = Number.isFinite(exif.latitude) && Number.isFinite(exif.longitude) ?
    exif.latitude.toFixed(6) + ', ' + exif.longitude.toFixed(6) : null;
  const rows = [
    ['Format', info.format], ['Stored dimensions', info.width + ' × ' + info.height + ' px'],
    ['Camera', exif.camera], ['Lens', exif.lens],
    ['Captured', exif.captured ? [exif.captured, exif.offset].filter(Boolean).join(' ') : null],
    ['EXIF modified', exif.modified], ['Exposure', exp], ['Aperture', exif.fNumber > 0 ? 'f/' + exif.fNumber : null],
    ['ISO', exif.iso], ['Focal length',units(exif.focalLength,' mm')],
    ['Exif orientation',exif.orientation], ['Software',exif.software], ['GPS coordinates',gps || 'Absent from selected EXIF fields']
  ];
  $('metadata').replaceChildren(...rows.filter(([,value]) => value != null && value !== '').flatMap(([label,value]) => {
    const dt = document.createElement('dt'), dd = document.createElement('dd');
    dt.textContent = label;
    dd.textContent = value;
    return [dt, dd];
  }));
}

function canvasSize(canvas, width, height) {
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;
}

function drawOriginal() {
  const canvas = $('original');
  const size = fitSize(photo.bitmap.width, photo.bitmap.height, 760, 470);
  canvasSize(canvas,size.width,size.height);
  const g = canvas.getContext('2d');
  g.clearRect(0,0,size.width,size.height);
  g.drawImage(photo.bitmap,0,0,size.width,size.height);
  const sx = size.width / photo.bitmap.width, sy = size.height / photo.bitmap.height;
  const left = crop.x * sx, top = crop.y * sy, right = (crop.x + crop.width) * sx, bottom = (crop.y + crop.height) * sy;
  g.fillStyle = 'rgba(10,20,15,.53)';
  g.fillRect(0,0,size.width,top);
  g.fillRect(0,bottom,size.width,size.height-bottom);
  g.fillRect(0,top,left,bottom-top);
  g.fillRect(right,top,size.width-right,bottom-top);
  g.strokeStyle = '#ffd367';
  g.lineWidth = 2;
  g.strokeRect(left,top,right-left,bottom-top);
  if (samplePoint) {
    g.beginPath();
    g.arc((samplePoint.x + .5) * sx, (samplePoint.y + .5) * sy, 7, 0, Math.PI * 2);
    g.lineWidth = 4;
    g.strokeStyle = '#17211c';
    g.stroke();
    g.lineWidth = 2;
    g.strokeStyle = '#fff';
    g.stroke();
  }
}

function renderPixels(canvas, width, height, mime, originalTones = false) {
  canvasSize(canvas,width,height);
  const g = canvas.getContext('2d', {willReadFrequently:canvas.id === 'preview'});
  g.clearRect(0,0,width,height);
  const angle = Number($('rotate').value);
  const drawWidth = angle % 180 ? height : width;
  const drawHeight = angle % 180 ? width : height;
  g.save();
  g.translate(width / 2, height / 2);
  if ($('mirror').checked) g.scale(-1, 1);
  g.rotate(angle * Math.PI / 180);
  g.imageSmoothingQuality = 'high';
  g.drawImage(photo.bitmap, crop.x, crop.y, crop.width, crop.height, -drawWidth/2, -drawHeight/2, drawWidth, drawHeight);
  g.restore();
  const settings = adjustments();
  if (!originalTones && Object.values(settings).some(value => value !== 0)) {
    // Process strips to bound the extra pixel buffer on large exports.
    for (let y = 0; y < height; y += 128) {
      const pixels = g.getImageData(0, y, width, Math.min(128, height - y));
      adjustPixels(pixels.data, settings);
      g.putImageData(pixels, 0, y);
    }
  }
  if (mime === 'image/jpeg') {
    g.save();
    g.globalCompositeOperation = 'destination-over';
    g.fillStyle = '#fff';
    g.fillRect(0,0,width,height);
    g.restore();
  }
  return g;
}

function drawHistogram() {
  if (!analysis) return;
  const canvas = $('histogram'), width = canvas.clientWidth, height = canvas.clientHeight;
  if (!width || !height) return;
  const ratio = Math.min(2,window.devicePixelRatio || 1);
  canvasSize(canvas,Math.round(width * ratio),Math.round(height * ratio));
  const g = canvas.getContext('2d');
  g.setTransform(ratio,0,0,ratio,0,0);
  g.clearRect(0,0,width,height);
  const selected = $('channel').value;
  const bins = analysis[selected], max = Math.max(1,...bins);
  g.fillStyle = channels[selected];
  for (let i=0;i<256;i++) {
    const bar = bins[i] / max * (height - 5);
    g.fillRect(i * width / 256,height - bar,width / 256 + .15,bar);
  }
  const percentage = count => (100 * count / analysis.visible).toFixed(1) + '%';
  $('hist-summary').textContent = analysis.visible ?
    'Dark pixels ' + percentage(analysis.shadows) + ' · Bright pixels ' + percentage(analysis.highlights) :
    'The preview is entirely transparent.';
}

function paintSoon() {
  cancelAnimationFrame(pendingPaint);
  pendingPaint = requestAnimationFrame(() => {
    if (!photo) return;
    drawOriginal();
    const size = fitSize(output.width,output.height,760,470);
    const compareTones = $('compare-tones').checked;
    $('preview-heading').textContent = compareTones ? 'Original tones · edits retained for export' : 'Export preview';
    const g = renderPixels($('preview'),size.width,size.height,$('format').value,compareTones);
    analysis = histogram(g.getImageData(0,0,size.width,size.height).data);
    drawHistogram();
    $('export-size').textContent = number.format(output.width) + ' × ' + number.format(output.height) + ' px';
    const sizes = 'Crop ' + number.format(crop.width) + ' × ' + number.format(crop.height) +
      ' px · Export ' + $('export-size').textContent;
    if ($('frame-size').textContent !== sizes) $('frame-size').textContent = sizes;
  });
}

function point(event) {
  const rect = $('original').getBoundingClientRect();
  return {
    x: Math.max(0,Math.min(photo.bitmap.width,(event.clientX - rect.left) * photo.bitmap.width / rect.width)),
    y: Math.max(0,Math.min(photo.bitmap.height,(event.clientY - rect.top) * photo.bitmap.height / rect.height)),
  };
}

function clearSample() {
  samplePoint = null;
  $('art-link').hidden = true;
  $('art-link').removeAttribute('href');
  $('pixel-code').textContent = '';
  $('pixel-swatch').hidden = true;
  $('pixel-swatch').width = 1;
  $('pixel-x').value = $('pixel-y').value = '';
}

// Sample a single original pixel independently of resizing, edits and the crop overlay.
function sampleOriginal(x, y) {
  if (!photo) return;
  x = Math.min(photo.bitmap.width - 1, Math.floor(x));
  y = Math.min(photo.bitmap.height - 1, Math.floor(y));
  samplePoint = {x, y};
  $('pixel-x').value = x;
  $('pixel-y').value = y;
  const swatch = $('pixel-swatch');
  const context = swatch.getContext('2d', {willReadFrequently:true});
  context.clearRect(0, 0, 1, 1);
  context.drawImage(photo.bitmap, x, y, 1, 1, 0, 0, 1, 1);
  const rgba = context.getImageData(0, 0, 1, 1).data;
  const hex = Array.from(rgba.slice(0, 3), n => n.toString(16).padStart(2, '0')).join('').toUpperCase();
  const link = $('art-link');
  link.hidden = swatch.hidden = !rgba[3];
  if (rgba[3]) {
    link.href = 'https://coolcode.ca/arttimeline/#colour=' + hex;
    $('pixel-code').textContent = '#' + hex + (rgba[3] < 255 ? ' · alpha ignored' : '');
    context.fillStyle = '#' + hex;
    context.fillRect(0, 0, 1, 1);
  } else {
    link.removeAttribute('href');
    $('pixel-code').textContent = 'Transparent pixel. Choose another point.';
  }
  drawOriginal();
}

$('sample-colour').addEventListener('click', () => {
  if ($('pixel-x').reportValidity() && $('pixel-y').reportValidity()) {
    sampleOriginal($('pixel-x').valueAsNumber, $('pixel-y').valueAsNumber);
  }
});
for (const id of ['pixel-x', 'pixel-y']) {
  $(id).addEventListener('keydown', event => {
    if (event.key === 'Enter') $('sample-colour').click();
  });
  $(id).addEventListener('input', () => {
    samplePoint = null;
    $('art-link').hidden = $('pixel-swatch').hidden = true;
    $('pixel-code').textContent = '';
    $('art-link').removeAttribute('href');
    if (photo) drawOriginal();
  });
}

function drawDrag(event) {
  if (!start || event.pointerId !== start.id) return;
  const end = point(event);
  if (!start.dragged && Math.hypot(event.clientX - start.clientX, event.clientY - start.clientY) < 4) return;
  start.dragged = true;
  setCrop({x:Math.min(start.x,end.x),y:Math.min(start.y,end.y),width:Math.abs(start.x-end.x),height:Math.abs(start.y-end.y)});
}

function download(blob, fileName) {
  const href = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement('a'), {href, download:fileName});
  a.click();
  setTimeout(() => URL.revokeObjectURL(href), 1000);
}

const safeBase = file => file.name.replace(/\.[^.]+$/, '').replace(/[\\/:*?"<>|]/g,'-') || 'photo';

function showInventory() {
  $('collection').hidden = entries.length < 2;
  const rows = entries.map(({file, meta, error}, index) => {
    const row = document.createElement('tr');
    const filename = row.insertCell();
    if (error) {
      filename.textContent = file.name;
      const message = row.insertCell();
      message.colSpan = 4;
      message.textContent = error;
      return row;
    }
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = file.name;
    button.dataset.index = index;
    button.setAttribute('aria-pressed', 'false');
    button.addEventListener('click', () => load(file, meta));
    filename.append(button);
    for (const value of [meta.width + ' × ' + meta.height, meta.exif.camera,
      [meta.exif.captured, meta.exif.offset].filter(Boolean).join(' '), hasGps(meta) ? 'Present' : 'Absent']) {
      row.insertCell().textContent = value || '—';
    }
    return row;
  });
  $('inventory').replaceChildren(...rows);
  const inspected = entries.filter(entry => entry.meta);
  const gpsCount = inspected.filter(entry => hasGps(entry.meta)).length;
  $('inventory-summary').textContent = inspected.length + ' of ' + entries.length + ' files inspected · ' + gpsCount + ' with EXIF coordinates';
}

async function openFiles(files) {
  if (!files.length) return;
  if (files.length > privacyConfig().maxFiles) {
    status(`Choose up to ${privacyConfig().maxFiles} photos at a time.`, true);
    return;
  }
  clear();
  setPrivacyFiles(files);
  const ticket = batchGeneration;
  $('clear').hidden = false;
  for (const file of files) {
    status('Reading file ' + (entries.length + 1) + ' of ' + files.length + '…');
    const entry = {file};
    try {
      if (file.size > Math.min(maxBytes,privacyConfig().maxFileMiB*1048576)) throw new Error(`Exceeds ${Math.min(48,privacyConfig().maxFileMiB)} MiB.`);
      entry.meta = inspect(await file.arrayBuffer());
    } catch (error) {
      entry.error = error.message || 'Unreadable file.';
    }
    if (ticket !== batchGeneration) return;
    entries.push(entry);
  }
  showInventory();
  const first = entries.find(entry => entry.meta);
  if (first) await load(first.file, first.meta);
  else status(entries.length === 1 ? entries[0].error : 'No supported photos found in this selection.', true);
}

$('choose').addEventListener('click', () => $('file').click());
$('file').addEventListener('change', event => openFiles(Array.from(event.target.files)));
$('clear').addEventListener('click', clear);
// Keep open photos and unsaved adjustments in this tab while trying the shutter.
$('camera-cabinet').addEventListener('click', event => {
  event.currentTarget.target = $('clear').hidden ? '_self' : '_blank';
});
$('inventory-download').addEventListener('click', () => {
  download(new Blob([inventoryCsv(entries)], {type:'text/csv;charset=utf-8'}), 'photo-inventory.csv');
});
$('sample').addEventListener('click', () => {
  clear();
  load(fetch('./earthrise.jpg', {credentials:'omit'}).then(async response => {
    if (!response.ok) throw new Error('Earthrise could not open. Choose a photo from your device.');
    return new File([await response.blob()], 'AS08-14-2383 Earthrise.jpg', {type:'image/jpeg'});
  }));
});
$('drop').addEventListener('dragover', event => {event.preventDefault();$('drop').classList.add('active');});
$('drop').addEventListener('dragleave', () => $('drop').classList.remove('active'));
$('drop').addEventListener('drop', event => {
  event.preventDefault();
  $('drop').classList.remove('active');
  openFiles(Array.from(event.dataTransfer.files));
});
for (const field of cropFields) $(field).addEventListener('change', () => {
  if (photo) setCrop(Object.fromEntries(cropFields.map(id => [id,$(id).valueAsNumber])));
});
for (const field of ['width','height']) $('out-' + field).addEventListener('change', event => {
  const requested = event.target.valueAsNumber;
  writeSize(deriveSize(field,Number.isFinite(requested) ? Math.max(1,Math.min(limitSide,Math.round(requested))) : output[field]));
  paintSoon();
});
$('lock').addEventListener('change', () => {writeSize(deriveSize('width',output.width));paintSoon();});
for (const key of tones) $(key).addEventListener('input', () => {
  $(key + '-value').value = key === 'exposure' ? $(key).value + (Math.abs($(key).valueAsNumber) === 1 ? ' stop' : ' stops') : $(key).value;
  $('compare-tones').checked = false;
  paintSoon();
});
$('reset-tones').addEventListener('click', () => { resetTones(); paintSoon(); });
$('compare-tones').addEventListener('change', paintSoon);
$('mirror').addEventListener('change', paintSoon);
let previousAngle = 0;
$('rotate').addEventListener('change', () => {
  const angle = Number($('rotate').value);
  if ((angle - previousAngle) % 180) {
    writeSize({width:output.height, height:output.width});
    $('portrait').checked = !$('portrait').checked;
    updateFrames(selectedShape);
  }
  previousAngle = angle;
  paintSoon();
});
$('reset').addEventListener('click', resetCrop);
$('format').addEventListener('change', () => {$('quality-label').hidden = $('format').value === 'image/png';paintSoon();});
$('channel').addEventListener('change', drawHistogram);
new ResizeObserver(drawHistogram).observe($('histogram'));
$('original').addEventListener('pointerdown', event => {
  if (!photo || event.button !== 0 || !event.isPrimary) return;
  $('original').setPointerCapture(event.pointerId);
  start = {...point(event),id:event.pointerId,clientX:event.clientX,clientY:event.clientY};
});
$('original').addEventListener('pointermove', drawDrag);
$('original').addEventListener('pointerup', event => {
  drawDrag(event);
  if (start?.id === event.pointerId) {
    if (!start.dragged) sampleOriginal(start.x, start.y);
    start = null;
  }
});
$('original').addEventListener('pointercancel', event => {if (start?.id === event.pointerId) start = null;});

$('hash').addEventListener('click', async () => {
  const selected = photo;
  $('hash').disabled = true;
  $('digest').textContent = 'Calculating…';
  try {
    const digest = await crypto.subtle.digest('SHA-256', await selected.file.arrayBuffer());
    selected.digest = Array.from(new Uint8Array(digest), value => value.toString(16).padStart(2,'0')).join('');
    if (selected === photo) $('digest').textContent = 'SHA-256 ' + selected.digest;
  } catch {
    if (selected === photo) $('digest').textContent = 'This browser could not hash the photo.';
  } finally {
    if (selected === photo) $('hash').disabled = false;
  }
});

$('report').addEventListener('click', () => {
  const {meta, file, bitmap, digest} = photo;
  const report = {file:file.name,bytes:file.size,sha256:digest || null,...meta,
    displayedPixels:{width:bitmap.width,height:bitmap.height}, crop, output, edits:{...adjustments(),rotationDegrees:Number($('rotate').value),mirror:$('mirror').checked}};
  download(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}),safeBase(file) + '-report.json');
});

$('export').addEventListener('click', async () => {
  if (!photo || exporting) return;
  exporting = true;
  $('export').disabled = true;
  const selectedFile = photo.file;
  const canvas = document.createElement('canvas');
  const type = $('format').value, fileName = safeBase(photo.file), quality = Number($('quality').value) / 100;
  try {
    renderPixels(canvas,output.width,output.height,type);
    let blob = await new Promise(resolve => canvas.toBlob(resolve,type,quality));
    if (!blob || blob.type !== type) throw new Error('The browser could not encode the requested format.');
    blob=await cleanEncodedExport(blob);
    await verifyExport(selectedFile,blob);
    if(photo?.file!==selectedFile)return;
    status('Export verified: metadata containers removed. The comparison includes original and output hashes.');
    download(blob,fileName + '-clean.' + (type === 'image/png' ? 'png' : 'jpg'));
  } catch (error) {
    status(error.message + ' Try a smaller export.',true);
  } finally {
    canvas.width = 1;
    exporting = false;
    $('export').disabled = false;
  }
});

// Use the same pixel renderer as Download. The full-resolution edited copy
// exists only while this same-origin view is open.
const desk = $('proof-desk');
desk.addEventListener('close', () => {
  $('proof-body').replaceChildren();
  $('proof').disabled = false;
});
$('proof').addEventListener('click', () => {
  if (!photo || desk.open) return;
  const original = photo;
  const paper = {'3:2':'4x6','7:5':'5x7','5:4':'8x10','1:1':'4x4'}[selectedShape] || '4x6';
  const frame = document.createElement('iframe');
  frame.title = 'Measure trim and preview the current edit';
  frame.src = './printproof/';
  frame.addEventListener('load', async () => {
    if (!desk.open || !frame.isConnected || photo !== original) return;
    const canvas = document.createElement('canvas');
    try {
      renderPixels(canvas,output.width,output.height,'image/jpeg');
      await frame.contentWindow.useEditedPhoto(canvas,paper);
    } catch {
      if (frame.isConnected) {
        desk.close();
        status('Could not open this print preview. Try a smaller export size.', true);
      }
    } finally {
      canvas.width = 1;
    }
  }, {once:true});
  $('proof').disabled = true;
  desk.showModal();
  $('proof-body').replaceChildren(frame);
});
