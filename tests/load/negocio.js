import http from 'k6/http';
import {check,sleep} from 'k6';
import {Rate} from 'k6/metrics';
const base=__ENV.BASE_URL||'http://127.0.0.1:3210';
if(!/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(base))throw new Error('Carga limitada a localhost.');
const errores=new Rate('errores_inesperados'),integridad=new Rate('violaciones_integridad');
const stress=__ENV.PROFILE==='stress',vus=Number(__ENV.VUS||20);
export const options={...(stress?{stages:[{duration:'30s',target:20},{duration:'30s',target:100},{duration:'30s',target:500},{duration:'30s',target:1000},{duration:'30s',target:2000},{duration:'30s',target:0}]}:{vus,duration:__ENV.DURATION||'10m'}),thresholds:{http_req_duration:['p(95)<3000'],errores_inesperados:['rate<0.01'],violaciones_integridad:['rate==0']},summaryTrendStats:['avg','p(90)','p(95)','p(99)','max']};
const accounts=JSON.parse(open(__ENV.ACCOUNTS_FILE));
export function setup(){
 return accounts.map(a=>{
  const r=http.post(__ENV.AUTH_URL+'/auth/v1/token?grant_type=password',JSON.stringify({email:a.email,password:a.password}),{headers:{'Content-Type':'application/json',apikey:__ENV.ANON_KEY},tags:{name:'login_setup'}});
  if(r.status!==200)throw new Error('Auth local no pudo autenticar la cuenta sintética: '+r.status);
  return r.json('access_token');
 });
}
function call(method,path,body,headers,expected=[200]){
 const r=http.request(method,base+'/api/v1/'+path,body===undefined?null:JSON.stringify(body),{headers:{'Content-Type':'application/json',...headers},tags:{name:method+' '+path.replace(/[0-9a-f]{8}-[0-9a-f-]{27,}/g,':id').split('?')[0]}});
 errores.add(!expected.includes(r.status));check(r,{'estado esperado':x=>expected.includes(x.status)});return r;
}
export default function(tokens){
 const headers={Authorization:'Bearer '+tokens[(__VU-1)%tokens.length]};
 call('GET','salas',undefined,{});call('GET','reservas?limit=25',undefined,headers);
 const inicio=new Date(new Date(Date.now()+(3+Math.floor(__VU/8))*86400000).setUTCHours(11+(__VU%8)*2,0,0,0)).toISOString(),fin=new Date(Date.parse(inicio)+3600000).toISOString();
 call('GET','disponibilidad?'+`inicio=${encodeURIComponent(inicio)}&fin=${encodeURIComponent(fin)}`,undefined,{});
 if(__ITER%4===0){
  const created=call('POST','reservas',{salaId:'10000000-0000-4000-8000-'+String(1+__VU%20).padStart(12,'0'),inicio,fin,equipos:[]},headers,[201,409]);
  if(created.status===201){
   const r=created.json();integridad.add(r.total_centimos!==2000||r.estado!=='PENDIENTE');
   const paid=call('POST',`reservas/${r.id}/pago`,{escenario:'aprobado',mensaje:'normal'},{...headers,'Idempotency-Key':'carga-'+r.id});
   if(paid.status===200)integridad.add(paid.json('estado')!=='CONFIRMADA');
   call('GET',`reservas/${r.id}`,undefined,headers);
   call('POST',`reservas/${r.id}/cancelacion`,{motivo:'Fin de iteración sintética'},headers);
  }
 }
 sleep(1);
}
export function handleSummary(data){return {[__ENV.SUMMARY_FILE||'test-results/carga/resumen.json']:JSON.stringify(data,null,2),stdout:JSON.stringify({perfil:stress?'stress':vus+' VUs',p95:data.metrics.http_req_duration.values['p(95)'],errores:data.metrics.errores_inesperados.values.rate})+'\n'};}
