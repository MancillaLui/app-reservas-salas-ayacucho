# Evaluación exploratoria con cinco participantes

Estado: protocolo preparado; cero participantes observados. No se atribuyen resultados de Playwright a personas reales.

## Revisión técnica separada

La suite `test:ui` verifica móvil (390 px), tableta (768 px), escritorio (1365 px), ausencia de desbordamiento horizontal, contraste de los elementos muestreados, foco visible, estados de carga/error/vacío y navegación por rol. La prueba de catálogo comprueba apertura con Enter, cierre con Escape y retorno del foco sin enviar cambios. Los reportes de navegador, contraste y capturas quedan en los artefactos de CI. Esta revisión no constituye una auditoría WCAG completa ni sustituye las sesiones siguientes. Mantener el registro de participantes en pendiente hasta observarlas.

## Participantes y consentimiento

Cinco personas, preferentemente músicos o responsables de un local. Identificadores P01–P05, sin nombres ni correos en el informe. Explicar que se evalúa la interfaz, pedir consentimiento para notas y usar cuentas/datos sintéticos. No realizar pagos reales.

## Tareas

Preparación del facilitador: con Docker funcionando y dependencias instaladas, ejecutar `npm run test:e2e -- --usabilidad`. Restablece exclusivamente Supabase local, crea cuentas sintéticas y mantiene aplicación y worker en ejecución. Abrir `http://127.0.0.1:3108`. Cuentas: `cliente@ensayaya.test` y `admin@ensayaya.test`; contraseña local `Ensaya-local-2026!`. No son credenciales de operación. No ejecutar carga ni E2E simultáneamente. Al terminar, pulsar Ctrl+C una vez y esperar el cierre.

Reservar 15 minutos por persona: dos de consentimiento/contexto, diez para tareas y tres de comentarios. Pueden participar secuencialmente en el mismo equipo. Si el participante no conoce administración, marcar T5 no aplicable. Recoger los resultados reales y corregir los problemas repetidos antes de repetir las tareas afectadas.

| Tarea | Resultado verificable |
|---|---|
| T1 | Encontrar una sala y conocer tarifa y duración |
| T2 | Ingresar y completar reserva con pago simulado |
| T3 | Consultar, reprogramar y cancelar el ensayo |
| T4 | Solicitar instrumentos externos y distinguir aprobación de disponibilidad informativa |
| T5 | Con cuenta ADMIN, aprobar, registrar pago manual, entregar y devolver |

Alternar móvil/escritorio y recoger experiencia previa. Pedir que piensen en voz alta. No guiar al participante salvo que solicite ayuda; registrar la intervención.

Para cada tarea: éxito sí/no/parcial, segundos, errores, ayudas, facilidad de 1 a 7 y comentario textual consentido. Registrar versión/SHA, dispositivo, fecha y observador. Una persona no debe ejecutar las tareas administrativas si no comprende el rol; registrar no aplicable y explicar el motivo.

## Registro y análisis

Completar `registro-usabilidad.json` solo con observaciones reales. Conservar nulos mientras no haya sesión. Analizar éxitos sobre tareas aplicables, mediana de duración y dificultades repetidas. Priorizar bloqueos, errores de comprensión y después molestias. Corregir y repetir las tareas afectadas. Cinco participantes aportan evidencia exploratoria; no permiten afirmar representatividad estadística o conversión comercial.
