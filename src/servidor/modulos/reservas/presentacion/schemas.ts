import { z } from 'zod';
export const uuid=z.uuid();
export const intervalo=z.object({inicio:z.iso.datetime({offset:true}),fin:z.iso.datetime({offset:true})}).strict();
export const reservaSchema=intervalo.extend({salaId:uuid,equipos:z.array(z.object({equipoId:uuid,cantidad:z.number().int().positive().max(1000)}).strict()).max(0).default([])}).strict();
export const recursoSchema=z.object({nombre:z.string().trim().min(2).max(100),categoria:z.string().trim().min(1).max(60),precio_centimos:z.number().int().positive().max(10000000),stock:z.number().int().positive().max(1000).default(1),activo:z.boolean().default(true),descripcion:z.string().max(500).default(''),precio_evento_centimos:z.number().int().positive().max(10000000).nullable().optional(),alquiler_habilitado:z.boolean().optional()}).strict();
export const pagoSchema=z.object({escenario:z.enum(['aprobado','rechazado','demora','fallo']).default('aprobado'),mensaje:z.enum(['normal','demora','fallo']).default('normal')}).strict();
export const motivoSchema=z.object({motivo:z.string().trim().min(3).max(300)}).strict();
export const bloqueoSchema=intervalo.extend({salaId:uuid,motivo:z.string().trim().min(3).max(300)}).strict();
export const reprogramacionSchema=intervalo.extend({motivo:z.string().trim().min(3).max(300)}).strict();
export const reporteSchema=z.object({desde:z.iso.date().optional(),hasta:z.iso.date().optional()}).strict();
const paginaBase=z.object({limit:z.coerce.number().int().min(1).max(100).default(25),cursor:z.string().regex(/^[A-Za-z0-9_-]+$/).max(512).optional(),desde:z.iso.date().optional(),hasta:z.iso.date().optional()});
export const paginaReservas=paginaBase.extend({estado:z.enum(['ACTIVAS','PENDIENTE','PROCESANDO','CONFIRMADA','CANCELADA','EXPIRADA']).optional(),salaId:uuid.optional(),orden:z.enum(['recientes','proximas']).optional()}).strict().refine(x=>!x.desde||!x.hasta||x.desde<=x.hasta,{message:'Rango de fechas inválido.'});
export const paginaAlquileres=paginaBase.extend({estado:z.enum(['SOLICITADO','APROBADO','ENTREGADO','DEVUELTO','RECHAZADO','CANCELADO']).optional()}).strict().refine(x=>!x.desde||!x.hasta||x.desde<=x.hasta,{message:'Rango de fechas inválido.'});

export const paginaPagos=paginaBase.extend({estado:z.enum(['APROBADO','RECHAZADO','PROCESANDO','INCIERTO','EN_REVISION','REEMBOLSO']).optional()}).strict().refine(x=>!x.desde||!x.hasta||x.desde<=x.hasta,{message:'Rango de fechas inválido.'});
export const paginaNotificaciones=paginaBase.extend({estado:z.enum(['PENDIENTE','ENVIANDO','ENVIADA','FALLIDA']).optional(),reservaId:uuid.optional()}).strict().refine(x=>!x.desde||!x.hasta||x.desde<=x.hasta,{message:'Rango de fechas inválido.'});

export const reportePagoManualSchema=z.object({comprobante:z.string().min(12).max(4194304).optional(),referencia:z.string().trim().min(6).max(80).regex(/^[a-zA-Z0-9-]+$/).transform(s=>s.toUpperCase()),operadoEn:z.iso.datetime({offset:true}),nombrePagador:z.string().trim().min(2).max(100)}).strict();
export const revisionPagoManualSchema=z.object({aprobado:z.boolean(),motivo:z.string().trim().min(3).max(300),requiereReembolso:z.boolean().default(false)}).strict().refine(x=>!x.aprobado||!x.requiereReembolso,{message:'Un pago aprobado no requiere devolución en esta revisión.'});

export const paginaCatalogo=paginaBase.pick({limit:true,cursor:true}).extend({cursor:z.string().regex(/^[A-Za-z0-9_-]+$/).max(2048).optional(),busqueda:z.string().trim().max(100).optional()}).strict();
export const paginaBloqueos=paginaBase.pick({limit:true,cursor:true,desde:true,hasta:true}).strict().refine(x=>!x.desde||!x.hasta||x.desde<=x.hasta,{message:'Rango de fechas inválido.'});
