import {configuracionPagos} from '../../src/servidor/modulos/pagos/infraestructura/configuracion';
import {reportePagoManualSchema,revisionPagoManualSchema} from '../../src/servidor/modulos/reservas/presentacion/schemas';
test('modo manual requiere destino válido y mantiene simulador explícito para pruebas',()=>{
 const prev={...process.env};try{
 delete process.env.PAGOS_MODO;expect(configuracionPagos()).toEqual({modo:'simulado'});
 process.env.PAGOS_MODO='manual';delete process.env.YAPE_TELEFONO;expect(()=>configuracionPagos()).toThrow();
 Object.assign(process.env,{YAPE_TELEFONO:'999999999',YAPE_TITULAR:'Titular sintético',PAGO_REVISION_MINUTOS:'120'});expect(configuracionPagos()).toMatchObject({modo:'manual',revisionMinutos:120});
 process.env.PAGO_REVISION_MINUTOS='0';expect(()=>configuracionPagos()).toThrow();
 }finally{process.env=prev;}
});
test('rechaza importes/destinos enviados por cliente y revisiones contradictorias',()=>{
 const claim={referencia:'yape-123456',operadoEn:new Date().toISOString(),nombrePagador:'Pagador de prueba'};
 expect(reportePagoManualSchema.parse(claim).referencia).toBe('YAPE-123456');
 expect(reportePagoManualSchema.safeParse({...claim,montoCentimos:1}).success).toBe(false);
 expect(reportePagoManualSchema.safeParse({...claim,destino:'otro'}).success).toBe(false);
 expect(revisionPagoManualSchema.safeParse({aprobado:true,motivo:'Válido',requiereReembolso:true}).success).toBe(false);
});
