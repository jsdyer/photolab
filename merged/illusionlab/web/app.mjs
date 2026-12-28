import {saveCard} from './card.mjs';
import {bounds, fields, parse, project, puzzleAnswer, reviewScenes, share, solve, unit, unitsPerDisplay, validate} from './model.mjs';
import {scenes,puzzles} from './config.mjs';

const $=id=>document.getElementById(id);
const write=(id,value)=>$(id).textContent=value;
const point=(x,y)=>'translate('+x+' '+y+')';
const path=(id,d)=>$(id).setAttribute('d',d);
const number=(x,places=2)=>String(+x.toFixed(places));
const readable=x=>x!==0 && Math.abs(x)<.001 ? Number(x.toPrecision(3)).toString() : number(x,3);
const labels={width:'Width',near:'Near distance',height:'Height',far:'Far distance',eye:'Lens height',base:'Far base',zoom:'Focal length',goal:'Target ratio'};
const names={coast:['Palm length','Tower height'], hiker:['Mug diameter','Hiker height'],tree:['Book width','Tree height'],cone:['Cone width','Peak height'],bottle:['Mouth width','Tower height'],spoon:['Bowl width','Balloon height'],custom:['Prop width','Subject height']};
let active, imperial=false, showingPlan=false;
const value=(key,v=active[key])=>Number((v/unitsPerDisplay(key,imperial)).toPrecision(9));
const measure=(key,v)=>readable(value(key,v))+' '+unit(key,imperial);
const metres=v=>measure('near',v);
function angle(v){
  return Math.abs(v)<.005 ? 'Level' : number(v,2)+'°';
}
let task = null, freeState = null, shown = false;
const completed = new Set();
const planControl = document.querySelector('.range');
const svgNS='http://www.w3.org/2000/svg';
const sceneById=id=>scenes.find(s=>s.id===id);
const backdrop=art=>art==='custom'?'coast':art;
function swatch(scene){
  const svg=document.createElementNS(svgNS,'svg');
  svg.setAttribute('aria-hidden','true');
  svg.setAttribute('viewBox','0 0 900 600');
  svg.setAttribute('preserveAspectRatio','xMidYMid slice');
  const use=(name,transform)=>{
    const node=document.createElementNS(svgNS,'use');
    node.setAttribute('href','#'+name);
    if(transform)node.setAttribute('transform',transform);
    svg.append(node);
  };
  use(backdrop(scene.art)+'-land');
  use(scene.art+'-subject','translate(450 352) scale(3.1)');
  use(scene.art+'-prop','translate(450 352) scale(3.1)');
  return svg;
}
function setPuzzle(item){
  if(!task)freeState={...active};
  task=item;
  shown=false;
  closeReference();
  view(false);
  $('planner').classList.add('playing');
  $('presets').querySelector('[data-preset="custom"]').hidden=true;
  $('puzzle').hidden=$('taskcontrol').hidden=false;
  document.querySelector('.settings').hidden=planControl.hidden=$('align').hidden=true;
  write('mode-label','Choose a challenge');
  write('challenges','Back to planner');
  $('challenges').setAttribute('aria-pressed','true');
  write('reset','Try again');
  const index=puzzles.indexOf(task);
  write('round','Challenge '+(index+1)+' of '+puzzles.length);
  write('puzzle-title',task.title);
  write('aim',task.brief+(task.kind==='contact'?' Its lip is '+metres(task.target)+' above the ground.':''));
  write('clue',task.clue);
  $('puzzle-hint').setAttribute('aria-expanded','false');
  $('clue').hidden=true;
  write('next',index===puzzles.length-1?'First challenge ↺':'Next challenge →');
  $('safe-frame').setAttribute('visibility',task.kind==='fit'?'visible':'hidden');
  const start={...sceneById(task.id),...task.start};
  const slider=$('attempt');
  slider.min=task.min;slider.max=task.max;slider.step=task.step;slider.value=start[task.key];
  write('low',measure(task.key,task.min));
  write('high',measure(task.key,task.max));
  write('attempt-key',({far:'Hiker distance',width:'Spoon width',near:'Palm distance'})[task.key]||labels[task.key]);
  select(start);
}
function leavePuzzle(keep){
  if(!task)return;
  const plan=keep?{...active}:freeState;
  task=null;freeState=null;
  $('planner').classList.remove('playing');
  $('presets').querySelector('[data-preset="custom"]').hidden=false;
  $('puzzle').hidden=$('taskcontrol').hidden=true;
  document.querySelector('.settings').hidden=planControl.hidden=$('align').hidden=false;
  write('mode-label','Choose a scene');
  write('challenges','Try 6 challenges');
  $('challenges').setAttribute('aria-pressed','false');
  write('reset','Reset scene');
  $('safe-frame').setAttribute('visibility','hidden');
  view(false);select(plan);
}
function scorePuzzle(p){
  if(!task)return;
  const current=active[task.key], answer=puzzleAnswer(task,active);
  const delta=answer-current;
  const solved=Math.abs(delta)<task.step*.25;
  const higher=delta>0;
  const result=measure(task.key,current);
  $('attempt').setAttribute('aria-valuetext',result);
  write('attempt-value',result);
  let score='';
  if(task.kind==='width')score=number(p.spanX*100,2)+'% of the frame · ';
  if(task.kind==='fit')score=number((1-p.topY)*100,2)+'% top margin · ';
  if(task.kind==='ratio')score=readable(p.ratio)+'× · ';
  if(task.kind==='contact')score='Edge at '+metres(p.contact)+' · ';
  const tip={near:higher?'Move your hand farther away.':'Bring your hand closer.',
    far:higher?'Move the hiker farther away.':'Bring the hiker closer.',
    zoom:higher?'Zoom in.':'Zoom out.',eye:higher?'Raise the lens.':'Lower the lens.',
    width:higher?'Choose a wider spoon.':'Try a narrower spoon.'};
  if(solved&&!shown)completed.add(task.id);
  write('signal',score+(solved?(shown?'Answer shown.':'You got it!'):tip[task.key]));
  $('signal').classList.toggle('correct',solved);
  $('solution').hidden=!solved;
  $('reveal').disabled=solved;
  write('summary',shown?'The setting is '+result+'.':'You found the setting at '+result+'.');
  write('lesson',task.takeaway);
  write('progress',completed.size===puzzles.length?'All six solved!':completed.size+' of '+puzzles.length+' solved');
  for(const button of $('presets').children)button.classList.toggle('solved',completed.has(button.dataset.preset));
}
function changeAttempt(){
  if(!task)return;
  active[task.key]=$('attempt').valueAsNumber;
  $(task.key).value=value(task.key);
  render();
}
function puzzleInit(){
  $('challenges').onclick=()=>{
    if(task){leavePuzzle(false);return;}
    if(validate(active)){warn('Correct the measurements or reset the scene first.');$('error').scrollIntoView({block:'center'});return;}
    setPuzzle(puzzles.find(q=>q.id===active.id)||puzzles[0]);
  };
  $('attempt').oninput=changeAttempt;
  $('next').onclick=()=>{
    setPuzzle(puzzles[(puzzles.indexOf(task)+1)%puzzles.length]);
    if(matchMedia('(max-width:810px)').matches)$('puzzle-title').scrollIntoView({block:'start'});
  };
  $('take').onclick=()=>{leavePuzzle(true);$('preview').scrollIntoView({block:'start'});};
  $('reveal').onclick=()=>{
    shown=true;
    $('attempt').value=puzzleAnswer(task,active);
    changeAttempt();
  };
  $('puzzle-hint').onclick=()=>{
    $('clue').hidden=!$('clue').hidden;
    $('puzzle-hint').setAttribute('aria-expanded',String(!$('clue').hidden));
  };
}

