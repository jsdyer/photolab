// Original illustrations for the calibration exercise. All six cancellations
// are invented examples. The archive links concern real postal offices.
export const sample = [
  {label:'Prairie sunrise',office:'Langley Prairie',date:'1911-05-15',angle:-7,step:24,art:'peaks',inks:['#04524c','#53ab86','#f9b65c','#ff5e35']},
  {label:'Mill by the river',office:'Langley Prairie',date:'1911-05-17',angle:4,step:20,art:'mill',inks:['#342858','#a56387','#fd8d65','#ffdf84']},
  {label:'Atlantic light',office:'Dartmouth',date:'1913-08',angle:-3,step:22,art:'beacon',inks:['#122f67','#208fb4','#7ed5db','#ef5928']},
  {label:'Orchard hill',office:'Murrayville',date:'1912-07',angle:4,step:20,art:'orchard',inks:['#743016','#d65838','#ffb265','#ffed8c']},
  {label:'Moon over the Yukon',office:'Pelly',date:'1936',angle:-3,step:22,art:'moon',inks:['#132344','#345c91','#73c8e1','#fcdc77']},
  {label:'Island mail',office:'Meat Cove',date:'1964-01-30',angle:6,step:24,art:'boat',inks:['#442552','#d34b58','#f4a57d','#ffdf84']},
];
export const scale=12;
export const ruler=[{x:120,y:956},{x:1320,y:956}];
function drawStamp(c,i) {
  const {angle,step,art,inks:[ink,mid,pale,accent],date,office}=sample[i];
  const w=step*Math.round((i%2?300:384)/step), h=step*Math.round((i%2?354:286)/step);
  const cx=240+480*(i%3), cy=226+432*Math.floor(i/3);
  c.save();c.translate(cx,cy);c.rotate(Math.PI*angle/180);c.translate(-w/2,-h/2);
  const paper='#ffefc8';
  const fill=(colour,x,y,a,b)=>{c.fillStyle=colour;c.fillRect(x,y,a,b)};
  const circle=(colour,x,y,r)=>{c.fillStyle=colour;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()};
  const poly=(colour,...pts)=>{
    c.fillStyle=colour;c.beginPath();for(let j=0;j<pts.length;j+=2)c.lineTo(pts[j],pts[j+1]);c.closePath();c.fill();
  };
  const text=(content,font,x,y,colour=ink)=>{c.font=font;c.textAlign='center';c.fillStyle=colour;c.fillText(content,x,y)};
  fill(paper,0,0,w,h);
  for(let x=0;x<w;x+=step)for(const y of [0,h])circle('#1b2437',x+step/2,y,step*.30);
  for(let y=0;y<h;y+=step)for(const x of [0,w])circle('#1b2437',x,y+step/2,step*.30);
  fill(ink,14,14,w-28,h-28);fill(paper,18,18,w-36,h-36);fill(ink,21,21,w-42,h-42);
  text('P O S T E   •   P O S T','bold 16px Georgia',w/2,43,paper);
  c.save();c.translate(26,54);c.scale((w-52)/300,(h-106)/175);
  c.beginPath();c.rect(0,0,300,175);c.clip();
  fill(pale,0,0,300,175);
  if(art==='moon'){
    fill(mid,0,0,300,175);
    for(let z=0;z<64;z++)circle(pale,(z*z*47)%300,(z*71)%144,1.1);
    circle(paper,150,49,36);circle(mid,163,43,34);
  }else circle(art==='peaks'?accent:paper,105,51,39);
  if(art==='beacon'||art==='boat') {
    poly(mid,0,110,45,92,121,111,202,91,256,99,300,76,300,175,0,175);
    for(let z=0;z<10;z++)
      for(let k=0;k<7;k++)fill(k%3?ink:pale,k*49-(z*17)%37,115+z*7,18+z,2);
    if(art==='beacon'){
      poly(ink,0,175,0,160,68,142,169,113,224,131,263,155,300,155,300,175);
      poly(paper,123,134,137,44,167,44,183,134);
      poly(accent,127,108,132,79,173,79,179,108);
      fill(ink,129,50,47,9); fill(ink,135,29,35,21);fill(accent,140,32,25,15);
      poly(ink,127,29,153,13,178,29);
    }else{
      poly(ink,63,121,244,121,214,151,103,151);fill(ink,156,15,4,112);
      poly(paper,77,111,150,25,150,111);poly(accent,166,111,166,38,226,111);
    }
  }else {
    poly(art==='moon'?pale:mid,0,139,43,79,69,101,125,45,182,100,217,53,300,129,300,175,0,175);
    poly(paper,98,72,125,45,158,77,127,63,118,72,115,65);
    poly(ink,0,105,52,125,130,101,195,124,300,95,300,175,0,175);
    poly(art==='moon'?mid:pale,0,175,75,148,170,140,119,133,179,127,155,133,213,142,132,154,154,175);
    if(art==='mill'){
      fill(paper,90,82,92,54);fill(accent,97,87,78,49);fill(ink,111,102,21,34);
      fill(ink,143,17,14,56);
      poly(ink,77,82,135,40,194,82);
      circle(ink,188,128,30);circle(paper,188,128,22);circle(ink,188,128,14);
    }
    for(const [x,y] of [[25,123],[57,144],[257,129],[286,150]]){
      if(art==='orchard'){
        fill(ink,x-4,y-60,8,68);circle(mid,x,y-66,36);
        for(let k=0;k<6;k++)circle(accent,x+20*Math.cos(k),y-66+20*Math.sin(k),5);
      }else{
        for(let s=0;s<3;s++)poly(ink,x-15-s*4,y-40+s*16,x,y-80+s*16,x+15+s*4,y-40+s*16);
      }
    }
  }
  for(let y=0;y<175;y+=5)fill('#111a3520',0,y,300,1);
  c.restore();
  text('CANADA','bold 25px Georgia',w*.45,h-27,paper);
  text((i+1)+'¢','bold 23px Georgia',w-53,h-27,paper);
  c.save();c.translate(w-71,88);c.rotate(-.29);c.globalAlpha=.77;
  c.strokeStyle='#211b28';c.lineWidth=3;
  for(const radius of [62,55]){c.beginPath();c.arc(0,0,radius,0,2*Math.PI);c.stroke()}
  const title=office.toUpperCase();
  c.rotate(-1.26);
  for(let k=0;k<title.length;k++){
    text(title[k],'bold 13px monospace',0,-40,'#211b28');c.rotate(2.52/(title.length-1));
  }
  c.restore();c.save();c.translate(w-71,88);c.rotate(-.29);c.globalAlpha=.85;
  fill('#211b28',-51,-13,102,2);fill('#211b28',-51,13,102,2);
  text(date,'bold 15px monospace',0,5,'#211b28');
  text('★','bold 19px serif',0,38,'#211b28');c.restore();c.restore();
}

export function drawSample() {
  const sheet=document.createElement('canvas');
  sheet.width=1440;sheet.height=1024;
  const c=sheet.getContext('2d');
  c.fillStyle='#1b2437';c.fillRect(0,0,1440,1024);
  sample.forEach((_,i)=>drawStamp(c,i));
  c.fillStyle='#fcd289';c.fillRect(62,910,1316,94);
  c.fillStyle='#342c36';c.font='bold 25px monospace';c.textAlign='center';
  for(let i=0;i<=100;i++){
    c.fillRect(120+scale*i,910,i%5?2:4,i%10===0?41:i%5?17:26);
    if(i%10===0)c.fillText(i,120+scale*i,985);
  }
  c.fillText('mm',1380-20,985);
  return sheet;
}
