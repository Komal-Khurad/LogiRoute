import { Fragment, useEffect, useRef } from 'react';
import { divIcon } from 'leaflet';
import { MapContainer, Marker, Polygon, Polyline, Popup, TileLayer, Tooltip, useMap, useMapEvents } from 'react-leaflet';
import type { City, Coordinates, Driver } from '../types/fleet';
import { CITY_HUBS } from '../data/mockFleet';

interface FleetMapProps {
  drivers: Driver[];
  selectedDriverId?: string;
  onSelectDriver?: (driverId: string) => void;
  onMapClick?: (coordinates: Coordinates) => void;
  draftLocation?: Coordinates;
  selectedCity?: City;
  showBoundaries?: boolean;
}

interface CameraControllerProps {
  driverId?: string;
  center: [number, number];
  city: City;
  cityCenter: [number, number];
  cityZoom: number;
}

function CameraController({ driverId, center, city, cityCenter, cityZoom }: CameraControllerProps) {
  const map = useMap();
  const lastDriverId = useRef<string | undefined>(undefined);
  const lastCity = useRef(city);

  useEffect(() => {
    if (lastCity.current !== city) {
      lastCity.current = city;
      lastDriverId.current = driverId;
      map.flyTo(cityCenter, cityZoom, { duration: 1.15 });
      return;
    }
    if (lastDriverId.current !== driverId) {
      lastDriverId.current = driverId;
      if (driverId) map.flyTo(center, 14, { duration: 1.15 });
    }
  }, [center, city, cityCenter, cityZoom, driverId, map]);

  return null;
}

function MapClickCapture({ onMapClick }: { onMapClick?: (coordinates: Coordinates) => void }) {
  useMapEvents({
    click: (event) => onMapClick?.({ lat: event.latlng.lat, lng: event.latlng.lng }),
  });
  return null;
}

function driverMarkerIcon(isSelected: boolean, isActive: boolean) {
  return divIcon({
    className: 'leaflet-div-icon logiroute-driver-icon',
    html: `<span class="driver-radar${isActive ? ' driver-radar--active' : ''}"></span><span class="driver-marker-core${isSelected ? ' driver-marker-core--selected' : ''}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7.5h11.2v9.1H3zM14.2 10h3.2l3.6 3.3v3.3h-6.8z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><circle cx="7" cy="18" r="1.8" fill="currentColor"/><circle cx="18" cy="18" r="1.8" fill="currentColor"/></svg></span>`,
    iconSize: [42, 42],
    iconAnchor: [21, 21],
  });
}

function stopMarkerIcon(sequence: number, status: string) {
  const statusClass = status === 'DELIVERED' ? ' stop-pin--delivered' : '';
  return divIcon({
    className: 'leaflet-div-icon logiroute-stop-icon',
    html: `<span class="stop-pin${statusClass}"><span>${String(sequence).padStart(2, '0')}</span></span>`,
    iconSize: [32, 38],
    iconAnchor: [16, 34],
  });
}

function draftMarkerIcon() {
  return divIcon({
    className: 'leaflet-div-icon logiroute-stop-icon',
    html: '<span class="draft-pin"><span>NEW</span></span>',
    iconSize: [36, 42],
    iconAnchor: [18, 38],
  });
}

export default function FleetMap({
  drivers,
  selectedDriverId,
  onSelectDriver,
  onMapClick,
  draftLocation,
  selectedCity = 'Pune',
  showBoundaries = true,
}: FleetMapProps) {
  const cityHub = CITY_HUBS[selectedCity];
  const cityCenter: [number, number] = [cityHub.center.lat, cityHub.center.lng];
  const selectedDriver = drivers.find((driver) => driver.id === selectedDriverId && driver.city === selectedCity);
  const selectedCenter: [number, number] = selectedDriver
    ? [selectedDriver.currentLocation.lat, selectedDriver.currentLocation.lng]
    : cityCenter;

  return (
    <div className="dispatch-map">
      <MapContainer
        center={cityCenter}
        zoom={cityHub.defaultZoom}
        scrollWheelZoom
        zoomControl={false}
        className="dispatch-map__leaflet"
      >
        <CameraController
          driverId={selectedDriver?.id}
          center={selectedCenter}
          city={selectedCity}
          cityCenter={cityCenter}
          cityZoom={cityHub.defaultZoom}
        />
        <MapClickCapture onMapClick={onMapClick} />
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          maxZoom={19}
        />
        {draftLocation && (
          <Marker position={[draftLocation.lat, draftLocation.lng]} icon={draftMarkerIcon()} />
        )}
        {drivers.map((driver) => {
          const isSelected = driver.id === selectedDriverId;
          const routePath: [number, number][] = [
            [driver.currentLocation.lat, driver.currentLocation.lng],
            ...driver.stops
              .slice()
              .sort((a, b) => a.sequence - b.sequence)
              .map((stop): [number, number] => [stop.coordinates.lat, stop.coordinates.lng]),
          ];

          return (
            <Fragment key={driver.id}>
              {showBoundaries && (
                <Polygon
                  positions={driver.territoryPolygon.map((point): [number, number] => [point.lat, point.lng])}
                  pathOptions={{
                    color: driver.territoryColor,
                    fillColor: driver.territoryColor,
                    fillOpacity: isSelected ? 0.25 : 0.11,
                    opacity: isSelected ? 0.95 : 0.72,
                    weight: isSelected ? 3 : 2,
                    dashArray: '7 6',
                  }}
                  eventHandlers={{ click: () => onSelectDriver?.(driver.id) }}
                >
                  <Tooltip sticky>
                    <strong>{driver.name}</strong>
                    <br />
                    {driver.territoryName}
                  </Tooltip>
                </Polygon>
              )}
              <Marker
                position={[driver.currentLocation.lat, driver.currentLocation.lng]}
                icon={driverMarkerIcon(isSelected, driver.status === 'ACTIVE')}
                eventHandlers={{ click: () => onSelectDriver?.(driver.id) }}
              >
                <Popup>
                  <div className="map-popup">
                    <strong>{driver.name}</strong>
                    <span>{driver.vehicleNumber}</span>
                    <span className={`map-popup__status map-popup__status--${driver.status.toLowerCase()}`}>
                      {driver.status}
                    </span>
                  </div>
                </Popup>
              </Marker>
              {isSelected && driver.stops.length > 0 && (
                <>
                  <Polyline
                    positions={routePath}
                    pathOptions={{
                      color: '#08785a',
                      weight: 4,
                      opacity: 0.88,
                      lineCap: 'round',
                      lineJoin: 'round',
                    }}
                  />
                  {driver.stops
                    .slice()
                    .sort((a, b) => a.sequence - b.sequence)
                    .map((stop) => (
                      <Marker
                        key={stop.id}
                        position={[stop.coordinates.lat, stop.coordinates.lng]}
                        icon={stopMarkerIcon(stop.sequence, stop.status)}
                      >
                        <Popup>
                          <div className="map-popup">
                            <strong>Stop {String(stop.sequence).padStart(2, '0')}</strong>
                            <span>{stop.address}</span>
                            <span className="map-popup__status">{stop.status.replace('_', ' ')}</span>
                          </div>
                        </Popup>
                      </Marker>
                    ))}
                </>
              )}
            </Fragment>
          );
        })}
      </MapContainer>
      <div className="map-attribution-note">Map data &copy; OpenStreetMap contributors</div>
    </div>
  );
}
