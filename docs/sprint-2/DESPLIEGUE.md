# Despliegue público de ENSAYA

Preparación: 4 de diciembre de 2026. La existencia de este archivo no acredita que haya un despliegue activo; se debe registrar la URL y verificarlo después de publicar.

## Web en Render

El archivo `render.yaml` de la raíz define un servicio web gratuito, Node 24.22.1, compilación de producción y escucha en el puerto asignado. No crea otra base ni recursos de pago. Utiliza el PostgreSQL y Auth existentes de Supabase.

1. Ingresar a Render y conectar únicamente el repositorio de ENSAYA. El titular debe revisar cualquier autorización de GitHub y aceptar personalmente los términos de una cuenta nueva.
2. Crear un Blueprint del repositorio `MancillaLui/app-reservas-salas-ayacucho`, rama `main`, utilizando `render.yaml`.
3. Introducir las tres variables marcadas `sync: false`. La URL y clave pública de Supabase estarán disponibles al compilar; `DATABASE_URL` es exclusivamente de servidor. Copiar desde la configuración privada sin subir `.env.local` a GitHub. El propietario debe autorizar su almacenamiento en Render.
4. La conexión de base de datos debe ser la del Session pooler de Supabase. Se conserva TLS con verificación; el certificado público se encuentra en `certs/`. No desactivar verificación de certificados para resolver fallos de conexión.
5. Desplegar y consultar los logs de compilación y `/api/v1/health`. No ejecutar migraciones ni seed nuevamente sobre una base existente como parte del inicio del servicio.
6. En Supabase → Authentication → URL Configuration, registrar la URL pública como Site URL y permitir exactamente su ruta `/ingresar`, utilizada para confirmación de correo. Conservar las URL locales necesarias para desarrollo.

Configuración manual equivalente:

```text
Build: npm ci --include=dev && npm run build
Start: npm run start -- --hostname 0.0.0.0 --port $PORT
Health: /api/v1/health
```

## Worker: requisito independiente

La web no sustituye el worker. Mientras se utilice alojamiento gratuito solo para la web, ejecutar `npm run worker` en una terminal local con la configuración privada existente y mantener el equipo conectado. Esto permite la demostración, pero depende de ese equipo y no constituye disponibilidad permanente.

Para operar sin equipo local, contratar un servicio de worker independiente, previa aprobación de su coste. Usar el mismo repositorio y rama, Node 24, instalación `npm ci --include=dev` y comando de inicio `npm run worker`. Configurar `DATABASE_URL`, `DATABASE_SSL=require`, `DATABASE_SSL_CA_FILE=certs/supabase-prod-ca-2021.crt` y `WORKER_INTERVAL_MS=15000`. El servicio no necesita dominio público ni las claves del navegador. `tsx`, utilizado por el worker, debe estar instalado; por eso se incluyen dependencias de desarrollo.

No crear automáticamente un worker de pago ni simular uno gratuito como servidor HTTP. Las reservas pendientes y comprobantes requieren procesamiento periódico; sin worker, la disponibilidad puede ignorar pendientes vencidas, pero la persistencia de estados y las notificaciones no se mantendrán con normalidad.

## Verificación después de publicar

- Registrar URL HTTPS, commit desplegado y resultado del health check.
- Consultar catálogo, disponibilidad y Swagger (`/docs`, 26 operaciones).
- Confirmar inicio de sesión de cliente y administrador, propiedad de reservas y denegación de operaciones administrativas a clientes.
- Con autorización del propietario, crear una reserva de demostración futura, pagar con el simulador, comprobar el worker y cancelar para liberar recursos. Registrar qué pruebas se ejecutaron realmente.
- Probar el enlace de confirmación de correo hacia la URL pública.

Render gratuito puede suspender la web por inactividad. No acredita el objetivo de 99,9 %. Pagos y mensajería continúan simulados; publicar no activa Izipay ni cobros bancarios. No presentar el despliegue como una solución permanente mientras el worker dependa del equipo local.

Fuentes: [Blueprints de Render](https://render.com/docs/blueprint-spec), [versión de Node](https://render.com/docs/node-version), [límites gratuitos](https://render.com/docs/free), [workers](https://render.com/docs/background-workers).
