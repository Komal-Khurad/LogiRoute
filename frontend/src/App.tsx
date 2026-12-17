import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowUpRight,
  Bell,
  Check,
  ChevronDown,
  ChevronRight,
  Clock3,
  Download,
  Fuel,
  MapPin,
  Menu,
  Navigation,
  PackageCheck,
  Search,
  Sparkles,
  Truck,
  UsersRound,
  X,
  Zap,
} from 'lucide-react';
import type { Coordinates, DeliveryStop, Driver } from './types/fleet';
import confetti from 'canvas-confetti';
import { MotionConfig, motion, useScroll, useSpring } from 'framer-motion';
import { IsometricRouteGraphic, LogiRouteLogo } from './components/BrandVisuals';
import { TiltMetricCard } from './components/TiltMetricCard';
import './App.css';

const FleetMap = lazy(() => import('./components/FleetMap'));
const FuelEfficiencyChart = lazy(() => import('./components/FuelEfficiencyChart'));

interface DeliveryOrder {
  id: string;
  customer: string;
  address: string;
  coordinates: Coordinates;
  priority: 'Priority' | 'Standard';
  eta: string;
  initials: string;
}

const INITIAL_DRIVERS: Driver[] = [
  {
    id: 'drv-rohan',
    name: 'Rohan Kulkarni',
    vehicleNumber: 'MH 12 PQ 4821',
    status: 'ACTIVE',
    currentLocation: { lat: 18.5913, lng: 73.7389 },
    stops: [
      {
        id: 'st-r1',
        sequence: 1,
        address: 'Wakad Bridge Hub, Pune',
        coordinates: { lat: 18.5987, lng: 73.7688 },
        status: 'DELIVERED',
      },
      {
        id: 'st-r2',
        sequence: 2,
        address: 'Baner High Street Dropoff',
        coordinates: { lat: 18.559, lng: 73.7868 },
        status: 'IN_TRANSIT',
      },
      {
        id: 'st-r3',
        sequence: 3,
        address: 'Aundh ITI Road',
        coordinates: { lat: 18.5632, lng: 73.807 },
        status: 'PENDING',
      },
      {
        id: 'st-r4',
        sequence: 4,
        address: 'Pune University Gate',
        coordinates: { lat: 18.552, lng: 73.824 },
        status: 'PENDING',
      },
    ],
  },
  {
    id: 'drv-ananya',
    name: 'Ananya Deshmukh',
    vehicleNumber: 'MH 14 KT 9076',
    status: 'ACTIVE',
    currentLocation: { lat: 18.5742, lng: 73.7601 },
    stops: [
      {
        id: 'st-a1',
        sequence: 1,
        address: 'Hinjawadi Phase 1',
        coordinates: { lat: 18.5916, lng: 73.7382 },
        status: 'DELIVERED',
      },
      {
        id: 'st-a2',
        sequence: 2,
        address: 'Balewadi High Street',
        coordinates: { lat: 18.5679, lng: 73.7797 },
        status: 'DELIVERED',
      },
      {
        id: 'st-a3',
        sequence: 3,
        address: 'Pashan Sus Road',
        coordinates: { lat: 18.5418, lng: 73.7901 },
        status: 'PENDING',
      },
    ],
  },
  {
    id: 'drv-kavya',
    name: 'Kavya Patil',
    vehicleNumber: 'MH 12 UV 3128',
    status: 'ACTIVE',
    currentLocation: { lat: 18.6021, lng: 73.7518 },
    stops: [
      {
        id: 'st-k1',
        sequence: 1,
        address: 'Marunji Road, Hinjawadi',
        coordinates: { lat: 18.6072, lng: 73.7271 },
        status: 'IN_TRANSIT',
      },
      {
        id: 'st-k2',
        sequence: 2,
        address: 'Blue Ridge Township',
        coordinates: { lat: 18.5912, lng: 73.7095 },
        status: 'PENDING',
      },
    ],
  },
  {
    id: 'drv-dev',
    name: 'Dev Shah',
    vehicleNumber: 'MH 12 AB 6654',
    status: 'IDLE',
    currentLocation: { lat: 18.5828, lng: 73.7464 },
    stops: [],
  },
];

