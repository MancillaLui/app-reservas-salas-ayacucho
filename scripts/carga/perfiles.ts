export function perfilesCarga(flags:string[]){
  const permitidos=['--objetivo','--stress','--smoke','--comparison'];
  if(flags.some(flag=>!permitidos.includes(flag))||flags.length>1)throw new Error('Usa una sola opción: --objetivo, --stress, --smoke o --comparison.');
  const cliente=(nombre:string,vus:number,duracion:string)=>({nombre,vus,duracion,script:'tests/load/negocio.js',modo:'stable'});
  const admin=(nombre:string,duracion:string)=>({nombre,vus:1,duracion,script:'tests/load/administracion.js',modo:'admin'});
  const mixto=(nombre:string,vus:number,duracion:string)=>({nombre,vus,duracion,script:'tests/load/mixto.js',modo:'mixed'});
  switch(flags[0]){
    case '--stress':return [{nombre:'stress',vus:2000,duracion:'3m',script:'tests/load/negocio.js',modo:'stress'}];
    case '--smoke':return [cliente('smoke',2,'15s'),admin('admin-smoke','5s'),mixto('mixto-smoke',2,'5s')];
    case '--comparison':return [cliente('comparison',5,'60s')];
    default:return [cliente('20',20,'10m'),cliente('50',50,'10m'),admin('admin','60s'),mixto('mixto',20,'60s')];
  }
}
