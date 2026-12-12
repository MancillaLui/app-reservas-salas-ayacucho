# Cuestionario y acta de validación de requisitos

Plantilla reutilizable. La [entrevista E01 al propietario](ENTREVISTA-PROPIETARIO.md) se documenta por separado. E01 confirmó siete decisiones por escrito. Las filas vacías permiten registrar acuerdos adicionales. Usar junto con la [SDD vigente](../sprint-2/SDD.md). Los RF identifican reglas actuales para contrastar, no respuestas que el participante deba aceptar.

## 1. Datos de la entrevista

- Código de entrevistado: __________
- Rol: [ ] Responsable del local [ ] Músico [ ] Otro: __________
- Fecha y hora (Lima): __________
- Entrevistador: __________
- Modalidad y duración: __________
- Versión/SHA revisado: __________
- Consentimiento para tomar notas: [ ] Sí [ ] No
- Consentimiento separado para grabar, si se solicita: [ ] Sí [ ] No [ ] No se grabará

No registrar contraseñas, correos ni documentos personales en el repositorio. Si no autoriza notas, no registrar respuestas identificables. Conservar una aprobación identificada, si la institución la exige, fuera del repositorio público.

## 2. Preguntas abiertas: preguntar antes de mostrar las reglas

1. ¿Cómo se organiza actualmente una reserva, desde que alguien pregunta hasta que termina el ensayo?

   Respuesta y ejemplo real: ________________________________________________

2. ¿Qué dificultades ocurren con más frecuencia? ¿Qué consecuencias tienen y a quién afectan?

   Respuesta: ______________________________________________________________

3. ¿Cómo conocen los horarios libres y quién decide si una reserva está confirmada?

   Respuesta: ______________________________________________________________

4. ¿Cómo calculan tarifas y duración? ¿Qué hacen si cambia el horario o el precio?

   Respuesta: ______________________________________________________________

5. ¿Cómo gestionan pagos, cancelaciones, devoluciones de dinero y ausencias?

   Respuesta: ______________________________________________________________

6. ¿Cómo prestan o alquilan instrumentos y comprueban que están disponibles? ¿Qué pasa con las devoluciones tardías?

   Respuesta: ______________________________________________________________

7. ¿Qué información necesita ver cada rol? ¿Qué acciones deben estar restringidas?

   Respuesta: ______________________________________________________________

8. ¿Desde qué dispositivos y con qué conexión usarían el sistema? ¿Tienen necesidades de accesibilidad?

   Respuesta: ______________________________________________________________

9. ¿Qué tres funciones son indispensables y qué resultado les indicaría que el sistema ayuda?

   Respuesta y prioridad: ___________________________________________________

10. ¿Qué situación importante no hemos mencionado?

    Respuesta: _____________________________________________________________

## 3. Contraste de reglas con el responsable

Después de escuchar, explicar el comportamiento actual y preguntar si resuelve su necesidad. En cada fila registrar A = aceptado, C = requiere cambio, P = pendiente o NA = no aplica al entrevistado, con motivo. No sustituir las respuestas por casillas preseleccionadas.

