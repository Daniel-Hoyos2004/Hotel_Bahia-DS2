import { convertToParamMap } from '@angular/router';
import { filtersFromParams, paramsFromFilters } from './catalog-params';

describe('catalog-params', () => {
  it('lee fechas y números desde la URL', () => {
    const filters = filtersFromParams(
      convertToParamMap({ checkIn: '2027-02-10', checkOut: '2027-02-12', guests: '2', maxPrice: '300000' }),
    );
    expect(filters).toEqual({ checkIn: '2027-02-10', checkOut: '2027-02-12', guests: 2, maxPrice: 300000 });
  });

  it('ignora números inválidos o vacíos', () => {
    expect(filtersFromParams(convertToParamMap({ guests: 'abc', minPrice: '' }))).toEqual({});
  });

  it('omite los filtros vacíos al construir la URL', () => {
    expect(paramsFromFilters({ checkIn: '2027-02-10', checkOut: '', guests: null, minPrice: 0 })).toEqual({
      checkIn: '2027-02-10',
      minPrice: 0,
    });
  });
});
