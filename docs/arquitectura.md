# Arquitectura y guía de sustentación

## Flujo de una solicitud

```text
Navegador → rutas y guards → componente standalone → ApiService → interceptor JWT
  ├─ desarrollo    → proxy Angular /api → NestJS
  ├─ contenedor    → Nginx /api → api:3000
  └─ GitHub Pages  → HTTPS y CORS → backend de Render
NestJS → autenticación y roles → DTO → servicio → TypeORM → PostgreSQL
```

El navegador mantiene formularios, navegación, señales de carga y mensajes. El servidor controla propiedad, concurrencia, tarifas y cambios de estado. PostgreSQL conserva los registros. Los endpoints privados corresponden a ramas pendientes del equipo. Consultar el [contrato](api.md) y la [guía de operación](operacion.md) de Nicolle cuando se integre.

**Sesión.** sessionStorage conserva el JWT al recargar en la pestaña. Un script inyectado en el mismo origen podría leerlo. Evitar HTML sin sanear, limitar scripts de terceros, aplicar una política de seguridad de contenido y no registrar credenciales. El cliente usa exp para programar el cierre y consulta /auth/me al restaurar. La verificación criptográfica corresponde al backend. Cerrar sesión elimina el token del navegador. Un token copiado podría seguir vigente hasta su expiración. Una cookie HttpOnly requeriría adaptar el servidor y la protección CSRF.

**Pruebas.** El cliente usa Vitest con jsdom y HttpTestingController. Las pruebas aisladas simulan respuestas, incluidos conflictos y denegaciones. El simulador local no se importa en Angular. Se ejecutaron adicionalmente 35 solicitudes a una copia de NestJS de la rama feat/dashboard-module, con PostgreSQL 18 temporal. Se verificaron los tres perfiles, respuestas 401, 403 y 409 esperadas, creación, confirmación, cancelación, traslado, minibar, reposición, cuenta, firma PDF, salida, CRUD e indicadores. La base prevista en Compose es PostgreSQL 17. Quedan por comprobar el contenedor y el despliegue público.

## Recorrido de 20 minutos

Reservar dos minutos para contexto y CI, cuatro para catálogo y reserva, tres para seguridad, cuatro para recepción, tres para inventario e indicadores, dos para infraestructura y dos para resultados y preguntas. Ensayar con el simulador y usar la API real para demostrar propiedad, conflictos y PDF.

Las rutas de archivo siguientes son relativas a frontend/src/app salvo indicación contraria. **Uso de IA en todos los bloques**. Claude asistió en los bloques 0 a 2. Codex continuó los bloques 3 a 7, el simulador y la mejora de la portada. La asistencia incluyó código, pruebas, estilos y redacción. Las fotografías proceden de Pexels. El equipo debe revisar cada PR antes de integrarla.

### 0 · Configuración y CI transversal

PR #39 y #40. Angular CLI, standalone, TypeScript, ESLint y pruebas en frontend/package.json, angular.json y .github/workflows/ci.yml. CI verificada en GitHub. Pendiente integrar la base de la serie.

- **¿Por qué npm ci?** Instala las versiones bloqueadas y detecta inconsistencias entre manifiesto y lockfile.
- **¿Por qué jsdom?** Permite probar componentes sin interfaz gráfica. El diseño todavía requiere comprobación visual.
- **¿Qué check se revisa?** Frontend, junto con los cuatro trabajos del backend.

### 1 · Catálogo y disponibilidad, RF-01 y RF-02

PR #42 y #44. layout, pages/home, pages/catalog, shared/room-card, core/api.service.ts y scripts/generate-build-info.mjs en frontend. Los filtros quedan en la URL para conservar búsquedas. CI aprobada y catálogo verificado en navegador contra NestJS. Fotografías y fuentes en frontend/public/images/rooms. Pendiente verificar rutas finales de Pages.

- **¿Tipo o habitación?** El tipo describe tarifa y capacidad. La habitación representa una unidad reservable.
- **¿Por qué COP con Intl?** Se usa el formato de es-CO sin duplicar reglas de separadores.
- **¿Qué indica el pie?** La compilación del cliente y la versión reportada por el servidor de forma independiente.

### 2 · Reservas, RF-03

