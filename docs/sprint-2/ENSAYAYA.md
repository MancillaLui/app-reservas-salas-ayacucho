# EnsayaYa: sala por horas y alquiler externo

Esta versión reemplaza la combinación de sala y extras por dos servicios independientes. Los documentos y evidencias anteriores de ENSAYA conservan su nombre, fecha y alcance históricos.

## Sala y precios

El catálogo inicial tiene una **Sala principal a S/20 por hora**, proporcional: 60 minutos S/20, 90 minutos S/30 y dos horas S/40. ADMIN puede crear más salas y administrar sus tarifas. No hay una restricción de una sola sala en la base.

Las nuevas reservas aceptan `equipos: []` por compatibilidad, pero rechazan listas no vacías tanto en HTTP como en el servicio y repositorio. El flujo tiene horario, sala, revisión y pago simulado. Los instrumentos salen de este carrito. Las reservas antiguas conservan sus equipos, tarifas, importes, pagos e historial y pueden consultarse, pagarse, cancelarse o reprogramarse según sus reglas.

## Alquiler de instrumentos fuera del local

Cada instrumento tiene `precio_evento_centimos` y `alquiler_habilitado`, independientes de su tarifa histórica como extra. Al inicio estas tarifas externas están sin configurar y el alquiler deshabilitado. ADMIN debe definir el precio por unidad y evento y habilitarlo en **Salas e instrumentos → Instrumentos externos**. Solo entonces aparece en `/instrumentos`. El seed repetido no sobrescribe tarifas configuradas.

Un evento comprende retiro y devolución futuros, con duración positiva máxima de 24 horas. La tarifa es fija por unidad, no se multiplica por horas. La solicitud guarda el precio vigente del servidor; modificar el catálogo después no recalcula pedidos anteriores.

Estados y responsables:

| Estado/acción | Comportamiento |
|---|---|
| SOLICITADO | No asigna stock. El cliente puede retirar su solicitud. |
| APROBADO | ADMIN vuelve a verificar y asigna unidades para el intervalo; retiro aún futuro. |
| Pago manual | ADMIN registra que recibió el pago y deja observaciones; no procesa cobros. |
| ENTREGADO | Requiere aprobación y pago registrado. Se registran fecha real y observaciones. |
| DEVUELTO | ADMIN registra devolución completa; se liberan todas las unidades. |
| RECHAZADO | ADMIN rechaza una solicitud; no asigna recursos. |
| CANCELADO | Sin entrega. Cliente cancela un aprobado antes del retiro; ADMIN puede resolverlo después si no se entregó. |
| Devolución de dinero | Si hubo pago registrado al cancelar, queda pendiente de gestión manual. ADMIN puede registrar que lo devolvió. |

Cada acción registra actor, fecha y observaciones de 3–300 caracteres. No hay garantía monetaria, sanciones automáticas, devoluciones parciales, pasarela bancaria ni reprogramación de alquileres. Un solicitado con retiro pasado no se aprueba automáticamente: debe retirarse o rechazarse y crearse otro pedido.

## Inventario y atrasos

Reservas históricas y alquileres comparten inventario a través de `ocupaciones_equipos`. La aprobación, entrega, devolución, cancelación, reprogramación de sala y cambios de inventario siguen el bloqueo transaccional existente. Se calcula el pico de ocupación simultánea, no la suma de todos los solapamientos. La solicitud no garantiza unidades aunque una consulta previa las muestre libres.

Mientras la entrega no venza, la disponibilidad futura utiliza la devolución acordada. Si vence sin devolución registrada, su ocupación se extiende sin fin para nuevas aprobaciones; las unidades no se liberan por reloj. Los pedidos APROBADOS que comparten instrumentos con una devolución atrasada reciben una alerta de revisión, sin cancelarse. La entrega vuelve a comprobar stock. Si hay unidades adicionales suficientes, otros alquileres pueden aprobarse; no se bloquea todo el inventario indiscriminadamente.

La entrega anticipada es posible antes del retiro acordado, si el stock también está libre durante el tiempo adelantado y la devolución todavía es futura. No permite invadir asignaciones existentes. El catálogo no permite reducir stock ni desactivar recursos con compromisos futuros o instrumentos entregados sin devolver.

## API y pantallas

Swagger en `/docs`: **42 operaciones**. Las 28 anteriores se conservan con la reserva sin extras y se añaden 14 operaciones de alquiler:

- Públicas: `GET /instrumentos` y `GET /instrumentos/disponibilidad?inicio=...&fin=...`.
- Autenticadas: `GET/POST /alquileres`, `GET /alquileres/{id}` y `POST /alquileres/{id}/cancelar`.
- ADMIN: `GET /admin/alquileres` y `POST /admin/alquileres/{id}/{accion}`, con acciones `aprobar`, `rechazar`, `pago`, `entregar`, `devolver`, `cancelar` y `reembolso`.

