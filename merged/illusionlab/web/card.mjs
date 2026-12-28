// Snapshot the local SVG and its field instructions. Do not fetch an outside image or font.
export async function saveCard({image,title,id,notes,stats,guidance}){
  const svg=image.cloneNode(true);
  svg.setAttribute('width',1080);
  svg.setAttribute('height',720);
  const source=new Blob([new XMLSerializer().serializeToString(svg)],{type:'image/svg+xml'});
  const imageURL=URL.createObjectURL(source);
  const picture=new Image();
  try{
    picture.src=imageURL;
    await picture.decode();
    const canvas=document.createElement('canvas');
    canvas.width=1080;
    const c=canvas.getContext('2d');
    const font='32px system-ui,sans-serif';
    c.font=font;
    const lines=[];
    for(const [i,note] of [...notes,guidance].entries()){
      let line=i<notes.length ? (i+1)+'.' : '';
      for(const word of note.split(' ')){
        if(c.measureText(line+' '+word).width>980){
          lines.push(line);
          line=word;
        }else line=(line+' '+word).trim();
      }
      lines.push(line,'');
    }
    canvas.height=1140+lines.length*44;
    c.fillStyle='#102e40';
    c.fillRect(0,0,1080,canvas.height);
    c.fillStyle='#ffdc80';
    c.font='bold 28px system-ui,sans-serif';
    c.fillText('ILLUSION LAB   /   SHOT CARD',48,56);
    c.fillStyle='#fffaf0';
    c.font='bold 54px Georgia,serif';
    c.fillText(title,48,129,980);
    c.drawImage(picture,0,170,1080,720);
    c.textAlign='center';
    for(const [i,[name,result]] of stats.entries()){
      c.fillStyle='#ffdc80';
      c.font='bold 44px system-ui,sans-serif';
      c.fillText(result,180+i*360,955,324);
      c.fillStyle='#fffaf0';
      c.font='28px system-ui,sans-serif';
      c.fillText(name,180+i*360,998,330);
    }
    c.textAlign='left';
    c.fillStyle='#fffaf0';
    c.fillRect(0,1036,1080,lines.length*44+28);
    c.fillStyle='#102e40';
    c.font=font;
    lines.forEach((line,i)=>c.fillText(line,48,1100+i*44,980));
    c.fillStyle='#fffaf0';
    c.font='26px system-ui,sans-serif';
    c.fillText('By Jeffrey Dyer   ·   coolcode.ca/illusionlab/',48,canvas.height-26);
    const file=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
    const a=document.createElement('a');
    a.href=URL.createObjectURL(file);
    a.download='illusion-lab-'+id+'.png';
    a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  }finally{
    URL.revokeObjectURL(imageURL);
  }
}
