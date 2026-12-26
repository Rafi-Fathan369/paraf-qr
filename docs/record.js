import {qrcode} from './vendor/qrcode.js';

qrcode.stringToBytes = value => Array.from(new TextEncoder().encode(value));
export const offsets = Object.freeze({WIB:7, WITA:8, WIT:9});
const months = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
const two = n => String(n).padStart(2, '0');
export function clock(ms,zone) {
  const d = new Date(ms + offsets[zone] * 3600000);
  const date = d.getUTCDate()+' '+months[d.getUTCMonth()]+' '+d.getUTCFullYear();
  const time = [d.getUTCHours(),d.getUTCMinutes(),d.getUTCSeconds()].map(two).join(':');
  return {date, time, zone, dayID:d.toISOString().slice(0,10)};
}
export function clean(input) {
  return input.replace(/[\u0000-\u001f\u007f-\u009f\u200b\u200e\u200f\u202a-\u202e\u2066-\u2069\ufeff]/gu,' ').replace(/\s+/gu,' ').trim();
}
export function readable(record) {
  const {date,time,zone} = clock(record.at,record.zone);
  return ['Telah ditandatangani oleh '+record.name,
          'Tanggal: '+date,'Pukul: '+time+' '+zone,
          ...(record.doc ? ['Dokumen: '+record.doc] : [])].join('\n');
}
export function draftText(record) {
  return ['PRATINJAU','Nama: '+record.name,...(record.doc ? ['Dokumen: '+record.doc] : []),'Belum ditandatangani.'].join('\n');
}
function matrixOf(value) {
  const q = qrcode(0,'M');
  q.addData(value,'Byte');
  q.make();
  return q;
}

// Draw in whole modules, including the four-module quiet zone on every edge.
export function drawQR(canvas,text,resolution=820,soft=true) {
  const q=matrixOf(text);
  const n=q.getModuleCount(), unit=Math.ceil(resolution/(n+8));
  const dimension=unit*(n+8);
  canvas.width=canvas.height=dimension;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='white';ctx.fillRect(0,0,dimension,dimension);
  ctx.translate(4*unit,4*unit);
  const ink=soft?'#121923':'#080b10';
  const smooth=soft && n<61 && typeof ctx.roundRect==='function';
  function box(x,y,width,radius, color){
    ctx.fillStyle=color;
    ctx.beginPath();
    ctx.roundRect(x*unit,y*unit,width*unit,width*unit,radius*unit);
    ctx.fill();
  }
  if(smooth){
    for (const [x,y] of [[0,0],[n-7,0],[0,n-7]]) {
      box(x,y,7,1.55,ink);
      box(x+1,y+1,5,.66,'white');
      box(x+2,y+2,3,.65,ink);
    }
  }
  const has=(x,y)=> x>=0 && y>=0 && x<n && y<n && q.isDark(y,x);
  ctx.fillStyle=ink;
  for(let y=0;y<n;y++){
    for(let x=0;x<n;x++){
      if(!has(x,y))continue;
      if(smooth && ((y<7 && (x<7 || x>=n-7)) || (y>=n-7 && x<7)))continue;
      if(!smooth){ctx.fillRect(x*unit,y*unit,unit,unit);continue}
      const u=has(x,y-1),r=has(x+1,y),d=has(x,y+1),l=has(x-1,y);
      const radius=unit*.29;
      ctx.beginPath();
      ctx.roundRect(x*unit,y*unit,unit,unit,
        [u||l?0:radius,u||r?0:radius,r||d?0:radius,d||l?0:radius]);
      ctx.fill();
    }
  }
  return dimension;
}

function wrap(ctx,value,width){
  const lines=[];
  let line='';
  for(const word of value.split(' ')){
    const next=(line?line+' ':'')+word;
    if(ctx.measureText(next).width <= width){line=next;continue}
    if(line)lines.push(line);
    line='';
    for (const c of word){
      if(line && ctx.measureText(line+c).width>width){lines.push(line);line=''}
      line+=c;
    }
  }
  if(line)lines.push(line);
  return lines;
}

export const templates = Object.freeze({
  paraf:'Paraf', plain:'Polos', klasik:'Klasik', surat:'Surat', stempel:'Stempel', lpka:'LPKA'
});

