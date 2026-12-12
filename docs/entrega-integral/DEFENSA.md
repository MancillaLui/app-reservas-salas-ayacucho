# Demostración y defensa técnica

Para preparar el recorrido completo por carpetas, archivos, comandos y resultados, usar la [guía única de exposición](../guia/05-exposicion.md). Este documento conserva el resumen de doce minutos y las preguntas de defensa.

## Recorrido principal de doce minutos

| Minutos | Demostración |
|---|---|
| 0–2 | Problema, actores y alcance actual. Sala e instrumentos son servicios independientes. |
| 2–4 | C4, cinco módulos y dependencia hacia contratos. Mostrar especificación anterior a las mejoras. |
| 4–7 | Cliente: acceso, horario, sala, pago simulado, detalle persistido, reprogramación y cancelación. |
| 7–9 | ADMIN: alquiler externo, aprobación, pago manual, entrega/devolución e historial. |
| 9–11 | Pruebas reales frente a fixtures, cobertura, carga y restauración con su entorno. |
| 11–12 | CI/CD, SHA entregado, límites gratuitos y pendientes humanos. |

Usar cuentas sintéticas. Preparar la aplicación antes; no proyectar `.env.local`, tokens, panel de secretos ni backups privados. Si un servicio no está disponible, mostrar el reporte identificado y declarar su fecha; no simular una operación real como si hubiera ocurrido en directo.

## Preguntas y respuestas

- ¿Qué impide una doble reserva? Exclusión GiST en PostgreSQL y transacción con bloqueo por sala. La caché pública no asigna recursos.
- ¿Por qué ordenar bloqueos? Dos operaciones que comparten varios instrumentos adquieren sus recursos en el mismo orden, reduciendo ciclos de espera. Los equipos y sala se validan nuevamente bajo coordinación.
- ¿Qué ocurre con un pago incierto? PROCESANDO conserva recursos hasta conciliación. Idempotencia evita iniciar otro cargo simulado para la misma reserva.
- ¿Cómo cambia la arquitectura al añadir Alquileres? Añade un módulo de negocio independiente que comparte inventario y el protocolo de persistencia; no requiere otro despliegue de negocio.
- ¿Por qué no cachear disponibilidad? Cambia con reservas, vencimientos y devoluciones. El servidor valida siempre contra la base al asignar.
- ¿Cómo se invalida entre instancias? Trigger postcommit y NOTIFY; listeners invalidan y reconectan. TTL limita el tiempo de una notificación perdida.
- ¿Qué prueba E2E? Navegador/API, Supabase Auth local y PostgreSQL reales de pruebas. Los proveedores financieros y de mensajes permanecen simulados por alcance.
- ¿Qué representa 2.000 VUs? Usuarios virtuales del generador y su patrón de solicitudes. No equivale a solicitudes simultáneas exitosas ni a capacidad del hosting gratuito.
- ¿Qué prueba la restauración? Coincidencia de cantidades y hashes de datos sintéticos tras dump/restore. No acredita un desastre de producción ni un SLA.
- ¿Qué acredita GitHub? Solo ejecuciones exitosas del SHA entregado. Un workflow definido o un reporte local no equivale a CI remoto aprobado.
- ¿Qué falta validar con personas? El protocolo de cinco participantes y la propia defensa oral. No se inventan resultados.
