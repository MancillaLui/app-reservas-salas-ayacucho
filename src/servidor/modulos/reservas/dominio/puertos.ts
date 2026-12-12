import type {ConsultaPagina,Pagina} from '../../../../compartido/contratos/tipos';
import type { Actor, EquipoSolicitado, EscenarioMensaje, EscenarioPago, Reserva } from '../../../../compartido/contratos/tipos';
export type CrearReserva = { salaId: string; inicio: string; fin: string; equipos: EquipoSolicitado[] };
export interface ReservaRepository {
  registrarInasistencia(actor:Actor,id:string):Promise<Reserva>;
  estadoPago(actor:Actor,id:string):Promise<import('../../../../compartido/contratos/tipos').EstadoPagoReserva>;
 pagina(actor:Actor,q:ConsultaPagina):Promise<Pagina<Reserva>>;
  reprogramar(actor:Actor,id:string,input:import('../../../../compartido/contratos/tipos').Reprogramacion):Promise<Reserva>;
  crear(actor: Actor, input: CrearReserva): Promise<Reserva>;
  listar(actor: Actor): Promise<Reserva[]>;
  obtener(id: string): Promise<Reserva>;
  cancelar(actor: Actor, id: string, motivo: string): Promise<Reserva>;
  iniciarPago(actor: Actor, id: string, clave: string): Promise<{ reserva: Reserva; pagoId: string; terminado: boolean }>;
  terminarPago(id: string, pagoId: string, aprobado: boolean, referencia: string, mensaje?: EscenarioMensaje): Promise<Reserva>;
  marcarPagoIncierto(pagoId: string): Promise<void>;
}
export interface PagoPort {
  cobrar(pagoId: string, montoCentimos: number, escenario: EscenarioPago): Promise<{ aprobado: boolean; referencia: string }>;
}
export interface MensajeriaPort {
  programar(reserva: Reserva, escenario: EscenarioMensaje): Promise<void>;
}
