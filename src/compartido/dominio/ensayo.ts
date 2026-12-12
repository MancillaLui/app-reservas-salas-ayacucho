import { exigir } from './errores';

export const HORA = 3_600_000;
export const APERTURA = 6;
export const CIERRE = 22;
export const horarioEnsayo = 'Todos los días de 06:00 a 22:00 (Lima). Duración mínima de una hora.';

export function horarioValido(inicio: string, fin: string) {
  const desde = Date.parse(inicio), hasta = Date.parse(fin);
  // Lima usa UTC-5. Comparar ambos extremos con la misma jornada local.
  const medianoche = Math.floor((desde - 5 * HORA) / (24 * HORA)) * 24 * HORA + 5 * HORA;
  return hasta - desde >= HORA && desde >= medianoche + APERTURA * HORA
    && hasta <= medianoche + CIERRE * HORA;
}

export function exigirHorario(inicio: string, fin: string) {
  exigir(horarioValido(inicio, fin), 400, 'HORARIO_ENSAYO', horarioEnsayo);
}

export function permiteCambios(inicio: string, ahora = Date.now()) {
  return Date.parse(inicio) - ahora >= 2 * HORA;
}
