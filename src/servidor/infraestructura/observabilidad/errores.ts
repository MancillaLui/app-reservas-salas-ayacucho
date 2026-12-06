/** Bound log volume; report suppressed repetitions on the next emission. */
export function crearRegistroErrores(now=Date.now,write=(data:unknown)=>console.error('Error API',data)) {
 const registros=new Map<string,{ultimo:number;suprimidos:number}>();
 return (error:unknown)=>{
  const code=String((error as {code?:unknown})?.code??'DEPENDENCIA');
  const message=(error instanceof Error?error.message:'Desconocido').replace(/postgres(?:ql)?:\/\/[^\s]+/gi,'[conexión privada]').slice(0,200);
  const key=code+':'+message,actual=now(),previo=registros.get(key);
  if(previo&&actual-previo.ultimo<10000){previo.suprimidos++;return;}
  write({code,message,repeticiones:previo?.suprimidos??0});
  if(registros.size>=20&&!previo)registros.delete(registros.keys().next().value!);
  registros.set(key,{ultimo:actual,suprimidos:0});
 };
}
export const registrarErrorApi=crearRegistroErrores();
