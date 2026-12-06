import { exigir } from '../../../../compartido/dominio/errores';
export function rangoReporte(desde?:string,hasta?:string,ahora=new Date()) {
  const hoy=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Lima'}).format(ahora);
  const primer=desde??hoy.slice(0,8)+'01';
  const ultimo=hasta??new Date(Date.UTC(Number(hoy.slice(0,4)),Number(hoy.slice(5,7)),0)).toISOString().slice(0,10);
  const valida=(v:string)=>/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v;
  exigir(valida(primer)&&valida(ultimo),400,'FECHA_INVALIDA','Indica fechas válidas.');
  const dias=(Date.parse(ultimo)-Date.parse(primer))/86400000+1;
  exigir(dias>=1&&dias<=90,400,'RANGO_INVALIDO','El período debe comprender entre 1 y 90 días.');
  return {desde:primer,hasta:ultimo};
}
