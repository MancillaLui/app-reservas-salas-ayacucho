# Alertas y mensajería: preparación sin envíos externos

El workflow manual `monitor.yml` conserva un reporte aun cuando falla salud o coherencia de versiones. La salida no acredita vigilancia continua. Las alertas webhook están deshabilitadas por defecto: para activarlas el propietario debe elegir destinatario/proveedor, definir el secreto `ALERT_WEBHOOK_URL` HTTPS y la variable `ALERTAS_HABILITADAS=true`. Solo se envía servicio, estado y fecha; nunca credenciales, datos de clientes, pagos o URL del webhook. Ningún destino se configuró ni se enviaron avisos durante la preparación.

La mensajería del negocio sigue simulada y FALLIDA no se reintenta automáticamente. Para cambiarla hay que acordar proveedor, credenciales, destinatarios autorizados y política de reintentos (máximo y tiempos). Antes de activar reintentos se requiere registro de cada intento, idempotencia del proveedor y cola terminal para revisión; no se debe borrar el fallo anterior ni duplicar comprobantes. Una entrega fallida no revierte reservas ni confirma pagos.

La preparación no se presenta como envío real implementado. El cambio a un proveedor real queda pendiente de esa decisión y de una prueba consentida por su receptor.
