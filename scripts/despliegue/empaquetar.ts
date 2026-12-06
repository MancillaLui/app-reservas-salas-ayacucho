import {cp,mkdir,readdir,readFile,writeFile,stat} from 'node:fs/promises';
import {resolve} from 'node:path';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
async function main(){
 const root=resolve('output/release');await mkdir(root,{recursive:true});
 const web=resolve(root,'web'),assets=resolve(root,'assets');await mkdir(web,{recursive:true});await mkdir(resolve(assets,'_next'),{recursive:true});
 await cp('.next',resolve(web,'.next'),{recursive:true,filter:p=>!p.replaceAll('\\','/').includes('/.next/cache')});
 for(const f of ['package.json','package-lock.json','next.config.ts'])await cp(f,resolve(web,f));
 try{await stat('public');await cp('public',resolve(web,'public'),{recursive:true});await cp('public',assets,{recursive:true});}catch{}
 await cp('.next/static',resolve(assets,'_next/static'),{recursive:true});
 const sha=process.env.RELEASE_SHA||execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
 const buildId=(await readFile('.next/BUILD_ID','utf8')).trim();
 if(buildId!==sha)throw new Error('Compila con RELEASE_SHA antes de empaquetar; no mezclar revisiones.');
 const files:Record<string,{sha256:string;bytes:number}>={};
 for(const [name,dir] of [['web',web],['assets',assets]]){
  const file=resolve(root,name+'.tar.gz');execFileSync('tar',['-czf',file,'-C',dir,'.']);const data=await readFile(file);files[name+'.tar.gz']={sha256:createHash('sha256').update(data).digest('hex'),bytes:data.length};
 }
 const chunks=await readdir('.next/static/chunks');
 const manifest={sha,buildId,assetPrefix:process.env.ASSET_PREFIX||null,fecha:new Date().toISOString(),files,probe:'/_next/static/chunks/'+chunks.find(x=>x.endsWith('.js'))};
 await writeFile(resolve(root,'release-manifest.json'),JSON.stringify(manifest,null,2));await writeFile(resolve(assets,'release-manifest.json'),JSON.stringify(manifest,null,2));
 // Repack after manifest insertion; manifest hashes attest archives without recursive embedding.
 console.log('Paquetes de la misma compilación preparados en output/release.');
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});
