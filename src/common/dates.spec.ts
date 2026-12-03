import { dateRangeFilter, endOfLocalDayExclusive, localDateString, startOfLocalDay } from './dates';

describe('día operativo (cutoffHour)', () => {
  it('sin corte equivale al día calendario de Guayaquil', () => {
    expect(startOfLocalDay('2026-12-02').toISOString()).toBe('2026-12-02T05:00:00.000Z');
    expect(localDateString(new Date('2026-12-03T06:30:00.000Z'))).toBe('2026-12-03'); // 01:30 local
  });

  it('con corte 5, la madrugada cuenta para el día anterior', () => {
    // 01:30 del jueves 3 (hora local) pertenece a la jornada del miércoles 2
    expect(localDateString(new Date('2026-12-03T06:30:00.000Z'), 5)).toBe('2026-12-02');
    // 05:00 local ya es la jornada del día 3
    expect(localDateString(new Date('2026-12-03T10:00:00.000Z'), 5)).toBe('2026-12-03');
  });

  it('el rango de un día va de 05:00 a 05:00 del día siguiente', () => {
    expect(startOfLocalDay('2026-12-02', 5).toISOString()).toBe('2026-12-02T10:00:00.000Z');
    expect(endOfLocalDayExclusive('2026-12-02', 5).toISOString()).toBe('2026-12-03T10:00:00.000Z');
    expect(dateRangeFilter('2026-12-02', '2026-12-02', 5)).toEqual({
      gte: new Date('2026-12-02T10:00:00.000Z'),
      lt: new Date('2026-12-03T10:00:00.000Z'),
    });
  });
});
