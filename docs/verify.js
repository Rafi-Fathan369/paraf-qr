import {publicCall} from './cloud.js';
import {clock,templates,offsets,clean} from './record.js';
import {displayID,normalizedID,verifyURL} from './settings.js';
const $=id=>document.getElementById(id);
const url=new URL(location.href);
const params=url.searchParams;
function view(id){
  for(const section of ['finder','message','details'])$(section).hidden=section!==id;
}
function message(title,body,retry=false){
  $('msg-title').textContent=title;
  $('msg-body').textContent=body;
  $('again').hidden=false;
  $('again').textContent=retry?'Coba lagi':'Periksa ID lain';
  $('again').href=retry?location.href:'verifikasi.html';
  view('message');
}
function clockText(at,zone){
  const {date,time}=clock(at,zone);
  return date+' pukul '+time+' '+zone;
}
function render(r,id,demo=false){
  const cancelled=r.status==='revoked';
  if(!Object.hasOwn(offsets,r.zone))throw Error('Zona waktu tidak tersedia.');
  $('sample').hidden=!demo;
  $('identifier').textContent=demo?'CONTOH':displayID(id);
  $('copy-id').hidden=demo;
  $('signer-area').hidden=cancelled;
  $('facts').hidden=cancelled;
  $('cancelled').hidden=!cancelled;
  if(cancelled){
    if(!Number.isSafeInteger(r.revoked))throw Error('Data tidak lengkap.');
    $('receipt').classList.add('cancel');
    $('status-icon').setAttribute('href','#i-close');
    $('state').textContent='QR sudah dibatalkan';
    $('cancelled').textContent='Admin membatalkan catatan ini pada '+clockText(r.revoked,r.zone)+'.';
    $('advice').textContent='Minta QR terbaru kepada penerbit dokumen.';
  }else{
    if(r.status!=='active' || !Number.isSafeInteger(r.at) || !r.name || typeof r.name!=='string' || typeof r.doc!=='string' || (!demo&&r.id!==id))throw Error('Data tidak lengkap.');
    if(demo){
      $('state').textContent='Contoh tampilan QR';
      $('status-icon').setAttribute('href','#i-eye');
      $('advice').textContent='Ini simulasi. Data contoh berasal dari tautan dan tidak diperiksa di database.';
    }else $('state').textContent='Tanda tangan tercatat';
    $('who').textContent=r.name;
    $('what').textContent=r.doc;
    $('doc-row').hidden=!r.doc;
    if(r.style==='lpka'){$('seal').src='lpka.webp';$('seal').className='';$('seal').alt='LPKA'}
    const {date,time}=clock(r.at,r.zone);
    $('when').textContent=date;
    $('time').textContent=time+' '+r.zone;
  }
  view('details');
}
$('search').onsubmit=e=>{
  e.preventDefault();
  let value=$('token').value.trim();
  if(/^https?:/i.test(value)){
    try{value=new URL(value).searchParams.get('id')||''}catch{value=''}
  }
  const id=normalizedID(value);
  if(!id){
    $('bad-id').textContent='ID belum lengkap. Tempel seluruh ID atau tautan dari QR Paraf V4.';
    $('bad-id').hidden=false;
    $('token').focus();return;
  }
  location.assign(verifyURL(id));
};
$('copy-id').onclick=async()=>{
  const field=$('identifier');
  try{await navigator.clipboard.writeText(field.textContent);$('copy-msg').textContent='ID disalin.'}
  catch{
    const range=document.createRange();range.selectNodeContents(field);
    const selection=window.getSelection();selection.removeAllRanges();selection.addRange(range);
    $('copy-msg').textContent='Pilih Salin pada teks yang disorot.';
  }
};
async function check(){
  if(!params.has('id')&&params.get('contoh')==='1'){
    let sample={name:'Nama Contoh',doc:'Surat persetujuan',at:Date.UTC(2026,11,26,2,15),zone:'WIB',style:'paraf'};
    if(url.hash.startsWith('#demo=')){
      try{
        const [n,d,t,z,s]=JSON.parse(decodeURIComponent(url.hash.slice(6)));
        if(!Number.isSafeInteger(t)||t<0||t>8640000000000000-86400000||!Object.hasOwn(templates,s)||!Object.hasOwn(offsets,z))throw Error();
        sample={name:clean(n).slice(0,80)||'Nama contoh',doc:clean(d).slice(0,120),at:t,zone:z,style:s};
      }catch{return message('Contoh tidak lengkap','Buat ulang contoh dari halaman demo.')}
    }
    render({...sample,status:'active'},null,true);return;
  }
  if(!params.has('id')){view('finder');return}
  const id=normalizedID(params.get('id'));
  if(!id||params.getAll('id').length!==1){message('ID tidak lengkap','Pindai kembali seluruh kode QR atau periksa ID yang Anda masukkan.');return}
  try{
    const record=await publicCall('verify',{p_id:id});
    if(record?.status==='missing')message('Catatan tidak ditemukan','Tidak ada catatan untuk ID ini pada situs Paraf ini. Pastikan alamat situs sesuai dengan yang diberikan penerbit.');
    else render(record,id);
  }catch{
    message('Belum bisa diperiksa','Koneksi ke layanan verifikasi belum tersedia. Periksa internet atau hubungi penerbit dokumen.',true);
  }
}
check();
addEventListener('pageshow',e=>{if(e.persisted&&params.has('id'))location.reload()});
