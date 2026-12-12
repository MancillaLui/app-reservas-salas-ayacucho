# Informe final de la entrega integral de EnsayaYa

La [versión publicada 0da4942](evidencias/publica-0da4942/procedencia.json) incorpora las siete decisiones del propietario. El [CI de main](https://github.com/MancillaLui/app-reservas-salas-ayacucho/actions/runs/49022618807) aprobó 202 pruebas Jest, 2 de planes de consulta, 47 de interfaz y 7 E2E. La cobertura de líneas del backend medido fue del 99,22 %. Se aprobaron la carga breve de k6 y la restauración. Las mediciones sostenidas corresponden a una [versión anterior](MEJORAS-AUTONOMAS.md).

## Revisión del 12 de diciembre de 2026

La [matriz de la rúbrica final](MATRIZ.md) vincula cada uno de los 16 criterios del docente con su evidencia y sus límites. Los 16 forman parte de la evaluación. La lista recibida no indica puntajes ni ponderaciones.

| Criterios | Resultado y evidencia |
|---|---|
| 1 a 4. Requisitos, diseño y SDD | La [trazabilidad](../sprint-2/TRAZABILIDAD.md) relaciona requisitos y pruebas. La [entrevista al propietario](ENTREVISTA-PROPIETARIO.md) documenta la operación real. El propietario definió siete reglas. Falta recoger la perspectiva de músicos y verificar los cambios pendientes. |
| 5 a 7. Pruebas y experiencia de usuario | El [CI](evidencias/publica-0da4942/procedencia.json) cubre escenarios automatizados. El registro contiene 0 de 5 sesiones humanas. Las [plantillas](PLANTILLAS-USABILIDAD.md) permiten registrar tareas, errores y tiempos. |
| 8 a 13. Escalabilidad y operación | Los [resultados de carga](MEJORAS-AUTONOMAS.md) respaldan los perfiles de 20 y 50 usuarios virtuales en el entorno medido. El estrés histórico de 2.000 incumplió el objetivo. La [guía de operación](../guia/03-despliegue.md) describe publicación y verificación. |
| 14 a 16. Repositorio, informe y defensa | El repositorio incluye [migraciones](../../supabase/migrations), este informe y una [guía de exposición](../guia/05-exposicion.md). La defensa oral queda por evaluar. |

Después de la [publicación en Render](https://github.com/MancillaLui/app-reservas-salas-ayacucho/actions/runs/49023457196) se verificaron [DNS y HTTP](evidencias/publica-0da4942/resumen.json), [9 rutas, 12 recursos y 52 operaciones documentadas](evidencias/publica-0da4942/rutas-publicas.json). Se consultó la disponibilidad para el domingo 20 de diciembre. Se ofrecieron 06:00–07:00 y 21:00–22:00. Quedaron fuera 05:30–06:30, 10:00–10:59 y 21:00–22:01. Las comprobaciones públicas no crearon reservas ni cobros.

Como antecedente, el 12 de diciembre se verificó que la web y el CDN servían la revisión f7e34e2. El [registro de DNS y HTTP](evidencias/publica-2026-12-12/resumen.json) y la [comprobación de rutas](evidencias/publica-2026-12-12/rutas-publicas.json) documentan inicio HTTP 200, 12 recursos del CDN, 9 rutas con los estados esperados y 51 operaciones descritas en OpenAPI. Las consultas fueron de solo lectura y sin sesión. No se ejecutaron las 51 operaciones ni se midió disponibilidad mensual.

## Problema y alcance

Salas de ensayo Joe lleva siete años operando con una sala. Según el propietario, la gestión en cuaderno genera cruces frecuentes de reservas. Las inasistencias dejan turnos vacíos y los pagos atrasados son su principal dificultad. EnsayaYa busca facilitar las reservas y centralizar la agenda y los alquileres externos. El propietario prevé ampliar el negocio. La ubicación exacta está por precisar.

El negocio atiende de 06:00 a 22:00 y cobra al terminar el ensayo mediante Yape, Plin o efectivo. La versión académica confirma con pago simulado y deja vencer las solicitudes pendientes a los diez minutos. Para reducir los atrasos, el propietario eligió el pago completo antes de confirmar el ensayo. Mantendrá el nombre EnsayaYa. Los alquileres se cobrarán al recoger los instrumentos. El código actualizado limita los ensayos a 06:00–22:00 todos los días, exige como mínimo una hora y permite al cliente cancelar o reprogramar con al menos dos horas de anticipación. Administración registra las inasistencias después del ensayo sin sanciones automáticas. La nueva API incorpora POST /reservas/{id}/inasistencia. Las mediciones de 51 operaciones corresponden a la versión previa. El [acta de acuerdos](ENTREVISTA-PROPIETARIO.md) separa estas decisiones de las capacidades comprobadas.

Sala inicial S/20/h, con posibilidad de configurar más salas. Alquiler por unidad/evento de hasta 24 h, con tarifa configurada por ADMIN. Pago de sala y mensajería simulados. Alquiler registra el pago presencial/manual, sin cobro bancario automático.

## Diseño e implementación

[Arquitectura vigente](../sprint-2/ARQUITECTURA.md): monolito modular con Usuarios, Catálogo, Reservas, Pagos y Alquileres. Dominio y aplicación dependen de contratos; adaptadores implementan PostgreSQL/Supabase. [SDD](../sprint-2/SDD.md) define RF01–RF16 y [trazabilidad](../sprint-2/TRAZABILIDAD.md) vincula sus pruebas.

Mejoras: coordinación por recursos, lecturas sin bloqueo global, disponibilidad externa SQL por conjunto, páginas por cursor y filtros autorizados, cargas compartidas de caché e invalidación NOTIFY, procesamiento de una ejecución con heartbeat, lifecycle temporal acotado y separación de interfaz con fixtures frente a E2E reales. Reprogramación conserva pago e historial; atrasos conservan inventario.

## Validación y resultados

La evidencia vigente se organiza en [la matriz de 16 criterios](MATRIZ.md) y `evidencias/actual.json`. Cada manifest identifica SHA base, árbol de trabajo, hashes de fuentes, fecha/entorno y artefactos disponibles. Los resultados no disponibles permanecen pendientes. Las evidencias anteriores conservan sus métricas históricas, incluido el incumplimiento de 2.000 VUs.

La [validación adicional dfe83eb](evidencias/multi-instancia-dfe83eb/procedencia.json) aprobó 137/137 Jest, 38/38 de interfaz y 3/3 E2E, sin omitidas ni fallidas. Las fuentes de aplicación, migraciones y dependencias coinciden con `4b6882b`. Incluye dos procesos HTTP independientes, dos conexiones LISTEN verificadas, reservas y pagos concurrentes, inventario histórico compartido con alquileres, dos workers en procesos separados y devolución atrasada. El cambio de plazos para simular atraso se limita a fixtures de la base local; no se interceptan las API ni se alteran datos de operación.

Las suites cubren reglas, permisos, aislamiento arquitectónico, transacciones, dos instancias de servicios, invalidación entre instancias, worker concurrente, paginación precisa y recorridos reales con Auth local. La cobertura configurada excluye React, composición y scripts; los E2E complementan ese alcance. Carga y restauración usan dataset grande sintético y no acceden a producción.

## Entrega y operación

Resultados remotos del 6 de diciembre de 2026, con [procedencia y hashes](evidencias/publicacion-4b6882b/procedencia.json): CI `4b6882b` aprobó 137/137 pruebas Jest, 38/38 de interfaz y 2/2 E2E con Auth/API/PostgreSQL reales. Cobertura del alcance backend medido: 98,63 % líneas, 96,04 % sentencias, 95,42 % funciones y 92,17 % ramas. La restauración sintética comparó cantidades y hashes de siete tablas: backup 296,60 ms y restauración 1.809,01 ms, sin atribuir estos tiempos a recuperación de operación.

Carga sobre `0b4b53e`, runner Linux con cuatro hilos AMD EPYC y 16 GB compartidos por k6, Next.js y Supabase local: 100.000 reservas históricas (60.000 confirmadas, 20.000 canceladas y 20.000 expiradas), 10.000 alquileres, 20 salas, 100 instrumentos y 200 usuarios. Durante diez minutos por nivel, 20 VUs produjeron 43.107 solicitudes, p95 96,39 ms; 50 VUs, 47.036 solicitudes, p95 1.115,17 ms. Ambos registraron 0 % de errores inesperados y cero violaciones observadas en las comprobaciones instrumentadas.

El estrés progresivo hasta 2.000 VUs produjo 86.029 solicitudes, p95 2.105,35 ms y **65,14 % de errores inesperados**: no cumple el objetivo. El p95 incluye respuestas fallidas y no demuestra capacidad útil de 2.000 usuarios. El nivel sostenido más alto validado en esta ejecución es 50 VUs. Los procesos temporales cerraron correctamente. La corrida anterior `7fa2619` se conserva por separado; las corridas sostenidas de distintos runners no permiten atribuir un porcentaje causal de mejora.

Comparación breve adicional, [con datos y procedencia](evidencias/comparacion-90ff7d7/procedencia.json): cinco VUs durante 60 s por revisión, secuencialmente en el mismo runner Xeon de cuatro hilos, mismo Node, dependencias y dataset restablecido. Se compara la última versión pública anterior, `05b5bf0`, con las fuentes actuales; no se reconstruye el árbol local no registrado de aquella fecha. Los componentes de aplicación comparados coinciden con la versión publicada `4b6882b`.

| Métrica de la muestra breve | Antes | Después |
|---|---:|---:|
| Solicitudes, incluido setup Auth | 1.320 | 1.320 |
| p95 global | 59,16 ms | 63,54 ms |
| Consultas del cliente PG | 5.676 | 5.042 |
| Duración media de consulta, sin adquirir conexión | 3,088 ms | 3,733 ms |
| Adquisición media de conexión | 0,0555 ms | 0,0572 ms |
| Errores inesperados / timeouts de pool | 0 / 0 | 0 / 0 |

La muestra registra menos consultas, pero no demuestra menor latencia: el p95 observado es mayor. La adquisición incluye establecer conexiones nuevas; el tiempo de consulta incluye red y decodificación. No se guardan SQL, parámetros ni credenciales. La cola máxima observada fue una solicitud en ambos casos. Esta comparación breve no sustituye las cargas sostenidas ni constituye una afirmación estadística; el listado anterior tiene un tope fijo de 200 y el actual solicita una página de 25. Los perfiles históricos de diez minutos no contienen esta serie de telemetría.

[Operación y publicación](OPERACION.md) describe instalación, variables, migraciones protegidas, backup cifrado, artefactos de la misma compilación para CDN/web y verificaciones posteriores. Los workflows definidos se distinguen de ejecuciones remotas verificadas. El plan gratuito admite suspensión y cron con retrasos; no acredita 99,9 % mensual.

[Demostración y defensa](DEFENSA.md) y [evaluación de usabilidad](USABILIDAD.md) completan la preparación académica. La presentación breve de esta entrega reemplaza las cifras antiguas para exposición; el PPTX de Sprint 2 se conserva como histórico.

## Límites y conclusiones verificables

La versión publicada es `4b6882b7c20fce1697041feaecb5f1ac1fbf7360`. Su CI de main, publicación y primera ejecución del worker aprobaron. Web y CDN gratuitos utilizan los mismos paquetes del workflow; HTTPS, DNS, doce assets, nueve rutas, 43 operaciones OpenAPI, coincidencia de manifests y `cf-cache-status: HIT` en la CDN se comprobaron el 6 de diciembre de 2026. [Procedencia final](evidencias/publicacion-4b6882b/procedencia.json). Las fuentes de aplicación, pruebas de carga, runner, migraciones, configuración Next y lockfile coinciden con la corrida extensa `0b4b53e`; sus identificadores Git se conservan para comprobarlo. La evidencia inicial `7e115f1` permanece como histórica y la carpeta de publicación contiene el CI del SHA efectivamente desplegado.

La publicación usó el modo manual del workflow y la conexión Render; el modo automático por API requiere una API key adicional. El backup de Actions se conservó cifrado y su autenticidad GCM se comprobó en memoria. La clave está en un secreto y en un archivo local ignorado. Los artefactos de un repositorio público no deben considerarse un almacén privado: la confidencialidad del respaldo depende del cifrado y de conservar su clave aparte.

Quedan sin comprobar los redirects de confirmación de correo del proyecto real de Supabase y las sesiones con participantes. La gestión disponible no tiene acceso a ese proyecto; no se alteró otro proyecto para suplirlo. La comparación instrumentada breve complementa las corridas sostenidas, sin reconstruir métricas que no se registraron durante ellas. El heartbeat comprobado corresponde a una ejecución manual; la programación gratuita puede retrasarse. Estas limitaciones impiden presentar todos los puntos del plan como cerrados.

La corrección funcional se demuestra en los escenarios ejecutados, no como ausencia absoluta de defectos. Una medición local no acredita capacidad del hosting público. Publicación requiere configuración y acceso a cuentas, y solo se declara terminada después de comprobar SHA, migraciones y rutas. Usabilidad con cinco personas, dominio oral y observación mensual permanecen pendientes hasta realizarse. La rúbrica y la nota final pertenecen al docente.
