import {clock,clean,readable,draftText,drawQR,drawExport,offsets,templates} from './record.js';

import {displayID,verifyURL} from './settings.js';
import * as backend from './cloud.js';

const $ = id => document.getElementById(id);
const events = (id,fn) => $(id).addEventListener('click',fn);
const dialog=$('dialog');
const mode=document.body.dataset.mode;
const cloud=mode==='online', demoMode=mode==='demo';
const localEntries=[];
let record=null;
let online=[],busy=false,more=false,clockDelta=0,requestDraft=null;
const logo=$('lpka-source');
const loaded=()=>logo.complete && logo.naturalWidth>0;
const onlineURL=id=>verifyURL(id,cloud?backend.config()?.base:'');
const withURL=r=>({...r,url:onlineURL(r.id)});
async function api(path,body){
  if(cloud)return backend.adminCall(path,body);
  if(path==='clock')return {now:Date.now()};
  if(path==='records'){
    const {name,doc,zone,style}=body;
    const at=Date.now();
    const value=demoMode?onlineURL('contoh')+'#demo='+encodeURIComponent(JSON.stringify([name,doc,at,zone,style])):null;
    if(value?.length>1750)throw Error('Teks demo terlalu panjang. Gunakan judul dan nama lebih singkat.');
    const item={name,doc,zone,style,at,url:value};
    localEntries.unshift(item);
    return item;
  }
  return {rows:[...localEntries],more:false};
}
const previewLabel=cloud||demoMode?'Contoh halaman verifikasi':'Contoh hasil pindai';
if(!cloud){
  $('create').querySelector('.lead').textContent=demoMode?'Pakai nama contoh. Data demo tersimpan di tautan tanpa pencatatan server.':'QR berisi nama, waktu, dan judul dokumen. Hasil pindai berupa teks dan tidak memiliki status online.';
  $('local-info').textContent='Riwayat sementara hilang saat halaman ditutup atau dimuat ulang.';
  $('inspect-label').textContent=previewLabel;
  document.querySelector('.live').textContent='Waktu perangkat';
  const steps=$('help-view').querySelectorAll('li p');
  steps[1].textContent='Tekan Buat & unduh PNG untuk menyimpan gambar dengan waktu dari perangkat ini.';
  steps[3].textContent=demoMode?'Hasil pindai diberi label contoh. Gunakan mode online untuk menerbitkan catatan di Supabase.':'Setelah dipindai, QR menampilkan teks. Penerima tidak perlu membuka tautan.';
  $('help-view').querySelector('.notice').textContent='Mode ini tidak memiliki verifikasi server. QR yang sudah disalin tidak bisa dibatalkan. Riwayat bersifat sementara.';
}

