import {ListadosAdmin} from './infraestructura/persistencia/listados-admin';
import {PgPagosManuales} from './modulos/pagos/infraestructura/pg-pagos-manuales';
import {PagosManualesService} from './modulos/pagos/aplicacion/pagos-manuales-service';
import {sincronizarCatalogo} from './infraestructura/cache/sincronizacion';
import { Database } from './infraestructura/persistencia/database';
import { CatalogoService } from './modulos/catalogo';
import { PgCatalogoRepository } from './modulos/catalogo/infraestructura/pg-catalogo-repository';
import { ReservasService } from './modulos/reservas';
import { PgReservaRepository } from './modulos/reservas/infraestructura/pg-reserva-repository';
import { AdministracionReservas } from './modulos/reservas/infraestructura/administracion';
import { AdministracionService } from './modulos/reservas/aplicacion/administracion-service';
import { MensajeriaSimulada } from './modulos/reservas/infraestructura/mensajeria-simulada';
import { PagosService, PagoSimulado } from './modulos/pagos';
import { UsuariosService } from './modulos/usuarios';
import { SupabaseIdentidad } from './modulos/usuarios/infraestructura/supabase-identidad';
import { Cache } from './infraestructura/cache/cache';
import {AlquileresService} from './modulos/alquileres/aplicacion/alquileres-service';
import {PgAlquilerRepository} from './modulos/alquileres/infraestructura/pg-alquiler-repository';
import type { Recurso } from '../compartido/contratos/tipos';
export function crearServicios(db=new Database(),sincronizar=false) {
  const repo=new PgReservaRepository(db);
  const caches={salas:new Cache<Recurso[]>(),equipos:new Cache<Recurso[]>()};
  const detenerCache=sincronizar?sincronizarCatalogo(db,caches):()=>{};
  return {db,detenerCache,listadosAdmin:new ListadosAdmin(db),pagosManuales:new PagosManualesService(new PgPagosManuales(db)),alquileres:new AlquileresService(new PgAlquilerRepository(db)),catalogo:new CatalogoService(new PgCatalogoRepository(db),caches),
    reservas:new ReservasService(repo,new PagosService(new PagoSimulado()),new MensajeriaSimulada(db)),
    usuarios:new UsuariosService(new SupabaseIdentidad(db)),admin:new AdministracionService(new AdministracionReservas(db,repo))};
}
type Servicios=ReturnType<typeof crearServicios>;
const state=globalThis as typeof globalThis & {serviciosReservas?:Servicios};
export function servicios() { return state.serviciosReservas??=(crearServicios(undefined,true)); }
