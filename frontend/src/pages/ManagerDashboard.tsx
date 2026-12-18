import { lazy, Suspense, useState } from 'react';
import type { FormEvent } from 'react';
import {
  ArrowUpRight,
  Check,
  Clock3,
  Fuel,
  MapPin,
  PackageCheck,
  Plus,
  Route,
  Sparkles,
  Truck,
  UsersRound,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import type { City, Coordinates, Driver } from '../types/fleet';
import { useFleet } from '../context/FleetContext';
import type { CreateShipmentInput, UnassignedOrder } from '../context/FleetContext';
import { TiltMetricCard } from '../components/TiltMetricCard';
import { CITY_HUBS } from '../data/mockFleet';
import { getEligibleDriversForLocation } from '../utils/geoFence';

const FuelEfficiencyChart = lazy(() => import('../components/FuelEfficiencyChart'));
const FleetMap = lazy(() => import('../components/FleetMap'));

interface ShipmentFormState {
  customerName: string;
  customerPhone: string;
  pickupAddress: string;
  dropoffAddress: string;
  packageWeightKg: string;
  priority: 'Priority' | 'Standard';
  coordinates: Coordinates;
}

function initialForm(city: City): ShipmentFormState {
  const hub = CITY_HUBS[city];
  const neighborhood = Object.keys(hub.neighborhoods)[0] ?? city;
  return {
    customerName: '',
    customerPhone: '',
    pickupAddress: `${neighborhood}, ${city}`,
    dropoffAddress: '',
    packageWeightKg: '2.0',
    priority: 'Standard',
    coordinates: hub.neighborhoods[neighborhood] ?? hub.center,
  };
}

function distanceBetween(a: Coordinates, b: Coordinates) {
  const radians = (degrees: number) => (degrees * Math.PI) / 180;
  const lat = radians(b.lat - a.lat);
  const lng = radians(b.lng - a.lng);
  const value =
    Math.sin(lat / 2) ** 2 +
    Math.cos(radians(a.lat)) * Math.cos(radians(b.lat)) * Math.sin(lng / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(value), Math.sqrt(1 - value));
}

function stopProgress(driver: Driver) {
  if (!driver.stops.length) return 0;
  return Math.round(
    (driver.stops.filter((stop) => stop.status === 'DELIVERED').length / driver.stops.length) * 100,
  );
}

function bestDriver(order: UnassignedOrder, drivers: Driver[]) {
  return getEligibleDriversForLocation(drivers, order.coordinates, order.city)
    .filter((driver) => driver.status !== 'OFFLINE' && driver.city === order.city)
    .slice()
    .sort(
      (a, b) =>
        distanceBetween(a.currentLocation, order.coordinates) -
        distanceBetween(b.currentLocation, order.coordinates),
    )[0];
}

export function ManagerDashboard() {
  const {
    drivers,
    unassignedOrders,
    shipments,
    analyticsSummary,
    selectedCity,
    setSelectedCity,
    showBoundaries,
    setShowBoundaries,
    backendError,
    assignOrderToDriver,
    createShipment,
  } = useFleet();
  const [selectedDriverId, setSelectedDriverId] = useState('');
  const [selectedAssignments, setSelectedAssignments] = useState<Record<string, string>>({});
  const [isShipmentModalOpen, setIsShipmentModalOpen] = useState(false);
  const [isPinMode, setIsPinMode] = useState(false);
  const [form, setForm] = useState<ShipmentFormState>(() => initialForm(selectedCity));
  const [shipmentDriverId, setShipmentDriverId] = useState('');
  const [notice, setNotice] = useState('');
  const [shipmentError, setShipmentError] = useState('');
  const [isSubmittingShipment, setIsSubmittingShipment] = useState(false);
  const cityDrivers = drivers.filter((driver) => driver.city === selectedCity);
  const cityOrders = unassignedOrders.filter((order) => order.city === selectedCity);
  const selectedDriver = cityDrivers.find((driver) => driver.id === selectedDriverId) ?? cityDrivers[0];
  const shipmentEligibleDrivers = getEligibleDriversForLocation(cityDrivers, form.coordinates, selectedCity)
    .filter((driver) => driver.city === selectedCity && driver.status !== 'OFFLINE');
  const shipmentDriver = shipmentEligibleDrivers.find((driver) => driver.id === shipmentDriverId);
  const activeDrivers = cityDrivers.filter((driver) => driver.status === 'ACTIVE').length;
  const displayedActiveDrivers = analyticsSummary?.fleet.statusBreakdown.ACTIVE ?? activeDrivers;
  const deliveredStops = cityDrivers.reduce(
    (total, driver) => total + driver.stops.filter((stop) => stop.status === 'DELIVERED').length,
    0,
  );
  const totalStops = cityDrivers.reduce((total, driver) => total + driver.stops.length, 0);
  const activeShipments = shipments.filter(
    (shipment) => shipment.city === selectedCity && shipment.status !== 'DELIVERED',
  ).length;

  const handleCityChange = (city: City) => {
    setSelectedCity(city);
    setSelectedDriverId(drivers.find((driver) => driver.city === city)?.id ?? '');
    setForm(initialForm(city));
    setShipmentDriverId('');
  };

  const assignSmart = async (order: UnassignedOrder) => {
    const driver = bestDriver(order, cityDrivers);
    if (!driver) {
      setNotice('No available driver could be assigned to this shipment.');
      return;
    }
    try {
      if (!await assignOrderToDriver(order.id, driver.id)) {
        setNotice('No available driver could be assigned to this shipment.');
        return;
      }
      setSelectedDriverId(driver.id);
      setNotice(`${order.customerName} assigned to ${driver.name}.`);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Shipment assignment failed.');
    }
  };

  const assignSelectedDriver = async (order: UnassignedOrder) => {
    const eligible = getEligibleDriversForLocation(cityDrivers, order.coordinates, selectedCity)
      .filter((driver) => driver.city === order.city && driver.status !== 'OFFLINE');
    const selected = eligible.find((driver) => driver.id === selectedAssignments[order.id]);
    const driverId = selected?.id ?? bestDriver(order, cityDrivers)?.id;
    if (!driverId) {
      setNotice('Choose an available driver before assigning this shipment.');
      return;
    }
    const driver = drivers.find((candidate) => candidate.id === driverId);
    try {
      if (!await assignOrderToDriver(order.id, driverId)) {
        setNotice('Choose an available driver before assigning this shipment.');
        return;
      }
      if (driver) setSelectedDriverId(driver.id);
      setNotice(`${order.customerName} assigned to ${driver?.name ?? 'the selected driver'}.`);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Shipment assignment failed.');
    }
  };

  const handleMapPin = (coordinates: Coordinates) => {
    setForm((current) => ({ ...current, coordinates }));
    setIsPinMode(false);
    setIsShipmentModalOpen(true);
  };

  const submitShipment = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSubmittingShipment(true);
    setShipmentError('');
    const input: CreateShipmentInput = {
      customerName: form.customerName.trim(),
      customerPhone: form.customerPhone.trim(),
      city: selectedCity,
      pickupAddress: form.pickupAddress.trim(),
      dropoffAddress: form.dropoffAddress.trim(),
      pickupCoordinates: CITY_HUBS[selectedCity].center,
      coordinates: form.coordinates,
      packageWeightKg: Number(form.packageWeightKg),
      priority: form.priority,
    };
    try {
      const shipment = await createShipment(input, shipmentDriver?.id);
      setIsShipmentModalOpen(false);
      setForm(initialForm(selectedCity));
      setShipmentDriverId('');
      setNotice(
        shipment.driverId
          ? `Shipment #${shipment.id} assigned to ${shipmentDriver?.name ?? 'a driver'}.`
          : `Shipment #${shipment.id} added to the unassigned queue.`,
      );
    } catch (error) {
      setShipmentError(error instanceof Error ? error.message : 'Shipment could not be created.');
    } finally {
      setIsSubmittingShipment(false);
    }
  };

  return (
    <main className="dashboard role-dashboard manager-dashboard">
      <header className="page-heading role-page-heading">
        <div>
          <div className="page-heading__eyebrow"><span className="live-indicator" /> DISPATCH CONTROL TOWER / {selectedCity.toUpperCase()}</div>
          <h1>Good morning, <span>Alex.</span></h1>
          <p>Every route, driver, and delivery — clearly in view.</p>
        </div>
        <div className="page-heading__actions">
          <label className="hub-selector">
            <MapPin size={14} />
            <select
              aria-label="Select city hub"
              value={selectedCity}
              onChange={(event) => handleCityChange(event.target.value as City)}
            >
              {(Object.keys(CITY_HUBS) as City[]).map((city) => <option key={city} value={city}>{city}</option>)}
            </select>
          </label>
          <button
            className={`territory-toggle${showBoundaries ? ' territory-toggle--on' : ''}`}
            type="button"
            role="switch"
            aria-checked={showBoundaries}
            onClick={() => setShowBoundaries(!showBoundaries)}
          >
            <span className="territory-toggle__track"><i /></span>
            Territory Boundaries
          </button>
          <button className="button button--primary" type="button" onClick={() => setIsShipmentModalOpen(true)}>
            <Plus size={16} /> New shipment
          </button>
        </div>
      </header>

      {(backendError || notice) && (
        <p className={`manager-feedback${backendError ? ' manager-feedback--error' : ''}`} role={backendError ? 'alert' : 'status'}>
          {backendError || notice}
        </p>
      )}

      <section className="metrics-grid" aria-label="Dispatch key metrics">
        <TiltMetricCard
          label="Drivers on route"
          value={`${String(displayedActiveDrivers).padStart(2, '0')} / ${String(cityDrivers.length).padStart(2, '0')}`}
          detail="fleet availability"
          icon={UsersRound}
          tone="emerald"
          trend={[36, 44, 40, 58, 52, 72, 81]}
          index={0}
        />
        <TiltMetricCard
          label="Stops completed"
          value={`${String(deliveredStops).padStart(2, '0')} / ${String(totalStops).padStart(2, '0')}`}
          detail="across active routes"
          icon={PackageCheck}
          tone="orange"
          trend={[18, 30, 28, 47, 54, 68, 76]}
          index={1}
        />
        <TiltMetricCard
          label="Awaiting assignment"
          value={String(cityOrders.length).padStart(2, '0')}
          detail={`${activeShipments} shipments in progress`}
          icon={Route}
          tone="amber"
          trend={[54, 47, 50, 37, 45, 28, 22]}
          index={2}
        />
        <TiltMetricCard
          label="Fleet fuel efficiency"
          value={`${(analyticsSummary?.fleet.avgFuelEfficiencyKmpl ?? 8.5).toFixed(1)} km/L`}
          detail={analyticsSummary ? 'live city fleet average' : '0.3 above fleet goal'}
          icon={Fuel}
          tone="sand"
          trend={[54, 48, 62, 57, 72, 69, 87]}
          index={3}
        />
      </section>

      <section className="operations-grid manager-operations">
        <motion.section
          className="panel map-panel"
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          aria-labelledby="manager-map-title"
        >
          <div className="panel-heading map-panel__heading">
            <div className="panel-heading__copy">
              <div className="panel-kicker"><span className="live-indicator" /> FLEET TELEMETRY</div>
              <h2 id="manager-map-title">Routes in motion</h2>
              <p>Click a driver to follow their route. Click the map to place a new stop.</p>
            </div>
            <button
              className={`button button--small ${isPinMode ? 'button--primary' : 'button--quiet'}`}
              type="button"
              onClick={() => {
                setIsShipmentModalOpen(false);
                setIsPinMode((current) => !current);
              }}
            >
              <MapPin size={14} /> {isPinMode ? 'Click map to pin' : 'Drop a pin'}
            </button>
          </div>
          <div className={`map-frame manager-map-frame${isPinMode ? ' manager-map-frame--pin-mode' : ''}`}>
            <Suspense fallback={<div className="map-loading" role="status">Connecting to fleet map…</div>}>
              <FleetMap
                drivers={cityDrivers}
                selectedDriverId={selectedDriver?.id}
                selectedCity={selectedCity}
                showBoundaries={showBoundaries}
                onSelectDriver={setSelectedDriverId}
                onMapClick={isPinMode ? handleMapPin : undefined}
                draftLocation={isPinMode ? form.coordinates : undefined}
              />
            </Suspense>
            {isPinMode && (
              <div className="map-pin-prompt"><MapPin size={14} /> Choose a drop-off point in {selectedCity}</div>
            )}
            {selectedDriver && (
              <div className="map-driver-card">
                <span className="driver-avatar">{selectedDriver.name.split(' ').map((part) => part[0]).slice(0, 2).join('')}</span>
                <span className="map-driver-card__details">
                  <strong>{selectedDriver.name}</strong>
                  <small><span className="status-dot status-dot--active" /> {selectedDriver.status === 'ACTIVE' ? 'On route' : 'Available'} · {selectedDriver.stops.length} stops</small>
                </span>
                <span className="map-driver-card__distance">{selectedDriver.distanceDrivenKm?.toFixed(1) ?? '0.0'} <small>km</small></span>
              </div>
            )}
            <div className="map-legend">
              <span><i className="legend-dot legend-dot--driver" /> Driver</span>
              <span><i className="legend-dot legend-dot--stop" /> Delivery stop</span>
              <span><i className="legend-line" /> Route</span>
            </div>
          </div>
          <div className="map-footer">
            <span><span className="map-footer__icon"><Truck size={15} /></span> {cityDrivers.length} vehicles in fleet</span>
            <span><Clock3 size={14} /> {activeDrivers} active now</span>
            {isPinMode && <button type="button" onClick={() => setIsPinMode(false)}>Cancel pin <X size={14} /></button>}
          </div>
        </motion.section>

        <motion.section
          className="panel orders-panel"
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.06 }}
          aria-labelledby="manager-orders-title"
        >
          <div className="panel-heading orders-panel__heading">
            <div className="panel-heading__copy">
              <div className="panel-kicker">CUSTOMER BOOKINGS</div>
              <h2 id="manager-orders-title">Unassigned queue <span className="count-pill">{cityOrders.length}</span></h2>
              <p>Choose a driver or let LogiRoute match the nearest vehicle.</p>
            </div>
          </div>
          <div className="manager-queue">
            {cityOrders.map((order) => {
              const eligibleDrivers = getEligibleDriversForLocation(cityDrivers, order.coordinates, selectedCity)
                .filter((driver) => driver.city === order.city && driver.status !== 'OFFLINE');
              const recommended = bestDriver(order, cityDrivers);
              const selectedEligible = eligibleDrivers.find((driver) => driver.id === selectedAssignments[order.id]);
              return (
                <article className="manager-order" key={order.id}>
                  <div className="manager-order__identity">
                    <span className="order-avatar">{order.initials}</span>
                    <span><strong>{order.customerName}</strong><small>#{order.id} · {order.priority}</small></span>
                  </div>
                  <p><MapPin size={13} /> {order.dropoffAddress}</p>
                  <div className="manager-order__meta">
                    <span>{order.packageWeightKg.toFixed(1)} kg</span>
                    <span>{recommended ? `Closest: ${recommended.name.split(' ')[0]}` : 'No driver available'}</span>
                  </div>
                  <span className={`eligible-driver-badge${eligibleDrivers.length ? '' : ' eligible-driver-badge--empty'}`}>
                    {eligibleDrivers.length} Eligible Driver{eligibleDrivers.length === 1 ? '' : 's'} in Zone
                  </span>
                  <label className="manager-driver-select">
                    <span className="sr-only">Assign {order.customerName} to driver</span>
                    <select
                      value={selectedEligible?.id ?? recommended?.id ?? ''}
                      onChange={(event) =>
                        setSelectedAssignments((current) => ({ ...current, [order.id]: event.target.value }))
                      }
                    >
                      {eligibleDrivers.map((driver) => (
                        <option key={driver.id} value={driver.id}>{driver.name}</option>
                      ))}
                    </select>
                  </label>
                  <div className="manager-order__actions">
                    <button className="smart-assign" type="button" onClick={() => assignSmart(order)}>
                      <Sparkles size={13} /> Smart geo-assign
                    </button>
                    <button
                      className="manager-assign-manual"
                      type="button"
                      onClick={() => assignSelectedDriver(order)}
                      disabled={eligibleDrivers.length === 0}
                      aria-label={`Assign ${order.customerName} to selected driver`}
                    >
                      Assign <ArrowUpRight size={13} />
                    </button>
                  </div>
                </article>
              );
            })}
            {cityOrders.length === 0 && (
              <div className="orders-empty">
                <span><Check size={18} /></span>
                <strong>Queue is clear</strong>
                <p>Customer bookings will appear here as they arrive.</p>
              </div>
            )}
          </div>
          <div className="orders-panel__footer"><Sparkles size={13} /> Smart assignment respects driver territory and proximity.</div>
        </motion.section>
      </section>

      <section className="manager-bottom-grid">
        <motion.section className="panel manager-roster-panel" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
          <div className="panel-heading">
            <div className="panel-heading__copy">
              <div className="panel-kicker">YOUR PEOPLE</div>
              <h2>Fleet roster</h2>
              <p>Today’s drivers and route progress.</p>
            </div>
            <span className="count-pill">{cityDrivers.length}</span>
          </div>
          <div className="manager-roster">
            {cityDrivers.map((driver) => (
              <button
                className={`manager-roster__driver${driver.id === selectedDriverId ? ' manager-roster__driver--selected' : ''}`}
                key={driver.id}
                type="button"
                onClick={() => setSelectedDriverId(driver.id)}
              >
                <span className="driver-avatar">{driver.name.split(' ').map((part) => part[0]).slice(0, 2).join('')}</span>
                <span className="manager-roster__copy">
                  <strong>{driver.name}</strong>
                  <small>{driver.vehicleNumber} · {driver.stops.length} stops</small>
                  <span className="progress-track"><span style={{ width: `${stopProgress(driver)}%` }} /></span>
                </span>
                <i className={`status-dot status-dot--${driver.status.toLowerCase()}`} />
              </button>
            ))}
          </div>
        </motion.section>

        <motion.section className="panel route-panel" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
          <div className="panel-heading route-panel__heading">
            <div className="panel-heading__copy">
              <div className="panel-kicker">SELECTED ROUTE</div>
              <h2>{selectedDriver?.name ?? 'Driver'} <span className="route-id">{selectedDriver?.vehicleNumber}</span></h2>
              <p>Stop status is shared with the driver and customer views.</p>
            </div>
          </div>
          {selectedDriver?.stops.length ? (
            <div className="stop-list">
              {selectedDriver.stops.map((stop, index) => (
                <div className={`stop-row${stop.status === 'DELIVERED' ? ' stop-row--done' : ''}`} key={stop.id}>
                  <span className="stop-row__timeline">
                    <span className={`stop-check${stop.status === 'DELIVERED' ? ' stop-check--done' : ''}`}>
                      {stop.status === 'DELIVERED' ? <Check size={12} /> : <span />}
                    </span>
                    {index < selectedDriver.stops.length - 1 && <span className="stop-row__connector" />}
                  </span>
                  <span className="stop-row__copy">
                    <strong>{stop.address}</strong>
                    <small>Stop {String(stop.sequence).padStart(2, '0')} · {stop.status.replace('_', ' ')}</small>
                  </span>
                  <span className={`stop-state${stop.status === 'DELIVERED' ? ' stop-state--done' : ''}`}>
                    {stop.status === 'DELIVERED' ? 'DONE' : 'POD'}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="route-empty"><span><Route size={19} /></span><strong>No stops yet</strong></div>
          )}
        </motion.section>

        <motion.section className="panel fuel-panel" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
          <div className="panel-heading fuel-panel__heading">
            <div className="panel-heading__copy">
              <div className="panel-kicker">FLEET EFFICIENCY</div>
              <h2>Fuel, used thoughtfully.</h2>
              <p>{analyticsSummary ? 'Daily optimized vs unoptimized fuel · litres' : 'Average kilometres per litre · this week'}</p>
            </div>
            <span className="chart-period"><Fuel size={13} /> km/L</span>
          </div>
          <Suspense fallback={<div className="fuel-chart fuel-chart--loading" role="status">Loading fuel report…</div>}>
            <FuelEfficiencyChart dailyFuelSeries={analyticsSummary?.dailyFuelSeries} />
          </Suspense>
          <div className="fuel-legend">
            <span><i className="fuel-legend__actual" /> {analyticsSummary ? 'Optimized fuel' : 'This week'}</span>
            <span><i className="fuel-legend__goal" /> {analyticsSummary ? 'Unoptimized fuel' : 'Fleet goal'}</span>
          </div>
        </motion.section>
      </section>

      <footer className="dashboard-footer">
        <span><span className="footer-brand-mark"><PackageCheck size={13} /></span> Clear routes. Calmer days.</span>
        <span>Shared demo data <span className="footer-divider">·</span> Manager workspace</span>
      </footer>

      <AnimatePresence>
        {isShipmentModalOpen && (
          <motion.div
            className="shipment-modal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) setIsShipmentModalOpen(false);
            }}
          >
            <motion.section
              className="shipment-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="shipment-modal-title"
              initial={{ opacity: 0, y: 18, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 14, scale: 0.98 }}
              transition={{ duration: 0.22 }}
            >
              <div className="shipment-modal__heading">
                <div>
                  <span className="panel-kicker">NEW DELIVERY</span>
                  <h2 id="shipment-modal-title">Create a shipment</h2>
                  <p>Add a pickup and drop-off to the dispatch queue.</p>
                </div>
                <button className="icon-button" type="button" aria-label="Close modal" onClick={() => setIsShipmentModalOpen(false)}>
                  <X size={18} />
                </button>
              </div>
              <form className="shipment-form" onSubmit={(event) => void submitShipment(event)}>
                <div className="shipment-form__row">
                  <label className="field-label">Customer name
                    <input value={form.customerName} required onChange={(event) => setForm((current) => ({ ...current, customerName: event.target.value }))} placeholder="Customer or merchant" />
                  </label>
                  <label className="field-label">Phone
                    <input value={form.customerPhone} required onChange={(event) => setForm((current) => ({ ...current, customerPhone: event.target.value }))} placeholder="+91 98765 43210" />
                  </label>
                </div>
                <label className="field-label">Pickup address
                  <input value={form.pickupAddress} required onChange={(event) => setForm((current) => ({ ...current, pickupAddress: event.target.value }))} />
                </label>
                <label className="field-label">Drop-off address
                  <input value={form.dropoffAddress} required onChange={(event) => setForm((current) => ({ ...current, dropoffAddress: event.target.value }))} placeholder="Street, zone, Pune" />
                </label>
                <div className="shipment-form__row">
                  <label className="field-label">Package weight (kg)
                    <input type="number" min="0.1" max="100" step="0.1" value={form.packageWeightKg} required onChange={(event) => setForm((current) => ({ ...current, packageWeightKg: event.target.value }))} />
                  </label>
                  <label className="field-label">Priority
                    <select value={form.priority} onChange={(event) => setForm((current) => ({ ...current, priority: event.target.value as ShipmentFormState['priority'] }))}>
                      <option>Standard</option>
                      <option>Priority</option>
                    </select>
                  </label>
                </div>
                <span className={`eligible-driver-badge shipment-eligible-badge${shipmentEligibleDrivers.length ? '' : ' eligible-driver-badge--empty'}`}>
                  {shipmentEligibleDrivers.length} Eligible Driver{shipmentEligibleDrivers.length === 1 ? '' : 's'} in Zone
                </span>
                <label className="field-label">Assign to eligible driver (optional)
                  <select
                    value={shipmentDriver?.id ?? ''}
                    onChange={(event) => setShipmentDriverId(event.target.value)}
                  >
                    <option value="">Leave unassigned</option>
                    {shipmentEligibleDrivers.map((driver) => (
                      <option key={driver.id} value={driver.id}>{driver.name} · {driver.territoryName}</option>
                    ))}
                  </select>
                </label>
                <div className="shipment-map-pin">
                  <MapPin size={15} />
                  <span>Drop point {form.coordinates.lat.toFixed(4)}, {form.coordinates.lng.toFixed(4)}</span>
                  <button type="button" onClick={() => { setIsShipmentModalOpen(false); setIsPinMode(true); }}>
                    Pick on map
                  </button>
                </div>
                {shipmentError && <p className="manager-feedback manager-feedback--error" role="alert">{shipmentError}</p>}
                <button className="auth-submit shipment-form__submit" type="submit" disabled={isSubmittingShipment}>
                  {isSubmittingShipment ? 'Adding shipment…' : 'Add to dispatch queue'} <ArrowUpRight size={16} />
                </button>
              </form>
            </motion.section>
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}
