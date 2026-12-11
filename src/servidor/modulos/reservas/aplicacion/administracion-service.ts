import type { Actor } from '../../../../compartido/contratos/tipos';
import { exigir } from '../../../../compartido/dominio/errores';
import { validarIntervalo } from '../../../../compartido/dominio/intervalo';
import type { AdministracionPort,BloqueoInput,ConsultaOperacion } from '../dominio/administracion-port';
import { rangoReporte } from '../dominio/reportes';
export class AdministracionService {
  constructor(private readonly repo:AdministracionPort) {}
  private admin(actor:Actor) {exigir(actor.role==='ADMIN',403,'PROHIBIDO','Se requiere administrador.');}
  bloqueos(actor:Actor) {this.admin(actor);return this.repo.bloqueos(actor);}
  crearBloqueo(actor:Actor,input:BloqueoInput) {this.admin(actor);validarIntervalo(input.inicio,input.fin);return this.repo.crearBloqueo(actor,input);}
  desbloquear(actor:Actor,id:string) {this.admin(actor);return this.repo.desbloquear(actor,id);}
  paginaPagos(actor:Actor,q:ConsultaOperacion) {this.admin(actor);return this.repo.paginaPagos(actor,q);}
  paginaNotificaciones(actor:Actor,q:ConsultaOperacion) {this.admin(actor);return this.repo.paginaNotificaciones(actor,q);}
  pagos(actor:Actor) {this.admin(actor);return this.repo.pagos(actor);}
  conciliar(actor:Actor,id:string,aprobado:boolean) {this.admin(actor);return this.repo.conciliar(actor,id,aprobado);}
  notificaciones(actor:Actor) {this.admin(actor);return this.repo.notificaciones(actor);}
  reportes(actor:Actor,desde?:string,hasta?:string) {this.admin(actor);const r=rangoReporte(desde,hasta);return this.repo.reportes(actor,r.desde,r.hasta);}
}
