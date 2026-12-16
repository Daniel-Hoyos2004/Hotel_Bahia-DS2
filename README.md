# Hotel Bahía

Sistema académico de gestión de un hotel costero ficticio. Universidad del Valle, sede Tuluá · Desarrollo de Software II.

Los huéspedes consultan disponibilidad, comparan precios en COP y gestionan sus reservas. Recepción gestiona estancias, cuentas y dotación. Administración mantiene el inventario y consulta indicadores.

- [Arquitectura y decisiones](docs/arquitectura.md) · [Contrato HTTP](docs/api.md)
- [Historial](CHANGELOG.md) · [Operación y despliegue](docs/operacion.md).
- [PR del equipo](https://github.com/Daniel-Hoyos2004/Hotel_Bahia-DS2/pulls) · [Ejecuciones de CI](https://github.com/Daniel-Hoyos2004/Hotel_Bahia-DS2/actions)

## Estado de despliegue

El frontend y el backend están publicados. Las URLs y la comprobación de sus
endpoints se registraron el 2026-12-16; la integración desde navegador todavía
requiere confirmar CORS en Render (ver [operación](docs/operacion.md)).

## Prueba rápida sin backend

Con Node.js 24 y npm, en una copia que incluya el frontend, ejecutar sin definir API_URL ni PAGES.

```sh
cd frontend
npm ci
npm run build
node scripts/demo.mjs
```

Abrir [la simulación local](http://127.0.0.1:4310). El aviso superior distingue los datos sintéticos. Escribir ocho caracteres inventados para ingresar. No introducir datos personales ni credenciales reales.

| Perfil de la simulación | Correo de prueba | Recorrido |
| --- | --- | --- |
| Huésped | huesped@example.test | Catálogo → Reservar → Mis reservas |
| Recepción | recepcion@example.test | Panel → Abrir HB-DEMO → Entrada → Minibar |
| Administración | admin@example.test | Panel → Tipos → Habitaciones → Indicadores |

El simulador comparte datos en memoria entre perfiles y se reinicia al detenerlo. No valida identidad, propiedad ni todas las reglas de tarifas. Los ingresos son ilustrativos. Para descargar PDF y comprobar permisos usar la API real. El simulador queda fuera de la distribución del navegador y del contenedor final.

## Desarrollo con API real

Los requisitos para desarrollo local sin contenedores incluyen Git, Node.js 24, npm y PostgreSQL 17. Crear un usuario y una base vacía de su propiedad. Copiar `.env.example` como `.env` en la raíz del servidor si todavía no existe. Ajustar las variables antes de iniciar NestJS.

Si se prefiere ejecutar solo la base en Docker, usar en la raíz del backend el comando siguiente tras preparar el archivo de entorno.

```sh
docker compose -f compose.dev.yaml up -d
```

En una terminal desde la raíz de la copia del servidor, ejecutar lo siguiente. TypeORM aplica las migraciones pendientes al iniciar.

```sh
cd backend
npm ci
npm run start
```

En otra terminal desde la raíz de la copia del cliente, ejecutar lo siguiente.

```sh
cd frontend
npm ci
npm start
```

Abrir [Angular](http://localhost:4200). El proxy reenvía `/api/**` a [NestJS](http://localhost:3000) y elimina el prefijo. Comprobar `/api/version` y `/api/catalog/room-types`. Usar registro para crear un huésped real. Los usuarios del personal se preparan en el servidor mediante variables de semilla.

## Docker completo

Con Docker Compose v2, el archivo de entorno preparado y ambas aplicaciones presentes en la misma copia, ejecutar en la raíz del repositorio.

```sh
docker compose up --build -d
docker compose ps
docker compose logs api frontend
docker compose down
```

El cliente se sirve normalmente en [localhost:8080](http://localhost:8080). Nginx usa el puerto interno 80, el servicio api escucha en 3000 y PostgreSQL en 5432. Los datos sobreviven a `down`. El Compose base no transmite todas las variables de JWT y semillas ni los argumentos de compilación del frontend. Coordinar esas opciones con la responsable de infraestructura antes de operar los módulos privados en producción. Para identificar una imagen independiente se puede ejecutar desde la raíz `docker build --build-arg GIT_COMMIT="$(git rev-parse HEAD)" -t bahia-web frontend`.

## Configuración

| Variable | Uso |
| --- | --- |
| DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME | Conexión local a PostgreSQL. En la red de Compose se usa db y el puerto interno. |
| API_PORT, FRONTEND_PORT | Puertos publicados por Compose. PORT define la escucha de NestJS. |
| JWT_SECRET, JWT_EXPIRES_IN | Firma privada del servidor y duración del JWT en la rama de autenticación. |
| SEED_ADMIN_EMAIL, SEED_RECEPTIONIST_EMAIL, SEED_GUEST_EMAIL | Correos de las cuentas iniciales. Cada par requiere su correspondiente SEED_*_PASSWORD configurada en privado. |
| CORS_ORIGINS | Orígenes permitidos por la configuración de despliegue del servidor. Incluir el origen de Pages sin ruta. |
| APP_VERSION, GIT_COMMIT | Metadatos de la compilación. Por defecto el cliente lee package.json y Git, con dev si Git no está disponible. |
| `RENDER_PUBLIC_URL`, `PAGES` | El secreto `RENDER_PUBLIC_URL` aporta la URL HTTPS pública del backend al build de Pages. El workflow activa `PAGES=true` para usar rutas con fragmento. |

No versionar archivos de entorno, credenciales ni claves. Todo valor incluido en Angular puede leerse desde el navegador.

## Verificación y entrega

En `frontend/` ejecutar `npm run lint`, `npm run test:ci` y `npm run build`. Las pruebas usan Vitest y jsdom. En `backend/` ejecutar `npm run lint`, `npm test`, `npm run test:e2e` y `npm run build`. Reservar una base desechable para las pruebas e2e.

El workflow de Actions **Frontend Pages** ejecuta instalación reproducible, lint, pruebas y compilación en Node 24. Cada cambio requiere issue, rama temática, Conventional Commits, PR con Closes y revisión de otro integrante.

### Publicación

1. Configurar GitHub Pages con fuente GitHub Actions. El workflow toma la URL HTTPS del secreto `RENDER_PUBLIC_URL`, compartido con el despliegue del backend; no se necesita configurar una variable `API_URL`.
2. En Render, incluir el origen del sitio de Pages en `CORS_ORIGINS` (sin la ruta del repositorio) para permitir las llamadas desde el navegador.
3. Al actualizar main, `deploy-frontend.yml` prueba y compila con la base del repositorio. Se publica únicamente `dist/frontend/browser`.
4. El workflow Deploy se ejecuta en cada actualización de `main`; para lanzarlo manualmente, abrir **Actions > Deploy > Run workflow** y seleccionar `main`.
5. El smoke test exige HTTP 200 en el índice y en commit.txt y compara el contenido con el SHA de Actions. Abrir la dirección emitida por el trabajo deploy, recargar una ruta interna y verificar ambas versiones en el pie.
6. La rúbrica exige al menos tres releases publicadas y la entrega final `v1.0.0`. El repositorio tiene `v0.1.0` y `v0.2.0`; la siguiente release es `v0.3.0` y `v1.0.0` se reserva para la entrega final. Solo después de integrar el commit en `main`, actualizar la fecha y el contenido de su sección en `CHANGELOG.md`, crear y publicar la etiqueta SemVer correspondiente. `release.yml` genera el ZIP, `SHA256SUMS.txt` y las notas; verificar esos adjuntos en GitHub antes de anunciar la versión.

**Direcciones públicas verificadas (2026-12-16)**:

- [Frontend en GitHub Pages](https://daniel-hoyos2004.github.io/Hotel_Bahia-DS2/). La página devuelve HTTP 200 y `commit.txt` corresponde al commit `20a8057de9cccfb3ccd9a3737e2f90e0ab603a91`.
- [Backend en Render](https://hotel-bahia-backend-ghcr.onrender.com). `/health` devuelve `{"status":"ok","database":"up"}` y `/version` devuelve el mismo SHA.
- **CORS pendiente de confirmar/configurar en Render**: las respuestas de `/health` y `/version` no incluyen `Access-Control-Allow-Origin` para `https://daniel-hoyos2004.github.io`. Hasta corregirlo, no se debe dar por verificada la conexión del navegador con la API. Consulta [operación](docs/operacion.md).

El [repositorio](https://github.com/Daniel-Hoyos2004/Hotel_Bahia-DS2) es el origen del código y de las releases.

## Créditos y asistencia de IA

Daniel desarrolló el dominio de inventario, reservas y disponibilidad. Nicolle se encarga de seguridad, operación, recepción, dotación, indicadores e infraestructura del backend. Juan Manuel Mejía Hernández (@ImNoNamed) es responsable del frontend, su CI, publicación y documentación. Claude y Codex asistieron en la generación y revisión de código, pruebas, estilos, workflows y documentación. La revisión y sustentación corresponden al equipo. Las [fotografías de referencia](frontend/public/images/rooms/README.md) ilustran un hotel ficticio.
