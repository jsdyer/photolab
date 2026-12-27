import { limits } from './config.mjs';
import { mm, px, placement, paper } from './model.mjs';

function prepare(canvas, width, height) {
  canvas.width = width;
  canvas.height = height;
  const g = canvas.getContext('2d');
  if (!g) throw new Error('Canvas unavailable. Try a smaller size.');
  g.imageSmoothingQuality = 'high';
  return g;
}

function path(g, points, fill) {
  g.fillStyle = fill;
  g.beginPath();
  for (const [x,y] of points) g.lineTo(x,y);
  g.closePath();
  g.fill();
}

// Original graphic for the sample photo and orientation marker on the print.
function coast(g, width, height) {
  g.save();
  g.fillStyle = '#ffc545';
  g.fillRect(0,0,width,height);
  const unit = Math.min(width, height);
  g.fillStyle = '#fff7cc';
  g.beginPath();
  g.arc(width * .7, height * .42, unit * .31, 0, Math.PI * 2);
  g.fill();
  g.scale(width/1000,height/660);
  path(g, [[0,154],[76,192],[138,186],[220,237],[310,250],[452,326],
    [578,345],[733,370],[1000,350],[1000,660],[0,660]], '#fa6b40');
  path(g, [[0,235],[147,266],[200,300],[257,294],[410,359],[470,370],
    [610,404],[710,398],[880,353],[940,311],[1000,290],[1000,660],[0,660]], '#b84455');
  g.fillStyle = '#2854aa';
  g.fillRect(0,420,1000,240);
  for (let i=0; i<32; i++) {
    g.fillStyle = i%2 ? '#ffc545' : '#f8e7bd';
    g.fillRect(650+Math.sin(i*5.2)*50,423+i*7,90+Math.cos(i*4.3)*24,3);
  }
  path(g,[[0,347],[75,361],[127,354],[148,368],[214,362],[287,389],[378,394],
    [420,421],[453,494],[490,540],[569,596],[590,660],[0,660]],'#112953');
  g.fillStyle = '#111c3d';
  g.fillRect(262,239,42,41);
  path(g,[[235,383],[331,399],[308,278],[258,278]],'#fff7d5');
  path(g,[[247,333],[319,333],[313,302],[254,302]],'#ec3823');
  g.fillStyle='#fff7d5';
  g.fillRect(270,245,26,23);
  g.fillStyle='#111c3d';
  g.fillRect(249,270,68,9);
  path(g,[[249,239],[283,212],[317,239]],'#111c3d');
  for (const [x,y,w] of [[820,519,57],[891,452,32],[530,482,24]]) {
    path(g,[[x,y],[x+w,y],[x+w,y-w*1.5]],'#fff7d5');
    path(g,[[x+w*1.1,y],[x+w*1.7,y],[x+w*1.1,y-w]],'#ffad47');
    path(g,[[x-w*.1,y+5],[x+w*1.8,y+5],[x+w*1.5,y+14],[x+w*.1,y+14]],'#112953');
  }
  g.restore();
}

export function demo() {
  const image = document.createElement('canvas');
  const g = prepare(image, 1800,1200);
  coast(g, image.width,image.height);
  g.fillStyle = '#fff7d5';
  g.font = 'bold 64px Georgia, serif';
  g.fillText('Atlantic coast',35,1160);
  return image;
}

function gauge(g, length, name) {
  const count = limits.maxTrim + 1;
  const spacing = Math.min((length-32)/count, 10);
  g.save();
  g.translate(length/2,0);
  g.textAlign = 'center';
  for (let i=0;i<count;i++) {
    const x = (i-limits.maxTrim/2)*spacing;
    // The outer edge of each black bar is its numbered distance from the sheet edge.
    g.fillStyle = '#bbc0c5';
    g.fillRect(x-.075,i+.8,.15,limits.maxTrim+.4-i);
    g.fillStyle = '#0a0a0a';
    g.fillRect(x - spacing*.37, i, spacing*.74, .8);
    g.font = 'bold 2.75px Arial, sans-serif';
    g.fillText(i,x,limits.maxTrim+4);
  }
  g.fillStyle = '#18274c';
  g.font = 'bold 2.5px Arial, sans-serif';
  g.fillText(name + '   /   mm',0,limits.maxTrim+7.6);
  g.restore();
}

export function chart(canvas, setup) {
  const page = paper(setup);
  const g = prepare(canvas, page.width,page.height);
  const w = mm(page.width), h = mm(page.height);
  g.scale(px(1),px(1));
  g.fillStyle = '#fff';
  g.fillRect(0,0,w,h);
  g.save();
  for (const [length, name] of [[w,'TOP'],[h,'RIGHT'],[w,'BOTTOM'],[h,'LEFT']]) {
    gauge(g,length,name);
    g.translate(length,0);
    g.rotate(Math.PI/2);
  }
  g.restore();
  const inset = limits.maxTrim + 9;
  const width = w - 2*inset, height = h - 2*inset;
  const scale = Math.min(1,width/65,height/46);
  g.translate(inset, inset);
  coast(g,width,height-15*scale);
  g.fillStyle = '#112953';
  g.fillRect(0,height-15*scale-.05,width,15*scale+.05);
  g.textAlign = 'center';
  g.fillStyle = '#fff';
  g.font = 'bold ' + (5.4*scale) + 'px Arial, sans-serif';
  g.fillText('PRINT PROOF',width/2,height-8*scale);
  g.font = 'bold ' + (2.95*scale) + 'px Arial, sans-serif';
  g.fillStyle = '#ffd46a';
  g.fillText(setup.width+' × '+setup.height+' in    /    First whole bar per edge',width/2,height-3*scale);
  return page;
}

export function previewMask(canvas, visible) {
  const g = canvas.getContext('2d');
  g.save();
  g.resetTransform();
  g.beginPath();
  g.rect(0,0,canvas.width,canvas.height);
  g.rect(visible.x,visible.y,visible.w,visible.h);
  g.clip('evenodd');
  g.fillStyle = 'rgba(238,53,31,.59)';
  g.fillRect(0,0,canvas.width,canvas.height);
  g.restore();
}
export function photo(canvas, source, setup, view='jpeg') {
  const p = placement(setup, source.width, source.height);
  const g = prepare(canvas,p.width,p.height);
  g.fillStyle = setup.colour;
  g.fillRect(0,0,p.width,p.height);
  const d = view === 'fill' ? p.filled : p.padded;
  g.drawImage(source,d.x,d.y,d.w,d.h);
  if (view !== 'jpeg') previewMask(canvas,p.visible);
  return p;
}
