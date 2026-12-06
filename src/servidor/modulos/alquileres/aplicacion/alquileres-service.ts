import type {ConsultaPagina} from '../../../../compartido/contratos/tipos';
import {exigir} from '../../../../compartido/dominio/errores';
import {validarIntervalo} from '../../../../compartido/dominio/intervalo';
import type {Actor,AccionAlquiler} from '../../../../compartido/contratos/tipos';
import type {AlquilerRepository,SolicitudAlquiler} from '../dominio/puertos';
import {validarSolicitud} from '../dominio/reglas';
export class AlquileresService {
 constructor(private readonly repo:AlquilerRepository){}
 instrumentos(){return this.repo.instrumentos();}
 disponibilidad(inicio:string,fin:string){validarIntervalo(inicio,fin);return this.repo.disponibilidad(inicio,fin);}
 crear(actor:Actor,input:SolicitudAlquiler){validarSolicitud(input);return this.repo.crear(actor,input);}
 pagina(actor:Actor,q:ConsultaPagina){return this.repo.pagina(actor,q);}
 listar(actor:Actor){return this.repo.listar(actor);}
 obtener(actor:Actor,id:string){return this.repo.obtener(actor,id);}
 actuar(actor:Actor,id:string,accion:AccionAlquiler,observaciones:string){exigir(observaciones.trim().length>=3&&observaciones.trim().length<=300,400,'OBSERVACIONES_INVALIDAS','Indica observaciones de 3 a 300 caracteres.');return this.repo.actuar(actor,id,accion,observaciones.trim());}
}
