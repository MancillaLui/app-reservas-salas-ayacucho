export type Actor = { id: string; role: 'CLIENTE' | 'ADMIN'; email?: string };
export type Pagina<T> = { items: T[]; nextCursor: string | null };
export type ConsultaPagina = { limit?: number; cursor?: string; orden?: 'recientes'|'proximas'; estado?: string; desde?: string; hasta?: string; salaId?: string };
export type EquipoSolicitado = { equipoId: string; cantidad: number };
export type Recurso = { id: string; nombre: string; categoria: string; precio_centimos: number; stock: number; activo: boolean; descripcion: string;precio_evento_centimos?:number|null;alquiler_habilitado?:boolean };
export type EstadoAlquiler='SOLICITADO'|'APROBADO'|'ENTREGADO'|'DEVUELTO'|'RECHAZADO'|'CANCELADO';
export type AccionAlquiler='aprobar'|'rechazar'|'pago'|'entregar'|'devolver'|'cancelar'|'reembolso';
export type Alquiler={id:string;cliente_id:string;retiro:string;devolucion:string;estado:EstadoAlquiler;total_centimos:number;pago_registrado:boolean;reembolso_pendiente:boolean;entregado_en:string|null;devuelto_en:string|null;creada_en:string;atrasado:boolean;riesgo_devolucion:boolean;items:{equipo_id:string;nombre:string;cantidad:number;precio_evento_centimos:number}[];historial:{id:string;actor_id:string;accion:string;observaciones:string;creada_en:string}[]};
export type EstadoReserva = 'PENDIENTE' | 'PROCESANDO' | 'CONFIRMADA' | 'CANCELADA' | 'EXPIRADA';
export type Reprogramacion = {inicio:string;fin:string;motivo:string};
export type CambioHorario = {id:string;actor_id:string;inicio_anterior:string;fin_anterior:string;inicio_nuevo:string;fin_nuevo:string;motivo:string;creada_en:string};
export type ReporteReservas = {desde:string;hasta:string;total:number;por_estado:{estado:EstadoReserva;cantidad:number}[];horas_confirmadas:number;pagos_aprobados_centimos:number;por_sala:{sala_id:string;nombre:string;reservas:number;horas_confirmadas:number}[]};
export type Reserva = {
  inasistencia_en?: string | null;
  id: string; cliente_id: string | null; sala_id: string; inicio: string; fin: string;
  estado: EstadoReserva; tipo: 'RESERVA' | 'BLOQUEO'; total_centimos: number;
  vence_en: string | null; motivo: string | null; creada_en: string;
  sala_nombre?: string; equipos?: { equipo_id: string; cantidad: number; precio_centimos: number; nombre?: string }[];
  historial?:CambioHorario[];
};
export type EscenarioPago = 'aprobado' | 'rechazado' | 'demora' | 'fallo';
export type EscenarioMensaje = 'normal' | 'demora' | 'fallo';

export type EstadoPagoReserva={reserva:Reserva;pago:{estado:'PROCESANDO'|'APROBADO'|'RECHAZADO'|'INCIERTO'|'EN_REVISION';origen?:'SIMULADO'|'MANUAL';manual?:DatosPagoManual|null}|null;comprobante:{estado:'PENDIENTE'|'ENVIANDO'|'ENVIADA'|'FALLIDA'}|null};

export type ConfiguracionPagos={modo:'simulado'}|{modo:'manual';telefono:string;titular:string;revisionMinutos:number};
export type ReportePagoManual={comprobante?:string;referencia:string;operadoEn:string;nombrePagador:string};
export type RevisionPagoManual={aprobado:boolean;motivo:string;requiereReembolso:boolean};
export type DatosPagoManual={metodo:'YAPE';referencia_declarada:string;operado_en:string;nombre_pagador:string;destino_telefono:string;destino_titular:string;reportado_en:string;revision_hasta:string;revisado_en:string|null;motivo_revision:string|null};
