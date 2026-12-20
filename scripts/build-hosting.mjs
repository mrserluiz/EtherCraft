import {execFileSync} from 'node:child_process';
import {mkdirSync,readFileSync,writeFileSync,existsSync,lstatSync} from 'node:fs';
import {dirname} from 'node:path';
const out='dist-ethercraft';
if(existsSync(out))throw Error('Use uma cópia limpa do repositório.');
const paths=execFileSync('git',['ls-files','-z'],{encoding:'utf8',maxBuffer:32000000}).split('\0');
for(const path of paths){
 if(!/^(?:assets|css|js|pages|fonts|images|data|audio|icons)\/|^[^/]+\.(?:html|js|css|webmanifest|ico|png|svg|txt|xml)$/.test(path))continue;
 if(!lstatSync(path).isFile()||path.split('/').some(p=>p.startsWith('.')))continue;
 let data=readFileSync(path);
 if(/\.(html|css|js|mjs|json|webmanifest|xml|txt)$/i.test(path)){
   data=data.toString().replaceAll('https://mrserluiz.github.io/EtherCraft/','https://ethercraftmc.web.app/').replaceAll('/EtherCraft/','/');
 }
 mkdirSync(dirname(out+'/'+path),{recursive:true});
 writeFileSync(out+'/'+path,data);
}
const manifest=JSON.parse(readFileSync(out+'/assets/icons/site.webmanifest','utf8'));
if(manifest.scope!=='/'||manifest.start_url!=='/')throw Error('Escopo incorreto');
for(const page of ['index.html','404.html','pages/eventos.html','pages/login.html','pages/wiki.html','js/modules/amigo-secreto/index.html','ether-notify.js','js/firebase.js','js/main.js'])
 if(!existsSync(out+'/'+page))throw Error('Ausente: '+page);
console.log('Cópia Firebase pronta. GitHub Pages preservado.');
