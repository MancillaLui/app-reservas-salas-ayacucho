# Pago de sala por Yape con revisión manual

## Alcance y configuración

El cliente transfiere fuera de la aplicación. La aplicación registra su declaración y ADMIN verifica en la cuenta receptora el importe, fecha, pagador y operación antes de aprobar. No existe integración con la API de Yape ni verificación automática de fondos. No se solicitan claves Yape, OTP ni datos de tarjetas. El titular puede adjuntar una imagen opcional. Una captura por sí sola no acredita el ingreso.

Variables del servicio web: `PAGOS_MODO=manual`, `YAPE_TELEFONO`, `YAPE_TITULAR` y `PAGO_REVISION_MINUTOS=120`. El teléfono y titular configurados se muestran al cliente. Un modo manual mal configurado falla con 503; no vuelve al simulador. Los tests conservan `PAGOS_MODO=simulado`; la instancia E2E de puerto 3110 utiliza datos Yape sintéticos. Datos de cobro reales se configuran en Render, no en fixtures ni pruebas.

## Reglas

- Antes de reportar, la reserva pendiente mantiene el vencimiento original de diez minutos. El cliente debe comprobar destinatario e importe, transferir y reportar antes de vencer. Si ya transfirió y no pudo reportar, debe contactar al responsable antes de volver a pagar.
- Solo el titular registra el reporte: número completo de operación (6–80 letras, números o guiones), nombre del pagador y fecha/hora en Lima. El importe esperado y el destino se toman del servidor y se guardan junto con el reporte.
- Al reportar, el pago queda EN_REVISION y la reserva PROCESANDO, con horario protegido. No se ejecuta el cobro simulado. El mismo reporte con la misma clave es idempotente; uno distinto para la misma reserva se rechaza. Una misma operación/destino/día de Lima no puede declararse en otra reserva. Este control no acredita autenticidad bancaria.
- La revisión debe realizarse en hasta dos horas o antes de comenzar el ensayo, lo que ocurra primero. Vencer ese plazo señala atraso; no aprueba ni cancela automáticamente una reserva con dinero reportado. ADMIN debe atenderla y resolver cualquier devolución antes de reasignar.
- ADMIN registra aprobación/rechazo y motivo; se conservan actor y fecha. Aprobación confirma la reserva; rechazo la cancela y libera el horario. Si hubo ingreso que debe devolverse, se marca devolución manual pendiente. Los fondos no se devuelven desde la aplicación.
- Revisiones simultáneas se serializan; repetir el mismo resultado no duplica efectos y un resultado contradictorio devuelve 409. La conciliación del simulador no puede resolver pagos manuales.
- Cancelar una reserva con pago aprobado deja devolución manual pendiente. No se cancela unilateralmente una reserva en revisión.
- Las confirmaciones generan constancias internas, sin validez tributaria; el envío de mensajes continúa simulado. Reportes históricos pueden mezclar pagos simulados con manuales y no equivalen a ingresos bancarios netos.

## Ciclo de vida del comprobante

1. **Seleccionar.** En el detalle de una reserva pendiente, el titular puede adjuntar un JPG, PNG o WebP, revisar la vista previa, quitar la imagen y continuar sin ella. Se recomienda recortar los datos ajenos a la transferencia.
2. **Reportar.** En `POST /api/v1/reservas/{id}/pago-manual`, la propiedad opcional `comprobante` contiene base64 sin el prefijo de URL de datos. Se mantienen la referencia, el pagador, la hora de operación y la clave de idempotencia. El adjunto admite hasta 3 MiB y 16 megapíxeles. El servidor lo decodifica, corrige la orientación y lo guarda como JPEG de hasta 1 600 por 1 600 píxeles.
3. **Consultar.** En Pagos, ADMIN abre “Revisar operación Yape” y “Ver comprobante”. `GET /api/v1/admin/pagos/{id}/comprobante` usa el identificador del pago y devuelve `imagen` como JPEG en base64 o `null` si no hay archivo. La respuesta indica `Cache-Control: no-store`. Los listados y la consulta del cliente omiten el binario.
4. **Resolver.** El administrador coteja referencia, fecha, destinatario e importe en la cuenta receptora. Guarda el motivo y decide. En la misma transacción se elimina el adjunto de la tabla activa. La auditoría conserva la decisión. Un respaldo cifrado anterior puede retener una copia.

La [migración de comprobantes](../../supabase/migrations/20261213031847_comprobantes_pago.sql) vincula cada imagen a un pago manual. La [implementación](../../src/servidor/modulos/pagos/infraestructura/pg-pagos-manuales.ts) confirma el rol antes de leerla. Un cliente recibe 403 aun si es titular del reporte. Ante una imagen inválida, elegir otra o continuar sin adjunto. Si hay dudas sobre el resultado, consultar el estado antes de repetir el reporte o la transferencia.

## API y pruebas

`GET /pagos/configuracion` devuelve solo configuración pública. `POST /reservas/{id}/pago-manual` exige Bearer, propiedad e Idempotency-Key. `POST /admin/pagos/{id}/revision-manual` exige ADMIN. Estado autorizado en `GET /reservas/{id}/pago`; cola en `GET /admin/pagos/pagina?estado=EN_REVISION`.

Migración: `20261211053745_pagos_manuales_yape.sql`, con tiempos de espera acotados, RLS y acceso Data API revocado a anon/authenticated en la nueva tabla. Los reportes históricos quedan marcados SIMULADO; no se convierten en cobros reales.

La verificación cubre permisos, duplicados, idempotencia, rechazo/devolución, concurrencia, modo simulado deshabilitado, revisión atrasada y navegación. E2E usa Auth/API/BD locales reales y datos sintéticos: no realiza transferencias. La prueba de restauración también incluye un pago manual revisado. Ninguna prueba sintética demuestra que un Yape real haya ingresado; esa comprobación corresponde al responsable en su cuenta.

## Versiones

La [publicación de fd0a1d1](https://github.com/MancillaLui/app-reservas-salas-ayacucho/actions/runs/49063780510) incluye los comprobantes privados. Consulta las [pruebas por nivel](../guia/02-pruebas.md).

### Antecedente de la revisión manual

Versión publicada `ea2d5ec63aaec9b7740b6097424eb29df2fd953c`. [CI aprobado](https://github.com/MancillaLui/app-reservas-salas-ayacucho/actions/runs/48724478443): 183 Jest, 46 pruebas de interfaz y 6 E2E, sin omitidas ni fallidas. [Publicación por API](https://github.com/MancillaLui/app-reservas-salas-ayacucho/actions/runs/48725478221) aprobada después de CI. Configuración pública manual, destino/titular suministrados por el propietario y plazo de 120 minutos comprobados; las pruebas no acreditan una transferencia real.

[Procedencia y hashes](evidencias/yape-ea2d5ec/procedencia.json), [configuración verificada](evidencias/yape-ea2d5ec/yape-config.json), [restauración de 14 tablas, incluido un pago manual revisado](evidencias/yape-ea2d5ec/restauracion.json) y [resumen de pruebas](evidencias/yape-ea2d5ec/ci-resumen.json). Se conserva el intento inicial fallido por una expectativa de etiqueta antigua. La carga actual es smoke; las corridas sostenidas 20/50 VUs permanecen atribuidas a `3c05349`.
