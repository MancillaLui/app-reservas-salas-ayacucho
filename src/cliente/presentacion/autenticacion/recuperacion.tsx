'use client';
import {useState,type FormEvent} from 'react';
import Link from 'next/link';
import {supabaseBrowser} from '../../infraestructura/supabase';
import {useAccion} from '../compartido/hooks';
import {Avisos,Marca} from '../compartido/ui';
export function Recuperacion({cambiar=false}:{cambiar?:boolean}){
 const [email,setEmail]=useState(''),[clave,setClave]=useState(''),[confirmacion,setConfirmacion]=useState(''),[tipo,setTipo]=useState('recuperar'),[proximo,setProximo]=useState(0),[terminado,setTerminado]=useState(false);const a=useAccion();
 async function enviar(e:FormEvent){e.preventDefault();await a.ejecutar(async()=>{
  if(Date.now()<proximo)throw new Error('Espera un minuto antes de solicitar otro correo.');
  const client=supabaseBrowser();if(!client)throw new Error('El acceso no está configurado.');
  if(cambiar){
   if(clave!==confirmacion)throw new Error('Las contraseñas deben coincidir.');
   const result=await client.auth.updateUser({password:clave});if(result.error)throw new Error('El enlace no es válido o no fue posible actualizar. Solicita otro enlace.');
   setClave('');setConfirmacion('');await client.auth.signOut();setTerminado(true);return;
  }
  setProximo(Date.now()+60000);
  const options={redirectTo:window.location.origin+'/ingresar'};
  const result=tipo==='recuperar'?await client.auth.resetPasswordForEmail(email.trim(),options):await client.auth.resend({type:'signup',email:email.trim(),options:{emailRedirectTo:options.redirectTo}});
  if(result.error)throw new Error('No pudimos enviar la solicitud. Espera un minuto y vuelve a intentarlo.');
  a.setMensaje('Si la cuenta corresponde a esta solicitud, recibirás un correo. Revisa también spam.');
 });}
 return <main className="acceso-recuperar"><Marca/><section className="tarjeta"><p className="ceja">SEGURIDAD DE TU CUENTA</p><h1>{cambiar?'Cambiar contraseña':'Recuperar acceso'}</h1><Avisos error={a.error} mensaje={a.mensaje}/>{terminado?<p role="status">Contraseña actualizada. Inicia sesión con tu nueva contraseña.</p>:<form onSubmit={enviar}>{cambiar?<><label>Nueva contraseña<input type="password" autoComplete="new-password" minLength={8} required value={clave} onChange={e=>setClave(e.target.value)}/></label><label>Repite la contraseña<input type="password" autoComplete="new-password" minLength={8} required value={confirmacion} onChange={e=>setConfirmacion(e.target.value)}/></label></>:<><label>Qué necesitas<select value={tipo} onChange={e=>setTipo(e.target.value)}><option value="recuperar">Recuperar contraseña</option><option value="confirmar">Reenviar confirmación</option></select></label><label>Correo electrónico<input type="email" autoComplete="email" required value={email} onChange={e=>setEmail(e.target.value)}/></label></>}<button className="boton" disabled={a.ocupado}>{cambiar?'Guardar nueva contraseña':'Solicitar correo'}</button></form>}<Link className="enlace" href="/ingresar">Volver a iniciar sesión</Link></section></main>;
}
