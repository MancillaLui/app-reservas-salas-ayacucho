import {Database} from '../../src/servidor/infraestructura/persistencia/database';
import {resolve} from 'node:path';
async function main(){
 const url=process.env.TEST_DATABASE_URL;if(!url||!new URL(url).pathname.endsWith('_test')||!['127.0.0.1','localhost'].includes(new URL(url).hostname))throw Error('Solo base local _test');
 const carpeta=resolve(process.argv[2]),permitida=resolve('tmp')+require('node:path').sep;if(!carpeta.startsWith(permitida))throw Error('Carpeta de ensayo fuera de tmp');
 const {crearServicios}=require(resolve(carpeta,'src/servidor/composicion.ts'));
 const db=new Database(url,'disable');try{
 const s=crearServicios(db);const actor={id:'30000000-0000-4000-8000-000000000001',role:'CLIENTE'},admin={id:'30000000-0000-4000-8000-000000000002',role:'ADMIN'};
 const r=(await db.query("SELECT reserva_id,id FROM pagos WHERE origen='MANUAL' AND estado='EN_REVISION' LIMIT 1")).rows[0];if(!r)throw Error('Falta fixture manual');
 const estado=await s.reservas.estadoPago(actor,r.reserva_id);if(estado.pago.estado!=='EN_REVISION')throw Error('Versión anterior no reconoce pago');
 await s.pagosManuales.revisar(admin,r.id,{aprobado:true,motivo:'Ensayo aislado de versión anterior',requiereReembolso:false});
 const final=await s.reservas.cancelar(actor,r.reserva_id,'Cancelación de ensayo de compatibilidad');
 const p=(await db.query('SELECT reembolso_pendiente,origen FROM pagos WHERE id=$1',[r.id])).rows[0];if(final.estado!=='CANCELADA'||!p.reembolso_pendiente||p.origen!=='MANUAL')throw Error('No conserva reglas de devolución');
 console.log(JSON.stringify({version:'ea2d5ec63aaec9b7740b6097424eb29df2fd953c',lectura:true,revision:true,cancelacion:true,devolucionPendiente:true,limite:'Backend anterior con esquema vigente y datos sintéticos; no reversión de producción ni ensayo del navegador anterior.'}));
 }finally{await db.pool.end();}
}
main().catch(()=>{console.error('Falló el ensayo aislado de compatibilidad');process.exitCode=1;});