let draftTimer,toastTimer;
let cached=null;
const knownZone=key=>Object.hasOwn(offsets,key);
function toast(message){
  clearTimeout(toastTimer);
  $('toast').textContent=message;
  $('toast').hidden=false;
  toastTimer=setTimeout(()=>$('toast').hidden=true,3200);
}
function show(view,title){
  for(const section of dialog.querySelectorAll('section'))section.hidden=section.id!==view+'-view';
  $('dialog-title').textContent=title;
  if(!dialog.open)dialog.showModal();
  dialog.scrollTop=0;
  $('close').focus({preventScroll:true});
}
events('close',()=>dialog.close());
dialog.addEventListener('click',event=>{
  if(event.target!==dialog)return;
  const area=dialog.getBoundingClientRect();
  if(event.clientX<area.left || event.clientX>area.right || event.clientY<area.top || event.clientY>area.bottom)dialog.close();
});
function draft(at=Date.now()+clockDelta){
  return {name:clean($('signer').value)||'Nama Anda',doc:clean($('doc').value),at,zone:$('zone').value};
}
function setText(id,text){
  if($(id).textContent!==text)$(id).textContent=text;
}
const chosen=()=>document.querySelector('input[name=format]:checked').value;
const choices=Array.from(document.querySelectorAll('input[name=format]'));
const buildCanvas=()=>document.createElement('canvas');
const sampleCode=buildCanvas();
let sampleKey='';
function updateTime(now){
  const {date,time}=clock(now.at,now.zone);
  setText('today',date);setText('now',time);
}
function tick(){
  const now=Date.now()+clockDelta;
  if(!record&&!document.hidden){
    const current=draft(now);
    updateTime(current);
    if(!draftTimer && chosen()!=='plain')render(current);
  }
  setTimeout(tick,1010-now%1000);
}
function render(data){
  const template=chosen();
  const canvas=$('qr');
  canvas.dataset.style=template;
  if(!record){
    const value=cloud||demoMode?onlineURL('contoh'):'PRATINJAU QR TEKS';
    const key=value+'|'+template;
    if(sampleKey!==key){
      drawQR(sampleCode,value,template==='plain'?700:530,template==='paraf');
      sampleKey=key;
    }
  }
  if(template==='lpka'&&!loaded())return;
  drawExport(data,template,buildCanvas,record?null:sampleCode,canvas,logo);
  canvas.setAttribute('aria-label',(record?'QR tanda tangan ':'Pratinjau QR ')+data.name+' · '+templates[template]);
}
function paint(immediate=false){
  const data=record||draft();
  updateTime(data);
  clearTimeout(draftTimer);
  draftTimer=null;
  if(record || immediate===true)render(data);
  else draftTimer=setTimeout(()=>{draftTimer=null;render(draft())},95);
}
function thumbnails(){
  const demo={name:'Nama Anda',doc:'',at:Date.UTC(2026,0,1,2,30),zone:'WIB'};
  const tiny=buildCanvas();
  drawQR(tiny,'Contoh template QR',110,false);
  for(const choice of choices){
    const target=choice.parentElement.querySelector('canvas');
    const ctx=target.getContext('2d');
    if(choice.value==='lpka'&&!loaded())continue;
    const pic=drawExport(demo,choice.value,buildCanvas,tiny,null,logo);
    const scale=Math.min(130/pic.width,80/pic.height);
    const w=pic.width*scale,h=pic.height*scale;
    ctx.clearRect(0,0,target.width,target.height);
    ctx.save();
    ctx.shadowColor='#101f3a42';ctx.shadowBlur=4;ctx.shadowOffsetY=1;
    ctx.drawImage(pic,(140-w)/2,(90-h)/2,w,h);
    ctx.restore();
  }
}
function clearError(){
  $('signer').removeAttribute('aria-invalid');
  $('name-error').hidden=true;
  $('signer').parentElement.classList.remove('invalid');
}
$('signer').addEventListener('input',()=>{clearError();paint()});
$('doc').addEventListener('input',paint);
$('zone').addEventListener('change',()=>{
  paint();
  try{localStorage.setItem('paraf.zone',$('zone').value)}catch{}
});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!record)paint()});

