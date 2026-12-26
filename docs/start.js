import {login,current,config,logout,publicCall} from './cloud.js';
import {drawQR} from './record.js';
import {verifyURL} from './settings.js';
const $=id=>document.getElementById(id);
const mode=new URL(location.href).searchParams.get('mode');
let cfg=null;
function note(message,error=false){
  $('connection').textContent=message;
  $('connection').classList.toggle('error',error);
}
async function edit(type,email){
  const home=$('welcome');
  $('home-nav').hidden=true;
  $('editor-nav').hidden=false;
  home.hidden=true;
  $('editor').hidden=false;
  $('mode-label').textContent=type==='online'?'Online  ·  '+email:type==='demo'?'Mode demo  ·  Data contoh':'Mode teks  ·  Tanpa verifikasi online';
  $('exit-btn').textContent=type==='online'?'Keluar':'Beranda';
  $('exit-btn').onclick=async()=>{
    $('exit-btn').disabled=true;
    try{if(type==='online')await logout()}
    finally{location.replace(new URL('./',location.href).href)}
  };
  document.body.dataset.mode=type;
  await import('./app.js');
}
function pending(busy){
  for(const el of ['login-btn','email','password'])$(el).disabled=busy;
}
$('signin').onsubmit=async event=>{
  event.preventDefault();
  pending(true);note('Memeriksa akses admin…');
  try{
    const email=await login($('email').value.trim(),$('password').value);
    if(email)await edit('online',email);
    else note('Sesi belum tersedia. Coba masuk kembali.',true);
  }catch(e){note(e.message,true)}
  finally{$('password').value='';pending(false)}
};
$('reveal').onclick=()=>{
  const visible=$('password').type==='text';
  $('password').type=visible?'password':'text';
  $('reveal').setAttribute('aria-label',visible?'Tampilkan kata sandi':'Sembunyikan kata sandi');
};
async function start(){
  if(mode==='teks'||mode==='demo'){await edit(mode);return}
  drawQR($('cover-qr'),verifyURL('contoh'),580,true);
  try{cfg=config()}catch(e){$('setup-note').textContent=e.message}
  if(!cfg){$('setup').hidden=false;note('');return}
  $('signin').hidden=false;pending(true);note('Memeriksa koneksi…');
  try{
    const state=await publicCall('status');
    if(state.version!==4)throw Error('Perbarui skema dengan 01_setup.sql.');
    const email=await current();
    if(email)await edit('online',email);
    else note('');
  }catch(e){note(e.message,true)}
  finally{pending(false)}
}
start().catch(e=>note(e.message,true));
window.addEventListener('pageshow',e=>{if(e.persisted&&document.body.dataset.mode==='online')location.reload()});
