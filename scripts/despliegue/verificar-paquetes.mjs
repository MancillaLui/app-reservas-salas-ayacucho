import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
const dir=process.argv[2];
const sha=process.env.RELEASE_SHA;
if(!dir||! /^[a-f0-9]{40}$/.test(sha||''))throw new Error('Indica directorio y RELEASE_SHA válido');
const manifest=JSON.parse(await readFile(resolve(dir,'release-manifest.json'),'utf8'));
if(manifest.sha!==sha||manifest.buildId!==sha)throw new Error('Release existente corresponde a otra revisión');
if(manifest.assetPrefix!==(process.env.ASSET_PREFIX||null))throw new Error('La CDN configurada difiere de la compilación existente; requiere un nuevo commit y build');
for(const name of ['web.tar.gz','assets.tar.gz']){
 const bytes=await readFile(resolve(dir,name));
 const entry=manifest.files?.[name];
 if(!entry||entry.bytes!==bytes.length||entry.sha256!==createHash('sha256').update(bytes).digest('hex'))throw new Error('Paquete ausente o alterado: '+name);
}
console.log('Identidad, CDN, tamaños y hashes de ambos paquetes verificados');
