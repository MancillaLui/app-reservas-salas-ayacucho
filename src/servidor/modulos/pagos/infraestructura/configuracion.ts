import type {ConfiguracionPagos} from '../../../../compartido/contratos/tipos';
import {exigir} from '../../../../compartido/dominio/errores';
export function configuracionPagos():ConfiguracionPagos{
 const modo=process.env.PAGOS_MODO??'simulado';
 exigir(['simulado','manual'].includes(modo),503,'PAGOS_NO_CONFIGURADOS','La configuración de pagos no es válida.');
 if(modo==='simulado')return {modo};
 const telefono=process.env.YAPE_TELEFONO??'',titular=process.env.YAPE_TITULAR?.trim()??'',revisionMinutos=Number(process.env.PAGO_REVISION_MINUTOS??'120');
 exigir(/^9[0-9]{8}$/.test(telefono)&&titular.length>=2&&titular.length<=100&&Number.isInteger(revisionMinutos)&&revisionMinutos>=1&&revisionMinutos<=1440,503,'PAGOS_NO_CONFIGURADOS','El administrador debe configurar los datos de pago.');
 return {modo:'manual',telefono,titular,revisionMinutos};
}
