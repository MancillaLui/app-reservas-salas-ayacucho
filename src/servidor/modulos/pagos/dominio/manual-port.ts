import type {Actor,Reserva,ReportePagoManual,RevisionPagoManual,ConfiguracionPagos} from '../../../../compartido/contratos/tipos';
export type DestinoManual=Extract<ConfiguracionPagos,{modo:'manual'}>;
export interface PagoManualPort {
 comprobante(actor:Actor,id:string):Promise<string|null>;
 reportar(actor:Actor,id:string,clave:string,input:ReportePagoManual,destino:DestinoManual):Promise<Reserva>;
 revisar(actor:Actor,pagoId:string,input:RevisionPagoManual):Promise<Reserva>;
}
