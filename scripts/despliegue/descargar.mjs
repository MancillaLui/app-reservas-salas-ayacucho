import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
const kind=process.argv.includes('--assets')?'assets':'web';
const sha=process.env.RELEASE_SHA||process.env.RENDER_GIT_COMMIT;
if(!/^[a-f0-9]{40}$/.test(sha||''))throw new Error('RELEASE_SHA debe identificar una revisión aprobada.');
const repo=process.env.GITHUB_REPOSITORY||'MancillaLui/app-reservas-salas-ayacucho';
const base=`https://github.com/${repo}/releases/download/entrega-${sha}`;
async function get(name){const r=await fetch(base+'/'+name);if(!r.ok)throw new Error('No existe paquete aprobado '+name);return Buffer.from(await r.arrayBuffer());}
const manifest=JSON.parse((await get('release-manifest.json')).toString());
if(manifest.sha!==sha||manifest.buildId!==sha)throw new Error('La revisión del paquete no coincide.');
const archive=await get(kind+'.tar.gz');
if(createHash('sha256').update(archive).digest('hex')!==manifest.files[kind+'.tar.gz'].sha256)throw new Error('Hash de paquete incorrecto');
await mkdir('tmp',{recursive:true});const file='tmp/'+kind+'.tar.gz';await writeFile(file,archive);
const names=execFileSync('tar',['-tzf',file],{encoding:'utf8'}).split(/\r?\n/).filter(Boolean);
if(names.some(n=>n.startsWith('/')||n.split('/').includes('..')||/\.env/.test(n)))throw new Error('Paquete contiene rutas no permitidas');
const target=kind==='assets'?'cdn-public':'.';await mkdir(target,{recursive:true});execFileSync('tar',['-xzf',file,'-C',target]);
if(kind==='web'&&(await readFile('.next/BUILD_ID','utf8')).trim()!==sha)throw new Error('Build no coincide');
await writeFile((kind==='assets'?'cdn-public/':'')+'release-manifest.json',JSON.stringify(manifest));
if(kind==='web'){await mkdir('public',{recursive:true});await writeFile('public/release-manifest.json',JSON.stringify(manifest));}
console.log('Compilación aprobada descargada:',sha,kind);