function makeFile(){
  const details=chosen();
  if(!cached || cached.details!==details || cached.record!==record){
    const snapshot=record;
    const stamp=clock(snapshot.at,snapshot.zone);
    const name=snapshot.name.normalize('NFKD').replace(/[^a-z0-9]+/gi,'-').replace(/^-|-$/g,'').slice(0,42);
    const fileName=[cloud?'Paraf':demoMode?'Paraf-DEMO':'Paraf-Teks',name,stamp.dayID,stamp.time.replaceAll(':',''),snapshot.zone,templates[details]].filter(Boolean).join('-')+'.png';
    const promise=new Promise((resolve,reject)=>{
      $('qr').toBlob(blob=>{
        if(!blob){reject(new Error('Gambar tidak tersedia'));return}
        resolve(new File([blob],fileName,{type:'image/png'}));
      },'image/png');
    });
    cached={details,record,promise};
  }
  return cached.promise;
}
function prepareFile(){
  const snapshot=record, style=chosen();
  $('share-btn').hidden=true;
  $('copy-btn').hidden=!(navigator.clipboard?.write && window.ClipboardItem);
  makeFile().then(file=>{
    if(snapshot!==record||chosen()!==style)return;
    try{
      if(navigator.share && navigator.canShare?.({files:[file]})){
        $('share-btn').hidden=false;

      }
    }catch{}
  }).catch(()=>{cached=null});
}
for(const option of choices)option.addEventListener('change',()=>{
  if(!option.checked||busy)return;
  if(record?.id && option.value!==record.style){
    $('result-note').textContent='Hanya desain gambar yang berubah. Halaman verifikasi tetap mengikuti template saat QR dibuat.';
    $('result-note').hidden=false;
  }else if(record?.id){
    $('result-note').textContent='Nama, waktu, dan ID tetap sama saat Anda mengunduh ulang.';
    $('result-note').hidden=matchMedia('(max-width:810px)').matches;
  }
  try{localStorage.setItem('paraf.template',option.value)}catch{}
  paint(true);
  if(record)prepareFile();
});
function present(item){
  if(item.style==='lpka'&&!loaded()&&!item.revoked){dialog.close();toast('Logo belum dapat dimuat. Muat ulang lalu coba kembali.');return false}
  if(item.revoked){window.open(onlineURL(item.id),'_blank','noopener');return}
  $('result-title').textContent=cloud?'QR siap digunakan':demoMode?'Contoh QR siap':'QR teks siap';
  record=item.id?withURL(item):item;cached=null;
  $('identity-box').hidden=!item.id&&!demoMode;
  $('revoke-btn').hidden=!item.id;
  $('ref-id').textContent=item.id?displayID(item.id):'CONTOH';
  $('result-note').textContent=item.id?'Nama, waktu, dan ID tetap sama saat Anda mengunduh ulang.':demoMode?'Contoh ini tidak tercatat di server.':'QR berisi teks tanpa tautan. Waktu berasal dari perangkat Anda.';
  $('result-note').hidden=!!item.id&&matchMedia('(max-width:810px)').matches;
  const selected=choices.find(option=>option.value===item.style);
  if(selected && !selected.disabled)selected.checked=true;
  $('first-actions').hidden=true;$('result-actions').hidden=false;
  $('create').hidden=true;$('done').hidden=false;
  $('space').classList.add('ready');
  $('preview-label').textContent=cloud?'Tercatat di server':demoMode?'Contoh QR':'QR teks';
  $('inspect-label').textContent=item.url||item.id?'Buka halaman verifikasi':'Lihat hasil pindai';
  $('preview-label').previousElementSibling.querySelector('use').setAttribute('href','#i-ok');
  paint();
  prepareFile();
  if(dialog.open)dialog.close();
  window.scrollTo({top:0,behavior:'instant'});
  $('result-title').focus({preventScroll:true});return true;
}
$('create').addEventListener('submit',async event=>{
  event.preventDefault();
  if(record||busy)return;
  if(chosen()==='lpka'&&!loaded()){toast('Tunggu hingga logo LPKA dimuat.');return}
  const {name,doc,zone}=draft();
  const item={name,doc,zone,style:chosen()};
  if(!clean($('signer').value)){
    $('signer').setAttribute('aria-invalid','true');
    $('signer').parentElement.classList.add('invalid');
    $('name-error').textContent='Masukkan nama penanda tangan terlebih dahulu.';
    $('name-error').hidden=false;
    $('signer').focus();
    return;
  }
  clearError();
  $('server-error').hidden=true;
  const direct=event.submitter===$('direct');
  const fingerprint=JSON.stringify(item);
  if(requestDraft?.fingerprint!==fingerprint)requestDraft={fingerprint,key:cloud?crypto.randomUUID():null};
  busy=true;
  const controls=[$('signer'),$('doc'),$('zone'),$('submit'),$('direct'),$('history-btn'),$('see-template'),$('expand'),$('templates')];
  controls.forEach(field=>field.disabled=true);
  $('first-actions').setAttribute('aria-busy','true');
  try{
    const saved=await api('records',{...item,requestKey:requestDraft.key});
    requestDraft=null;
    if(present(saved)&&direct)await downloadPNG();
  }catch(error){$('server-error').textContent=error.message;$('server-error').hidden=false}
  finally{controls.forEach(field=>field.disabled=false);$('first-actions').removeAttribute('aria-busy');busy=false}
});
function restart(){
  record=null;cached=null;
  $('first-actions').hidden=false;$('result-actions').hidden=true;
  $('doc').value='';
  $('signer').value='';
  $('create').hidden=false;$('done').hidden=true;
  $('space').classList.remove('ready');
  $('preview-label').textContent='Pratinjau';
  $('inspect-label').textContent=previewLabel;
  $('server-error').hidden=true;
  $('preview-label').previousElementSibling.querySelector('use').setAttribute('href','#i-eye');
  clearError();paint();
  window.scrollTo({top:0,behavior:'instant'});
  $('signer').focus({preventScroll:true});
}
events('new-btn',restart);
async function downloadPNG(){
  try{
    const file=await makeFile();
    const link=document.createElement('a');
    link.href=URL.createObjectURL(file);link.download=file.name;
    document.body.append(link);link.click();link.remove();
    setTimeout(()=>URL.revokeObjectURL(link.href),45000);
    toast('Unduhan PNG dimulai. Cek folder Unduhan.');
  }catch{toast('Gagal membuat gambar. Coba unduh lagi.')}
}
events('png-btn',downloadPNG);
events('share-btn',async()=>{
  try{
    const file=await makeFile();
    await navigator.share({files:[file],title:'QR tanda tangan'});
  }catch(error){if(error.name!=='AbortError')toast('Tidak dapat membagikan gambar. Gunakan Unduh PNG.')}
});
events('copy-btn',async()=>{
  try{
    const item=new ClipboardItem({'image/png':makeFile()});
    await navigator.clipboard.write([item]);
    toast('Gambar QR disalin.');
  }catch{toast('Browser tidak bisa menyalin gambar. Gunakan Unduh PNG.')}
});
events('help-btn',()=>show('help','Panduan Paraf'));
function viewTemplate(){
  if(!record)paint(true);
  $('full-image').src=$('qr').toDataURL('image/png');
  const valid=!!clean($('signer').value);
  $('template-note').textContent=record?'Jika unduhan tidak terbuka, tekan lama gambar untuk menyimpannya.':valid?'QR ini pratinjau. Waktu tanda tangan ditetapkan saat Anda membuat QR.':'Masukkan nama Anda untuk membuat QR dengan template ini.';
  $('full-cta').textContent=record?'Unduh PNG':valid?'Buat & unduh PNG':'Isi nama';
  $('full-download').querySelector('svg').toggleAttribute('hidden',!record&&!valid);
  show('template','Template '+templates[chosen()]);
}
events('expand',viewTemplate);
events('see-template',viewTemplate);
events('full-download',()=>{
  dialog.close();
  if(record)downloadPNG();
  else if(clean($('signer').value))$('direct').click();
  else $('signer').focus();
});
events('scan-btn',()=>{
  if((!record&&(cloud||demoMode))||record?.url){window.open(record?.url||onlineURL('contoh'),'_blank','noopener,noreferrer');return}
  $('payload').textContent=record?readable(record):draftText(draft());
  $('draft-note').textContent='Pindai QR ini untuk membaca teks langsung di perangkat.';
  show('info','Hasil pindai teks');
});
events('copy-link',async()=>{
  if(!record?.url)return;
  try{await navigator.clipboard.writeText(record.url);toast('Tautan verifikasi disalin.')}
  catch{
    $('payload').textContent=record.url;
    $('draft-note').textContent='Tekan lama tautan di atas dan pilih Salin.';
    show('info','Tautan verifikasi');
  }
});
function el(tag,text,cls){
  const element=document.createElement(tag);
  if(cls)element.className=cls;
  if(text)element.textContent=text;
  return element;
}
function icon(id){
  const node=document.createElementNS('http://www.w3.org/2000/svg','svg');
  const use=document.createElementNS(node.namespaceURI,'use');
  node.setAttribute('class','icon');node.setAttribute('aria-hidden','true');
  use.setAttribute('href','#i-'+id);node.append(use);return node;
}
function rowFor(item){
  const row=el('div','','hist-row');
  const open=el('button'),copy=el('span','','hist-copy');
  const {date,time,zone}=clock(item.at,item.zone);
  copy.append(el('strong',item.name));
  if(item.doc)copy.append(el('span',item.doc));
  copy.append(el('time',date+' · '+time+' '+zone));
  if(item.id)copy.append(el('span',(item.revoked?'Dibatalkan':'Tercatat')+' · '+displayID(item.id).slice(-9),'state'+(item.revoked?' revoked':'')));
  open.append(icon('qr'),copy);
  open.onclick=()=>present(item);
  row.append(open);
  if(!item.revoked){
    const save=el('button','','icon-btn quick-save');
    save.append(icon('down'));
    save.setAttribute('aria-label','Unduh PNG '+item.name);
    save.title='Unduh PNG';
    save.onclick=()=>{if(present(item))downloadPNG()};
    row.append(save);
  }
  const remove=el('button','','icon-btn');
  if(!item.revoked){
    const action=item.id?'Batalkan QR':'Hapus dari browser';
    remove.append(icon(item.id?'close':'trash'));
    remove.setAttribute('aria-label',action+' '+item.name);
    remove.title=action;remove.onclick=()=>askRevoke(item,true);
    row.append(remove);
  }
  return row;
}
async function showHistory(append=false){
  const list=$('history-list');
  if($('history-list').getAttribute('aria-busy')==='true'&&dialog.open)return;
  list.setAttribute('aria-busy','true');
  if(!append){online=[];list.replaceChildren();more=false}
  $('load-more').hidden=true;
  setText('history-intro','Memuat riwayat…');

  show('history','Riwayat tanda tangan');
  try{
    const data=await api('records?offset='+online.length);
    if(!dialog.open||$('history-view').hidden)return;
    online.push(...data.rows);more=data.more;
    setText('history-intro',!cloud?'Riwayat sementara dalam halaman ini. Menghapus entri tidak mengubah gambar yang sudah diunduh.':online.length?'Pilih nama untuk melihat QR. Gunakan ikon unduh untuk menyimpan PNG atau tanda silang untuk membatalkan.':'QR yang Anda buat akan muncul di sini.');
    list.append(...data.rows.map(rowFor));
    if(!online.length){
      const empty=el('div','','empty');
      empty.append(icon('history'),el('strong','Belum ada QR'));list.append(empty);
    }
    $('load-more').hidden=!more;
  }catch(e){setText('history-intro',e.message);$('load-more').hidden=!more}
  finally{list.removeAttribute('aria-busy')}
}
function askRevoke(item,fromHistory=false){
  if(!item)return;
  const onlineRecord=!!item.id;
  $('revoke-error').hidden=true;
  setText('delete-info',onlineRecord?'Batalkan QR atas nama '+item.name+' ('+displayID(item.id)+')? Semua salinan akan menampilkan status dibatalkan. Tindakan ini tidak dapat dipulihkan.':'Hapus entri dari riwayat sementara? Gambar yang sudah diunduh tetap bisa dipindai.');
  setText('confirm-delete',onlineRecord?'Batalkan QR':'Hapus');
  $('cancel-delete').onclick=()=>fromHistory?showHistory():dialog.close();
  $('confirm-delete').onclick=async()=>{
    $('confirm-delete').disabled=true;
    try{
      if(onlineRecord)await api('records/'+item.id+'/revoke',{});
      else if(localEntries.includes(item))localEntries.splice(localEntries.indexOf(item),1);
      if(record===item||(record?.id&&item.id===record.id))restart();
      if(fromHistory)await showHistory();else{dialog.close();toast('QR telah dibatalkan.')}
    }catch(e){$('revoke-error').textContent=e.message;$('revoke-error').hidden=false}
    finally{$('confirm-delete').disabled=false}
  };
  show('delete',onlineRecord?'Batalkan QR ini?':'Hapus catatan lokal?');
}
events('history-btn',()=>showHistory());
events('load-more',()=>showHistory(true));
events('revoke-btn',()=>askRevoke(record));
const defaultZone=Object.keys(offsets).find(key=>offsets[key]===-new Date().getTimezoneOffset()/60) || 'WIB';
$('zone').value=defaultZone;
try{
  const preferred=localStorage.getItem('paraf.template');
  const selected=choices.find(option=>option.value===preferred);
  if(selected)selected.checked=true;
  const savedZone=localStorage.getItem('paraf.zone');
  if(knownZone(savedZone))$('zone').value=savedZone;
 }catch{}
const logoOption=choices.find(o=>o.value==='lpka');
function logoAvailable(){
  logoOption.disabled=false;thumbnails();
  if(logoOption.checked){paint(true);if(record){cached=null;prepareFile()}}
}
logoOption.disabled=!loaded();
if(!loaded()){
  if(logo.complete&&logoOption.checked)choices[0].checked=true;
  logo.addEventListener('load',logoAvailable,{once:true});
  logo.addEventListener('error',()=>{if(logoOption.checked)choices[0].checked=true;paint(true);toast('Logo belum dapat dimuat. Muat ulang untuk memakai LPKA.')},{once:true});
}
api('clock').then(v=>{clockDelta=v.now-Date.now();if(cloud)document.querySelector('.live').textContent='Waktu server';if(!record)paint(true)}).catch(()=>{});
paint(true);tick();thumbnails();
if(document.fonts){
  Promise.allSettled([document.fonts.load('500 16px "DM Sans"'),document.fonts.load('700 16px "DM Sans"')]).then(()=>{
    thumbnails();
    if(!record)paint(true);
  });
}