let imageUrl='', referenceRequest=0;
const defaultPhotoText=$('photo-note').textContent;
function updateReference(){
  const visible=!!imageUrl&&!showingPlan&&!$('photo-controls').hidden;
  $('reference').hidden=!visible;
  $('preview').classList.toggle('with-reference',visible);
  $('preview').style.setProperty('--overlay',Number($('opacity').value)/100);
  $('remove-photo').hidden=$('strength').hidden=!imageUrl;
  write('pick-photo',imageUrl?'Change photo':'Choose a photo');
}
function removeReference(){
  referenceRequest++;
  if(imageUrl)URL.revokeObjectURL(imageUrl);
  imageUrl='';
  $('reference').removeAttribute('src');
  $('opacity').value=65;
  write('photo-note',defaultPhotoText);
  updateReference();
}
function closeReference(){
  removeReference();
  $('photo-controls').hidden=true;
  $('align').setAttribute('aria-pressed','false');
}
function photoInit(){
  $('align').onclick=()=>{
    if(!$('photo-controls').hidden){closeReference();return;}
    $('align').setAttribute('aria-pressed','true');
    $('photo-controls').hidden=false;
    view(false);render();
  };
  $('remove-photo').onclick=removeReference;
  $('pick-photo').onclick=()=>$('photo-file').click();
  $('opacity').oninput=updateReference;
  $('photo-file').onchange=async e=>{
    const file=e.target.files[0];
    e.target.value='';
    if(!file)return;
    const request=++referenceRequest;
    if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>20*1024*1024){
      write('photo-note','Choose a JPEG, PNG or WebP up to 20 MB.');return;
    }
    const url=URL.createObjectURL(file);
    try{
      const img=new Image();
      img.src=url;
      await img.decode();
      if(request!==referenceRequest)return;
      if(imageUrl)URL.revokeObjectURL(imageUrl);
      imageUrl=url;
      $('reference').src=url;
      view(false);
      write('photo-note','Local photo · centred 3:2 crop. Match the lens and horizon. The photo is excluded from setup links and saved diagrams.');
    }catch{
      if(request===referenceRequest)write('photo-note','Could not read that image. Try a smaller JPEG, PNG or WebP.');
    }finally{
      if(imageUrl!==url)URL.revokeObjectURL(url);
    }
  };
}

