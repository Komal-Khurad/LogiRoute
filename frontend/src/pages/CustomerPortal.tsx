import { lazy, Suspense, useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import {
  ArrowUpRight,
  Check,
  CheckCircle2,
  Clock3,
  MapPin,
  PackageCheck,
  Plus,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import { motion } from 'framer-motion';
import confetti from 'canvas-confetti';
import { useFleet } from '../context/FleetContext';
import type { City } from '../types/fleet';
import { CITY_HUBS } from '../data/mockFleet';

const FleetMap = lazy(() => import('../components/FleetMap'));

const TRACKING_STEPS = [
  { key: 'PLACED', label: 'Order placed', note: 'Your request is confirmed.' },
  { key: 'PICKED_UP', label: 'Picked up', note: 'Your parcel is with the driver.' },
  { key: 'IN_TRANSIT', label: 'In transit', note: 'Making its way to you now.' },
  { key: 'DELIVERED', label: 'Delivered', note: 'Safely at its destination.' },
] as const;

export function CustomerPortal() {
  const { currentUser, shipments, drivers, createShipment, selectedCity, setSelectedCity } = useFleet();
  const [selectedShipmentId, setSelectedShipmentId] = useState('st-102');
  const [pickupZone, setPickupZone] = useState(
    () => Object.keys(CITY_HUBS[selectedCity].neighborhoods)[0] ?? '',
  );
  const [dropoffZone, setDropoffZone] = useState(
    () => Object.keys(CITY_HUBS[selectedCity].neighborhoods)[1] ?? '',
  );
  const [packageDescription, setPackageDescription] = useState('');
  const [packageWeight, setPackageWeight] = useState('2.0');
  const [phone, setPhone] = useState('');
  const [bookingNotice, setBookingNotice] = useState('');
  const [bookingError, setBookingError] = useState('');
  const [isBooking, setIsBooking] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const neighborhoods = CITY_HUBS[selectedCity].neighborhoods;

  const customerShipments = shipments
    .filter((shipment) => shipment.customerId === currentUser?.id)
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  const shipment =
    customerShipments.find((item) => item.id === selectedShipmentId) ??
    customerShipments[0];
  const driver = shipment?.driverId
    ? drivers.find((item) => item.id === shipment.driverId)
    : undefined;
  const etaMinutes = shipment
    ? Math.max(0, Math.ceil((Date.parse(shipment.etaExpiresAt) - now) / 60_000))
    : 0;
  const statusIndex = shipment
    ? TRACKING_STEPS.findIndex((step) => step.key === shipment.status)
    : -1;

  const handleCityChange = (city: City) => {
    const zones = Object.keys(CITY_HUBS[city].neighborhoods);
    setSelectedCity(city);
    setPickupZone(zones[0] ?? '');
    setDropoffZone(zones[1] ?? zones[0] ?? '');
  };

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  const submitBooking = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsBooking(true);
    setBookingError('');
    try {
      const result = await createShipment({
        customerName: currentUser?.name ?? 'New customer',
        customerPhone: phone.trim() || '+91 90000 00000',
        city: selectedCity,
        packageDescription: packageDescription.trim(),
        pickupAddress: `${pickupZone}, ${selectedCity}`,
        dropoffAddress: `${dropoffZone}, ${selectedCity}`,
        pickupCoordinates: neighborhoods[pickupZone] ?? CITY_HUBS[selectedCity].center,
        coordinates: neighborhoods[dropoffZone] ?? CITY_HUBS[selectedCity].center,
        packageWeightKg: Number(packageWeight),
        priority: 'Standard',
      });
      setSelectedShipmentId(result.id);
      setPackageDescription('');
      setBookingNotice(`Shipment #${result.id} added to dispatch. A driver will be assigned shortly.`);
      confetti({
        particleCount: 48,
        spread: 52,
        startVelocity: 26,
        origin: { x: 0.76, y: 0.72 },
        colors: ['#064e3b', '#10b981', '#f97316', '#f59e0b'],
      });
    } catch (error) {
      setBookingError(error instanceof Error ? error.message : 'Booking could not be completed.');
    } finally {
      setIsBooking(false);
    }
  };

  return (
    <main className="customer-page">
      <div className="customer-shell">
        <header className="customer-welcome">
          <div>
            <span className="driver-eyebrow"><span className="live-indicator" /> CUSTOMER PORTAL / {selectedCity.toUpperCase()}</span>
            <h1>Your deliveries,<br /><em>in good hands.</em></h1>
            <p>Book a pickup and follow every mile, from collection to doorstep.</p>
          </div>
          <div className="customer-welcome__badge"><ShieldCheck size={18} /><span>Protected<br />handoff</span></div>
        </header>

        <div className="customer-content-grid">
          <section className="customer-tracking">
            {shipment ? (
              <motion.article
                className="customer-track-card panel"
                key={shipment.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35 }}
                aria-labelledby="tracking-title"
              >
                <div className="customer-track-card__heading">
                  <div>
                    <span className="panel-kicker"><span className="live-indicator" /> LIVE ORDER TRACKING</span>
                    <h2 id="tracking-title">{shipment.customerName}</h2>
                    <p>Shipment <strong>#{shipment.id}</strong> · {shipment.packageWeightKg.toFixed(1)} kg</p>
                  </div>
                  <span className={`tracking-status tracking-status--${shipment.status.toLowerCase()}`}>
                    <i /> {shipment.status.replace('_', ' ')}
                  </span>
                </div>

                <div className="customer-map-frame">
                  <Suspense fallback={<div className="map-loading" role="status">Connecting to fleet map…</div>}>
                    <FleetMap
                      drivers={drivers.filter((item) => item.city === shipment.city)}
                      selectedDriverId={driver?.id}
                      selectedCity={shipment.city}
                    />
                  </Suspense>
                  <div className="customer-map-label"><MapPin size={14} /> {shipment.city.toUpperCase()}</div>
                  <div className="customer-map-eta">
                    <span className="customer-map-eta__icon"><Truck size={16} /></span>
                    <span><strong>{shipment.status === 'DELIVERED' ? 'Delivered safely' : `About ${etaMinutes} min away`}</strong><small>{shipment.dropoffAddress}</small></span>
                  </div>
                  {driver && (
                    <div className="customer-driver-chip">
                      <span className="driver-avatar">RK</span>
                      <span><strong>{driver.name}</strong><small>Verified delivery partner</small></span>
                      <span className="status-dot status-dot--active" />
                    </div>
                  )}
                </div>

                <div className="tracking-timeline">
                  {TRACKING_STEPS.map((step, index) => {
                    const complete = index <= statusIndex;
                    const current = index === statusIndex;
                    return (
                      <motion.div
                        className={`tracking-step${complete ? ' tracking-step--complete' : ''}${current ? ' tracking-step--current' : ''}`}
                        key={step.key}
                        initial={{ opacity: 0, x: -7 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: index * 0.08 }}
                      >
                        <span className="tracking-step__mark">{complete ? <Check size={13} /> : index + 1}</span>
                        {index < TRACKING_STEPS.length - 1 && <span className="tracking-step__line" />}
                        <span className="tracking-step__copy">
                          <strong>{step.label}</strong>
                          <small>{current && step.key !== 'DELIVERED' ? 'Happening now' : step.note}</small>
                        </span>
                      </motion.div>
                    );
                  })}
                </div>
              </motion.article>
            ) : (
              <section className="customer-no-shipment panel">
                <span><PackageCheck size={22} /></span>
                <h2>No active shipments yet</h2>
                <p>Book your first delivery and it will appear here with live tracking.</p>
              </section>
            )}

            {customerShipments.length > 1 && (
              <section className="customer-shipment-list panel">
                <div className="panel-heading">
                  <div className="panel-heading__copy">
                    <div className="panel-kicker">YOUR SHIPMENTS</div>
                    <h2>Recent deliveries</h2>
                  </div>
                  <span className="count-pill">{customerShipments.length}</span>
                </div>
                {customerShipments.map((item) => (
                  <button
                    className={`customer-shipment-row${item.id === shipment?.id ? ' customer-shipment-row--selected' : ''}`}
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedShipmentId(item.id)}
                  >
                    <span className="customer-shipment-row__icon"><PackageCheck size={16} /></span>
                    <span><strong>#{item.id} · {item.dropoffAddress}</strong><small>{item.status.replace('_', ' ')} · {item.packageWeightKg.toFixed(1)} kg</small></span>
                    <ArrowUpRight size={15} />
                  </button>
                ))}
              </section>
            )}
          </section>

          <aside className="booking-card panel">
            <div className="booking-card__heading">
              <span className="booking-card__icon"><Plus size={19} /></span>
              <span className="panel-kicker">ON-DEMAND DELIVERY</span>
              <h2>Book a delivery.</h2>
              <p>Choose a city and neighborhood for your pickup and drop-off.</p>
            </div>
            <form className="booking-form" onSubmit={(event) => void submitBooking(event)}>
              <label className="field-label">City hub
                <span className="zone-select-wrap"><MapPin size={15} />
                  <select
                    value={selectedCity}
                    onChange={(event) => handleCityChange(event.target.value as City)}
                  >
                    {(Object.keys(CITY_HUBS) as City[]).map((city) => <option key={city} value={city}>{city}</option>)}
                  </select>
                </span>
              </label>
              <label className="field-label">Pickup zone
                <span className="zone-select-wrap"><MapPin size={15} />
                  <select value={pickupZone} onChange={(event) => setPickupZone(event.target.value)}>
                    {Object.keys(neighborhoods).map((zone) => <option key={zone}>{zone}</option>)}
                  </select>
                </span>
              </label>
              <label className="field-label">Drop-off zone
                <span className="zone-select-wrap zone-select-wrap--drop"><MapPin size={15} />
                  <select value={dropoffZone} onChange={(event) => setDropoffZone(event.target.value)}>
                    {Object.keys(neighborhoods).map((zone) => <option key={zone}>{zone}</option>)}
                  </select>
                </span>
              </label>
              <label className="field-label">What are we delivering?
                <input
                  value={packageDescription}
                  onChange={(event) => setPackageDescription(event.target.value)}
                  placeholder="e.g. Documents, a small parcel"
                  required
                />
              </label>
              <div className="booking-form__row">
                <label className="field-label">Package weight
                  <span className="weight-input"><input type="number" value={packageWeight} min="0.1" max="100" step="0.1" onChange={(event) => setPackageWeight(event.target.value)} required /><small>kg</small></span>
                </label>
                <label className="field-label">Contact phone
                  <input value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="Optional" inputMode="tel" />
                </label>
              </div>
              <div className="booking-estimate"><Clock3 size={15} /><span>Typical delivery time</span><strong>30–45 min</strong></div>
              {bookingNotice && <p className="booking-success" role="status"><CheckCircle2 size={15} /> {bookingNotice}</p>}
              {bookingError && <p className="manager-feedback manager-feedback--error" role="alert">{bookingError}</p>}
              <button className="auth-submit booking-submit" type="submit" disabled={isBooking}>
                {isBooking ? 'Booking…' : 'Book this delivery'} <ArrowUpRight size={16} />
              </button>
              <p className="booking-assurance"><ShieldCheck size={13} /> Your booking appears in dispatch instantly.</p>
            </form>
          </aside>
        </div>

        <footer className="customer-footer">
          <PackageCheck size={15} /> Every package, handled with care.
        </footer>
      </div>
    </main>
  );
}
