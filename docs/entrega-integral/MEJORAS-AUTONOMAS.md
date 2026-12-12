# Cierre técnico de mejoras autónomas

Versión publicada `f7e34e251d0c71adc0dfed363a7df31d5cd9ff52`. [CI aprobado](https://github.com/MancillaLui/app-reservas-salas-ayacucho/actions/runs/48931651348) antes de [publicación aprobada](https://github.com/MancillaLui/app-reservas-salas-ayacucho/actions/runs/48932467567). [Procedencia y hashes](evidencias/autonomas-92bc/procedencia.json).

## Implementado y verificado

| Mejora | Resultado y límite |
|---|---|
| Recuperación de acceso | /recuperar solicita recuperación o reenvío; callback fijo /ingresar. Auth local real verificó contraseña nueva aceptada y anterior rechazada. Correo productivo pendiente con el propietario. |
| Protección de API | 32 KiB medidos en bytes, cancelación del stream al exceder; 240 escrituras/minuto por usuario autenticado y proceso, mapa acotado. No es límite global entre instancias ni protección de todas las lecturas públicas. |
| Cola manual | EN_REVISION se pagina por antigüedad ascendente; el plazo vencido sigue sin confirmar ni cancelar automáticamente. |
| Autenticación | Solo actualiza el correo SQL cuando cambia; identidad y permisos siguen verificándose, sin caché de roles. |
| Listados secundarios | Catálogos administrativos: páginas de 25, búsqueda SQL con espera de 250 ms en interfaz. Bloqueos: páginas y fechas inclusivas de Lima. Endpoints anteriores conservados. El catálogo público conserva su contrato y caché. |
| Fallos y recuperación | Pool real saturado rechaza exceso y vuelve a responder; LISTEN se interrumpe en base de prueba y recupera invalidación. |
| Compatibilidad anterior | Backend ea2d5ec ensayado sobre esquema vigente con pago manual sintético: lectura, aprobación, cancelación y devolución pendiente. No es reversión productiva ni prueba del navegador anterior. |
| Frontend | 47 pruebas de interfaz, teclado, anchos y contraste dentro del alcance de la suite. Inventario de assets generado en CI; no equivale a Core Web Vitals ni auditoría WCAG completa. |
| Operación | Chequeo bajo demanda conserva reporte aun si falla; webhook opcional deshabilitado sin destinatario. Fallos y activación probados con fetch ficticio, sin avisos externos. |

## Pruebas

[Resumen](evidencias/autonomas-92bc/ci-resumen.json): 192 Jest, 47 interfaz y 7 E2E aprobados, sin omitidos ni fallidos. Cobertura de líneas del backend medido: 99,19 % (excluye React/scripts). También aprobaron planes SQL, demo técnica, smoke de carga mixto y [restauración cifrada](evidencias/autonomas-92bc/restauracion.json). Se conserva el [intento fallido](evidencias/autonomas-92bc/jest-intento-fallido.json) por fixtures compartidos, corregido antes de publicar.

[Comprobación pública](evidencias/autonomas-92bc/rutas-publicas.json): 12 assets, 9 rutas y 51 operaciones OpenAPI. [DNS/HTTPS y manifests](evidencias/autonomas-92bc/despliegue.json) y [monitor puntual](evidencias/autonomas-92bc/monitor.json) conservados.

## Carga sostenida y simultánea

[Corrida aprobada](https://github.com/MancillaLui/app-reservas-salas-ayacucho/actions/runs/48922342665), sobre `92bc012`. La corrección posterior afecta solo a fixtures: [hashes conservados](evidencias/autonomas-92bc/carga-resumen.json) prueban igualdad del código de aplicación, scripts, esquema y dependencias con la revisión publicada. Se distinguen ambos SHA; no se relabelan mediciones.

| Perfil | Duración | p95 global | Errores inesperados | Violaciones instrumentadas |
|---|---|---:|---:|---:|
| 20 VUs cliente | 10 min | 88,13 ms | 0 % | 0 % |
| 50 VUs cliente | 10 min | 1.015,34 ms | 0 % | 0 % |
| ADMIN 1 VU | 60 s | 8,99 ms | 0 % | 0 % |
| Mixto: 20 clientes + 1 ADMIN | 60 s | 617,10 ms | 0 % | 0 % |

[Reportes completos](evidencias/autonomas-92bc/carga/ejecuciones.json), entorno, dataset, planes, métricas y logs conservados. Incluye setup de Auth en percentiles; tráfico de ADMIN es lectura, pagos de cliente simulados. Datos sintéticos del runner, no capacidad del hosting ni transferencias reales. No se atribuye mejora causal frente a otras máquinas/corridas. Estrés de 2.000 VUs sigue separado y sus fallos históricos se conservan.

## Pendientes externos y límites

- Validación de requisitos con interesados, cinco sesiones humanas y prueba de Yape real.
- Recibir y abrir correo productivo de recuperación/reenvío con el propietario.
- Elegir destinatario y proveedor antes de activar alertas o mensajería real. [Preparación y política pendiente de reintentos](ALERTAS-Y-MENSAJERIA.md): no se implementó ni activó reintento automático de FALLIDA.
- El ensayo de reversión cubre backend y datos sintéticos; un cambio productivo requiere verificar compatibilidad del paquete completo y reconciliar cualquier dinero real. [Procedimiento](REVERSION.md).
