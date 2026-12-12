# 4. Histórico y versiones

[Índice](../README.md) · [Anterior: despliegue](03-despliegue.md) · [Siguiente: exposición](05-exposicion.md)

## Cómo elegir una referencia

| Ubicación | Cómo interpretarla |
|---|---|
| [docs/sprint-1-referencia](../sprint-1-referencia) | Propuestas originales conservadas del Sprint 1. |
| [docs/arquitectura](../arquitectura) | Análisis, diseño y C4; revisar la vigencia del documento que se abre. |
| [Arquitectura](../sprint-2/ARQUITECTURA.md), [SDD](../sprint-2/SDD.md), [trazabilidad](../sprint-2/TRAZABILIDAD.md) | Fuentes mantenidas para el código actual, pese al nombre de la carpeta sprint-2. |
| [Resultados finales iniciales](../sprint-2/resultados-finales) | Corte histórico de las primeras pruebas del Sprint 2. |
| [Evolución visual](../sprint-2/EVOLUCION-ENSAYA.md) y [EnsayaYa inicial](../sprint-2/ENSAYAYA.md) | Mejoras intermedias, con sus resultados y contratos de aquel momento. |
| [Entrega integral](../entrega-integral/INFORME.md) | Relato de la entrega actual, sus mejoras y límites. |
| [Índice de evidencia](../entrega-integral/evidencias/actual.json) | Referencias identificadas de publicación, carga y validaciones adicionales. |

## Cifras que no deben mezclarse

Las 26, 28, 42 y 43 operaciones OpenAPI corresponden a etapas distintas. Igual sucede con los totales históricos de Jest y navegador. Para presentar la entrega integral, utilizar la revisión y procedencia indicadas en [pruebas](02-pruebas.md), no sumar resultados de ejecuciones distintas.

El estrés histórico de 2.000 VUs con 82,97 % de errores permanece no cumplido. La corrida posterior con 65,14 % de errores inesperados también falla su umbral, con distinto entorno y patrón. No compararlas como una mejora causal de latencia sin las condiciones y mediciones correspondientes.

El primer despliegue y su Swagger de 26 operaciones, descritos en [DESPLIEGUE.md](../sprint-2/DESPLIEGUE.md), son históricos. Para publicación actual usar [operación integral](../entrega-integral/OPERACION.md) y su manifest. El PPTX del Sprint 2 también es histórico; la [presentación integral](../entrega-integral/presentacion/EnsayaYa-entrega-integral.pptx) es el material de exposición posterior.

## Conservación de evidencias

Los archivos originales no se trasladan: manifests, hashes, scripts, enlaces y entregas externas ya referencian esas ubicaciones. Esta organización añade navegación, sin renombrar fuentes ni reinterpretar sus resultados. Las carpetas `test-results`, `coverage`, `.next`, `tmp`, `output` y `node_modules` son salidas o dependencias locales ignoradas por Git; no son nuevas secciones documentales ni deben borrarse para organizar la entrega.
