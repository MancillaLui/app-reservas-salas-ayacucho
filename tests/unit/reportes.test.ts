import {rangoReporte} from '../../src/servidor/modulos/reservas/dominio/reportes';
test('mes predeterminado se calcula en Lima al cruzar mes UTC',()=>expect(rangoReporte(undefined,undefined,new Date('2027-01-01T02:00:00Z'))).toEqual({desde:'2026-12-01',hasta:'2026-12-31'}));
test('rango de 90 días incluido es válido',()=>expect(rangoReporte('2026-01-01','2026-03-31').hasta).toBe('2026-03-31'));
test.each([['2026-01-01','2026-04-01'],['2026-04-01','2026-01-01'],['2026-02-30','2026-03-01'],['ayer','2026-03-01']])('rechaza rango %s a %s',(a,b)=>expect(()=>rangoReporte(a,b)).toThrow());
