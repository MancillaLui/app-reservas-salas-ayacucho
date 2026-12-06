import {z} from 'zod';
export const solicitudAlquilerSchema=z.object({retiro:z.iso.datetime({offset:true}),devolucion:z.iso.datetime({offset:true}),instrumentos:z.array(z.object({equipoId:z.uuid(),cantidad:z.number().int().min(1).max(1000)}).strict()).min(1).max(50)}).strict();
export const accionAlquilerSchema=z.enum(['aprobar','rechazar','pago','entregar','devolver','cancelar','reembolso']);
export const observacionesSchema=z.object({observaciones:z.string().trim().min(3).max(300)}).strict();
