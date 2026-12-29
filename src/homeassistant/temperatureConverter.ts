export function normalizeTemperature(
  value: number,
  unit: unknown,
): number | undefined {
  if (!Number.isFinite(value)) {
    return undefined;
  }

  if (unit === '°F') {
    return (value - 32) * 5 / 9;
  }

  if (unit === '°C') {
    return value;
  }

  return value;
}