| RF | Pregunta para contrastar la regla actual | Decisión | Motivo, excepción o cambio solicitado |
|---|---|---|---|
| RF01 | ¿Qué necesita ver para elegir una sala y horario? El sistema muestra disponibilidad informativa y vuelve a verificar al reservar. ¿Cómo debería comunicar un conflicto? | ____ | ____ |
| RF02 | ¿Qué debe pasar si dos personas intentan reservar la misma sala y horario? Actualmente solo una puede obtener la asignación activa. | ____ | ____ |
| RF03 | ¿Qué salas y equipos deben mostrarse públicamente? Actualmente se publica catálogo activo y equipos habilitados para alquiler con tarifa. | ____ | ____ |
| RF04 | ¿Cómo debe calcularse una reserva? Actualmente cobra sala por duración real; 90 minutos a S/20 por hora son S/30. Los equipos externos se solicitan aparte. | ____ | ____ |
| RF05 | ¿Qué estados de pago necesita comprender el músico? El pago de sala es simulado: aprobado confirma, rechazado cancela e incierto espera conciliación. ¿Acepta este alcance académico? | ____ | ____ |
| RF06 | ¿Quién debe modificar catálogo y stock? Actualmente solo ADMIN; no se permite reducir o desactivar recursos comprometidos. | ____ | ____ |
| RF07 | ¿Qué filtros y datos necesita cada rol? El cliente ve sus registros y ADMIN los autorizados; las páginas muestran 25 por defecto. | ____ | ____ |
| RF08 | ¿Cuánto tiempo debería mantenerse una reserva sin pagar? Actualmente vence a los diez minutos; un pago en procesamiento no se libera por ese vencimiento. | ____ | ____ |
| RF09 | ¿Cómo deben tratarse equipos comprometidos o devueltos tarde? Actualmente una entrega sigue ocupando stock hasta registrar su devolución. | ____ | ____ |
| RF10 | ¿Cuándo necesita bloquear una sala? Actualmente ADMIN puede bloquear horarios sin invadir reservas y conservando historial. | ____ | ____ |
| RF11 | ¿Hasta cuándo puede cancelar el cliente y qué excepciones atiende ADMIN? Actualmente antes del inicio; si hubo pago aprobado queda reembolso pendiente, sin devolución bancaria automática. | ____ | ____ |
| RF12 | ¿Qué confirmación espera recibir y qué debe ocurrir si falla su envío? Actualmente se guarda la intención de comprobante y un worker reintenta el envío simulado. | ____ | ____ |
| RF13 | ¿Qué puede cambiar al reprogramar? Actualmente una reserva confirmada futura conserva sala, duración, tarifa y pago; se registra motivo e historial. | ____ | ____ |
| RF14 | ¿Qué reportes necesita y para qué decisiones? Actualmente se agregan ensayos por inicio en Lima, hasta 90 días; los importes simulados no son ingresos bancarios netos. | ____ | ____ |
| RF15 | ¿Cómo debe aprobarse un alquiler? Actualmente es por unidad/evento hasta 24 horas; solicitar no aparta stock. ADMIN aprueba, registra pago manual, entrega y devolución completa. | ____ | ____ |
| RF16 | ¿Qué debe quedar en el historial de un alquiler? Actualmente actor y observaciones; una cancelación pagada deja reembolso manual pendiente y no permite cancelar una entrega como si se hubiera devuelto. | ____ | ____ |

## 4. Necesidades y restricciones adicionales

- Roles y permisos acordados: ______________________________________________
- Dispositivos y accesibilidad: ____________________________________________
- Datos que necesitan proteger y quién puede verlos: ________________________
- Objetivo de uso esperado (personas/horarios): ______________________________
- Presupuesto e infraestructura aceptados: __________________________________
- Aceptación del alcance académico (pagos/mensajería simulados y hosting gratuito): ______________________________________________________________
- Necesidades fuera del alcance actual: _____________________________________

## 5. Acta de acuerdos y discrepancias

| ID / RF | Acuerdo o cambio concreto | Prioridad | Responsable | Fecha prevista | Verificación o evidencia | Estado |
|---|---|---|---|---|---|---|
| ____ | ____ | ____ | ____ | ____ | ____ | ____ |
| ____ | ____ | ____ | ____ | ____ | ____ | ____ |
| ____ | ____ | ____ | ____ | ____ | ____ | ____ |
| ____ | ____ | ____ | ____ | ____ | ____ | ____ |

Conclusión: [ ] Aceptado para el alcance descrito [ ] Aceptado con condiciones [ ] Requiere revisión.

Condiciones y discrepancias abiertas: _______________________________________

Confirmación del responsable (código, fecha y medio; sin firma personal en Git): ________________________________________________________________________

Referencia privada de la evidencia de aceptación, si corresponde: ___________

## 6. Criterio de cierre del punto 1

- [ ] Se entrevistó al responsable y se recogió la perspectiva de músicos.
- [ ] RF01–RF16 tienen decisión y motivo; NA no se usa para omitir la decisión del responsable.
- [ ] Se registraron prioridades, restricciones y alcance simulado.
- [ ] Las discrepancias se resolvieron o quedaron explícitamente fuera del alcance con acuerdo.
- [ ] Los cambios acordados están reflejados en especificación y trazabilidad.
- [ ] El responsable confirmó la versión final y sus condiciones.

Estado final real: __________. Fecha de cierre o siguiente revisión: __________.
