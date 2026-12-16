// Solo para ensayos locales. No se importa en Angular ni en la imagen final.
import { createServer } from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
import { extname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../dist/frontend/browser/', import.meta.url));
const index = readFileSync(root + 'index.html', 'utf8');
if (
  !index.includes('<base href="/">') ||
  !readFileSync(new URL('../src/app/core/build-info.ts', import.meta.url), 'utf8').includes(
    'apiUrl: "/api"',
  )
)
  throw Error('Compila primero con npm run build sin API_URL ni PAGES');
const banner =
  '<div style="padding:12px;background:#ffe4ae;color:#162c45;text-align:center"><b>SIMULACIÓN LOCAL</b> · Datos ficticios. Para ingresar usa admin@example.test, recepcion@example.test o huesped@example.test y ocho caracteres inventados. Nunca uses tu contraseña real.</div>';
const day = (n) => new Date(Date.now() - 18000000 + n * 86400000).toISOString().slice(0, 10);
const types = ['Estándar', 'Superior', 'Suite'].map((name, i) => ({
  id: i + 1,
  name,
  capacity: i ? 4 : 2,
  description: 'Ejemplo para sustentación',
  baseRate: [180000, 280000, 450000][i],
  amenities: ['Wifi', 'Minibar'],
  images: ['/images/rooms/' + ['estandar', 'superior', 'suite'][i] + '.jpg'],
}));
const rooms = types.map((t, i) => ({
  id: i + 1,
  roomTypeId: t.id,
  number: String(101 + i),
  floor: 1,
  status: 'AVAILABLE',
}));
const full = (r) => ({ ...r, roomType: types.find((t) => t.id === r.roomTypeId) });
const reservations = [
  {
    id: 1,
    code: 'HB-DEMO',
    guestName: 'Huésped de prueba',
    guestEmail: 'huesped@example.test',
    guests: 2,
    roomId: 1,
    checkIn: day(0),
    checkOut: day(2),
    totalAmount: 360000,
    cancellationFee: 0,
    status: 'CONFIRMED',
  },
];
const detail = (r) => ({ ...r, room: full(rooms.find((x) => x.id === r.roomId)) });
const supplies = rooms.flatMap((r) =>
  ['TOWEL', 'KIT', 'MINIBAR'].map((category, i) => ({
    id: 10 * r.id + i,
    roomId: r.id,
    roomNumber: r.number,
    category,
    supplyItemId: i + 1,
    name: ['Toalla', 'Kit de aseo', 'Agua'][i],
    quantity: i === 0 ? 1 : 4,
    minQuantity: 1,
    unitPrice: i === 2 ? 5000 : null,
  })),
);
const charges = [],
  profiles = new Map();
const nights = (q) => (Date.parse(q.checkOut) - Date.parse(q.checkIn)) / 86400000;
const overlaps = (r, q) =>
  !['CANCELLED', 'COMPLETED'].includes(r.status) &&
  r.checkIn < q.checkOut &&
  q.checkIn < r.checkOut;
const fail = (message) => {
  throw Error(message);
};
const nextId = (list) => Math.max(0, ...list.map((x) => x.id)) + 1;
function simulate(path, method, q, body, user) {
  const [area, key, verb, op] = path.split('/');
  if (area === 'version') return { version: 'DEMO', commit: 'simulado' };
  if (area === 'auth') {
    if (key === 'me') return user ?? null;
    const email = body.email;
    const role =
      key === 'register'
        ? 'GUEST'
        : email === 'admin@example.test'
          ? 'ADMIN'
          : email === 'recepcion@example.test'
            ? 'RECEPTIONIST'
            : 'GUEST';
    const accessToken =
      'demo.' +
      Buffer.from(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + 3600, role })).toString(
        'base64url',
      ) +
      '.simulado';
    const profile = { id: 1, name: body.name || 'Demo ' + role, email, role };
    profiles.set(accessToken, profile);
    return { accessToken, user: profile };
  }
  if (area === 'availability' && key === 'calendar') {
    const days = Array.from(
      { length: 31 },
      (_, i) => q.month + '-' + String(i + 1).padStart(2, '0'),
    ).filter((d) => new Date(d).toISOString().startsWith(q.month));
    const lines = rooms.map((r) => ({
      roomId: r.id,
      number: r.number,
      roomType: full(r).roomType.name,
      occupancy: days.map(
        (d) =>
          reservations.find(
            (x) =>
              x.roomId === r.id && x.checkIn <= d && d < x.checkOut && x.status !== 'CANCELLED',
          ) ?? null,
      ),
    }));
    return {
      month: q.month,
      days,
      rooms: lines,
      summary: days.map((date, i) => ({
        date,
        totalRooms: rooms.length,
        occupiedRooms: lines.filter((x) => x.occupancy[i]).length,
      })),
    };
  }
  const free = rooms.filter(
    (r) =>
      r.status === 'AVAILABLE' && !reservations.some((x) => x.roomId === r.id && overlaps(x, q)),
  );
  const match = (t) =>
    (!q.roomTypeId || t.id === +q.roomTypeId) &&
    t.capacity >= +(q.guests || 1) &&
    t.baseRate >= +(q.minPrice || 0) &&
    t.baseRate <= +(q.maxPrice || Infinity);
  if (area === 'catalog')
    return types
      .filter(match)
      .map((t) => ({
        ...t,
        stay: q.checkIn
          ? {
              nights: nights(q),
              estimatedTotal: nights(q) * t.baseRate,
              availableRooms: free.filter((r) => r.roomTypeId === t.id).length,
            }
          : null,
      }));
  if (area === 'availability') return free.map(full).filter((r) => match(r.roomType));
  if (!user) fail('Inicia sesión en la demostración');
  if (area === 'rooms' || area === 'room-types') {
    const list = area === 'rooms' ? rooms : types;
    if (method === 'GET') return area === 'rooms' ? rooms.map(full) : types;
    if (method === 'POST') {
      const row = { ...body, id: nextId(list) };
      list.push(row);
      return row;
    }
    const row = list.find((x) => x.id === +key) ?? fail('Registro inexistente');
    if (method === 'DELETE') {
      if (
        area === 'rooms'
          ? reservations.some((x) => x.roomId === row.id)
          : rooms.some((x) => x.roomTypeId === row.id)
      )
        fail('Hay registros asociados');
      list.splice(list.indexOf(row), 1);
      return {};
    }
    return Object.assign(row, body);
  }
  if (area === 'reservations') {
    if (method === 'POST') {
      const room = rooms.find((r) => r.id === body.roomId);
      if (
        !room ||
        room.status !== 'AVAILABLE' ||
        reservations.some((r) => r.roomId === room.id && overlaps(r, body))
      )
        fail('Habitación ocupada');
      const id = nextId(reservations),
        row = {
          ...body,
          id,
          status: 'PENDING',
          code: 'HB-DEMO' + id,
          cancellationFee: 0,
          totalAmount: nights(body) * full(room).roomType.baseRate,
        };
      reservations.push(row);
      return detail(row);
    }
    if (!key || key === 'mine')
      return reservations.filter((r) => !q.status || r.status === q.status).map(detail);
    const r =
      reservations.find((x) => (key === 'code' ? x.code === verb : x.id === +key)) ??
      fail('No se encontró esa reserva');
    if (method === 'PATCH') {
      r.status = verb === 'confirm' ? 'CONFIRMED' : 'CANCELLED';
      if (verb === 'cancel' && Date.now() > Date.parse(r.checkIn + 'T15:00:00-05:00') - 172800000)
        r.cancellationFee = r.totalAmount / nights(r);
    }
    return detail(r);
  }
  if (area === 'supplies') {
    if (key === 'alerts') return supplies.filter((x) => x.quantity <= x.minQuantity);
    if (key === 'rooms') return supplies.filter((x) => x.roomId === +verb);
    return Object.assign(
      supplies.find((x) => x.id === +key),
      body,
    );
  }
  if (area === 'reception') {
    const r = reservations.find((x) => x.id === +verb),
      room = rooms.find((x) => x.id === r.roomId);
    if (op === 'account.pdf') fail('El PDF requiere la API real.');
    if (op === 'check-in') {
      r.status = 'IN_PROGRESS';
      room.status = 'OCCUPIED';
    }
    if (op === 'check-out') {
      r.status = 'COMPLETED';
      room.status = 'CLEANING';
    }
    if (op === 'change-room') {
      if (reservations.some((x) => x.roomId === body.newRoomId && overlaps(x, r)))
        fail('La habitación ya tiene reserva');
      if (r.status === 'IN_PROGRESS') {
        room.status = 'CLEANING';
        rooms.find((x) => x.id === body.newRoomId).status = 'OCCUPIED';
      }
      r.roomId = body.newRoomId;
    }
    if (op === 'consumptions') {
      const s = supplies.find((x) => x.roomId === r.roomId && x.supplyItemId === body.supplyItemId);
      if (body.quantity > s.quantity) fail('Sin existencias suficientes');
      s.quantity -= body.quantity;
      charges.push({
        id: nextId(charges),
        reservationId: r.id,
        description: s.name,
        quantity: body.quantity,
        unitPrice: s.unitPrice,
        amount: s.unitPrice * body.quantity,
      });
    }
    const lines = charges.filter((c) => c.reservationId === r.id),
      chargesTotal = lines.reduce((a, c) => a + c.amount, 0);
    return {
      reservationId: r.id,
      code: r.code,
      guestName: r.guestName,
      nights: nights(r),
      lodgingTotal: r.totalAmount,
      charges: lines,
      chargesTotal,
      grandTotal: r.totalAmount + chargesTotal,
    };
  }
  if (area === 'dashboard') {
    if (key === 'occupancy') {
      const occupiedRooms = reservations.filter(
        (r) =>
          ['IN_PROGRESS', 'CONFIRMED'].includes(r.status) &&
          r.checkIn <= q.date &&
          q.date < r.checkOut,
      ).length;
      return {
        date: q.date,
        occupiedRooms,
        totalRooms: rooms.length,
        occupancyPercent: Math.round((100 * occupiedRooms) / (rooms.length || 1)),
      };
    }
    if (key === 'revenue')
      return {
        year: +q.year,
        months: Array.from({ length: 12 }, (_, i) => ({
          month: q.year + '-' + String(i + 1).padStart(2, '0'),
          revenue: 180000 * (1 + ((i * 5) % 9)),
        })),
      };
    return ['PENDING', 'CONFIRMED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'].map((status) => ({
      status,
      count: reservations.filter((r) => r.status === status).length,
    }));
  }
  fail('Ruta fuera de la simulación');
}
createServer(async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const url = new URL(req.url, 'http://127.0.0.1');
  if (!url.pathname.startsWith('/api/')) {
    const file = resolve(root, '.' + url.pathname);
    const mime = {
      '.js': 'text/javascript',
      '.css': 'text/css',
      '.jpg': 'image/jpeg',
      '.ico': 'image/x-icon',
    }[extname(file)];
    if (mime && file.startsWith(root) && existsSync(file)) {
      res.setHeader('Content-Type', mime);
      return res.end(readFileSync(file));
    }
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    return res.end(index.replace('<body>', '<body>' + banner));
  }
  res.setHeader('Content-Type', 'application/json');
  try {
    let data = '';
    for await (const chunk of req) {
      data += chunk;
      if (data.length > 65536) fail('Solicitud demasiado grande');
    }
    const user = profiles.get(req.headers.authorization?.slice(7));
    res.end(
      JSON.stringify(
        simulate(
          url.pathname.slice(5),
          req.method,
          Object.fromEntries(url.searchParams),
          JSON.parse(data || '{}'),
          user,
        ),
      ),
    );
  } catch (e) {
    res.statusCode = 409;
    res.end(JSON.stringify({ message: e.message }));
  }
}).listen(4310, '127.0.0.1', () => console.log('Simulación local en http://127.0.0.1:4310'));