function drawPhoto(p) {
  $('land').setAttribute('href','#'+backdrop(active.art)+'-land');
  const y=600*(1-p.bottomY), top=600*(1-p.topY);
  const width=900*p.spanX;
  const prop=$('scene-prop'), subject=$('scene-subject');
  prop.setAttribute('href','#'+active.art+'-prop');
  subject.setAttribute('href','#'+active.art+'-subject');
  prop.setAttribute('transform',point(450,y)+' scale('+(width/100)+')');
  subject.setAttribute('transform',point(450,y)+' scale('+6*p.frameHeight+')');
  const vertical='M450 '+top+'V'+y+'m-13 0h26M437 '+top+'h26';
  const horizontal='M'+(450-width/2)+' '+y+'h'+width+'m0-13v26M'+(450-width/2)+' '+(y-13)+'v26';
  path('span',horizontal);
  path('rise',vertical);
  path('outline',vertical+' '+horizontal);
  $('photo').setAttribute('aria-label',active.title+'. The subject is '+readable(p.ratio)+' times the prop width in the photo. '+$('framing').textContent);
}
function drawSide(p){
  const {eye,base,height,near,far}=active;
  const low=Math.min(0,base), high=Math.max(eye,base+height);
  const y=z=>410-305*(z-low)/(high-low);
  // Both distances are separately compressed. Preserve actual elevations at each plane.
  const lens=y(eye), top=y(base+height), bottom=y(base);
  const segment='M101 '+lens+' L370 ';
  path('ground','M36 '+y(0)+' H860');
  path('centre','M101 '+lens+' H863');
  path('ray-top',segment+y(eye+(base+height-eye)*near/far)+' L765 '+top);
  path('ray-base',segment+y(p.contact)+' L765 '+bottom);
  path('plan-far','M765 '+top+' V'+bottom);
  $('tripod').setAttribute('transform',point(88,lens));
  $('plan-near').setAttribute('transform',point(370,y(p.contact)));
  write('side-near',metres(near));
  write('side-far',metres(far));
  $('diagram').setAttribute('aria-label','Side view with compressed spacing. Set the prop '+metres(near)+' from the lens at '+metres(p.contact)+' above the camera ground. Subject distance '+metres(far)+'.');
}
function view(plan){
  showingPlan=plan;
  for(const [button,svg,on] of [['camera','photo',!plan],['side','diagram',plan]]){
    $(button).setAttribute('aria-pressed',String(on));
    $(svg).toggleAttribute('hidden',!on);
  }
  $('guides').disabled=plan;
  updateReference();
}
function fieldCard(p){
  const {width,height,eye,far,base,near,zoom}=active;
  const instructions=[
    'Set the lens '+metres(eye)+' above the ground. Keep the camera level in landscape orientation at '+zoom+' mm equivalent.',
    'Line up a subject '+metres(height)+' tall at '+metres(far)+' from the lens. Its base is '+(base===0?'level with the camera ground':metres(Math.abs(base))+(base<0?' below':' above')+' the camera ground')+'.',
    'Place the '+measure('width',width)+' prop '+metres(near)+' from the lens. Set its top edge '+metres(Math.abs(p.contact))+(p.contact<0?' below':' above')+' the camera ground.',
    active.cue
  ];
  $('steps').replaceChildren(...instructions.map(text=>{
    const item=document.createElement('li');
    item.textContent=text;
    return item;
  }));
  const data=[
    ['Prop from subject',metres(far-near)],
    ['Angle to base',angle(p.contactAngle)],
    ['Angle to top',angle(p.topAngle)],
    ['Field of view (H × V)',number(p.horizontalField,1)+'° × '+number(p.verticalField,1)+'°'],
    ['Prop width in frame',readable(p.spanX*100)+'%'],
    ['Subject height in frame',readable(p.frameHeight*100)+'%']
  ];
  $('details').replaceChildren(...data.flatMap(([name,val])=>{
    const dt=document.createElement('dt'), dd=document.createElement('dd');
    dt.textContent=name;
    dd.textContent=val;
    return [dt,dd];
  }));
}

