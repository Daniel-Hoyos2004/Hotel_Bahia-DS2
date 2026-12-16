/**
 * El backend guarda rutas como "/images/rooms/suite.jpg". Se vuelven relativas al
 * <base href> para que funcionen también en GitHub Pages (/Hotel_Bahia-DS2/).
 */
export function imageUrl(path: string | undefined): string {
  if (!path) return 'images/rooms/estandar.jpg';
  if (/^https?:\/\//.test(path)) return path;
  return path.replace(/^\/+/, '');
}
