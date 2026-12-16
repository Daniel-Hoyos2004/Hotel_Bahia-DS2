# API de Hotel Bahía

Base local del servidor `http://localhost:3000`. En desarrollo y en Nginx, Angular solicita `/api` seguido de la ruta. En Pages usa la URL HTTPS compilada. Los identificadores son números enteros. Los importes están en COP enteros. Las fechas de estancia se expresan como AAAA-MM-DD en Colombia.

Contratos revisados en las ramas del equipo, incluida `feat/dashboard-module` en `261fa23`. Las rutas privadas están condicionadas a la integración de esos cambios. Enviar `Authorization: Bearer <JWT>` en las solicitudes privadas y JSON en las escrituras. No enviar campos del modelo que el DTO no admita.

## Consultas públicas y autenticación

| Método y ruta | Entrada y resultado |
| --- | --- |
| GET /catalog/room-types | Filtros checkIn, checkOut, guests, roomTypeId, minPrice y maxPrice. Devuelve id, name, description, capacity, baseRate, amenities, images y stay. Con fechas, stay contiene nights, availableRooms y estimatedTotal. |
| GET /availability | checkIn y checkOut, opcionales guests y roomTypeId. Lista habitaciones físicas con roomType. |
| POST /auth/register | name de hasta 120 caracteres, email hasta 160 y password de 8 a 128. Crea un huésped. |
| POST /auth/login | email y password. Como el registro, devuelve accessToken y user con id, name, email y role. |
| GET /auth/me | Requiere JWT. Recupera el perfil para reanudar la sesión. |
| GET /health, /version, /metrics | Estado, versión con commit y métricas operativas respectivamente. |

## Reservas

| Método y ruta | Acceso y propósito |
| --- | --- |
| POST /reservations | Solo GUEST. El servidor asigna el propietario. |
| GET /reservations/mine | Solo GUEST. Reservas de su cuenta. |
| GET /reservations?status=CONFIRMED | Personal de recepción o administración. Filtro opcional. |
| GET /reservations/:id, GET /reservations/code/:code | Personal o huésped propietario. |
| PATCH /reservations/:id/confirm, PATCH /reservations/:id/cancel | Personal o huésped propietario según la rama de propiedad. Cuerpo vacío JSON. |
| GET /availability/calendar?month=2027-02 | Personal. Devuelve month, days, rooms y summary. Cada occupancy sigue el orden de days, con null o datos de una reserva. |

Ejemplo de cuerpo de creación. Adaptar las fechas y usar un ID disponible antes de probar.

```json
{
  "roomId": 1,
  "checkIn": "2028-02-10",
  "checkOut": "2028-02-12",
  "guests": 2,
  "guestName": "Ana Ejemplo",
  "guestEmail": "ana@example.test"
}
```

Entrada desde hoy y salida posterior. La estancia incluye la entrada y excluye la salida. Entre 1 y 10 personas, respetando la capacidad. Nombre de 2 a 120 caracteres. El total definitivo totalAmount incluye la tarifa de temporada calculada por el servidor. La cancelación de PENDING o CONFIRMED es gratuita hasta 48 horas antes de las 15:00 de la entrada en Colombia. Después se cobra la primera noche y la respuesta incluye cancellationFee.

Secuencia habitual PENDING → CONFIRMED → IN_PROGRESS → COMPLETED. CANCELLED es terminal. En un 409 durante la creación, se descarta la selección y se vuelve a pedir disponibilidad.

## Inventario y recepción

| Ruta | Operaciones |
| --- | --- |
| /room-types | GET colección o /:id. ADMIN crea con POST, modifica con PATCH /:id y borra con DELETE /:id. name de 2 a 80 caracteres, description hasta 1000, capacity 1 a 10, baseRate positivo y arreglos de texto amenities e images. |
| /rooms | GET colección o /:id para personal. ADMIN crea y borra. POST usa number como texto de 1 a 10 caracteres, floor entero desde cero, roomTypeId numérico y status opcional. PATCH /:id desde recepción solo envía status. |
| GET /supplies/rooms/:roomId | Dotación por habitación. Separar id del registro y supplyItemId del producto. TOWEL, KIT y MINIBAR. Solo minibar tiene unitPrice de venta. |
| PATCH /supplies/:id | quantity es la nueva existencia entera, desde cero. |
| GET /supplies/alerts | Registros cuya cantidad es menor o igual que minQuantity. |

Los estados de habitación son AVAILABLE, OCCUPIED, CLEANING y MAINTENANCE. Ante borrado satisfactorio de inventario se espera 204. Una asociación existente puede impedir la eliminación.

Las rutas siguientes requieren RECEPTIONIST o ADMIN y comparten el prefijo `/reception/reservations/:id`.

| Método y sufijo | Resultado |
| --- | --- |
| POST /check-in | Requiere reserva confirmada, fecha dentro del intervalo y habitación disponible. |
| POST /change-room | newRoomId numérico. Se verifican capacidad y solapamientos. |
| POST /consumptions | supplyItemId y quantity enteros positivos. Requiere estancia activa y existencias. |
| GET /account | reservationId, code, guestName, nights, lodgingTotal, charges, chargesTotal y grandTotal. Cada cargo incluye description, quantity, unitPrice y amount. |
| GET /account.pdf | Binario PDF. HttpClient solicita un blob autenticado y libera la URL temporal tras descargar. |
| POST /check-out | Devuelve reservation y account. La habitación pasa a limpieza. |

## Indicadores de ADMIN

- GET /dashboard/occupancy?date=2027-02-10 devuelve date, occupiedRooms, totalRooms y occupancyPercent.
- GET /dashboard/revenue?year=2027 acepta años de 2000 a 2100. Devuelve year y months con month y revenue.
- GET /dashboard/reservations-by-status devuelve pares status y count para todo el histórico.

## Errores

El cuerpo contiene statusCode, error y message. Si message es un arreglo, el cliente reúne los mensajes de validación. Un 400 pide corregir datos, un 401 con JWT provoca cierre y redirección, un 403 deniega la operación y un 409 indica un conflicto de estado o disponibilidad. El estado 0 de HttpClient indica que el navegador no recibió una respuesta HTTP utilizable.
