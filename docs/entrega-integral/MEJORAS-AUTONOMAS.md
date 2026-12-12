# Mejoras autónomas: seguimiento verificable

## Implementadas, pendientes de CI y despliegue

- Lectura JSON limitada a 32 KiB de bytes, incluyendo UTF-8 y solicitudes sin Content-Length; se cancela el stream al exceder.
- Ventana por usuario autenticado de 240 escrituras/minuto y mapa acotado a 10.000 identidades. Protección por proceso: no representa un límite global entre instancias ni reemplaza la protección de Auth del proveedor. GET y salud no consumen cuota. 429 no provoca reintentos automáticos.
- La sincronización del perfil solo escribe cuando cambia el correo; la identidad sigue verificada en Supabase y el rol sigue consultándose en SQL.
- Pagos EN_REVISION ordenados por antigüedad ascendente, con cursor consistente. Los demás listados conservan orden descendente.
- /recuperar permite solicitar recuperación o reenviar confirmación; respuesta neutral, espera local de un minuto y controles del proveedor. Retorno fijo /ingresar ya autorizado; PASSWORD_RECOVERY abre cambio de contraseña. No se almacenan enlaces o tokens en informes. Falta validar correo productivo con su propietario.

## Trabajo todavía pendiente: no se declara terminado

- Ensayar recuperación con Auth local real y completar pruebas de cambio de contraseña/enlaces inválidos.
- Paginación de catálogos y bloqueos: diseñar compatibilidad y ampliar pruebas.
- Alertas externas y recuperación de mensajería: preparar configuración, sin destinatarios ni envío real hasta definirlos.
- Ampliar fallos de pool/caché, medición de bundles/accesibilidad y ensayo automatizado de reversión compatible con esquema.
- Repetir carga 20/50 VUs sobre la revisión final y añadir mezcla simultánea de roles. Las corridas anteriores siguen atribuidas a su SHA.
- Consolidar informe y evidencias después de comprobar cada resultado.

No se realizan entrevistas, sesiones humanas ni transferencias reales como parte de estas pruebas.
