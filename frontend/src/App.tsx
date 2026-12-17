import { useState } from 'react';
import { Truck, MapPin } from 'lucide-react';
import { FleetMap } from './components/FleetMap';
import type { Driver } from './types/fleet';

const MOCK_DRIVERS: Driver[] = [
  {
    id: 'drv-1',
    name: 'Rohan Kulkarni',
    vehicleNumber: 'MH-12-PQ-4821',
    status: 'ACTIVE',
    currentLocation: { lat: 18.5913, lng: 73.7389 },
    stops: [
      {
        id: 'st-1',
        sequence: 1,
        address: 'Wakad Bridge Hub, Pune',
        coordinates: { lat: 18.5987, lng: 73.7688 },
        status: 'IN_TRANSIT',
      },
      {
        id: 'st-2',
        sequence: 2,
        address: 'Baner High Street Dropoff',
        coordinates: { lat: 18.559, lng: 73.7868 },
        status: 'PENDING',
      },
    ],
  },
];

export function App() {
  const [selectedDriverId, setSelectedDriverId] = useState<string>('drv-1');

  return (
    <div className="flex h-screen bg-slate-50 text-slate-900">
      {/* Sidebar */}
      <aside className="w-80 border-r border-slate-200 bg-white p-4 flex flex-col">
        <div className="flex items-center gap-2 pb-4 border-b border-slate-100">
          <Truck className="h-6 w-6 text-emerald-600" />
          <h1 className="text-lg font-bold tracking-tight">LogiRoute Dispatch</h1>
        </div>

        <div className="mt-4 space-y-2">
          {MOCK_DRIVERS.map((driver) => (
            <button
              key={driver.id}
              onClick={() => setSelectedDriverId(driver.id)}
              className={`w-full rounded-lg border p-3 text-left transition ${
                selectedDriverId === driver.id
                  ? 'border-emerald-500 bg-emerald-50/50'
                  : 'border-slate-200 hover:bg-slate-50'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-semibold text-sm">{driver.name}</span>
                <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-700">
                  {driver.status}
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-500">{driver.vehicleNumber}</p>
              <div className="mt-2 flex items-center gap-1 text-xs text-slate-600">
                <MapPin className="h-3.5 w-3.5 text-emerald-600" />
                <span>{driver.stops.length} scheduled stops</span>
              </div>
            </button>
          ))}
        </div>
      </aside>

      {/* Main Map Viewport */}
      <main className="flex-1 p-4">
        <FleetMap drivers={MOCK_DRIVERS} selectedDriverId={selectedDriverId} />
      </main>
    </div>
  );
}

export default App;
