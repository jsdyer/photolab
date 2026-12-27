import assert from 'node:assert/strict';
import test from 'node:test';
import { paper, placement, presets, mm, px } from '../web/model.mjs';
import { exampleTrim, sizes, limits } from '../web/config.mjs';
import { crc32, withDensity } from '../web/export.mjs';

const orig = {width:6, height:4, extra:1, trim:exampleTrim, colour:'#ffffff'};
const plain = {...orig, extra:0, trim:{top:0,right:0,bottom:0,left:0}};

test('4 × 6 at 300 ppi, millimetres and asymmetrical trim', () => {
  const p=paper(orig);
  assert.equal(p.width,1800);
  assert.equal(p.height,1200);
  assert.deepEqual(p.visible, {x:12,y:24,w:1752,h:1152});
  assert.deepEqual(p.inset, {x:24,y:36,w:1728,h:1128});
  assert.equal(px(25.4),300);
  assert.equal(mm(300),25.4);
});
test('centred full bleed, trim, added border and resolution', () => {
  const p=placement(orig,1800,1200);
  assert.equal(p.loss.toFixed(1),'6.6');
  assert.deepEqual(p.padded, {x:42,y:36,w:1692,h:1128});
  assert.equal(p.border.top.toFixed(1),'1.0');
  assert.equal(p.border.left.toFixed(1),'2.5');
  assert.equal(p.ppi,319);
  assert.equal(placement(plain,1800,1200).loss,0);
  assert.deepEqual(placement(plain,320,320).padded,{x:300,y:0,w:1200,h:1200});
  assert.equal(placement(plain,320,320).loss.toFixed(1),'33.3');
});
test('custom paper sizes beyond configuration and multiple aspect ratios', () => {
  const all=[...sizes,[3.75,8.45],[limits.minInch,limits.maxInch]];
  for (const [a,b] of all) {
    for (const [width,height] of [[a,b],[b,a]]) {
      for (const [w,h] of [[4000,2000],[100,901],[999,999]]) {
        const {padded,filled,inset,loss}=placement({...orig,width,height},w,h);
        assert.ok(padded.x>=inset.x && padded.y>=inset.y);
        assert.ok(padded.w+padded.x<=inset.x+inset.w);
        assert.ok(padded.h+padded.y<=inset.y+inset.h);
        assert.ok(filled.x<=0 && filled.y<=0);
        assert.ok(loss>=0 && loss<=100);
      }
    }
  }
});
test('settings never allow negative, missing or oversized values', () => {
  for (const extra of [-1,NaN,Infinity,limits.maxExtra+1]) assert.throws(()=>paper({...orig,extra}));
  assert.throws(()=>paper({...orig,trim:{}}));
  assert.throws(()=>paper({...orig,width:1}));
  assert.throws(()=>placement(orig,0,100));
  assert.throws(()=>presets('{"other":null}'));
  assert.throws(()=>presets('[{"name":"unsafe","trim":{}}]'));
  const sample={name:'Custom',...orig,width:4.25};
  assert.deepEqual(presets(JSON.stringify([sample])),[sample]);
});
test('stored ZIP checksums and JFIF metadata are standards-compatible', () => {
  assert.equal(crc32(new TextEncoder().encode('123456789')),0xcbf43926);
  const flat = withDensity(new Uint8Array([255,216,255,217]),300);
  assert.deepEqual([...flat.slice(13,18)],[1,1,44,1,44]);
  assert.equal(flat.length,22);
  const updated=withDensity(flat,96);
  assert.equal(updated.length,22);
  assert.equal(updated[15],96);
});
