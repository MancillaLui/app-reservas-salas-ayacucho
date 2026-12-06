# ENSAYA: evolución visual, reportes y reprogramación

Esta evolución académica amplía la entrega original. Sus resultados no sustituyen las mediciones históricas de k6 ni acreditan resolver el acceso real a Supabase Auth. Pagos y mensajería siguen simulados.

## Experiencia

El catálogo incorpora ilustraciones SVG propias y un detalle público en `/salas/{id}`, construido con datos del catálogo activo. No se añaden fotografías, aforo, servicios, testimonios ni disponibilidad ficticia. El horario muestra sala, duración, hora de Lima y leyenda. El músico encuentra su próximo ensayo y sus acciones; administración prioriza agenda, pendientes y acceso a reportes. Los estilos nuevos están separados del tema histórico.

## Preparación

En el entorno local autorizado, aplicar `npm run db:migrate` antes de usar la versión nueva con Supabase. La migración nueva añade `reserva_historial`, con claves foráneas, restricciones, índice, RLS y revocación de acceso directo desde el navegador. No cambia la migración original ni se aplica automáticamente a la base de operación. Reiniciar la aplicación y mantener el worker según [INICIO](INICIO.md).

Las pruebas y el preview aplican todas las migraciones a PostgreSQL temporal. Sus salas, equipos y escenarios son datos sintéticos de demostración identificados en los scripts y fixtures; no corresponden a estadísticas de un negocio real.

## Reportes

`GET /api/v1/admin/reportes?desde=AAAA-MM-DD&hasta=AAAA-MM-DD` requiere ADMIN. El período predeterminado es el mes actual en Lima, ambos extremos incluidos, máximo 90 días. Parámetros desconocidos, fechas inválidas y rangos fuera de límite devuelven 400.

La consulta agrega todos los registros de tipo RESERVA por fecha de inicio de ensayo en Lima, sin LIMIT 200; excluye BLOQUEO. Devuelve total, cantidades por estado persistido, horas de reservas actualmente CONFIRMADAS, desglose por sala y el importe bruto de pagos simulados APROBADOS asociados. Un pendiente vencido puede conservar su estado persistido hasta que lo actualice el worker; el informe describe registros, no disponibilidad. El importe puede incluir cancelaciones con reembolso pendiente y no representa ingresos bancarios netos. Las horas no se recortan a los extremos del período: se atribuyen al día de inicio del ensayo. Reprogramar puede trasladar una reserva de un período a otro.

Los gráficos muestran cantidades y horas con etiquetas; no calculan ocupación porcentual porque no hay horarios operativos definidos. Los filtros y errores no presentan resultados anteriores como si correspondieran a una consulta fallida.

## Reprogramación

`POST /api/v1/reservas/{id}/reprogramacion` acepta exclusivamente `inicio`, `fin` y `motivo` (3–300 caracteres). Propietario o ADMIN pueden cambiar una reserva CONFIRMADA cuyo inicio original sea futuro. El destino también debe ser futuro, diferente y conservar la duración. Se mantienen sala, equipos, importe, tarifas históricas y pago. Se rechazan otras transiciones y cambios de campos.

La transacción adquiere la coordinación de asignación existente, verifica sala y pico simultáneo de equipos excluyendo la propia reserva y actualiza horario e historial juntos. Un conflicto devuelve 409 sin modificar la reserva original. La exclusión SQL protege además la sala. Cada cambio registra actor, motivo, fechas anteriores/nuevas y fecha de registro. El detalle autorizado devuelve `historial` y lo muestra al usuario. No se crea un segundo pago, nuevo comprobante ni envío externo. El comprobante de confirmación original conserva sus datos históricos; el horario vigente se consulta en la reserva y su historial.

## Recorrido de exposición

1. Abrir inicio y “Conocer la sala”; revisar descripción, tarifa e ilustración identificada y pasar a reservar.
2. Seleccionar horario; explicar duración, leyenda, importe y validación definitiva en servidor.
3. Con una reserva confirmada futura de demostración, abrir detalle, “Reprogramar ensayo”, elegir nuevo inicio y motivo. Mostrar el historial y que el importe no cambió.
4. Intentar un destino ocupado y explicar el 409 y la conservación de la reserva original.
5. Como ADMIN, abrir Reportes; consultar un rango, estados, horas y uso por sala. Aclarar importe bruto simulado y que los agregados no están limitados a 200 filas.
6. Mostrar Swagger: 28 operaciones (26 previas y dos nuevas), esquemas e historial.
7. Mostrar pruebas de integración de concurrencia y agregación de más de 200 registros. No usar los fixtures del navegador como prueba de integración real con Supabase.

## Verificación

Ejecutar `npm run typecheck`, `npm run api:validate`, `npm run test:verify`, `npm run repo:validate` y `npm run test:browser` (incluye compilación). Los informes nuevos se guardan en `coverage/complete`, `test-results/openapi.json` y `test-results/browser.json`; capturas nuevas en `test-results/evolucion-*.png`. Las capturas y estadísticas de `evidencias` conservan su procedencia histórica. La validación de estructura conserva las evidencias y migración original; OpenAPI deja de ser un archivo de hash inmutable porque incorpora operaciones nuevas y se valida mediante su parser y pruebas.

Los escenarios nuevos abarcan propiedad/rol, fechas, estados, duración, precios y pago conservados, historial, conflictos, competencia por sala y equipos, límites Lima, exclusión de bloqueos, agregados completos, errores de interfaz, teclado y tres anchos. No se ejecutan cargas extremas ni se escriben datos de prueba en Supabase para validar esta evolución.

## Resultado observado de esta evolución

La ejecución final completó 109 pruebas Jest en ocho suites y 30 pruebas de navegador, sin fallos. TypeScript, compilación de producción, OpenAPI (28 operaciones), estructura y diff sin errores de espacios pasaron. Cobertura de líneas de backend/contratos: 99,50 % (403/405); no incluye React. El [resumen con procedencia y hashes](evidencias/evolucion/resumen.json) conserva las métricas y referencias de los reportes locales, sin atribuirlas a CI remoto.

Capturas con datos controlados: [sala en escritorio](evidencias/evolucion/evolucion-sala-1365.png), [reportes en móvil](evidencias/evolucion/evolucion-reportes-390.png), [reprogramación en tableta](evidencias/evolucion/evolucion-reprogramacion-768.png), [inicio público](evidencias/evolucion/inicio-1365.png), [panel del músico](evidencias/evolucion/cliente-1365.png) y [panel administrativo](evidencias/evolucion/admin-1365.png). No son recorridos con cuentas reales. La migración sobre Supabase y cualquier validación de Auth real quedan separadas de esta regresión local.