// Template coordinates use a 1000-unit square including the QR's white margin.
// Keep the encoded image on its native pixel grid at export time.
function arcText(ctx,text,radius,span,lower=false){
  const letters=Array.from(text);
  const widths=letters.map(letter=>ctx.measureText(letter).width);
  const gap=(radius*span-widths.reduce((a,b)=>a+b,0))/(letters.length-1);
  const dir=lower?-1:1;
  let angle=(lower?Math.PI:0)-dir*span/2;
  ctx.save();ctx.textBaseline='middle';ctx.textAlign='center';
  for(let i=0;i<letters.length;i++){
    const w=widths[i];
    ctx.save();
    ctx.rotate(angle+dir*w/(2*radius));
    ctx.translate(0,-radius);
    if(lower)ctx.rotate(Math.PI);
    ctx.fillText(letters[i],0,0);
    ctx.restore();
    angle+=dir*(w+gap)/radius;
  }
  ctx.restore();
}
function circle(ctx,radius,weight){
  ctx.beginPath();ctx.arc(0,0,radius,0,Math.PI*2);ctx.lineWidth=weight;ctx.stroke();
}
function inkSeal(ctx,x,y){
  ctx.save();ctx.translate(x,y);ctx.rotate(.23);ctx.scale(3.16,3.16);
  ctx.strokeStyle=ctx.fillStyle='#2652b5';ctx.globalAlpha=.89;
  circle(ctx,62,2.1);circle(ctx,58.7,1);circle(ctx,43.6,1.3);
  ctx.font='bold 10px Arial, sans-serif';
  arcText(ctx,'TANDA TANGAN',51,2.19);
  arcText(ctx,'PARAF QR',51,1.67,true);
  for(const s of [-1,1]){
    ctx.beginPath();ctx.arc(s*51,0,2.4,0,Math.PI*2);ctx.fill();
  }
  ctx.lineCap='round';ctx.lineJoin='round';ctx.lineWidth=3.5;
  ctx.beginPath();
  ctx.moveTo(-32,2);ctx.bezierCurveTo(-36,-11,-6,-28,10,-25);
  ctx.bezierCurveTo(31,-22,11,-3,-6,0);ctx.bezierCurveTo(-17,2,-21,-6,-9,-6);
  ctx.bezierCurveTo(-1,-6,2,4,6,7);ctx.bezierCurveTo(10,10,11,-3,15,-2);
  ctx.bezierCurveTo(19,-1,14,6,18,6);ctx.bezierCurveTo(22,6,27,1,32,2);
  ctx.moveTo(1,-17);ctx.bezierCurveTo(-12,-3,-25,20,-23,22);
  ctx.bezierCurveTo(-22,24,-13,15,-8,9);ctx.stroke();
  ctx.lineWidth=1.7;ctx.beginPath();ctx.moveTo(-34,20);
  ctx.bezierCurveTo(-16,13,13,10,30,12);ctx.stroke();
  ctx.restore();
}
export function drawExport(record,format='paraf',makeCanvas=()=>document.createElement('canvas'),source=null,output=null,logo=null){
  const code=source||makeCanvas();
  if(!source)drawQR(code,record.url||readable(record),format==='plain'?1200:1040,format==='paraf');
  const image=output||makeCanvas(),ctx=image.getContext('2d');
  const scale=code.width/1000;
  const {date,time,zone}=clock(record.at,record.zone);
  const when=date+'   ·   '+time+' '+zone;
  const ink='#111827',sub='#48546a',blue='#193981',sans='"DM Sans",Arial,sans-serif';
  function paper(width,height,white=true){
    image.width=Math.ceil(width*scale);image.height=Math.ceil(height*scale);
    if(white){ctx.fillStyle='#fff';ctx.fillRect(0,0,image.width,image.height)}
    ctx.setTransform(scale,0,0,scale,0,0);
    ctx.textAlign='center';ctx.textBaseline='middle';
  }
  function embed(x,y){
    ctx.save();ctx.setTransform(1,0,0,1,0,0);
    ctx.drawImage(code,Math.round(x*scale),Math.round(y*scale));ctx.restore();
  }
  function line(x,y,x2,y2,w,color){
    ctx.beginPath();ctx.strokeStyle=color;ctx.lineWidth=w;
    ctx.moveTo(x,y);ctx.lineTo(x2,y2);ctx.stroke();
  }
  function solid(str,x,y,font,color,width){
    ctx.font=font;ctx.fillStyle=color;ctx.fillText(str,x,y,width);
  }
  function block(str,sz,maxWidth,weight=600,family=sans){
    if(!str)return {height:0,draw(){}};
    const font=weight+' '+sz+'px '+family;
    ctx.font=font;
    const rows=wrap(ctx,str,maxWidth), leading=Math.ceil(sz*1.28);
    return {height:leading*rows.length,draw(x,y,color){
      rows.forEach((s,i)=>solid(s,x,y+(i+.5)*leading,font,color,maxWidth));
    }};
  }
  const docGap=record.doc?30:0;
  if(format==='plain'){
    image.width=image.height=code.width;embed(0,0);
  }else if(format==='lpka'){
    if(!logo)throw new Error('Logo LPKA belum dimuat.');
    const name=block(record.name,94,1290,700);
    const doc=block(record.doc,58,1260,400);
    const end=1750+name.height+docGap+doc.height+210;
    paper(1460,end+12);
    ctx.strokeStyle='#172e59';ctx.lineWidth=6;
    ctx.strokeRect(20,20,1420,end-29);
    line(51,47,1409,47,6,'#dfac37');
    ctx.drawImage(logo,445,54,570,570);
    line(129,315,513,315,4,'#dfac37');line(947,315,1331,315,4,'#dfac37');
    embed(230,578);
    solid('DITANDATANGANI OLEH',730,1624,'bold 50px '+sans,'#324975',1250);
    name.draw(730,1680,'#0d2650');
    doc.draw(730,1680+name.height+docGap,sub);
    line(120,end-211,1340,end-211,3,'#cfaa5e');
    solid(when,730,end-116,'600 62px '+sans,'#182e57',1250);
    line(51,end-38,1409,end-38,6,'#dfac37');
  }else if(format==='surat'){
    const name=block(record.name,124,1630,700);
    const doc=block(record.doc,79,1630,400);
    const th=135+name.height+48+102+docGap+doc.height;
    const h=Math.max(1100,th+200);
    paper(2910,h);embed(28,(h-1000)/2);
    line(1100,116,1100,h-116,8,'#2757bf');
    ctx.textAlign='left';
    const y=(h-th)/2;
    solid('DITANDATANGANI OLEH',1220,y+45,'bold 67px '+sans,blue,1620);
    name.draw(1220,y+135,ink);
    const detailsY=y+135+name.height+48;
    solid(when,1220,detailsY+51,'500 85px '+sans,ink,1610);
    doc.draw(1220,detailsY+102+docGap,sub);
  }else if(format==='stempel'){
    const name=block(record.name,107,1680,700);
    const doc=block(record.doc,67,1680,400);
    paper(1880,1900+name.height+docGap+doc.height+32);
    ctx.save();ctx.translate(940,930);ctx.fillStyle=ctx.strokeStyle='#183d86';
    circle(ctx,894,16);circle(ctx,860,5);circle(ctx,720,8);
    ctx.font='bold 85px Arial,sans-serif';arcText(ctx,'DITANDATANGANI OLEH',789,2.62);
    ctx.font='bold 68px Arial,sans-serif';arcText(ctx,when.toUpperCase(),789,2.72,true);
    for(const s of [-1,1]){ctx.beginPath();ctx.arc(788*s,0,21,0,Math.PI*2);ctx.fill()}
    ctx.restore();
    embed(440,430);
    name.draw(940,1900,blue);doc.draw(940,1900+name.height+docGap,sub);
  }else if(format==='klasik'){
    const name=block(record.name,97,1310,700,'Georgia,"Times New Roman",serif');
    const doc=block(record.doc,57,1300,400);
    const rule=1168+name.height;
    paper(1400,rule+148+docGap+doc.height+28);
    solid('Ditandatangani oleh',700,64,'italic 66px Georgia,serif',ink,1250);
    embed(200,115);
    name.draw(700,1130,ink);
    line(130,rule,1270,rule,4,'#182130');
    solid(when,700,rule+86,'500 61px '+sans,ink,1300);
    doc.draw(700,rule+148+docGap,sub);
  }else{
    const name=block(record.name,104,1228,700);
    const doc=block(record.doc,62,1200,400);
    const cut=1425+name.height+docGap+doc.height;
    const h=cut+327;
    paper(1586,h+18,false);
    ctx.fillStyle='#fff';ctx.strokeStyle='#cbd2e0';ctx.lineWidth=3;
    ctx.beginPath();ctx.moveTo(56,126);ctx.lineTo(1316,126);
    ctx.quadraticCurveTo(1366,126,1366,176);
    ctx.arc(1366,cut,39,-Math.PI/2,Math.PI/2,true);
    ctx.lineTo(1366,h);
    for(let i=0;i<25;i++){
      ctx.lineTo(1366-(i+.5)*54.4,h-25);ctx.lineTo(1366-(i+1)*54.4,h);
    }
    ctx.arc(6,cut,39,Math.PI/2,-Math.PI/2,true);
    ctx.lineTo(6,176);ctx.quadraticCurveTo(6,126,56,126);ctx.closePath();
    ctx.fill();ctx.stroke();
    embed(186,231);
    solid('Ditandatangani oleh',686,1290,'400 63px '+sans,sub,1200);
    name.draw(686,1339,ink);doc.draw(686,1339+name.height+docGap,sub);
    ctx.setLineDash([25,22]);line(78,cut,1294,cut,4,'#b3bfce');ctx.setLineDash([]);
    solid(when,686,cut+143,'500 62px '+sans,'#303d54',1230);
    inkSeal(ctx,1376,211);
  }
  return image;
}