function configureMove(){
  // Use a logarithmic slider for useful fine control around the entered distance.
  const {near,far}=active;
  const lo=Math.max(bounds.near[0],near/4);
  const hi=Math.min(bounds.near[1],far-(far-near)*.01,near*4);
  $('move').dataset.low=lo;
  $('move').dataset.high=hi;
  $('move').value=1000*Math.log(near/lo)/Math.log(hi/lo);
}

function warn(text=''){
  $('error').hidden=!text;
  write('error',text);
}
function render(adjust=true){
  const bad=validate(active);
  for(const key of fields)$(key).setAttribute('aria-invalid',String(key===bad || bad==='order'&&['near','far'].includes(key)));
  for(const id of ['move','match-near','match-far','fit','copy','print','save']) $(id).disabled=!!bad;
  $('manual').hidden=true;
  $('invalid').hidden=!bad;
  $('instructions').hidden=!!bad;
  write('share-status','');
  write('hint','Enter 1 for equal lengths. Choose which distance to change.');
  write('focal',active.zoom+' mm');
  warn();
  if(bad){
    const limits=bounds[bad];
    warn(bad==='order'?'Place the far subject beyond the near prop.':
      labels[bad]+' must be between '+measure(bad,limits[0])+' and '+measure(bad,limits[1])+'.');
    for (const id of ['ratio','edge','angle','framing','near-live'])write(id,'—');
    $('photo').setAttribute('aria-label','Invalid setup');
    $('diagram').setAttribute('aria-label','Invalid setup');
    return;
  }
  if(adjust)configureMove();
  $('move').setAttribute('aria-valuetext',metres(active.near)+' from lens');
  const p=project(active);
  write('near-live',metres(active.near));
  write('ratio',readable(p.ratio)+'×');
  write('edge',metres(p.contact));
  write('angle',angle(p.contactAngle));
  const tiny=p.frameHeight<.01 || p.spanX<.01;
  const issue=!p.fits || p.contact<0 || tiny;
  $('framing').classList.toggle('warning',issue);
  const guidance=[
    p.contact<0?'The prop edge falls below the camera ground. Check the terrain or raise the lens.':'',
    p.fits ? 'Both measured lengths fit.' : p.fit ?
      'Part of a measured length is cropped. Try Fit frame or zoom out.' :
      'Too large for this frame. Increase distances or adjust heights.',
    tiny?'A measured length fills under 1% of the frame. Try moving that object closer.':'',
    $('guides').checked && !showingPlan?'Gold shows prop width. White shows subject height.':''
  ];
  write('framing',guidance.filter(Boolean).join(' '));
  drawPhoto(p);
  drawSide(p);
  fieldCard(p);
  scorePuzzle(p);
}

