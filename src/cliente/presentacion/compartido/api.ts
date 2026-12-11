'use client';
import {supabaseBrowser} from '../../infraestructura/supabase';
import {ApiError,solicitarJson} from './transporte';
export {ApiError} from './transporte';
export async function api<T>(path:string,method='GET',data?:unknown,headers:Record<string,string>={},signal?:AbortSignal):Promise<T>{
  const client=supabaseBrowser();
  const session=client?await client.auth.getSession():null;
  if(session?.error)throw new ApiError('Tu sesión no se pudo recuperar. Inicia sesión nuevamente.',401);
  const token=session?.data.session?.access_token;
  try{
    return await solicitarJson<T>(`/api/v1/${path}`,{method,cache:'no-store',signal,headers:{...(data!==undefined?{'Content-Type':'application/json'}:{}),...(token?{Authorization:`Bearer ${token}`} :{}),...headers},...(data!==undefined?{body:JSON.stringify(data)}:{})});
  }catch(error){
    if(error instanceof ApiError&&error.status===401)window.dispatchEvent(new Event('ensaya:session-invalid'));
    throw error;
  }
}
