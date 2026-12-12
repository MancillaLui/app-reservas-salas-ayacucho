# Reversión con pagos manuales

## Procedimiento y ensayo limitado de compatibilidad

1. Identificar SHA web y CDN actuales, último backup cifrado y migraciones aplicadas.
2. Seleccionar una compilación con CI aprobado compatible con el esquema y con EN_REVISION/origen MANUAL. No volver a un simulador antiguo que no comprenda pagos manuales.
3. Ensayar sobre copia sintética desechable: aplicar esquema vigente, crear pago manual pendiente y aprobado, arrancar la versión candidata y comprobar lectura, revisión, cancelación/devolución y conservación de hashes de datos.
4. Antes de intervenir producción, conservar backup cifrado y coordinar pausa de nuevas operaciones. No eliminar tablas ni restaurar sobre producción para revertir solo código.
5. Publicar los paquetes inmutables de la misma compilación en CDN y web; validar ambos manifests, salud y assets.
6. Restauración de datos es un procedimiento independiente: no hacerla automáticamente porque falló un despliegue. Requiere reconciliar pagos externos y operaciones posteriores al backup.

El ensayo automatizado conservado en [reversion.json](evidencias/autonomas-92bc/reversion.json) ejecutó el backend anterior ea2d5ec sobre el esquema vigente con datos sintéticos y verificó revisión/cancelación/devolución. No ejecutó la interfaz anterior ni una reversión productiva.

`db:restore:test` ya ensaya recuperación cifrada completa de datos sintéticos. No prueba por sí mismo compatibilidad de una versión anterior ni RTO/RPO productivos. No se ejecutó ninguna reversión de producción como parte de este documento.

`Comprobar servicios publicados` permite comprobar salud y coherencia de versiones desde Actions bajo demanda. No tiene programación ni destinatarios externos configurados: no se presenta como vigilancia continua.