Las acciones reciben exclusivamente `{ "observaciones": "..." }`. Crear recibe retiro, devolución e instrumentos con `equipoId` y cantidad; no admite identidad ni precios del navegador. Los permisos se comprueban en el servidor. `GET /equipos` se conserva por compatibilidad, pero su `precio_centimos` es histórico para instrumentos; el alquiler utiliza únicamente la nueva tarifa por evento.

El catálogo administrativo existente permite configurar las nuevas propiedades sin cambiar precios históricos. El cliente tiene **Mis reservas** y **Mis alquileres**. ADMIN tiene agenda de sala, reportes de sala y **Alquileres externos** con solicitudes, pagos manuales, entregas, devoluciones y alertas. Sus importes manuales son brutos, incluyen cancelaciones y no son conciliación bancaria. Las listas de alquileres no tienen el límite de 200 del listado de salas; los indicadores corresponden a todos los pedidos devueltos por ese endpoint, sin filtro por período.

## Aplicar en tu entorno

1. Revisar y resolver compromisos futuros de la sala secundaria de demostración, si existen.
2. Ejecutar `npm run db:migrate` con la conexión autorizada. Las pruebas de esta implementación no aplican cambios a Supabase remoto.
3. En una instalación nueva, ejecutar `npm run db:seed`: una sala y tres instrumentos de demostración sin tarifa externa habilitada. No se inventan precios de alquiler.
4. Reiniciar la aplicación. ADMIN configura tarifas y habilita instrumentos; después el cliente puede solicitarlos.

Las migraciones nuevas crean alquileres, líneas, historial y vista de inventario con RLS/revocaciones, y ajustan solo los identificadores conocidos del catálogo de demostración. La actualización a S/20 no recalcula reservas guardadas. La sala secundaria se desactiva sin borrar historial. Si tiene compromisos futuros, la migración de catálogo falla explícitamente y revierte sus cambios: no cancela reservas. Las migraciones anteriores conservan sus checksums. Si la migración de catálogo se detiene, las tablas creadas por la migración previa pueden existir; volver a ejecutar el migrador después de resolver el conflicto es seguro.

## Recorrido de exposición y procedencia

1. Mostrar EnsayaYa, Sala principal a S/20 y una revisión de 90 minutos a S/30 sin instrumentos.
2. Mostrar el catálogo externo vacío antes de configurar tarifas. Como ADMIN, definir y habilitar una tarifa elegida para un instrumento.
3. Crear una solicitud con retiro/devolución y cantidades; explicar que no garantiza stock.
4. Como ADMIN, aprobar, registrar pago recibido, entregar y devolver. Mostrar historial y recuperación de disponibilidad.
5. Mostrar pruebas de solicitudes concurrentes, stock histórico compartido y atraso; no alterar fechas de operación para fabricar un atraso durante la exposición.
6. Mostrar reportes de sala separados de los registros manuales de alquiler y Swagger con los nuevos contratos.

`npm run test:verify` usa PostgreSQL temporal. Los escenarios históricos se insertan como fixtures SQL para validar compatibilidad, no mediante una vía alternativa de creación del producto. `npm run test:browser` compila y prepara una sala a S/20 con instrumentos sin tarifas públicas; las pruebas privadas usan fixtures con precios ilustrativos identificados, no tarifas comerciales recomendadas. Las capturas nuevas se guardan en `test-results/ensayaya-*.png`. Se verifican teclado, contraste y anchos de 1365, 768 y 390 píxeles.

La validación incluye TypeScript, OpenAPI, Jest, compilación, estructura y Playwright. No se repite k6 ni se acredita disponibilidad mensual o solución del error de Supabase Auth. La restauración del servicio de Auth y el despliegue real se validan por separado.

## Resultado de la validación local

La versión final completó **129 pruebas Jest en nueve suites** y **38 pruebas de navegador**, sin fallos ni omitidas. Compilación de producción con TypeScript, OpenAPI (42 operaciones), validación del repositorio y comprobación de espacios en diff aprobaron. La cobertura de líneas de backend y contratos fue **100 %**; no incluye React ni significa ausencia de defectos. Sentencias: 98,77 %; ramas: 93,05 %; funciones: 98,61 %.

El [resumen de evidencia](evidencias/ensayaya/resumen.json) identifica procedencia y hashes de los reportes locales. Capturas controladas: [instrumentos en escritorio](evidencias/ensayaya/ensayaya-instrumentos-1365.png), [instrumentos en móvil](evidencias/ensayaya/ensayaya-instrumentos-390.png), [alquileres administrativos](evidencias/ensayaya/ensayaya-alquileres-1365.png), [detalle de alquiler en móvil](evidencias/ensayaya/ensayaya-detalle-390.png), [inicio móvil](evidencias/ensayaya/inicio-390.png) y [reserva de sala](evidencias/ensayaya/reserva-390.png). Los importes de alquiler visibles en fixtures son ilustrativos; deben configurarse en el catálogo de operación.

Las evidencias de ENSAYA y de su evolución anterior se conservan sin reescribir sus resultados. No se aplicaron migraciones a la base remota y no se atribuye esta regresión a GitHub Actions.
