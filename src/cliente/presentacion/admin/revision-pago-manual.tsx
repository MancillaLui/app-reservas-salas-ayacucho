'use client';
import Image from 'next/image';
import {useState,type FormEvent} from 'react';
import type {DatosPagoManual} from '../../../compartido/contratos/tipos';
import {api} from '../compartido/api';
import {useAccion} from '../compartido/hooks';
import {fecha} from '../compartido/formatos';
import {Avisos} from '../compartido/ui';
export function RevisionPagoManual({id,manual,actualizar}:{id:string;manual:DatosPagoManual;actualizar:()=>Promise<void>}){
 const [foto,setFoto]=useState<string|null>();
 async function mostrar(){
  if(foto){setFoto(undefined);return;}
  await a.ejecutar(async()=>setFoto((await api<{imagen:string|null}>(`admin/pagos/${id}/comprobante`)).imagen));
 }
 const [decision,setDecision]=useState<boolean|null>(null),[motivo,setMotivo]=useState(''),[verificado,setVerificado]=useState(false),[devolucion,setDevolucion]=useState(false);const a=useAccion();
 async function enviar(e:FormEvent){e.preventDefault();if(decision===null||(decision&&!verificado))return;await a.ejecutar(async()=>{await api(`admin/pagos/${id}/revision-manual`,'POST',{aprobado:decision,motivo,requiereReembolso:!decision&&devolucion});setDecision(null);a.setMensaje('Revisión registrada.');await actualizar();});}
 return <div><details><summary>Revisar operación Yape</summary><dl><dt>Operación declarada</dt><dd>{manual.referencia_declarada}</dd><dt>Pagador</dt><dd>{manual.nombre_pagador}</dd><dt>Fecha declarada</dt><dd>{fecha(manual.operado_en)}</dd><dt>Destino</dt><dd>{manual.destino_telefono} · {manual.destino_titular}</dd><dt>Plazo de revisión</dt><dd>{fecha(manual.revision_hasta)}</dd></dl>
 {foto===null?<p role="status">Sin comprobante adjunto.</p>:<button className="boton secundario" type="button" disabled={a.ocupado} onClick={mostrar}>{foto?'Ocultar comprobante':'Ver comprobante'}</button>}
 {foto&&<Image unoptimized src={`data:image/jpeg;base64,${foto}`} width={640} height={800} style={{display:'block',width:'100%',maxWidth:640,height:'auto'}} alt="Comprobante de Yape enviado por el cliente"/>}
 <p>Verifica en tu cuenta Yape el ingreso, importe, fecha y operación. La captura por sí sola no acredita el pago.</p>{Date.parse(manual.revision_hasta)<Date.now()&&<p className="aviso error">Revisión atrasada: atender antes de liberar o reasignar el horario.</p>}<div className="acciones"><button className="boton secundario" onClick={()=>{setDecision(true);setVerificado(false);}}>Aprobar pago manual</button><button className="boton texto peligro" onClick={()=>{setDecision(false);setDevolucion(false);}}>Rechazar reporte</button></div></details><Avisos error={a.error} mensaje={a.mensaje}/>{decision!==null&&<form onSubmit={enviar}><h3>{decision?'Confirmar ingreso verificado':'Rechazar reporte de pago'}</h3><label>Motivo de revisión<textarea required minLength={3} maxLength={300} value={motivo} onChange={e=>setMotivo(e.target.value)}/></label>{decision?<label><input type="checkbox" required checked={verificado} onChange={e=>setVerificado(e.target.checked)}/> Verifiqué el ingreso real y su importe en la cuenta receptora.</label>:<label><input type="checkbox" checked={devolucion} onChange={e=>setDevolucion(e.target.checked)}/> Hubo ingreso y queda una devolución manual pendiente.</label>}<p>{decision?'Confirmará la reserva.':'Cancelará la reserva y liberará el horario. Aclara cualquier dinero recibido antes de rechazar.'}</p><div className="acciones"><button className="boton" disabled={a.ocupado||(decision&&!verificado)}>Guardar revisión manual</button><button type="button" className="boton secundario" disabled={a.ocupado} onClick={()=>setDecision(null)}>Volver</button></div></form>}</div>;
}
