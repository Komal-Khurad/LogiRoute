import React from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline } from 'react-leaflet';
import L from 'leaflet';
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';
import type { Driver } from '../types/fleet';

// Fix default Leaflet marker asset resolution in Vite
delete (L.Icon.Default.prototype as unknown as { _getIconUrl?: unknown })._getIconUrl;
L.Icon.Default.mergeOptions({
  iconUrl: markerIcon,
  iconRetinaUrl: markerIcon2x,
  shadowUrl: markerShadow,
});

interface FleetMapProps {
  drivers: Driver[];
  selectedDriverId?: string;
}

export const FleetMap: React.FC<FleetMapProps> = ({ drivers, selectedDriverId }) => {
  // Default center: Hinjawadi / Pune IT Corridor
  const defaultCenter: [number, number] = [18.5913, 73.7389];

  return (
    <div className="relative h-full w-full overflow-hidden rounded-xl border border-slate-200 shadow-sm">
      <MapContainer
        center={defaultCenter}
        zoom={13}
        scrollWheelZoom={true}
        className="h-full w-full"
      >
        <TileLayer
          attribution='&copy; <a href="https://openstreetmap.org">OpenStreetMap</a>'
          url="https://{s}about:sanitized{z}/{x}/{y}{r}.png"
        />

        {drivers.map((driver) => {
          const isSelected = driver.id === selectedDriverId;
          const routePath: [number, number][] = [
            [driver.currentLocation.lat, driver.currentLocation.lng],
            ...driver.stops.map((stop) => [stop.coordinates.lat, stop.coordinates.lng] as [number, number]),
          ];

          return (
            <React.Fragment key={driver.id}>
              {/* Driver Live Marker */}
              <Marker position={[driver.currentLocation.lat, driver.currentLocation.lng]}>
                <Popup>
                  <div className="p-1">
                    <p className="font-semibold text-slate-900">{driver.name}</p>
                    <p className="text-xs text-slate-500">{driver.vehicleNumber}</p>
                    <span className="mt-1 inline-block rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-700">
                      {driver.status}
                    </span>
                  </div>
                </Popup>
              </Marker>

              {/* Route Polyline & Stop Markers (Shown for selected or all active drivers) */}
              {(isSelected || !selectedDriverId) && driver.stops.length > 0 && (
                <>
                  <Polyline
                    positions={routePath}
                    pathOptions={{
                      color: isSelected ? '#059669' : '#64748b',
                      weight: isSelected ? 4 : 2,
                      dashArray: isSelected ? undefined : '6, 6',
                    }}
                  />
                  {driver.stops.map((stop) => (
                    <Marker
                      key={stop.id}
                      position={[stop.coordinates.lat, stop.coordinates.lng]}
                    >
                      <Popup>
                        <div className="text-xs">
                          <p className="font-bold">Stop #{stop.sequence}</p>
                          <p className="text-slate-600">{stop.address}</p>
                          <p className="mt-1 font-medium text-amber-600">{stop.status}</p>
                        </div>
                      </Popup>
                    </Marker>
                  ))}
                </>
              )}
            </React.Fragment>
          );
        })}
      </MapContainer>
    </div>
  );
};
