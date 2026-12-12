import type {Actor,Pagina} from '../../../compartido/contratos/tipos';
import {AppError,exigir} from '../../../compartido/dominio/errores';
import type {Database} from './database';
export type FiltrosAdmin={limit?:number;cursor?:string;busqueda?:string;desde?:string;hasta?:string};
export class ListadosAdmin {
 constructor(private readonly db:Database){}
 async pagina<T>(actor:Actor,tipo:'salas'|'equipos'|'bloqueos',q:FiltrosAdmin):Promise<Pagina<T>>{
  exigir(actor.role==='ADMIN',403,'PROHIBIDO','Se requiere administrador.');
  const bloqueo=tipo==='bloqueos',key=bloqueo?'inicio':'nombre',args:unknown[]=[],where:string[]=[];
  const bind=(v:unknown)=>{args.push(v);return '$'+args.length;};
  if(bloqueo)where.push("r.tipo='BLOQUEO' AND r.estado='CONFIRMADA'");
  if(q.busqueda)where.push("strpos(lower(r.nombre||' '||r.categoria),lower("+bind(q.busqueda)+'))>0');
  if(q.desde)where.push("r.fin>("+bind(q.desde)+"::date::timestamp AT TIME ZONE 'America/Lima')");
  if(q.hasta)where.push("r.inicio<(("+bind(q.hasta)+"::date+1)::timestamp AT TIME ZONE 'America/Lima')");
  const filtro=JSON.stringify([tipo,q.busqueda??'',q.desde??'',q.hasta??'']);
  if(q.cursor){
   let cursor:{key:string;id:string;filtro:string};
   try{cursor=JSON.parse(Buffer.from(q.cursor,'base64url').toString('utf8'));if(!cursor||typeof cursor.key!=='string'||cursor.key.length>100||cursor.filtro!==filtro||typeof cursor.id!=='string'||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(cursor.id)||(bloqueo&&!Number.isFinite(Date.parse(cursor.key))))throw Error();}
   catch{throw new AppError(400,'CURSOR_INVALIDO','El cursor no corresponde a estos filtros.');}
   where.push('(r.'+key+',r.id)>('+bind(cursor.key)+(bloqueo?'::timestamptz':'')+','+bind(cursor.id)+'::uuid)');
  }
  const limit=q.limit??25;
  const from=bloqueo?'reservas r JOIN salas s ON s.id=r.sala_id':tipo+' r';
  const {rows}=await this.db.query('SELECT r.*,'+(bloqueo?'s.nombre AS sala_nombre,':'')+'r.'+key+(bloqueo?'::text':'')+' AS "__cursorKey" FROM '+from+(where.length?' WHERE '+where.join(' AND '):'')+' ORDER BY r.'+key+' ASC,r.id ASC LIMIT '+bind(limit+1),args);
  const items=rows.slice(0,limit),last=items.at(-1);
  return {items:JSON.parse(JSON.stringify(items.map(({__cursorKey,...row})=>row))),nextCursor:rows.length>limit&&last?Buffer.from(JSON.stringify({key:last.__cursorKey,id:last.id,filtro})).toString('base64url'):null};
 }
}
