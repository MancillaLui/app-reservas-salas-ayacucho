# Acta de entrevista al propietario de Salas de ensayo Joe

**12 de diciembre de 2026 · Entrevista escrita · E01, propietario**

Fuente primaria para el criterio 1. Se sintetizan las 20 respuestas del propietario. La comparación técnica es posterior a la entrevista. En una segunda ronda, el propietario definió siete reglas para EnsayaYa. Falta recoger la perspectiva de músicos y revisar los puntos no tratados.

## Negocio y operación actual

Salas de ensayo Joe lleva siete años funcionando y cuenta con una sala. La ubicación queda por precisar. El propietario declara un bajo, cuatro amplificadores, equipos de sonido completos, dos baterías, teclados, platillos y guitarras, entre otros equipos. Esta relación no determina cuántas unidades se pueden alquilar ni sus tarifas.

El propietario recibe reservas y las anota en un cuaderno. Informa que las coincidencias de horario son frecuentes. Cuando alguien falta, la sala queda sin cliente. Identifica los pagos atrasados como el problema que más tiempo o dinero le cuesta. No se recogieron importes de pérdida ni tasas de inasistencia.

| Aspecto | Práctica declarada |
|---|---|
| Atención | De 06:00 a 22:00. Días y excepciones por precisar. |
| Ensayo | S/20 por hora. Cobro después del ensayo mediante Yape, Plin o efectivo. |
| Cambios | Se permite cancelar y reprogramar. Plazos por precisar. |
| Alquiler externo | Se alquilan instrumentos para eventos sin exigir adelanto, garantía ni documentos. |

## Objetivo y prioridad

La función indispensable es reservar. El propietario busca facilitar la reserva al músico, ordenar la agenda y administrar los pagos con menos esfuerzo. Quiere usar el sistema después del curso y contempla ampliar el negocio con más salas o establecimientos.

Para evaluar el resultado, se propone registrar por semana los cruces de horarios, las inasistencias y los ensayos terminados con saldo pendiente. Primero se necesita una línea de base del cuaderno. No se ha medido todavía una mejora económica.

## Acuerdos del 12 de diciembre de 2026

E01 respondió por escrito «1A, 2A, 3B, 4B, 5A, 6A, 7A». Las respuestas definen el funcionamiento deseado. El cobro posterior descrito arriba corresponde al proceso en cuaderno.

| Decisión | Regla elegida | Estado tras implementar las decisiones en el código |
|---|---|---|
| 1A · RF02, RF05, RF08 | Pagar el total antes de confirmar la reserva. | Hay una retención provisional de diez minutos y aprobación simulada. No se acredita recepción de dinero real. |
| 2A · RF01, RF10 | Atención todos los días de 06:00 a 22:00, hora de Lima. | El [calendario](../../src/cliente/presentacion/reservas/reservar.tsx) ofrece turnos de una hora con inicio entre 06:00 y 21:00. El servidor comprueba ambos extremos. |
| 3B · RF04 | Duración mínima de una hora, a S/20 por hora. | El cálculo proporcional es compatible. Se exige el mínimo en la reserva y en los cambios. |
| 4B · RF11, RF13 | Cancelar o reprogramar con al menos dos horas de anticipación. | Las [reglas de cancelación](../../src/servidor/modulos/reservas/dominio/reglas.ts) y la [reprogramación](../../src/servidor/modulos/reservas/infraestructura/pg-reserva-repository.ts) exigen el plazo al cliente. Se conserva la excepción administrativa de fuerza mayor para cancelar. |
| 5A · RF07, RF14 | Registrar únicamente la inasistencia. | ADMIN puede registrar la ausencia al terminar un ensayo confirmado. No se acordaron sanciones ni restricciones automáticas. El tratamiento del importe pagado queda abierto. |
| 6A · Identidad | Mantener EnsayaYa como nombre del sistema. | Se conserva la marca. Salas de ensayo Joe identifica al negocio. |
| 7A · RF15, RF16 | Cobrar el alquiler al recoger los instrumentos. | El registro manual de pago y la entrega son pasos separados. El pago se registra al retirar, antes de la entrega. La verificación presencial corresponde al administrador. |

