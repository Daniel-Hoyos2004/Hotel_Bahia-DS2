# Operacion y recuperacion

Este documento describe el despliegue, el rollback y la operacion del backend
del Hotel Bahia. Los secretos reales se crean fuera del repositorio.

## Despliegue automatico

Cada push o merge a `main` ejecuta `.github/workflows/deploy.yml`.

1. GitHub construye `backend/Dockerfile`.
2. La imagen se publica en GHCR con la etiqueta completa del SHA del commit.
3. Las etiquetas se pasan como `APP_VERSION` y `GIT_COMMIT`.
4. GitHub llama al Deploy Hook de Render con `imgURL` apuntando al SHA.
5. GitHub espera hasta confirmar `/health` (incluida la base de datos) y `/version` con el SHA esperado.

El despliegue tambien puede iniciarse desde **Actions > Deploy > Run workflow**.
Seleccione `main`; la imagen se construye y publica igual que en el despliegue automatico.

El workflow nunca publica la etiqueta `latest`. Render debe usar el nombre
GHCR configurado para el backend:

```text
ghcr.io/<propietario>/hotel-bahia-backend:<SHA>
```

La URL publica debe almacenarse en el secreto `RENDER_PUBLIC_URL`.

## URLs y estado verificados

Comprobado el 2026-12-16 sobre el commit `20a8057de9cccfb3ccd9a3737e2f90e0ab603a91`:

- Frontend: <https://daniel-hoyos2004.github.io/Hotel_Bahia-DS2/> (HTTP 200).
- Backend: <https://hotel-bahia-backend-ghcr.onrender.com>.
- `/health`: HTTP 200, `status=ok` y `database=up`.
- `/version`: `commit` coincide con el SHA indicado.
- `/metrics`: responde en formato Prometheus con métricas de Node y HTTP.

La respuesta del backend a `/health` y `/version`, enviada con el origen
`https://daniel-hoyos2004.github.io`, no incluye `Access-Control-Allow-Origin`.
El servicio y los endpoints responden, pero el acceso desde el navegador no
está confirmado: revise `CORS_ORIGINS` en Render y permita exactamente ese
origen, sin `/Hotel_Bahia-DS2/`. El valor efectivo de la variable requiere
acceso al dashboard de Render.

## Rollback manual

Abra **Actions > Rollback > Run workflow**.

Ingrese una de estas entradas:

- El SHA completo o abreviado de una imagen publicada.
- Una etiqueta SemVer como `v0.1.0`.

El workflow obtiene el commit, verifica que la etiqueta de imagen GHCR exista y
vuelve a enviar a Render esa imagen. A continuacion espera que `/health` y la
base de datos esten disponibles, y compara `/version` con el SHA solicitado.

No se usa una etiqueta mutable como `latest` durante el rollback.

## Releases academicas

Las releases publicadas y las propuestas del changelog son estados distintos.
El repositorio tiene publicadas `v0.1.0` y `v0.2.0`; `v0.3.0` debe ser la
tercera release, y `v1.0.0` se reserva para la entrega final. Las notas de
`v0.3.0` y `v1.0.0` deben corresponder a cambios reales desde la versión
anterior. No etiquete una rama de PR ni cree la etiqueta antes de integrar el
commit aprobado en `main`.

Despues de integrar y validar la version:

1. Actualice la fecha de publicación en `CHANGELOG.md` y confirme que sus notas
   describen solo los cambios incluidos desde la release anterior.
2. Desde el commit integrado de `main`, cree y publique una etiqueta anotada,
   por ejemplo `git tag -a v0.3.0 -m "Release v0.3.0"` y
   `git push origin v0.3.0`.
3. El workflow Release publica el ZIP, `SHA256SUMS.txt` y las notas. Verifique
   los tres elementos en GitHub antes de contar la release como entregada.

Repita el procedimiento con `v1.0.0` solo cuando el sistema final y sus
evidencias de despliegue estén aprobados.

## Variables y secretos

### Variables locales y de plataforma

