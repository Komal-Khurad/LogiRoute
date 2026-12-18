import { lazy, Suspense, useState } from 'react';
import {
  ArrowUpRight,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock3,
  Fuel,
  MapPin,
  Navigation,
  Package,
  Phone,
  Route,
  ShieldCheck,
  Signature,
  Truck,
  Weight,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import confetti from 'canvas-confetti';
import { useFleet } from '../context/FleetContext';
import { TiltMetricCard } from '../components/TiltMetricCard';

const FleetMap = lazy(() => import('../components/FleetMap'));

function distanceBetween(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const radians = (degrees: number) => (degrees * Math.PI) / 180;
  const lat = radians(b.lat - a.lat);
  const lng = radians(b.lng - a.lng);
  const value =
    Math.sin(lat / 2) ** 2 +
    Math.cos(radians(a.lat)) * Math.cos(radians(b.lat)) * Math.sin(lng / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(value), Math.sqrt(1 - value));
}

export function DriverMobileApp() {
  const {
    currentUser,
    drivers,
    isSimulating,
    backendMode,
    setDriverShiftStatus,
    completeStopWithPOD,
  } = useFleet();
  const driver = drivers.find((item) => item.id === currentUser?.driverId) ?? drivers[0];
  const [podOpen, setPodOpen] = useState(false);
  const [otp, setOtp] = useState('');
  const [signatureConfirmed, setSignatureConfirmed] = useState(false);
  const [podError, setPodError] = useState('');
  const [isCompletingDelivery, setIsCompletingDelivery] = useState(false);

  if (!driver) return null;

  const nextStop = driver.stops
    .slice()
    .sort((a, b) => a.sequence - b.sequence)
    .find((stop) => stop.status !== 'DELIVERED');
  const completedStops = driver.stops.filter((stop) => stop.status === 'DELIVERED').length;
  const progress = driver.stops.length ? Math.round((completedStops / driver.stops.length) * 100) : 0;
  const distanceToStop = nextStop
    ? distanceBetween(driver.currentLocation, nextStop.coordinates).toFixed(1)
    : '0.0';

  const completeDelivery = async (evidence: string) => {
    if (!nextStop) return;
    const validOtp = backendMode === 'live' ? /^\d{6}$/.test(evidence) : /^\d{4}$/.test(evidence);
    if (evidence !== 'SIGNATURE: Customer confirmed' && !validOtp) {
      setPodError(backendMode === 'live'
        ? 'Enter the customer’s 6-digit OTP.'
        : 'Enter the 4-digit demo OTP or confirm a digital signature.');
      return;
    }
    setIsCompletingDelivery(true);
    setPodError('');
    try {
      if (!await completeStopWithPOD(driver.id, nextStop.id, evidence)) {
        setPodError(backendMode === 'live'
          ? 'Proof of delivery could not be verified.'
          : 'Proof of delivery could not be verified. For the demo, use OTP 1234.');
        return;
      }
      confetti({
        particleCount: 85,
        spread: 66,
        startVelocity: 32,
        origin: { x: 0.5, y: 0.58 },
        colors: ['#064e3b', '#10b981', '#f97316', '#f59e0b'],
      });
      setPodOpen(false);
      setOtp('');
      setSignatureConfirmed(false);
      setPodError('');
    } catch (error) {
      setPodError(error instanceof Error ? error.message : 'Proof of delivery could not be verified.');
    } finally {
      setIsCompletingDelivery(false);
    }
  };

  return (
    <main className="driver-page">
      <div className="driver-shell">
        <section className="driver-welcome">
          <div className="driver-welcome__copy">
            <span className="driver-eyebrow"><span className="live-indicator" /> YOUR SHIFT, AT A GLANCE</span>
            <h1>Good morning,<br /><em>{driver.name.split(' ')[0]}.</em></h1>
            <p>One stop at a time. You’re making every mile count.</p>
          </div>
          <div className="driver-welcome__truck"><Truck size={64} strokeWidth={1.1} /></div>
          <div className="driver-shift-control">
            <div>
              <span className="driver-eyebrow">SHIFT STATUS</span>
              <strong>{driver.shiftStatus === 'ON_BREAK' ? 'On break' : 'On duty'}</strong>
            </div>
            <button
              className={`shift-toggle${driver.shiftStatus !== 'ON_BREAK' ? ' shift-toggle--on' : ''}`}
              type="button"
              role="switch"
              aria-checked={driver.shiftStatus !== 'ON_BREAK'}
              aria-label={driver.shiftStatus === 'ON_BREAK' ? 'Go on duty' : 'Take a break'}
              onClick={() =>
                setDriverShiftStatus(driver.id, driver.shiftStatus === 'ON_BREAK' ? 'ON_DUTY' : 'ON_BREAK')
              }
            >
              <span />
            </button>
          </div>
        </section>

        <section className="driver-stats" aria-label="Driver shift statistics">
          <TiltMetricCard
            label="Stops completed"
            value={`${completedStops} / ${driver.stops.length}`}
            detail={`${progress}% of today’s route`}
            icon={CheckCircle2}
            tone="emerald"
            trend={[24, 31, 40, 45, 59, 70, Math.max(progress, 10)]}
            index={0}
          />
          <TiltMetricCard
            label="Distance today"
            value={`${driver.distanceDrivenKm?.toFixed(1) ?? '0.0'} km`}
            detail="smooth miles ahead"
            icon={Route}
            tone="orange"
            trend={[20, 33, 38, 51, 59, 72, 81]}
            index={1}
          />
          <TiltMetricCard
            label="Fuel score"
            value={`${driver.fuelEfficiencyKmPerLitre?.toFixed(1) ?? '0.0'} km/L`}
            detail="above fleet goal"
            icon={Fuel}
            tone="amber"
            trend={[38, 43, 58, 52, 65, 75, 84]}
            index={2}
          />
        </section>

        {nextStop ? (
          <section className="driver-next-stop">
            <div className="driver-section-heading">
              <div>
                <span className="driver-eyebrow"><span className="live-indicator" /> NEXT ACTIVE STOP</span>
                <h2>Your next delivery.</h2>
              </div>
              <span className="driver-stop-count">STOP {String(nextStop.sequence).padStart(2, '0')}</span>
            </div>

            <div className="driver-stop-card">
              <div className="driver-stop-card__details">
                <div className="driver-stop-card__topline">
                  <span className="driver-stop-card__pin"><MapPin size={17} /></span>
                  <span className="driver-stop-card__status">
                    <i className={`status-dot${nextStop.status === 'IN_TRANSIT' ? '' : ' status-dot--idle'}`} />
                    {nextStop.status === 'IN_TRANSIT' ? 'IN PROGRESS' : 'UP NEXT'}
                  </span>
                </div>
                <h3>{nextStop.customerName ?? 'Delivery customer'}</h3>
                <p className="driver-stop-card__address"><MapPin size={15} /> {nextStop.address}</p>
                <div className="driver-delivery-facts">
                  <span><Navigation size={15} /><strong>{distanceToStop} km</strong><small>away</small></span>
                  <span><Weight size={15} /><strong>{nextStop.packageWeightKg?.toFixed(1) ?? '2.0'} kg</strong><small>package</small></span>
                  <span><Clock3 size={15} /><strong>~12 min</strong><small>estimated</small></span>
                </div>
                <div className="driver-stop-card__actions">
                  {nextStop.customerPhone ? (
                    <a className="driver-call-button" href={`tel:${nextStop.customerPhone.replace(/\s/g, '')}`}>
                      <Phone size={15} /> Call customer
                    </a>
                  ) : (
                    <span className="driver-call-button driver-call-button--disabled"><Phone size={15} /> No phone listed</span>
                  )}
                  <button className="driver-pod-button" type="button" onClick={() => setPodOpen(true)}>
                    Complete delivery <ChevronRight size={16} />
                  </button>
                </div>
              </div>
              <div className="driver-mini-map">
                <Suspense fallback={<div className="driver-mini-map__loading">Preparing your route…</div>}>
                  <FleetMap drivers={[driver]} selectedDriverId={driver.id} />
                </Suspense>
                <div className="driver-mini-map__distance"><Navigation size={13} /> {distanceToStop} km to stop</div>
              </div>
            </div>
          </section>
        ) : (
          <section className="driver-all-done">
            <span><CheckCircle2 size={26} /></span>
            <h2>Beautifully done, {driver.name.split(' ')[0]}.</h2>
            <p>Your assigned stops are complete. Dispatch will send the next route when it’s ready.</p>
          </section>
        )}

        <section className="driver-route-panel panel">
          <div className="panel-heading">
            <div className="panel-heading__copy">
              <div className="panel-kicker">TODAY’S RUN</div>
              <h2>Route progress</h2>
              <p>{completedStops} of {driver.stops.length} deliveries complete</p>
            </div>
            <span className={`driver-live-badge${isSimulating ? ' driver-live-badge--active' : ''}`}>
              <span /> {isSimulating ? 'GPS ACTIVE' : 'GPS READY'}
            </span>
          </div>
          <div className="driver-progress-line"><span style={{ width: `${progress}%` }} /></div>
          <div className="driver-route-stops">
            {driver.stops
              .slice()
              .sort((a, b) => a.sequence - b.sequence)
              .map((stop, index) => (
                <div className="driver-route-stop" key={stop.id}>
                  <span className={`driver-route-stop__number${stop.status === 'DELIVERED' ? ' driver-route-stop__number--done' : ''}`}>
                    {stop.status === 'DELIVERED' ? <Check size={12} /> : String(stop.sequence).padStart(2, '0')}
                  </span>
                  <span className="driver-route-stop__copy">
                    <strong>{stop.address}</strong>
                    <small>{stop.customerName ?? 'Delivery stop'} · {stop.status.replace('_', ' ')}</small>
                  </span>
                  {index === driver.stops.length - 1 && <span className="driver-route-stop__end">END</span>}
                </div>
              ))}
            {driver.stops.length === 0 && <p className="driver-empty-route">Your next assigned delivery will show up here.</p>}
          </div>
        </section>

        <footer className="driver-footer">
          <ShieldCheck size={16} /> Your delivery updates are shared securely with dispatch and customers.
        </footer>
      </div>

      <AnimatePresence>
        {podOpen && nextStop && (
          <motion.div
            className="shipment-modal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) setPodOpen(false);
            }}
          >
            <motion.section
              className="pod-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="pod-title"
              initial={{ opacity: 0, y: 18, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 14, scale: 0.98 }}
            >
              <div className="shipment-modal__heading">
                <div>
                  <span className="panel-kicker">STOP {String(nextStop.sequence).padStart(2, '0')}</span>
                  <h2 id="pod-title">Proof of delivery</h2>
                  <p>Confirm this parcel reached {nextStop.customerName ?? 'your customer'}.</p>
                </div>
                <button className="icon-button" type="button" aria-label="Close POD modal" onClick={() => setPodOpen(false)}>
                  <X size={18} />
                </button>
              </div>
              <div className="pod-demo-hint"><ShieldCheck size={16} />
                {backendMode === 'live' ? 'Request the customer’s 6-digit OTP' : <>Demo customer OTP <strong>1234</strong></>}
              </div>
              <label className="field-label pod-otp-label">
                {backendMode === 'live' ? '6-digit customer OTP' : '4-digit customer OTP'}
                <input
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={backendMode === 'live' ? 6 : 4}
                  pattern={backendMode === 'live' ? '[0-9]{6}' : '[0-9]{4}'}
                  value={otp}
                  onChange={(event) => {
                    setOtp(event.target.value.replace(/\D/g, '').slice(0, backendMode === 'live' ? 6 : 4));
                    setPodError('');
                    setSignatureConfirmed(false);
                  }}
                  placeholder={backendMode === 'live' ? '· · · · · ·' : '· · · ·'}
                  aria-describedby="pod-error"
                />
              </label>
              {backendMode === 'mock' && (
                <>
                  <div className="pod-or"><span /> OR <span /></div>
                  <button
                    className={`signature-confirmation${signatureConfirmed ? ' signature-confirmation--checked' : ''}`}
                    type="button"
                    aria-pressed={signatureConfirmed}
                    onClick={() => {
                      setSignatureConfirmed((current) => !current);
                      setOtp('');
                      setPodError('');
                    }}
                  >
                    <span className="signature-confirmation__icon"><Signature size={18} /></span>
                    <span><strong>Digital signature confirmation</strong><small>Customer confirms the delivery on device</small></span>
                    <span className="signature-confirmation__check">{signatureConfirmed && <Check size={13} />}</span>
                  </button>
                  {signatureConfirmed && (
                    <div className="signature-sample" aria-label="Digital signature confirmation preview">
                      <svg viewBox="0 0 220 54" aria-hidden="true">
                        <path d="M8 37c12-2 17-28 23-26 7 2-3 27 3 28 7 1 11-22 16-21 6 1-4 19 2 20 5 1 10-13 15-12 5 1 0 12 7 13 6 1 12-10 18-10 5 0 1 9 8 10 8 1 15-11 24-10 6 1 2 9 9 10 8 1 17-9 27-9 8 1 15 7 29 5"
                          fill="none" stroke="#08785a" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.4" />
                      </svg>
                      <span>Confirmed digitally</span>
                    </div>
                  )}
                </>
              )}
              {podError && <p className="pod-error" id="pod-error" role="alert">{podError}</p>}
              <button
                className="auth-submit pod-submit"
                type="button"
                disabled={isCompletingDelivery}
                onClick={() => void completeDelivery(signatureConfirmed ? 'SIGNATURE: Customer confirmed' : otp)}
              >
                <Package size={16} />
                {isCompletingDelivery
                  ? 'Verifying…'
                  : signatureConfirmed
                    ? 'Confirm signature & deliver'
                    : 'Verify OTP & deliver'}
                <ArrowUpRight size={16} />
              </button>
              <p className="pod-note">Delivery progress updates instantly for dispatch and the customer.</p>
            </motion.section>
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}
