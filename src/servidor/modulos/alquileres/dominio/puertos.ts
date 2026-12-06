import type {ConsultaPagina,Pagina} from '../../../../compartido/contratos/tipos';
import type {Actor,Alquiler,Recurso,AccionAlquiler,EquipoSolicitado} from '../../../../compartido/contratos/tipos';
export type SolicitudAlquiler={retiro:string;devolucion:string;instrumentos:EquipoSolicitado[]};
export interface AlquilerRepository {
 pagina(actor:Actor,q:ConsultaPagina):Promise<Pagina<Alquiler>>;
 instrumentos():Promise<Recurso[]>;
 disponibilidad(inicio:string,fin:string):Promise<{equipo_id:string;disponible:number}[]>;
 crear(actor:Actor,input:SolicitudAlquiler):Promise<Alquiler>;
 listar(actor:Actor):Promise<Alquiler[]>;
 obtener(actor:Actor,id:string):Promise<Alquiler>;
 actuar(actor:Actor,id:string,accion:AccionAlquiler,observaciones:string):Promise<Alquiler>;
}
