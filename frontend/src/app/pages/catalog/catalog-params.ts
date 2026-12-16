import { ParamMap, Params } from '@angular/router';
import { CatalogFilters } from '../../core/models';

const NUMERIC = ['guests', 'roomTypeId', 'minPrice', 'maxPrice'] as const;

/** Lee los filtros desde la URL (/habitaciones?checkIn=...), ignorando valores inválidos. */
export function filtersFromParams(params: ParamMap): CatalogFilters {
  const filters: CatalogFilters = {};
  const checkIn = params.get('checkIn');
  const checkOut = params.get('checkOut');
  if (checkIn) filters.checkIn = checkIn;
  if (checkOut) filters.checkOut = checkOut;
  for (const key of NUMERIC) {
    const raw = params.get(key);
    const value = raw === null || raw === '' ? NaN : Number(raw);
    if (Number.isFinite(value)) filters[key] = value;
  }
  return filters;
}

/** Convierte filtros en parámetros de URL, omitiendo los vacíos. */
export function paramsFromFilters(filters: CatalogFilters): Params {
  const params: Params = {};
  for (const [key, value] of Object.entries(filters)) {
    if (value !== null && value !== undefined && value !== '') params[key] = value;
  }
  return params;
}