| Nombre | Uso |
|---|---|
| `DATABASE_URL` | Conexion principal de Neon; tiene prioridad sobre las variables DB_* |
| `DB_HOST` | Host PostgreSQL local |
| `DB_PORT` | Puerto PostgreSQL local |
| `DB_USER` | Usuario PostgreSQL local |
| `DB_PASSWORD` | Contraseña PostgreSQL local |
| `DB_NAME` | Base PostgreSQL local |
| `JWT_SECRET` | Firma y verificacion de tokens JWT; obligatorio en produccion |
| `JWT_EXPIRES_IN` | Duracion de los tokens, por ejemplo `1h` |
| `CORS_ORIGINS` | Origenes del frontend separados por comas |
| `APP_VERSION` | Version informada por `/version` |
| `GIT_COMMIT` | Commit de la imagen informada por `/version` |
| `SEED_ADMIN_EMAIL` | Correo del usuario administrador inicial |
| `SEED_ADMIN_PASSWORD` | Contraseña del usuario administrador inicial |
| `SEED_RECEPTIONIST_EMAIL` | Correo del usuario recepcionista inicial |
| `SEED_RECEPTIONIST_PASSWORD` | Contraseña del usuario recepcionista inicial |
| `SEED_GUEST_EMAIL` | Correo del huésped inicial |
| `SEED_GUEST_PASSWORD` | Contraseña del huésped inicial |
| `PORT` | Puerto HTTP opcional; por defecto usa 3000 |

### Secretos de GitHub Actions

| Nombre | Uso |
|---|---|
| `RENDER_DEPLOY_HOOK_URL` | URL secreta que inicia un despliegue en Render |
| `RENDER_PUBLIC_URL` | URL publica del backend. La usa el smoke test y el build de Pages para configurar la API del frontend |
| `GITHUB_TOKEN` | Token automatico usado para autenticar publicaciones en GHCR |

No almacenar valores reales en archivos, logs, commits o mensajes de chat.

## Configuracion manual requerida

Realice estos pasos fuera del repositorio justo antes de desplegar:

1. Cree la cuenta y el proyecto en Neon.
2. Copie la cadena PostgreSQL a `DATABASE_URL` exclusivamente en Render.
3. Cree el servicio Render como imagen Docker.
4. Configure el paquete GHCR como imagen predeterminada.
5. Configure `DATABASE_URL`, `JWT_SECRET`, las variables de usuarios semilla,
   `CORS_ORIGINS` y `APP_VERSION` en Render.
6. Copie el Deploy Hook de Render a `RENDER_DEPLOY_HOOK_URL`.
7. Configure `RENDER_PUBLIC_URL` con la URL HTTP(s) del servicio.
8. Configure `CORS_ORIGINS` en Render para incluir el origen público de GitHub Pages, sin la ruta del repositorio.
9. Cree el monitor externo para `/health`.

## Migraciones compatibles hacia atras

Las migraciones deben ser aditivas para que una imagen anterior pueda seguir
usando una base ya migrada por una imagen posterior.

Permitido:

- Crear tablas nuevas.
- Agregar columnas nullable.
- Agregar columnas con valor por defecto compatible.
- Agregar indices no destructivos.

Evitar en una sola migracion:

- Eliminar una columna usada por una imagen anterior.
- Renombrar una columna usada por una imagen anterior.
- Cambiar tipos incompatibles.
- Eliminar tablas usadas por versiones anteriores.

Los renombres o eliminaciones requieren dos despliegues separados:

1. Dejar la columna nueva sin borrar la antigua y actualizar la aplicación.
2. Borrar la columna antigua solo despues de confirmar que ninguna version
   desplegada la necesita.

## Salud y registros

`GET /health` debe devolver 200 con `{"status":"ok","database":"up"}` cuando
PostgreSQL responde `SELECT 1`. Si la conexion falla devuelve 503.

`GET /version` expone `version` y `commit`.

`GET /metrics` expone las metricas de Node y HTTP.

La API escribe una linea JSON por peticion en la salida estándar. Los registros
incluyen metodo, ruta, estado y duracion. No incluyen contraseñas, tokens ni
encabezados `Authorization`.

En Render:

1. Abra el servicio.
2. Entre en **Logs**.
3. Filtre por JSON o por la ruta `/health`.
4. Revise fechas y tiempos para correlacionar el deploy con errores.

## Monitor externo

Configure UptimeRobot con una comprobacion HTTP sobre:

```text
https://<dominio-render>/health
```

Intervalo sugerido: 5 minutos. Condicion: respuesta HTTP 200.

Guarde una captura de pantalla del monitor como evidencia del proyecto.

## Evidencias del despliegue

Guarde capturas de pantalla para:

- Logs JSON visibles en Render.
- El workflow de despliegue en verde.
- Un rollback ejecutado con el SHA correcto.
- El monitor externo mostrando disponibilidad.
