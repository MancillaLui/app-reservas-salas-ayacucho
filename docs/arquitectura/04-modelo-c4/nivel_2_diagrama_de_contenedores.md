# C4 nivel 2: contenedores vigentes

```mermaid
flowchart TB
 Usuario[Cliente / ADMIN] --> Navegador[React en navegador]
 Navegador -->|sesión| Auth[Supabase Auth]
 Navegador -->|JSON + Bearer| Web[Next.js / API REST]
 CDN[Assets estáticos de la misma compilación] --> Navegador
 Web -->|verifica token| Auth
 Web -->|SQL y TLS verificado| DB[(PostgreSQL gestionado)]
 Cron[GitHub Actions programado] --> Worker[Node worker --once]
 Worker --> DB
```

Web y API pertenecen al mismo monolito modular. Worker es otro proceso del repositorio. CDN entrega JS/CSS públicos de la misma compilación, sin código de servidor. El despliegue gratuito permite suspensión y ejecuciones periódicas con retraso; no acredita SLA. CI y E2E usan Supabase local en Docker y datos sintéticos. El estado real de publicación se documenta en [operación](../../entrega-integral/OPERACION.md).
