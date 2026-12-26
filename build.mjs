// Vercel menjalankan file ini otomatis. Tidak perlu instalasi dependensi.
import {cpSync, readFileSync, writeFileSync, mkdirSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {parseConfig} from './docs/settings.js';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('.',import.meta.url)));
const sandbox={window:{}};
runInNewContext(readFileSync('docs/config.js','utf8'),sandbox,{timeout:1000});
const cfg=sandbox.window.PARAF_CONFIG;
const env=process.env;
if(env.SUPABASE_URL || env.SUPABASE_PUBLISHABLE_KEY){
  if(!env.SUPABASE_URL || !env.SUPABASE_PUBLISHABLE_KEY)
    throw Error('Pasang kedua variabel SUPABASE_URL dan SUPABASE_PUBLISHABLE_KEY di Vercel.');
}
const publicConfig={
  SUPABASE_URL:env.SUPABASE_URL||cfg.SUPABASE_URL,
  SUPABASE_PUBLISHABLE_KEY:env.SUPABASE_PUBLISHABLE_KEY||cfg.SUPABASE_PUBLISHABLE_KEY,
  PUBLIC_SITE_URL:env.PUBLIC_SITE_URL||cfg.PUBLIC_SITE_URL||''
};
const config=parseConfig(publicConfig);
mkdirSync('dist',{recursive:true});
cpSync('docs','dist',{recursive:true,filter:f=>!f.endsWith('/config.js')&&!f.endsWith('/.nojekyll')});
writeFileSync('dist/config.js','window.PARAF_CONFIG = Object.freeze('+JSON.stringify(publicConfig,null,2)+');\n');
console.log(config?'Paraf V4 siap terhubung ke Supabase.':'Paraf V4 siap untuk demo dan mode teks. Isi dua variabel Supabase untuk mode online.');
