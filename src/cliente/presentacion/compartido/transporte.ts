export class ApiError extends Error {
  constructor(message:string,public status:number,public code?:string){super(message);}
}

/** One attempt only: an interrupted mutation may already have reached the server. */
export async function solicitarJson<T>(url:string,init:RequestInit={},timeoutMs=20000):Promise<T>{
  const control=new AbortController();
  let vencido=false;
  const cancelar=()=>control.abort();
  const original=init.signal;
  if(original?.aborted)cancelar();
  else original?.addEventListener('abort',cancelar,{once:true});
  const timer=setTimeout(()=>{vencido=true;control.abort();},timeoutMs);
  const consulta=!init.method||['GET','HEAD'].includes(init.method.toUpperCase());
  const incierto=consulta?'Intenta nuevamente.':'Verifica el estado de la operación antes de volver a enviarla.';
  try{
    const response=await fetch(url,{...init,signal:control.signal});
    if(response.status===204)return null as T;
    const texto=await response.text();
    let resultado:unknown;
    try{resultado=JSON.parse(texto);}catch{
      throw new ApiError('El servidor devolvió una respuesta no válida. '+incierto,response.ok?502:response.status,'RESPUESTA_INVALIDA');
    }
    if(!response.ok){
      const error=(resultado as {error?:{message?:unknown;code?:unknown}}|null)?.error;
      throw new ApiError(typeof error?.message==='string'?error.message:'No pudimos completar la solicitud. '+incierto,response.status,typeof error?.code==='string'?error.code:undefined);
    }
    return resultado as T;
  }catch(error){
    if(error instanceof ApiError)throw error;
    if(control.signal.aborted)throw new ApiError(vencido?'La solicitud tardó demasiado. '+incierto:'La solicitud fue cancelada. '+incierto,0,vencido?'TIEMPO_AGOTADO':'SOLICITUD_CANCELADA');
    throw new ApiError('No pudimos conectar con el servidor. '+incierto,0,'ERROR_RED');
  }finally{
    clearTimeout(timer);
    original?.removeEventListener('abort',cancelar);
  }
}
