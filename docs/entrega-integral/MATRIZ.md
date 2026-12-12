# Matriz de la rúbrica final de EnsayaYa

Revisión del 12 de diciembre de 2026. Los 16 criterios corresponden a la rúbrica del docente. La lista recibida no especifica puntajes ni ponderaciones. Los estados indican qué se puede demostrar y qué queda pendiente.

La [versión publicada](evidencias/publica-0da4942/procedencia.json) es `0da4942`. La carga sostenida corresponde a la revisión anterior `f7e34e2`. La [procedencia](evidencias/autonomas-92bc/procedencia.json) documenta la equivalencia del código de aplicación con `92bc012`, usado en las pruebas de carga.

| N.º | Criterio | Evidencia | Resultado y límites |
|---|---|---|---|
| 1 | Identificación del problema y requerimientos | [Problema y alcance](INFORME.md) y [trazabilidad RF01–RF16](../sprint-2/TRAZABILIDAD.md) | [Propietario entrevistado](ENTREVISTA-PROPIETARIO.md). Siete decisiones registradas. Pendientes la perspectiva de músicos y los puntos abiertos del acta. |
| 2 | Análisis y diseño del sistema | [Análisis](../arquitectura/01-analisis-de-sistema) y [diseño](../sprint-2/ARQUITECTURA.md) | Se describen actores, responsabilidades y modelo de datos. |
| 3 | Arquitectura de bajo y alto nivel | [Modelo C4](../arquitectura/04-modelo-c4) y [composición de servicios](../../src/servidor/composicion.ts) | El diseño general se concreta en cinco módulos y coordinación transaccional por recurso. |
| 4 | Desarrollo basado en SDD | [SDD](../sprint-2/SDD.md) y [especificación de mejoras](ESPECIFICACION.md) | Hay especificación previa para las mejoras. No se atribuye esa secuencia a todo el historial. |
| 5 | Pruebas unitarias e integración | [Unitarias](../../tests/unit), [integración](../../tests/integration) y [resultados del CI](evidencias/publica-0da4942/procedencia.json) | 202/202 pruebas Jest. Cobertura del 99,22 % de líneas del backend medido, excluidos React y scripts. |
| 6 | Pruebas End to End | [Escenarios E2E](../../tests/e2e) y [resultados](MEJORAS-AUTONOMAS.md) | 7/7 con autenticación, API y base local reales. Yape usa datos sintéticos sin transferencia bancaria. |
| 7 | Interfaz y experiencia de usuario | [Pruebas de interfaz](../../tests/browser) y [registro de usabilidad](registro-usabilidad.json) | 47/47 pruebas automatizadas. El plan de usabilidad del proyecto registra 0 de 5 sesiones humanas. |
| 8 | Escalabilidad del frontend y backend | [Despliegue](../guia/03-despliegue.md) y [pruebas con dos procesos y carga](MEJORAS-AUTONOMAS.md) | CDN para recursos estáticos y backend con conexiones configurables. La carga de 20 y 50 usuarios virtuales se midió en pruebas, sin establecer el límite del alojamiento público. |
| 9 | Escalabilidad de base de datos | [Planes de ejecución](evidencias/cierre-academico-3c05349/planes-ci.json) y [pruebas](../../tests/performance) | Se analizaron consultas e índices sobre el conjunto sintético 100k/10k. El resultado se limita a ese volumen. |
| 10 | Configuración de dominio y/o subdominio DNS y CDN | [DNS y HTTP](evidencias/publica-0da4942/resumen.json) y [rutas y recursos](evidencias/publica-0da4942/rutas-publicas.json) | Web y CDN en subdominios de Render con HTTPS. Se verificaron 12 recursos y la coincidencia de versión el 12 de diciembre. |
| 11 | Implementación de caché | [Caché](../../src/servidor/infraestructura/cache/cache.ts) y [sincronización](../../src/servidor/infraestructura/cache/sincronizacion.ts) | Las solicitudes concurrentes comparten la carga. NOTIFY invalida entradas y el vencimiento de 30 segundos limita su duración. |
| 12 | CI/CD | [Validación](https://github.com/MancillaLui/app-reservas-salas-ayacucho/actions/runs/49022618807) y [publicación](https://github.com/MancillaLui/app-reservas-salas-ayacucho/actions/runs/49023457196) | CI aprobado. El flujo de publicación se inicia manualmente y automatiza el despliegue en Render y su comprobación. |
| 13 | Pruebas de carga k6 | [Resultados por perfil](evidencias/autonomas-92bc/carga) y [resumen](MEJORAS-AUTONOMAS.md) | Carga breve aprobada en 0da4942. Antecedentes de 20 y 50 usuarios virtuales durante 10 minutos por perfil, con p95 de 88,13 y 1.015,34 ms respectivamente. El estrés histórico de 2.000 incumplió su umbral. |
| 14 | Código fuente y base de datos en GitHub | [Código](../../src), [migraciones SQL](../../supabase/migrations) y [datos iniciales](../../scripts/base-datos/seed.ts) | El repositorio permite reconstruir el esquema sin publicar datos de producción ni credenciales. |
| 15 | Informe final | [Informe](INFORME.md) e [índice de evidencias](evidencias/actual.json) | El informe cubre los 16 criterios y distingue las mediciones vigentes de los antecedentes. |
| 16 | Presentación y dominio del tema | [Diapositivas](presentacion/EnsayaYa-entrega-integral.pptx), [guía](../guia/05-exposicion.md) y [defensa](DEFENSA.md) | Material preparado. El dominio del tema se evalúa durante la exposición oral. |


## Lectura de resultados

El resumen de Jest indica aprobadas/fallidas y alcance de cobertura. Browser corresponde a interfaz con fixtures privados y lecturas públicas reales. E2E corresponde a Supabase local real. Carga registra perfiles, errores inesperados, p95 y comprobaciones de integridad de los flujos medidos. Restauración compara hashes y cantidades del dataset sintético.

Los resultados históricos del Sprint 2 no se sustituyen. En particular, 82,97 % de errores en la corrida histórica de 2.000 VUs sigue siendo un objetivo incumplido para esa ejecución. Cada nueva corrida se juzga por sus propios umbrales y entorno.

## Antecedentes del 6 de diciembre y pendientes externos

El [cierre vigente](CIERRE-ACADEMICO.md) detalla las comprobaciones actuales y los pendientes humanos. Los párrafos siguientes describen la publicación histórica del 6 de diciembre y sus limitaciones.

La [evidencia de publicación](evidencias/publicacion-4b6882b/procedencia.json) identifica CI, workflow, worker y revisión desplegada. La web es https://ensaya-web.onrender.com y la CDN https://ensayaya-assets.onrender.com. Se comprobaron doce assets, nueve rutas, las 43 operaciones OpenAPI y la coincidencia de manifests. La publicación de Render se realizó por conexión manual después del workflow, sin API key.

Falta comprobar Site URL y retorno `/ingresar` en el proyecto real de Supabase: la conexión de gestión disponible no tiene acceso a ese proyecto. La API pública de Auth responde, pero esa respuesta no revela su lista de redirects. Faltan cinco sesiones de usabilidad y la defensa oral. El objetivo confirmado es unas 20 personas simultáneas; 2.000 VUs es estrés exploratorio y su corrida fallida se conserva. La [comparación breve controlada](evidencias/comparacion-90ff7d7/procedencia.json) incluye consultas y adquisición de conexiones; no sustituye las corridas de diez minutos, que no registraron esta telemetría. No se atribuye un porcentaje causal de mejora de latencia. La programación del worker está configurada y su ejecución manual aprobada; no se acredita puntualidad del cron ni uptime mensual. No se garantiza una nota académica.
