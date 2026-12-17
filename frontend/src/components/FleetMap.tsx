import { Fragment, useEffect, useRef } from 'react';
import { divIcon } from 'leaflet';
import { MapContainer, Marker, Polyline, Popup, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import type { Coordinates, Driver } from '../types/fleet';

interface FleetMapProps {
  drivers: Driver[];
  selectedDriverId?: string;
  onSelectDriver?: (driverId: string) => void;
  onMapClick?: (coordinates: Coordinates) => void;
  draftLocation?: Coordinates;
}

interface CameraControllerProps {
  driverId?: string;
  center: [number, number];
}

const DEFAULT_CENTER: [number, number] = [18.5913, 73.7389];

function CameraController({ driverId, center }: CameraControllerProps) {
  const map = useMap();
  const lastDriverId = useRef(driverId);

  useEffect(() => {
    if (!driverId || lastDriverId.current === driverId) return;
    lastDriverId.current = driverId;
    map.flyTo(center, 14, { duration: 1.15 });
  }, [center, driverId, map]);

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
}: FleetMapProps) {
  const selectedDriver = drivers.find((driver) => driver.id === selectedDriverId);
  const selectedCenter: [number, number] = selectedDriver
    ? [selectedDriver.currentLocation.lat, selectedDriver.currentLocation.lng]
    : DEFAULT_CENTER;

  return (
    <div className="dispatch-map">
      <MapContainer
        center={DEFAULT_CENTER}
        zoom={13}
        scrollWheelZoom
        zoomControl={false}
        className="dispatch-map__leaflet"
      >
        <CameraController driverId={selectedDriverId} center={selectedCenter} />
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
