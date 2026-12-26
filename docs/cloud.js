// Klien Supabase dimuat hanya pada mode online. Halaman publik selalu anonim.
import {parseConfig} from './settings.js';
let instance, storageKey;
export function config(){return parseConfig(window.PARAF_CONFIG)}
export async function connect(){
  const cfg=config();
  if(!cfg)throw Error('Koneksi Supabase belum diatur.');
  if(instance)return instance;
  const {createClient}=await import('./vendor/supabase.js');
  storageKey='paraf-v4-'+new URL(cfg.url).hostname+'-'+new URL('.',location.href).pathname;
  instance=createClient(cfg.url,cfg.key,{auth:{
    storageKey,storage:window.sessionStorage, persistSession:true, autoRefreshToken:true,
    detectSessionInUrl:false
  }});
  return instance;
}
function reason(err){
  if(err.message==='admin_required'||err.code==='42501')return 'Akses admin belum aktif. Daftarkan UID akun melalui 02_admin.sql.';
  if(err.code==='PGRST202'||err.code==='42883')return 'Fungsi belum ditemukan. Jalankan 01_setup.sql dan aktifkan Data API untuk skema public.';
  if(err.code==='22023')return 'Data belum dapat disimpan. Periksa isian dan riwayat QR, lalu coba lagi.';
  if(err.code==='PGRST301'||err.code==='PGRST303')return 'Sesi berakhir. Silakan keluar dan masuk kembali.';
  if(err.code==='invalid_credentials')return 'Email atau kata sandi belum cocok.';
  if(err.code==='email_not_confirmed')return 'Email belum dikonfirmasi. Periksa akun pada Authentication › Users.';
  if(err.status===429)return 'Terlalu banyak percobaan. Tunggu sebentar lalu ulangi.';
  if(err.message?.includes('API key'))return 'Kunci ditolak. Periksa Project URL dan publishable key.';
  return 'Koneksi ke Supabase gagal. Periksa internet dan pengaturan proyek, lalu coba lagi.';
}
export async function publicCall(name,args={}){
  const cfg=config();
  if(!cfg)throw Error('Koneksi Supabase belum diatur.');
  let res;
  try{
    res=await fetch(cfg.url+'/rest/v1/rpc/paraf_'+name,{
      method:'POST',headers:{'Content-Type':'application/json',apikey:cfg.key},cache:'no-store',
      credentials:'omit',referrerPolicy:'no-referrer',body:JSON.stringify(args),signal:AbortSignal.timeout(15000)
    });
  }catch{throw Error('Supabase tidak dapat dijangkau. Periksa jaringan dan coba lagi.')}
  const result=await res.json().catch(()=>null);
  if(!res.ok||result===null)throw Error(reason(result||{}));
  return result;
}
async function rpc(name,params={}){
  const db=await connect();
  const {data,error}=await db.rpc('paraf_'+name,params).abortSignal(AbortSignal.timeout(18000));
  if(error)throw Error(reason(error));
  return data;
}
export async function login(email,password){
  const db=await connect();
  const {error}=await db.auth.signInWithPassword({email,password});
  if(error)throw Error(reason(error));
  return current();
}
export async function current(){
  const db=await connect();
  const {data:{session},error}=await db.auth.getSession();
  if(error||!session)return null;
  if(!await rpc('is_admin')){
    await logout();
    throw Error('Akun ini belum menjadi admin. Tambahkan UID melalui 02_admin.sql.');
  }
  return session.user.email;
}
export async function logout(){
  try{if(instance)await instance.auth.signOut({scope:'local'})}
  finally{if(storageKey)window.sessionStorage.removeItem(storageKey)}
}
export async function adminCall(path,body){
  if(path==='clock')return publicCall('status');
  if(path==='records')return rpc('create',{p_name:body.name,p_doc:body.doc,p_zone:body.zone,p_style:body.style,p_request:body.requestKey});
  if(path.startsWith('records?offset='))return rpc('history',{p_offset:Number(path.split('=')[1])});
  const match=/^records\/([0-9a-f]{32})\/revoke$/.exec(path);
  if(!match)throw Error('Permintaan tidak dikenal.');
  if(!await rpc('revoke',{p_id:match[1]}))throw Error('Catatan ini tidak tersedia untuk akun Anda.');
  return true;
}
