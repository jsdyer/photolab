export const bounds = {
  width:[0.1,10000], near:[0.01,10000], height:[0.01,10000], far:[0.02,100000],
  eye:[0,100], base:[-10000,10000], zoom:[12,150], goal:[0.1,8]
};
export const fields = Object.keys(bounds);

export function validate(values) {
  for(const key of fields){
    const v=values[key], [low,high]=bounds[key];
    if (!Number.isFinite(v) || v<low || v>high) return key;
  }
  if(!Number.isInteger(values.zoom))return 'zoom';
  return values.far>values.near ? null : 'order';
}

export function reviewScenes(list){
  const ids = new Set();
  if(!Array.isArray(list) || !list.length) throw Error('Missing scenes');
  for(const s of list){
    if(typeof s.id!=='string' || !/^[a-z][a-z0-9-]*$/.test(s.id) || ids.has(s.id) ||
       !['coast','hiker','tree','cone','bottle','spoon','custom'].includes(s.art) ||
       ['label','title','cue'].some(k=>typeof s[k]!=='string'||!s[k].trim()) || validate(s)){
      throw Error('Invalid or duplicate scene');
    }
    ids.add(s.id);
  }
  return list;
}

export function unit(key, imperial) {
  if(key==='goal') return '×';
  if(key==='zoom') return 'mm';
  if(key==='width') return imperial?'in':'cm';
  return imperial?'ft':'m';
}

export function unitsPerDisplay(key, imperial){
  return !imperial || key==='goal' || key==='zoom' ? 1 : key==='width'?2.54:0.3048;
}

const degrees = radians=>radians*180/Math.PI;
export function project(values){
  const invalid = validate(values);
  if(invalid) throw RangeError(invalid);
  const {width,near,height,far,eye,base,zoom,goal}=values;
  const w=width/100;
  const rise=base-eye;
  const contact=eye+near*rise/far;
  const top=(rise+height)/far, bottom=rise/far;
  const ratio=height*near/(w*far);
  // On a level 36 × 24 mm frame. Vertical fractions measured from its bottom edge.
  const topY=.5+top*zoom/24, bottomY=.5+bottom*zoom/24;
  const spanX=zoom*w/(near*36);
  // Limit the guide width and both subject endpoints to the central 90% of the frame.
  const fit=Math.floor(Math.min(150,32.4*near/w,10.8/Math.max(Math.abs(bottom),Math.abs(top)))+1e-9);
  return {
    ratio, contact, topY, bottomY, spanX,
    frameHeight:zoom*height/(far*24),
    contactAngle:degrees(Math.atan(bottom)), topAngle:degrees(Math.atan(top)),
    verticalField:degrees(2*Math.atan(12/zoom)), horizontalField:degrees(2*Math.atan(18/zoom)),
    nearMatch:goal*w*far/height, farMatch:height*near/(goal*w),
    fits:topY<=1+1e-10 && bottomY>=-1e-10 && spanX<=1+1e-10,
    fit:fit>=12 ? fit : null
  };
}

export function solve(values, key) {
  const p=project(values);
  if(!['near','far'].includes(key)) throw RangeError('distance');
  const answer=Number(p[key+'Match'].toPrecision(12));
  if(validate({...values,[key]:answer})) return null;
  return answer;
}

// A link contains only the reviewed scene ID, units and explicitly shared numbers.
export function share(state, imperial){
  const params=new URLSearchParams({scene:state.id});
  if(imperial) params.set('units','ft');
  for(const key of fields)params.set(key,String(state[key]));
  return '#'+params;
}
export function parse(hash, list){
  const params=new URLSearchParams(hash.replace(/^#/,''));
  const scene=list.find(s=>s.id===params.get('scene'));
  if(!scene)return null;
  const state={...scene};
  for(const key of fields){
    if(!params.has(key))continue;
    const raw=params.get(key);
    if(!/^-?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(raw)) return null;
    state[key]=Number(raw);
  }
  if(validate(state))return null;
  return {state,imperial:params.get('units')==='ft'};
}

// Solve each exercise using the same projection as the shot card, including the lens limit.
export function puzzleAnswer(q,state){
  const shot=project(state);
  if(q.kind==='fit')return shot.fit;
  if(q.kind==='width')return Math.round(9*state.near/(state.width/100));
  if(q.kind==='contact'){
    const fraction=state.near/state.far;
    const eye=(q.target-fraction*state.base)/(1-fraction);
    return Number((q.min+q.step*Math.round((eye-q.min)/q.step)).toPrecision(12));
  }
  if(q.key==='width')return Number((100*state.height*state.near/(state.far*q.target)).toPrecision(12));
  return solve({...state,goal:q.target},q.key);
}