PR #46. pages/reserve, pages/reservation-detail, pages/reservation-lookup y core/cancellation.ts. Se ejecutaron 37 pruebas acumuladas sobre la base recibida. Se confirmó el conflicto con la API real. Pendiente revisión del equipo.

- **¿Pueden coincidir salida y entrada?** Sí, la fecha de salida está excluida.
- **¿Por qué vuelve a consultar tras un 409?** Otra transacción pudo ocupar la habitación entre búsqueda y envío.
- **¿Quién calcula el cobro?** El servidor aplica temporada y penalización. La vista anticipa la política.

### 3 · Sesión, RF-08 y RF-03

PR #53. core/session.ts, app.config.ts, app.routes.ts, pages/access.ts, pages/mine.ts y layout/site-header. Lint, 42 pruebas acumuladas y build correctos. Pendiente integrar #18, #20 y #22.

- **¿Un guard protege el servidor?** No. El guard orienta la navegación y NestJS vuelve a autorizar cada solicitud.
- **¿Qué se conserva?** Solo el token de la pestaña. El perfil se vuelve a consultar.
- **¿Quién confirma?** La rama de propiedad admite al huésped propietario y al personal. Solo GUEST crea reservas.

### 4 · Operación, RF-02, RF-05 y RF-06

PR #54. staff/workspace.ts, contracts.ts, calendar.ts, reception.ts, reception.html y supplies.ts. Las acciones bloquean envíos simultáneos y vuelven a consultar el estado. Lint, 46 pruebas y build correctos. Pendiente integrar los módulos de Nicolle y comprobar impresión del PDF.

- **¿Cómo se representa el calendario?** Cada fila corresponde a una habitación y cada posición de occupancy a un día.
- **¿Por qué dos identificadores?** El consumo usa el producto. La reposición actualiza su registro en una habitación.
- **¿Por qué descargar con HttpClient?** El interceptor conserva la autenticación y se recibe un blob.

### 5 · Administración, RF-04 y RF-07

PR #55. staff/inventory.ts y su plantilla, dashboard.ts, workspace.css e inventory.spec.ts. Barras CSS con cifras visibles. Lint, 50 pruebas y build correctos. Pendiente integrar dashboard y validar los indicadores con datos operativos.

- **¿Qué modifica recepción?** Solo el estado en el formulario de habitación.
- **¿Qué pasa si todos los ingresos son cero?** La escala usa como mínimo uno para evitar dividir por cero.
- **¿Qué periodos usa el panel?** Ocupación diaria, ingresos por mes de un año y reservas por estado del histórico.

### 6 · Empaquetado y publicación

PR #56 y #57. frontend/Dockerfile, nginx.conf, .dockerignore, proxy.conf.json y .github/workflows/deploy-frontend.yml. Pruebas y build correctos. Se comprobó base href y SHA compilado con URL de prueba. El motor Docker estaba apagado. El workflow de Pages usa `RENDER_PUBLIC_URL` como API y requiere que Render permita el origen de Pages en `CORS_ORIGINS`.

- **¿Por qué dos etapas?** Node compila. La imagen final sirve solo archivos estáticos con un usuario sin privilegios.
- **¿Cómo funcionan los enlaces profundos?** Nginx vuelve a index.html. En Pages la ruta queda después de # y el servidor recibe la raíz del proyecto.
- **¿Qué detecta el smoke test?** Un sitio inaccesible o la publicación de una revisión diferente. No valida los flujos del backend.

### 7 · Documentación y entrega

README.md, CHANGELOG.md, docs/arquitectura.md y docs/api.md. Se contrastaron rutas y DTO con los controladores y se revisó la etiqueta v0.1.0. El PR #60 agrega frontend/scripts/demo.mjs para ensayar los roles. Pendiente actualizar direcciones públicas verificadas y fechar versiones aprobadas.

- **¿Qué distingue una propuesta de una publicación?** Se revisa la etiqueta y la release efectiva antes de asignar fecha.
- **¿Cómo se verifica el ZIP?** Se compara su SHA256 con el archivo de sumas de la release.
- **¿Dónde se explica la recuperación?** En docs/operacion.md del equipo de infraestructura una vez integrado.
