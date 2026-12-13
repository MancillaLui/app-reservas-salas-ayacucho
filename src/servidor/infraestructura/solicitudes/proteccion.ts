import {AppError} from '../../../compartido/dominio/errores';
export async function leerJsonLimitado(req:Request,max=32768){
 const reader=req.body?.getReader();if(!reader)throw new AppError(400,'JSON_INVALIDO','El cuerpo debe ser JSON válido.');
 const partes:Uint8Array[]=[];let bytes=0;
 try{while(true){const {done,value}=await reader.read();if(done)break;bytes+=value.byteLength;if(bytes>max){await reader.cancel();throw new AppError(413,'CUERPO_GRANDE',max===32768?'La solicitud excede 32 KB.':'La solicitud excede el tamaño permitido.');}partes.push(value);}}
 finally{reader.releaseLock();}
 const buffer=new Uint8Array(bytes);let offset=0;for(const parte of partes){buffer.set(parte,offset);offset+=parte.length;}
 try{return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(buffer));}catch{throw new AppError(400,'JSON_INVALIDO','El cuerpo debe ser JSON válido.');}
}
export function crearLimiteEscrituras(max=240,ventana=60000,reloj=Date.now){
 const entradas=new Map<string,{inicio:number;cantidad:number}>();
 return (id:string)=>{
  const now=reloj();let e=entradas.get(id);
  if(!e||now-e.inicio>=ventana){
   if(!e&&entradas.size>=10000){for(const [key,value] of entradas)if(now-value.inicio>=ventana)entradas.delete(key);if(entradas.size>=10000)throw new AppError(503,'CAPACIDAD_TEMPORAL','Intenta nuevamente en un minuto.');}
   e={inicio:now,cantidad:0};entradas.set(id,e);
  }
  if(++e.cantidad>max)throw new AppError(429,'DEMASIADAS_SOLICITUDES','Demasiadas operaciones. Espera un minuto antes de intentarlo nuevamente.');
 };
}
export const limitarEscritura=crearLimiteEscrituras();
