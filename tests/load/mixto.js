import cliente,{setup as iniciarClientes} from './negocio.js';
import administrador,{setup as iniciarAdmin} from './administracion.js';
const duration=__ENV.DURATION||'60s';
export const options={scenarios:{clientes:{executor:'constant-vus',exec:'clientes',vus:Number(__ENV.VUS||20),duration},administracion:{executor:'constant-vus',exec:'administracion',vus:1,duration}},thresholds:{http_req_duration:['p(95)<3000'],errores_inesperados:['rate<0.01'],violaciones_integridad:['rate==0']}};
export function setup(){return {clientes:iniciarClientes(),admin:iniciarAdmin()};}
export function clientes(data){cliente(data.clientes);}
export function administracion(data){administrador(data.admin);}
export function handleSummary(data){return {[__ENV.SUMMARY_FILE]:JSON.stringify(data,null,2),stdout:'Perfil mixto completado; consultar métricas y umbrales.\n'};}
