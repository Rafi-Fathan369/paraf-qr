// Hanya kredensial publik. Pemeriksaan ini mencegah salah tempel kunci server.
export function parseConfig(raw = {}){
  const url=(raw.SUPABASE_URL||'').trim().replace(/\/+$/,'');
  const key=(raw.SUPABASE_PUBLISHABLE_KEY||'').trim();
  const base=(raw.PUBLIC_SITE_URL||'').trim().replace(/\/+$/,'');
  if(!url&&!key)return null;
  if(!/^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(url))
    throw Error('Isi SUPABASE_URL dengan Project URL https://….supabase.co tanpa tambahan path.');
  let valid = /^sb_publishable_[A-Za-z0-9_-]{12,}$/.test(key);
  if(!valid && /^eyJ[\w-]+\.[\w-]+\.[\w-]+$/.test(key)){
    try{valid = JSON.parse(atob(key.split('.')[1].replace(/-/g,'+').replace(/_/g,'/'))).role==='anon'}catch{}
  }
  if(!valid)throw Error('Isi SUPABASE_PUBLISHABLE_KEY dengan publishable key. Kunci rahasia dilarang.');
  if(base){
    let ok=false;
    try{const u=new URL(base);ok=u.protocol==='https:'&&!u.password&&!u.username&&!u.search&&!u.hash}catch{}
    if(!ok)throw Error('PUBLIC_SITE_URL harus alamat HTTPS publik tanpa query atau fragmen.');
  }
  return {url,key,base:base?base+'/':''};
}
export function displayID(id){return 'PRF-'+id.toUpperCase().match(/.{4}/g).join('-')}
export function normalizedID(input){
  const s=input.trim().replace(/^PRF[- ]?/i,'').replace(/[-\s]/g,'').toLowerCase();
  return /^[a-f0-9]{32}$/.test(s)?s:null;
}
export function verifyURL(id,base){
  const u=new URL('verifikasi.html',base||location.href);
  if(id==='contoh')u.searchParams.set('contoh','1');
  else u.searchParams.set('id',id);
  return u.href;
}
