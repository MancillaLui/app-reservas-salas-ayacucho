import { exigirHorario } from '../../../../compartido/dominio/ensayo';
import type {ConsultaPagina} from '../../../../compartido/contratos/tipos';
import type { Actor, EscenarioMensaje, EscenarioPago } from '../../../../compartido/contratos/tipos';
import { AppError,exigir } from '../../../../compartido/dominio/errores';
import { puedeVer, validarEquipos, validarIntervalo } from '../dominio/reglas';
import type { CrearReserva, MensajeriaPort, PagoPort, ReservaRepository } from '../dominio/puertos';

export class ReservasService {
  constructor(private readonly repo: ReservaRepository, private readonly pagos: PagoPort, private readonly mensajes: MensajeriaPort) {}
  crear(actor: Actor, input: CrearReserva) { validarIntervalo(input.inicio, input.fin); validarEquipos(input.equipos); exigir(input.equipos.length===0,400,'ALQUILER_SEPARADO','Los instrumentos se alquilan por separado para uso externo.'); exigirHorario(input.inicio,input.fin); return this.repo.crear(actor, input); }
 pagina(actor:Actor,q:ConsultaPagina){return this.repo.pagina(actor,q);}
  estadoPago(actor:Actor,id:string){return this.repo.estadoPago(actor,id);}
  listar(actor: Actor) { return this.repo.listar(actor); }
  reprogramar(actor:Actor,id:string,input:import('../../../../compartido/contratos/tipos').Reprogramacion) { validarIntervalo(input.inicio,input.fin);exigirHorario(input.inicio,input.fin);return this.repo.reprogramar(actor,id,input); }
  async obtener(actor: Actor, id: string) { const reserva = await this.repo.obtener(id); puedeVer(actor, reserva); return reserva; }
  async registrarInasistencia(actor:Actor,id:string) {
    exigir(actor.role==='ADMIN',403,'PROHIBIDO','Solo administración puede registrar inasistencias.');
    return this.repo.registrarInasistencia(actor,id);
  }
  cancelar(actor: Actor, id: string, motivo: string) { return this.repo.cancelar(actor, id, motivo); }
  async pagar(actor: Actor, id: string, clave: string, escenario: EscenarioPago, mensaje: EscenarioMensaje) {
    const intento = await this.repo.iniciarPago(actor, id, clave);
    if (intento.terminado) return intento.reserva;
    let resultado;
    try { resultado = await this.pagos.cobrar(intento.pagoId, intento.reserva.total_centimos, escenario); }
    catch {
      await this.repo.marcarPagoIncierto(intento.pagoId);
      throw new AppError(503, 'PAGO_INCIERTO', 'El resultado de pago es incierto. La reserva conserva sus recursos hasta la conciliación; no repitas el cobro.');
    }
    const reserva = await this.repo.terminarPago(id, intento.pagoId, resultado.aprobado, resultado.referencia, mensaje);
    if (resultado.aprobado) {
      // Persisted confirmation precedes notification. Delivery is handled by the worker.
      await this.mensajes.programar(reserva, mensaje).catch(error => console.error('Notificación no programada', { reservaId: reserva.id, error: String(error) }));
    }
    return reserva;
  }
}
