import type { City, Coordinates, Driver } from '../types/fleet';

function isPointOnSegment(point: Coordinates, start: Coordinates, end: Coordinates) {
  const cross =
    (point.lng - start.lng) * (end.lat - start.lat) -
    (point.lat - start.lat) * (end.lng - start.lng);
  if (Math.abs(cross) > 1e-10) return false;
  return (
    point.lng >= Math.min(start.lng, end.lng) - 1e-10 &&
    point.lng <= Math.max(start.lng, end.lng) + 1e-10 &&
    point.lat >= Math.min(start.lat, end.lat) - 1e-10 &&
    point.lat <= Math.max(start.lat, end.lat) + 1e-10
  );
}

export function isPointInPolygon(point: Coordinates, polygon: Coordinates[]): boolean {
  if (polygon.length < 3) return false;

  let inside = false;
  for (let index = 0, previous = polygon.length - 1; index < polygon.length; previous = index, index += 1) {
    const currentPoint = polygon[index];
    const previousPoint = polygon[previous];
    if (!currentPoint || !previousPoint) continue;
    if (isPointOnSegment(point, previousPoint, currentPoint)) return true;

    const crossesLatitude = (currentPoint.lat > point.lat) !== (previousPoint.lat > point.lat);
    if (
      crossesLatitude &&
      point.lng <
        ((previousPoint.lng - currentPoint.lng) * (point.lat - currentPoint.lat)) /
          (previousPoint.lat - currentPoint.lat) +
          currentPoint.lng
    ) {
      inside = !inside;
    }
  }
  return inside;
}

export function getEligibleDriversForLocation(
  drivers: Driver[],
  point: Coordinates,
  activeCity?: City,
): Driver[] {
  return drivers.filter(
    (driver) =>
      (!activeCity || driver.city === activeCity) &&
      isPointInPolygon(point, driver.territoryPolygon),
  );
}
