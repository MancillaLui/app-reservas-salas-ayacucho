import http from 'k6/http';
import {check,sleep} from 'k6';
import {Rate} from 'k6/metrics';
const base=__ENV.BASE_URL,auth=__ENV.AUTH_URL;
if(![base,auth].every(url=>/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(url||'')))throw new Error('Carga administrativa limitada a localhost.');
const errores=new Rate('errores_inesperados'),integridad=new Rate('violaciones_integridad');
export const options={vus:1,duration:__ENV.DURATION||'60s',thresholds:{http_req_duration:['p(95)<3000'],errores_inesperados:['rate<0.01'],violaciones_integridad:['rate==0']},summaryTrendStats:['avg','p(90)','p(95)','p(99)','max']};
const account=JSON.parse(open(__ENV.ADMIN_ACCOUNT_FILE));
export function setup(){
 const r=http.post(auth+'/auth/v1/token?grant_type=password',JSON.stringify(account),{headers:{'Content-Type':'application/json',apikey:__ENV.ANON_KEY},tags:{name:'login_admin_setup'}});
 if(r.status!==200)throw new Error('No se pudo autenticar administrador sintético: '+r.status);
 return r.json('access_token');
}
function pagina(path,token,previos=[]){
 const r=http.get(base+'/api/v1/'+path,{headers:{Authorization:'Bearer '+token},tags:{name:'GET '+path.split('?')[0]}});
 errores.add(r.status!==200);check(r,{'estado esperado':x=>x.status===200});
 let data;try{data=r.json();}catch{}
 const valida=r.status===200&&Array.isArray(data?.items)&&data.items.length<=25&&data.items.every(x=>typeof x.id==='string')&&(data.nextCursor===null||typeof data.nextCursor==='string');
 const ids=valida?data.items.map(x=>x.id):[];
 integridad.add(!valida||new Set(ids).size!==ids.length||ids.some(id=>previos.includes(id)));
 return valida?{...data,ids}:null;
}
export default function(token){
 for(const recurso of ['reservas','alquileres','pagos/pagina','notificaciones/pagina']){
  const primera=pagina('admin/'+recurso+'?limit=25',token);
  if(primera?.nextCursor)pagina('admin/'+recurso+'?limit=25&cursor='+encodeURIComponent(primera.nextCursor),token,primera.ids);
 }
 sleep(1);
}
export function handleSummary(data){return {[__ENV.SUMMARY_FILE||'test-results/carga/k6-admin.json']:JSON.stringify(data,null,2),stdout:JSON.stringify({perfil:'admin',p95:data.metrics.http_req_duration.values['p(95)'],errores:data.metrics.errores_inesperados.values.rate})+'\n'};}
