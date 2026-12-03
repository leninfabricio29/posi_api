import { BadRequestException } from '@nestjs/common';

/**
 * Zona America/Guayaquil = UTC-05:00 fijo (Ecuador no aplica horario de verano).
 */
export const TZ_OFFSET = '-05:00';
const HOUR_MS = 60 * 60 * 1000;
const OFFSET_MS = 5 * HOUR_MS;
const DAY_MS = 24 * HOUR_MS;
/** Máxima hora de corte permitida para el día operativo. */
export const MAX_BUSINESS_DAY_START_HOUR = 12;
export const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/*
 * Día operativo: con `cutoffHour` = N, el día D va de D N:00 a D+1 N:00 (hora Guayaquil).
 * Así un local que abre 15:00 y cierra 02:00 ve todo el turno en un mismo día.
 * Con N = 0 equivale al día calendario.
 */

/** Inicio del día operativo (D cutoffHour:00 Guayaquil) como Date UTC. */
export function startOfLocalDay(date: string, cutoffHour = 0): Date {
  if (!DATE_RE.test(date)) throw new BadRequestException(`Fecha inválida: ${date} (use YYYY-MM-DD)`);
  const d = new Date(`${date}T00:00:00.000${TZ_OFFSET}`);
  if (Number.isNaN(d.getTime()) || localDateString(d) !== date) {
    throw new BadRequestException(`Fecha inválida: ${date}`);
  }
  return new Date(d.getTime() + cutoffHour * HOUR_MS);
}

/** Fin exclusivo: inicio del día operativo siguiente. */
export function endOfLocalDayExclusive(date: string, cutoffHour = 0): Date {
  return new Date(startOfLocalDay(date, cutoffHour).getTime() + DAY_MS);
}

/** Fecha (día operativo) YYYY-MM-DD de un instante. */
export function localDateString(d: Date, cutoffHour = 0): string {
  return new Date(d.getTime() - OFFSET_MS - cutoffHour * HOUR_MS).toISOString().slice(0, 10);
}

/** Suma días a una fecha YYYY-MM-DD. */
export function addDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00.000Z`);
  return new Date(d.getTime() + days * DAY_MS).toISOString().slice(0, 10);
}

/** Lunes de la semana (lunes-domingo) de una fecha YYYY-MM-DD. */
export function mondayOf(date: string): string {
  const dow = new Date(`${date}T00:00:00.000Z`).getUTCDay(); // 0 = domingo
  return addDays(date, -((dow + 6) % 7));
}

/** Diferencia en días entre dos fechas YYYY-MM-DD (to - from). */
export function daysBetween(from: string, to: string): number {
  return Math.round(
    (new Date(`${to}T00:00:00.000Z`).getTime() - new Date(`${from}T00:00:00.000Z`).getTime()) / DAY_MS,
  );
}

/** Construye filtro Prisma { gte, lt } a partir de from/to opcionales (inclusivos). */
export function dateRangeFilter(
  from?: string,
  to?: string,
  cutoffHour = 0,
): { gte?: Date; lt?: Date } | undefined {
  if (!from && !to) return undefined;
  if (from && to && from > to) throw new BadRequestException('La fecha "from" no puede ser mayor que "to"');
  const filter: { gte?: Date; lt?: Date } = {};
  if (from) filter.gte = startOfLocalDay(from, cutoffHour);
  if (to) filter.lt = endOfLocalDayExclusive(to, cutoffHour);
  return filter;
}

type RestaurantCutoffReader = {
  restaurant: {
    findUnique(args: {
      where: { id: string };
      select: { businessDayStartHour: true };
    }): Promise<{ businessDayStartHour: number } | null>;
  };
};

/** Hora de corte del día operativo del restaurante (0 si no existe). */
export async function businessDayStartHour(prisma: RestaurantCutoffReader, restaurantId: string): Promise<number> {
  const r = await prisma.restaurant.findUnique({ where: { id: restaurantId }, select: { businessDayStartHour: true } });
  return r?.businessDayStartHour ?? 0;
}