## Contraste con los 16 requisitos

La [SDD](../sprint-2/SDD.md) describe el comportamiento de la versión académica. Esta tabla separa las necesidades expresadas de las decisiones que requieren confirmación.

| RF | Evidencia del negocio y decisión pendiente |
|---|---|
| RF01 | Se necesita una agenda fácil de consultar. [La validación del intervalo](../../src/compartido/dominio/intervalo.ts) comprueba fecha y duración. Las reservas y reprogramaciones se limitan a la jornada declarada todos los días. |
| RF02 | Los cruces frecuentes justifican impedir dos reservas activas para la misma sala y horario. Falta revisar con el músico el mensaje de conflicto. |
| RF03 | Hay una sala y equipos externos. Confirmar cuáles se publican y sus tarifas individuales. |
| RF04 | Coincide la tarifa de S/20 por hora. La aplicación prorratea 90 minutos a S/30. Mínimo de 60 minutos. Falta precisar los incrementos posteriores. |
| RF05 | El propietario cobra después del ensayo. La aplicación exige aprobación simulada para confirmar. Para EnsayaYa se eligió el pago total previo a la confirmación. |
| RF06 | Se busca administración sencilla. Falta definir quién puede modificar catálogo y existencias. |
| RF07 | Se necesita gestionar reservas. Confirmar filtros y visibilidad de saldos por rol. |
| RF08 | Una solicitud pendiente vence a los diez minutos. La retención es provisional. El plazo de diez minutos no fue objeto de la segunda ronda. |
| RF09 | El alquiler externo exige conocer unidades disponibles. Confirmar tratamiento de retrasos y equipos reservados para la sala. |
| RF10 | Hay un horario de atención. Preguntar por mantenimiento, feriados y bloqueos extraordinarios. |
| RF11 | Se permite cancelar. Anticipación mínima de dos horas. Falta definir la devolución del pago. |
| RF12 | No se precisaron comprobantes ni canal de confirmación. El envío actual es simulado. |
| RF13 | Se permite reprogramar. Anticipación mínima de dos horas. Falta confirmar si se mantiene la duración original. |
| RF14 | Los atrasos son prioritarios. Se eligió el prepago para reducir atrasos. Registrar inasistencias sin aplicar sanciones. Los importes simulados actuales no acreditan cobros reales. |
| RF15 | Se alquila sin adelanto, garantía ni documentos. El flujo registra pago antes de entregar. Se cobra en el retiro. Falta confirmar el máximo de 24 horas. |
| RF16 | Falta acordar cómo registrar devoluciones, incidencias y cancelaciones de alquileres. |

## Criterios de aceptación de las reglas acordadas

Los ejemplos interpretan las 22:00 como límite de salida y las dos horas respecto al inicio del turno original. El mínimo de una hora no obliga a reservar horas enteras.

1. Dos músicos intentan reservar la sala de 18:00 a 19:00. Solo uno obtiene el turno. La retención temporal no figura como reserva confirmada. Solo se confirma al aprobarse el importe completo.
2. En cualquier día, incluido domingo, aceptar 06:00–07:00 y 21:00–22:00. Rechazar 05:30–06:30, 21:30–22:30 y 10:00–10:59. Aplicar los límites a ensayos sin extenderlos automáticamente a eventos externos.
3. Para un ensayo de las 18:00, aceptar una cancelación o reprogramación a las 16:00 y rechazarla a las 16:01. El nuevo turno debe estar libre y dentro de la jornada.
4. Registrar una inasistencia una sola vez y conservar el historial. No bloquear futuras reservas ni aplicar una sanción automática.
5. La aprobación de un alquiler no exige depósito. Al retirar, registrar el pago completo antes de entregar los instrumentos. No solicitar garantía ni documentos.
6. Verificar que el usuario reconozca EnsayaYa como nombre de la aplicación en la portada y durante la reserva.

Estos ejemplos son pruebas propuestas. La entrevista respalda las siete decisiones, sin constituir aprobación de todos los detalles de RF01–RF16 ni una sesión de usabilidad.