const INITIAL_ORDERS: DeliveryOrder[] = [
  {
    id: 'ord-201',
    customer: 'Meera Joshi',
    address: 'Aundh, Parihar Chowk',
    coordinates: { lat: 18.5598, lng: 73.8074 },
    priority: 'Priority',
    eta: 'Due in 18 min',
    initials: 'MJ',
  },
  {
    id: 'ord-202',
    customer: 'Arjun Mehta',
    address: 'Baner, Pancard Club Road',
    coordinates: { lat: 18.5636, lng: 73.7795 },
    priority: 'Standard',
    eta: 'Due in 32 min',
    initials: 'AM',
  },
  {
    id: 'ord-203',
    customer: 'Nisha Rao',
    address: 'Pashan, Sutarwadi',
    coordinates: { lat: 18.5376, lng: 73.7858 },
    priority: 'Standard',
    eta: 'Due in 41 min',
    initials: 'NR',
  },
];

function distanceBetween(a: Coordinates, b: Coordinates) {
  const radians = (degrees: number) => (degrees * Math.PI) / 180;
  const earthRadiusKm = 6371;
  const latitudeDelta = radians(b.lat - a.lat);
  const longitudeDelta = radians(b.lng - a.lng);
  const value =
    Math.sin(latitudeDelta / 2) ** 2 +
    Math.cos(radians(a.lat)) *
      Math.cos(radians(b.lat)) *
      Math.sin(longitudeDelta / 2) ** 2;
  return earthRadiusKm * 2 * Math.atan2(Math.sqrt(value), Math.sqrt(1 - value));
}

function progressFor(driver: Driver) {
  if (driver.stops.length === 0) return 0;
  const delivered = driver.stops.filter((stop) => stop.status === 'DELIVERED').length;
  return Math.round((delivered / driver.stops.length) * 100);
}

function DriverAvatar({ driver, small = false }: { driver: Driver; small?: boolean }) {
  const initials = driver.name
    .split(' ')
    .map((part) => part[0])
    .slice(0, 2)
    .join('');
  return (
    <span className={`driver-avatar${small ? ' driver-avatar--small' : ''}`}>
      {initials}
    </span>
  );
}

