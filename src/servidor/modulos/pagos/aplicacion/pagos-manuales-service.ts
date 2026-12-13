import type {Actor,ReportePagoManual,RevisionPagoManual} from '../../../../compartido/contratos/tipos';
import {exigir} from '../../../../compartido/dominio/errores';
import type {PagoManualPort,DestinoManual} from '../dominio/manual-port';
export class PagosManualesService {
 constructor(private readonly repo:PagoManualPort){}
 comprobante(actor:Actor,id:string){return this.repo.comprobante(actor,id);}
 reportar(actor:Actor,id:string,clave:string,input:ReportePagoManual,destino:DestinoManual){return this.repo.reportar(actor,id,clave,input,destino);}
 revisar(actor:Actor,id:string,input:RevisionPagoManual){exigir(actor.role==='ADMIN',403,'PROHIBIDO','Se requiere administrador.');return this.repo.revisar(actor,id,input);}
}
