# Corrección de pago y demostración

Especificación aprobada por el propietario en la conversación antes de implementar esta mejora. Se registra aquí su contrato y aceptación, sin modificar evidencias históricas.

- Cliente: aprobación y comprobante normal por defecto. Los escenarios avanzados requieren DEMO_ESCENARIOS=true y una conexión de base loopback; la UI local se habilita con NEXT_PUBLIC_DEMO_ESCENARIOS=true. El runner local configura ambos. Producción conserva ambos deshabilitados.
- GET /api/v1/reservas/{id}/pago devuelve {reserva,pago,comprobante}, propietario o ADMIN, con una sola consulta MVCC. Pago y comprobante solo exponen estado; nunca clave o identificadores internos.
- Una petición de pago, doble clic o respuesta perdida conserva web-{reservaId}. Se consulta el estado persistido; no se repite POST automáticamente. Procesando/incierto no muestran contador ni botón de pago.
- La actualización automática es GET cada dos segundos, como máximo un minuto por ciclo; se pausa en pestañas ocultas. Actualizar estado permite una consulta manual. Un comprobante fallido no cambia la confirmación.
- Pruebas: error 409 con datos antiguos, respuesta perdida, doble clic, límite de consulta, conciliación aprobada/rechazada, stock y pago concurrentes reales. Sin resetear pagos ni migraciones nuevas.

## Objetivo de capacidad confirmado

El proyecto apunta a unas 20 personas simultáneas. La prueba sostenida existente de 20 VUs respalda únicamente su patrón y entorno medidos; no equivale a una garantía de capacidad del alojamiento público. Las corridas de 50 y estrés hasta 2.000 VUs se conservan como evidencia adicional; 2.000 no es un requisito obligatorio actual.
