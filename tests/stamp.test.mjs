import test from 'node:test';
import assert from 'node:assert/strict';
import {catalogue,filename,inside,inventory,physical,postmark,readGauge,separate} from '../web/stamp-tray/model.mjs';

function bitmap(width,height,colour=0) {
  const data=new Uint8ClampedArray(width*height*4);
  function square(x,y,w,h,value) {
    for(let row=y;row<y+h;row++)for(let col=x;col<x+w;col++){
      data.set([value,value,value,255],4*(row*width+col));
    }
  }
  square(0,0,width,height,colour);
  return {width,height,data,square};
}
test('Detection fills ink islands, rejects a long ruler and accepts a seventh stamp on either backing',()=>{
  for(const light of [false,true]){
    const dark=light?255:0,paper=255-dark, scan=bitmap(640,360,dark);
    for(let k=0;k<7;k++){
      const x=35+154*(k%4), y=15+128*Math.floor(k/4);
      scan.square(x,y,104,108,paper);
      scan.square(x+5,y+5,94,98,dark);
      scan.square(x+10,y+10,86,80,paper);
    }
    scan.square(10,285,580,36,paper);
    const {boxes}=separate(scan,.5,90,light);
    assert.equal(boxes.length,7);
    assert.equal(boxes[0].angle,0);
    assert.ok(inside(boxes[0],170,140));
    assert.ok(!inside(boxes[0],420,140));
    assert.equal(physical(boxes[0],10),'21.4 × 22.2 mm');
    assert.equal(physical(boxes[0],0),'');
  }
});
test('Check known perforation spacing at two resolutions and withhold on short or irregular edges',()=>{
  for(const ppm of [10,20]){
    const page=bitmap(30*ppm,24*ppm,240);
    const step=ppm*2, r=ppm/2;
    for(let x=ppm;x<page.width;x+=step){
      for(let k=-r;k<=r;k++)page.square(x+k,0,1,Math.floor(Math.sqrt(r*r-k*k)),3);
    }
    const gauge=()=>readGauge(page,'top',false,90,ppm);
    assert.equal(gauge().value,10);
    assert.equal(gauge().holes.length,13); // Edge clipping excludes the two outermost holes.
    assert.equal(readGauge(page,'top',false,90,0),null);
    assert.equal(readGauge(page,'left',false,90,ppm),null);
    page.square(ppm*12,0,ppm*2,ppm,240);
    assert.equal(gauge(),null);
    page.square(ppm*6,0,page.width-ppm*6,ppm,240);
    assert.equal(gauge(),null);
  }
});
test('Only the cancellation goes to the finder. Exports preserve notes and avoid formula cells and path segments',()=>{
  assert.equal(postmark('Langley Prairie','1911-05-17'),'https://coolcode.ca/postmarkplaces/?name=Langley+Prairie&date=1911-05-17#finder');
  assert.equal(postmark('','1911-05-17'),'');
  for (const invalid of ['2024-05-30','1911-02-29','1500','1911-13']) {
    assert.equal(postmark('Dartmouth',invalid),'https://coolcode.ca/postmarkplaces/?name=Dartmouth#finder');
  }
  const item={id:'item',label:'../Pêlly/',office:'Murrayville',date:'1912',size:'23 × 25 mm',notes:' =x & "y"',checked:true,top:12,side:'',x:1,y:2,w:300,h:500,angle:-3.2};
  item.file=filename(2,item.label);
  assert.equal(item.file,'003-pelly.png');
  const csv=inventory([item]);
  assert.ok(csv.includes('"\' =x & ""y"""'));
  assert.ok(csv.includes('"-3.2"'));
  const data=catalogue([item]);
  assert.equal(data.version,1);
  assert.equal(data.entries[0].kind,'Stamp');
  assert.equal(data.entries[0].year,'');
  assert.ok(data.entries[0].note.includes('1912'));
});
