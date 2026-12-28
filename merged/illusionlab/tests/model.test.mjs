import test from 'node:test';
import assert from 'node:assert/strict';
import {bounds,fields,project,reviewScenes,validate,parse,share,solve,unit,unitsPerDisplay} from '../web/model.mjs';
import {scenes} from '../web/config.mjs';

const base=scenes[0];
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,a+' != '+b);

test('level camera matches the illustrated lighthouse example',()=>{
  const p=project(base);
  close(p.ratio,1);
  close(p.contact,1.386);
  close(p.contactAngle,-1.069397021);
  close(p.frameHeight,.4);
  close(p.spanX*1.5,p.frameHeight);
  close(p.topY-p.bottomY,p.frameHeight);
  close(p.verticalField,33.39848846798724);
  assert.ok(p.fits);
  assert.equal(p.fit,48);
});

test('moving the far subject and solving both ways use distances from the lens',()=>{
  const further={...base,far:150};
  close(project(further).ratio,.5);
  close(solve(further,'near'),1.5);
  close(solve(further,'far'),75);
  close(solve({...further,goal:2},'near'),3);
  close(solve({...further,goal:2},'far'),37.5);
  assert.equal(solve({...base,height:.18},'near'),null);
  assert.equal(solve({...base,height:.1},'far'),null);
  assert.throws(()=>solve(base,'other'));
});

test('zoom never changes scale or alignment, and cropping is detected on each axis',()=>{
  const p=project(base), q=project({...base,zoom:100});
  close(p.ratio,q.ratio); close(p.contact,q.contact);
  assert.equal(q.fits,false);
  assert.ok(project({...base,zoom:q.fit}).fits);
  for(const fields of [{base:-50},{base:150},{width:175}]){
    const m=project({...base,...fields});
    assert.equal(m.fits,false);
    if(m.fit) assert.ok(project({...base,...fields,zoom:m.fit}).fits);
  }
  assert.equal(project({...base,far:1}).fit,null);
});

test('edge alignment follows the elevation ray with a raised or lowered base',()=>{
  for(const y of [-15,0,1.4,10]){
    const p=project({...base,base:y});
    close((p.contact-base.eye)/base.near,(y-base.eye)/base.far);
    close(Math.tan(p.contactAngle*Math.PI/180),(y-base.eye)/base.far);
    close(Math.tan(p.topAngle*Math.PI/180),(y+base.height-base.eye)/base.far);
  }
});

test('conversion and changes of units preserve the physical setup',()=>{
  close(12*unitsPerDisplay('width',true),30.48);
  close(10*unitsPerDisplay('eye',true),3.048);
  for(const key of fields)close(unitsPerDisplay(key,false),1);
  for(const imperial of [true,false]){
    assert.equal(unit('zoom',imperial),'mm');
    close(unitsPerDisplay('goal',imperial),1);
    for(const s of scenes)assert.deepEqual(parse(share(s,imperial),scenes),{state:s,imperial});
  }
});

test('bounds, duplicate names, impossible orders and malformed shared links fail safely',()=>{
  for(const key of fields){
    for(const n of [NaN,Infinity,-Infinity,bounds[key][0]-1,bounds[key][1]+1]){
      assert.throws(()=>project({...base,[key]:n}));
    }
  }
  assert.equal(validate({...base,near:base.far}),'order');
  assert.throws(()=>reviewScenes([base,base]));
  for(const s of ['#scene=unknown','#scene=coast&eye=','#scene=coast&zoom=13.25','#scene=coast&far=0','#scene=mug&width=NaN','#scene=coast&near=80']){
    assert.equal(parse(s,scenes),null);
  }
});

test('an extra scene and its own starting values work without changing the indexes',()=>{
  const extra={...base,id:'clock',label:'Clock',art:'custom',height:2,far:6};
  const list=reviewScenes([...scenes,extra]);
  const state=parse('#scene=clock',list).state;
  assert.deepEqual(state,extra);
  close(project(state).ratio,2*.75/(6*.18));
  for(const scene of scenes)assert.ok(project(scene).fits);
});

test('the width spans both halves of a centred 36 mm frame with a 5% margin on each side',()=>{
  const custom=scenes.find(s=>s.id==='custom');
  assert.equal(project(custom).fit,135);
  for(const width of [1,15,27,40,70,160,270,300]){
    const shot={...custom,width};
    const f=project(shot).fit;
    let expected=null;
    for(let zoom=12;zoom<=150;zoom++){
      const p=project({...shot,zoom});
      if(p.spanX<=.9+1e-10 && p.topY<=.95+1e-10 && p.bottomY>=.05-1e-10) expected=zoom;
    }
    assert.equal(f,expected);
  }
});

import {puzzles} from '../web/config.mjs';
import {puzzleAnswer} from '../web/model.mjs';
test('all six challenges start unsolved and can be completed on the provided sliders',()=>{
  assert.equal(puzzles.length,6);
  for(const task of puzzles){
    const state={...scenes.find(s=>s.id===task.id),...task.start};
    const solution=puzzleAnswer(task,state);
    assert.notEqual(solution,state[task.key]);
    assert.ok(solution>=task.min&&solution<=task.max);
    close((solution-task.min)/task.step,Math.round((solution-task.min)/task.step));
    const p=project({...state,[task.key]:solution});
    assert.ok(p.fits);
    if(task.kind==='width')close(p.spanX,.25);
    else if(task.kind==='contact')assert.ok(Math.abs(p.contact-task.target)<=task.step/2);
    else if(task.kind==='fit')assert.equal(solution,p.fit);
    else close(p.ratio,task.target);
  }
});