export function App() {
  const [drivers, setDrivers] = useState<Driver[]>(INITIAL_DRIVERS);
  const [orders, setOrders] = useState<DeliveryOrder[]>(INITIAL_ORDERS);
  const [selectedDriverId, setSelectedDriverId] = useState('drv-rohan');
  const [gpsActive, setGpsActive] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [announcement, setAnnouncement] = useState('');
  const { scrollYProgress } = useScroll();
  const progressScale = useSpring(scrollYProgress, { stiffness: 120, damping: 30 });

  const selectedDriver = drivers.find((driver) => driver.id === selectedDriverId) ?? drivers[0];
  const nextStop = selectedDriver?.stops.find((stop) => stop.status !== 'DELIVERED');
  const nextStopDistance =
    selectedDriver && nextStop
      ? distanceBetween(selectedDriver.currentLocation, nextStop.coordinates).toFixed(1)
      : undefined;
  const activeDrivers = drivers.filter((driver) => driver.status === 'ACTIVE').length;
  const deliveredStops = drivers.reduce(
    (count, driver) => count + driver.stops.filter((stop) => stop.status === 'DELIVERED').length,
    0,
  );
  const totalStops = drivers.reduce((count, driver) => count + driver.stops.length, 0);
  const [todayLabel] = useState(
    () =>
      new Intl.DateTimeFormat('en-GB', {
        weekday: 'long',
        day: '2-digit',
        month: 'long',
        year: 'numeric',
      })
        .format(new Date())
        .toUpperCase(),
  );
  const [todayDay] = useState(() => String(new Date().getDate()).padStart(2, '0'));
  const filteredDrivers = useMemo(
    () => drivers.filter((driver) => driver.name.toLowerCase().includes(search.toLowerCase())),
    [drivers, search],
  );

  useEffect(() => {
    if (!gpsActive) return;
    let tick = 0;
    const timer = window.setInterval(() => {
      tick += 1;
      setDrivers((current) =>
        current.map((driver, index) => {
          if (driver.status !== 'ACTIVE') return driver;
          const phase = tick * 0.62 + index * 1.7;
          return {
            ...driver,
            currentLocation: {
              lat: driver.currentLocation.lat + Math.sin(phase) * 0.00007,
              lng: driver.currentLocation.lng + Math.cos(phase) * 0.00009,
            },
          };
        }),
      );
    }, 2200);
    return () => window.clearInterval(timer);
  }, [gpsActive]);

  const assignOrder = (order: DeliveryOrder) => {
    const availableDriver = drivers
      .filter((driver) => driver.status !== 'OFFLINE')
      .sort(
        (a, b) =>
          distanceBetween(a.currentLocation, order.coordinates) -
          distanceBetween(b.currentLocation, order.coordinates),
      )[0];

    if (!availableDriver) {
      setAnnouncement(`No available driver for ${order.customer}'s delivery.`);
      return;
    }

    const stop: DeliveryStop = {
      id: `st-${order.id}`,
      sequence: availableDriver.stops.length + 1,
      address: order.address,
      coordinates: order.coordinates,
      status: 'PENDING',
    };

    setDrivers((current) =>
      current.map((driver) =>
        driver.id === availableDriver.id
          ? { ...driver, status: 'ACTIVE', stops: [...driver.stops, stop] }
          : driver,
      ),
    );
    setOrders((current) => current.filter((item) => item.id !== order.id));
    setSelectedDriverId(availableDriver.id);
    setAnnouncement(`${order.customer}'s order assigned to ${availableDriver.name}.`);
    confetti({
      particleCount: 70,
      spread: 58,
      startVelocity: 34,
      origin: { x: 0.72, y: 0.62 },
      colors: ['#064e3b', '#10b981', '#f97316', '#f59e0b'],
    });
  };

  const toggleStop = (driverId: string, stopId: string) => {
    setDrivers((current) =>
      current.map((driver) =>
        driver.id === driverId
          ? {
              ...driver,
              stops: driver.stops.map((stop) =>
                stop.id === stopId
                  ? { ...stop, status: stop.status === 'DELIVERED' ? 'PENDING' : 'DELIVERED' }
                  : stop,
              ),
            }
          : driver,
      ),
    );
  };

  const exportDispatchReport = () => {
    const rows = [
      ['Driver', 'Vehicle', 'Status', 'Stops', 'Delivered'],
      ...drivers.map((driver) => [
        driver.name,
        driver.vehicleNumber,
        driver.status,
        String(driver.stops.length),
        String(driver.stops.filter((stop) => stop.status === 'DELIVERED').length),
      ]),
    ];
    const csv = rows
      .map((row) => row.map((field) => `"${field.replaceAll('"', '""')}"`).join(','))
      .join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `logiroute-dispatch-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    setAnnouncement('Dispatch report downloaded.');
  };

  const selectDriver = (driverId: string) => {
    setSelectedDriverId(driverId);
    setDrawerOpen(false);
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="app-shell">
        <motion.div className="scroll-progress" style={{ scaleX: progressScale }} />
        <button
          className={`drawer-backdrop${drawerOpen ? ' drawer-backdrop--visible' : ''}`}
          type="button"
          aria-label="Close navigation menu"
          tabIndex={drawerOpen ? 0 : -1}
          onClick={() => setDrawerOpen(false)}
        />
        <aside className={`sidebar${drawerOpen ? ' sidebar--open' : ''}`}>
          <div className="sidebar__brand">
            <LogiRouteLogo />
            <button
              className="icon-button sidebar__close"
              type="button"
              aria-label="Close menu"
              onClick={() => setDrawerOpen(false)}
            >
              <X size={20} />
            </button>
          </div>
          <div className="workspace-switcher">
            <span className="workspace-switcher__mark">P</span>
            <span className="workspace-switcher__copy">
              <strong>Pune Central</strong>
              <small>Operations hub</small>
            </span>
            <ChevronDown size={16} />
          </div>

          <div className="sidebar__section-label">WORKSPACE</div>
          <div className="sidebar-nav">
            <div className="sidebar-nav__item sidebar-nav__item--active">
              <Activity size={18} />
              <span>Dispatch overview</span>
              <span className="sidebar-nav__dot" />
            </div>
          </div>

          <div className="fleet-heading">
            <span className="sidebar__section-label">FLEET ROSTER</span>
            <span className="fleet-heading__count">{drivers.length}</span>
          </div>
          <div className="fleet-list">
            {filteredDrivers.map((driver) => {
              const isSelected = driver.id === selectedDriverId;
              const progress = progressFor(driver);
              return (
                <button
                  className={`fleet-driver${isSelected ? ' fleet-driver--selected' : ''}`}
                  key={driver.id}
                  type="button"
                  onClick={() => selectDriver(driver.id)}
                >
                  <span className="fleet-driver__row">
                    <DriverAvatar driver={driver} small />
                    <span className="fleet-driver__identity">
                      <strong>{driver.name}</strong>
                      <small>{driver.vehicleNumber}</small>
                    </span>
                    <span className={`status-dot status-dot--${driver.status.toLowerCase()}`} />
                  </span>
                  <span className="fleet-driver__meta">
                    <span>{driver.stops.length} stops</span>
                    <span>{driver.stops.length > 0 ? `${progress}%` : driver.status.toLowerCase()}</span>
                  </span>
                  <span className="progress-track">
                    <span style={{ width: `${progress}%` }} />
                  </span>
                </button>
              );
            })}
            {filteredDrivers.length === 0 && (
              <div className="fleet-empty">No drivers match “{search}”.</div>
            )}
          </div>

          <div className="sidebar__spacer" />
          <div className="sidebar-callout">
            <IsometricRouteGraphic />
            <span className="sidebar-callout__eyebrow">EVERY MILE, IN VIEW</span>
            <strong>Routes that keep your day moving.</strong>
            <span className="sidebar-callout__caption">
              Dispatch with clarity, not guesswork.
            </span>
          </div>
          <div className="sidebar-profile">
            <div className="profile-avatar">AM</div>
            <span>
              <strong>Alex Morgan</strong>
              <small>Dispatch manager</small>
            </span>
            <ChevronDown size={16} />
          </div>
        </aside>

        <div className="app-content">
          <header className="topbar">
            <div className="topbar__leading">
              <button
                className="icon-button topbar__menu"
                type="button"
                aria-label="Open navigation menu"
                aria-expanded={drawerOpen}
                onClick={() => setDrawerOpen(true)}
              >
                <Menu size={21} />
              </button>
              <div className="topbar__mobile-brand">
                <LogiRouteLogo />
              </div>
              <div className="breadcrumbs">
                <span>Workspace</span>
                <ChevronRight size={14} />
                <strong>Dispatch</strong>
              </div>
            </div>
            <div className="topbar__actions">
              <label className="search-field">
                <Search size={17} />
                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Find a driver"
                  aria-label="Find a driver"
                />
              </label>
              <span className="demo-badge"><span /> DEMO MODE</span>
              <button
                className="icon-button notification-button"
                type="button"
                aria-label="Notifications"
                onClick={() => setAnnouncement('There are no new dispatch notifications.')}
              >
                <Bell size={19} />
                <span />
              </button>
              <div className="profile-avatar topbar__avatar">AM</div>
            </div>
          </header>

          <main className="dashboard">
            <section className="page-heading">
              <div>
                <div className="page-heading__eyebrow">
                  <span className="live-indicator" />
                  {todayLabel} <span className="heading-divider">/</span> PUNE, IN
                </div>
                <h1>Your fleet, <span>in motion.</span></h1>
                <p>One clear view of today’s deliveries, drivers, and the roads between.</p>
              </div>
              <div className="page-heading__actions">
                <span className="button button--quiet">
                  <span className="button__calendar">{todayDay}</span>
                  Today
                </span>
                <button className="button button--primary" type="button" onClick={exportDispatchReport}>
                  <Download size={16} />
                  Export report
                </button>
              </div>
            </section>

            <div className="sr-only" aria-live="polite">{announcement}</div>

            <section className="metrics-grid" aria-label="Fleet key performance indicators">
              <TiltMetricCard
                label="Drivers on route"
                value={`${String(activeDrivers).padStart(2, '0')} / ${String(drivers.length).padStart(2, '0')}`}
                detail="fleet availability"
                icon={UsersRound}
                tone="emerald"
                trend={[36, 44, 40, 58, 52, 72, 81]}
                index={0}
              />
              <TiltMetricCard
                label="Stops completed"
                value={`${String(deliveredStops).padStart(2, '0')} / ${String(totalStops).padStart(2, '0')}`}
                detail="across today’s routes"
                icon={PackageCheck}
                tone="orange"
                trend={[18, 30, 28, 47, 54, 68, 76]}
                index={1}
              />
              <TiltMetricCard
                label="Distance covered"
                value="186.4 km"
                detail="sampled across fleet"
                icon={Navigation}
                tone="amber"
                trend={[24, 35, 32, 54, 49, 73, 84]}
                index={2}
              />
              <TiltMetricCard
                label="Fuel efficiency"
                value="8.5 km/L"
                detail="0.3 above fleet goal"
                icon={Fuel}
                tone="sand"
                trend={[54, 48, 62, 57, 72, 69, 87]}
                index={3}
              />
            </section>

            <section className="operations-grid">
              <motion.section
                className="panel map-panel"
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.45 }}
                aria-labelledby="map-title"
              >
                <div className="panel-heading map-panel__heading">
                  <div className="panel-heading__copy">
                    <div className="panel-kicker"><span className="live-indicator" /> LIVE FLEET VIEW</div>
                    <h2 id="map-title">Routes in motion</h2>
                    <p>Track vehicles and planned stops across Pune.</p>
                  </div>
                  <div className="map-panel__tools">
                    <span className={`gps-state${gpsActive ? ' gps-state--on' : ''}`}>
                      <span />
                      {gpsActive ? 'GPS simulation on' : 'GPS simulation off'}
                    </span>
                    <button
                      className={`switch${gpsActive ? ' switch--on' : ''}`}
                      type="button"
                      role="switch"
                      aria-checked={gpsActive}
                      aria-label={gpsActive ? 'Pause simulated GPS' : 'Start simulated GPS'}
                      onClick={() => setGpsActive((current) => !current)}
                    >
                      <span />
                    </button>
                  </div>
                </div>
                <div className="map-frame">
                  <Suspense fallback={<div className="map-loading" role="status">Loading interactive map…</div>}>
                    <FleetMap
                      drivers={drivers}
                      selectedDriverId={selectedDriverId}
                      onSelectDriver={selectDriver}
                    />
                  </Suspense>
                  <div className="map-overlay map-overlay--top">
                    <span className="map-overlay__hub"><MapPin size={14} /> PUNE CENTRAL</span>
                    <span className="map-overlay__vehicles"><span /> {activeDrivers} vehicles active</span>
                  </div>
                  {selectedDriver && (
                    <div className="map-driver-card">
                      <DriverAvatar driver={selectedDriver} />
                      <span className="map-driver-card__details">
                        <strong>{selectedDriver.name}</strong>
                        <small>
                          <span className={`status-dot status-dot--${selectedDriver.status.toLowerCase()}`} />
                          {selectedDriver.status === 'ACTIVE' ? 'On route' : selectedDriver.status.toLowerCase()}
                          {' · '}{selectedDriver.stops.length} stops
                        </small>
                      </span>
                      <span
                        className="map-driver-card__distance"
                        title="Approximate straight-line distance to the next stop"
                      >
                        {nextStopDistance ?? '—'}{nextStopDistance && <small> km</small>}
                      </span>
                    </div>
                  )}
                  <div className="map-legend">
                    <span><i className="legend-dot legend-dot--driver" /> Driver</span>
                    <span><i className="legend-dot legend-dot--stop" /> Delivery stop</span>
                    <span><i className="legend-line" /> Route</span>
                  </div>
                </div>
                <div className="map-footer">
                  <span><span className="map-footer__icon"><Truck size={16} /></span> {drivers.length} vehicles in fleet</span>
                  <span><Clock3 size={15} /> {gpsActive ? 'Updating every 2.2s' : 'Sample telemetry'}</span>
                  <button type="button" onClick={() => setGpsActive((current) => !current)}>
                    {gpsActive ? 'Pause live movement' : 'Simulate live movement'}
                    <ChevronRight size={15} />
                  </button>
                </div>
              </motion.section>

              <motion.section
                className="panel orders-panel"
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.45, delay: 0.08 }}
                aria-labelledby="orders-title"
              >
                <div className="panel-heading orders-panel__heading">
                  <div className="panel-heading__copy">
                    <div className="panel-kicker">NEEDS A DRIVER</div>
                    <h2 id="orders-title">Unassigned orders <span className="count-pill">{orders.length}</span></h2>
                    <p>Match each parcel to the closest available driver.</p>
                  </div>
                </div>
                <div className="orders-list">
                  {orders.map((order, index) => (
                    <motion.article
                      className="order-card"
                      key={order.id}
                      layout
                      initial={{ opacity: 0, x: 12 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 12 }}
                      transition={{ duration: 0.28, delay: index * 0.04 }}
                    >
                      <div className="order-card__top">
                        <span className="order-avatar">{order.initials}</span>
                        <span className="order-card__customer">
                          <strong>{order.customer}</strong>
                          <small>{order.id.toUpperCase()}</small>
                        </span>
                        <span className={`priority-pill${order.priority === 'Priority' ? ' priority-pill--high' : ''}`}>
                          {order.priority}
                        </span>
                      </div>
                      <div className="order-card__address">
                        <MapPin size={14} />
                        <span>{order.address}</span>
                      </div>
                      <div className="order-card__bottom">
                        <span className="order-card__eta"><Clock3 size={14} /> {order.eta}</span>
                        <button className="smart-assign" type="button" onClick={() => assignOrder(order)}>
                          <Sparkles size={14} />
                          Smart geo-assign
                        </button>
                      </div>
                    </motion.article>
                  ))}
                  {orders.length === 0 && (
                    <motion.div className="orders-empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                      <span><Check size={19} /></span>
                      <strong>All caught up</strong>
                      <p>Every delivery has a driver. Nice work.</p>
                    </motion.div>
                  )}
                </div>
                <div className="orders-panel__footer">
                  <span><Zap size={14} /> Smart assign uses nearest available driver</span>
                </div>
              </motion.section>
            </section>

            <section className="lower-grid">
              <motion.section
                className="panel route-panel"
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.45 }}
                aria-labelledby="route-title"
              >
                <div className="panel-heading route-panel__heading">
                  <div className="panel-heading__copy">
                    <div className="panel-kicker">DRIVER ROUTE</div>
                    <h2 id="route-title">{selectedDriver?.name ?? 'Driver'} <span className="route-id">{selectedDriver?.vehicleNumber}</span></h2>
                    <p>Delivery sequence and stop progress.</p>
                  </div>
                  <button className="button button--small button--quiet" type="button" onClick={() => setAnnouncement('Route details are shown in the map above.')}>
                    Route details <ArrowUpRight size={15} />
                  </button>
                </div>
                {selectedDriver && selectedDriver.stops.length > 0 ? (
                  <div className="stop-list">
                    {selectedDriver.stops
                      .slice()
                      .sort((a, b) => a.sequence - b.sequence)
                      .map((stop, index) => {
                        const done = stop.status === 'DELIVERED';
                        return (
                          <div className={`stop-row${done ? ' stop-row--done' : ''}`} key={stop.id}>
                            <span className="stop-row__timeline">
                              <button
                                type="button"
                                className={`stop-check${done ? ' stop-check--done' : ''}`}
                                aria-label={`${done ? 'Reopen' : 'Mark'} stop ${stop.sequence} ${done ? 'as pending' : 'as delivered'}`}
                                onClick={() => toggleStop(selectedDriver.id, stop.id)}
                              >
                                {done ? <Check size={13} /> : <span />}
                              </button>
                              {index < selectedDriver.stops.length - 1 && <span className="stop-row__connector" />}
                            </span>
                            <span className="stop-row__copy">
                              <strong>{stop.address}</strong>
                              <small>Stop {String(stop.sequence).padStart(2, '0')} <span>·</span> {done ? 'Delivered' : stop.status === 'IN_TRANSIT' ? 'In progress' : 'Upcoming'}</small>
                            </span>
                            <span className={`stop-state${done ? ' stop-state--done' : ''}`}>
                              {done ? 'DONE' : stop.status === 'IN_TRANSIT' ? 'NEXT' : 'PENDING'}
                            </span>
                          </div>
                        );
                      })}
                  </div>
                ) : (
                  <div className="route-empty">
                    <span><Truck size={20} /></span>
                    <strong>No stops assigned yet</strong>
                    <p>Assign an order to add it to this driver’s route.</p>
                  </div>
                )}
              </motion.section>

              <motion.section
                className="panel fuel-panel"
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.45, delay: 0.08 }}
                aria-labelledby="fuel-title"
              >
                <div className="panel-heading fuel-panel__heading">
                  <div className="panel-heading__copy">
                    <div className="panel-kicker">FLEET EFFICIENCY</div>
                    <h2 id="fuel-title">Fuel, used thoughtfully.</h2>
                    <p>Average kilometres per litre · this week</p>
                  </div>
                  <span className="chart-period"><span /> This week <ChevronDown size={14} /></span>
                </div>
                <Suspense fallback={<div className="fuel-chart fuel-chart--loading" role="status">Loading fuel report…</div>}>
                  <FuelEfficiencyChart />
                </Suspense>
                <div className="fuel-legend">
                  <span><i className="fuel-legend__actual" /> This week</span>
                  <span><i className="fuel-legend__goal" /> Fleet goal</span>
                  <span className="fuel-insight"><Sparkles size={13} /> 3 of 4 drivers above goal</span>
                </div>
              </motion.section>
            </section>

            <footer className="dashboard-footer">
              <span><span className="footer-brand-mark"><MapPin size={14} /></span> Clear routes. Calmer days.</span>
              <span>LogiRoute Dispatch <span className="footer-divider">·</span> Sample data for demonstration</span>
            </footer>
          </main>
        </div>
      </div>
    </MotionConfig>
  );
}

export default App;