function setInputs(){
  for(const key of fields)$(key).value=value(key);
  for(const node of document.querySelectorAll('[data-unit]')){
    node.textContent='('+unit(node.dataset.unit,imperial)+')';
  }
  write('units',imperial?'Use m/cm':'Use ft/in');
  $('units').setAttribute('aria-label',imperial?'Use metres and centimetres':'Use feet and inches');
  write('base-tip','Height above the ground at the camera. Enter 0 for level ground. Use a minus sign for a lower base.');
}
function select(state){
  active={...state};
  const gallery=$('presets');
  for(const b of gallery.children){
    const chosen=b.dataset.preset===active.id;
    b.setAttribute('aria-pressed',String(chosen));
    if(chosen&&gallery.scrollWidth>gallery.clientWidth){
      const offset=b.getBoundingClientRect().left-gallery.getBoundingClientRect().left;
      gallery.scrollLeft+=offset-(gallery.clientWidth-b.offsetWidth)/2;
    }
  }
  write('shot-title',active.title);
  write('shot-label',active.title);
  write('instruction',active.cue);
  const [prop,subject]=names[active.art];
  write('prop-name',prop);
  write('subject-name',subject);
  setInputs();
  render();
}
function openLink(){
  const parsed=parse(location.hash,scenes);
  if(parsed){
    leavePuzzle(false);
    imperial=parsed.imperial;
    select(parsed.state);
  }else if(!active||location.hash.startsWith('#scene=')){
    leavePuzzle(false);select(scenes[0]);
    if(location.hash.startsWith('#scene='))warn('This setup link is invalid. Showing the first example.');
  }
}
function match(key){
  const next=solve(active,key);
  if(next===null){
    warn('That target cannot keep the prop in front within the distance limits. Change the target or object sizes.');
    return;
  }
  active[key]=next;
  $(key).value=value(key);
  render();
  write('hint',labels[key]+' set to '+measure(key,next)+'. Target '+readable(active.goal)+'×.');
}

function init(){
  for(const scene of reviewScenes(scenes)){
    const button=document.createElement('button');
    button.dataset.preset=scene.id;
    const caption=document.createElement('span');
    caption.textContent=scene.label;
    button.append(swatch(scene),caption);
    button.onclick=()=>{if(task){setPuzzle(puzzles.find(t=>t.id===scene.id));return;}view(false);select(scene);};
    $('presets').append(button);
  }
  $('camera').onclick=()=>{view(false);render();};
  $('side').onclick=()=>{view(true);render();};
  $('guides').onchange=()=>{
    $('marks').setAttribute('visibility',$('guides').checked?'visible':'hidden');
    render();
  };
  $('measures').onsubmit=e=>e.preventDefault();
  $('reset').onclick=()=>task?setPuzzle(task):select(scenes.find(s=>s.id===active.id));
  $('units').onclick=()=>{
    if(validate(active)){warn('Correct the measurements before changing units.');return;}
    imperial=!imperial;
    setInputs();
    render();
  };
  for(const key of fields)$(key).oninput=()=>{
    active[key]=$(key).valueAsNumber*unitsPerDisplay(key,imperial);
    render();
  };
  $('move').oninput=()=>{
    const {low,high}=$('move').dataset;
    const n=+low*(high/low)**(+$('move').value/1000);
    active.near=Math.max(+low,Math.min(+high,Number(n.toPrecision(4))));
    $('near').value=value('near');
    render(false);
  };
  $('match-near').onclick=()=>match('near');
  $('match-far').onclick=()=>match('far');
  $('fit').onclick=()=>{
    const result=project(active).fit;
    if(result===null){warn('Even 12 mm leaves too little margin. Increase distances or adjust heights.');return;}
    active.zoom=result;
    $('zoom').value=result;
    render();
  };
  $('copy').onclick=async()=>{
    const fragment=share(active,imperial);
    const local=location.protocol==='file:';
    const target=local?fragment:new URL(location.pathname+fragment,location.origin).href;
    try{
      await navigator.clipboard.writeText(target);
      write('share-status',local?'Setup copied. Append the #scene fragment to this preview’s address to reopen it locally.':'Setup link copied.');
    }catch{
      $('manual').hidden=false;
      $('manual-url').value=target;
      if(local)write('share-status','Append this fragment to the preview’s address to reopen this setup.');
      $('manual-url').select();
    }
  };
  $('save').onclick=async()=>{
    try{
      await saveCard({
        image:$(showingPlan?'diagram':'photo'), title:active.title, id:active.id,
        notes:Array.from($('steps').children,item=>item.textContent),
        stats:[['Height ÷ width',$('ratio').textContent],['Prop edge',$('edge').textContent],['Angle to base',$('angle').textContent]],
        guidance:$('framing').textContent
      });
      write('share-status','PNG prepared. Check your downloads.');
    }catch{
      write('share-status','Could not create the PNG. Use Print / PDF to keep a copy.');
    }
  };
  $('print').onclick=()=>window.print();
  if(location.protocol==='file:')write('copy','Copy setup');
  puzzleInit();photoInit();
  window.addEventListener('hashchange',openLink);
  $('planner').hidden=false;
  openLink();
  $('loading').hidden=true;
}
try{
  init();
}catch(e){
  write('loading','Could not open the planner. Reload or try the worked example below.');
  throw e;
}
