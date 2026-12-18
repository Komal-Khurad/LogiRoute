import { LogOut, Radio, UserRound } from 'lucide-react';
import { LogiRouteLogo } from './BrandVisuals';
import { useFleet } from '../context/FleetContext';
import type { UserRole } from '../context/FleetContext';

const ROLE_TABS: Array<{ role: UserRole; label: string }> = [
  { role: 'MANAGER', label: 'Manager' },
  { role: 'DRIVER', label: 'Driver' },
  { role: 'CUSTOMER', label: 'Customer' },
];

const ROLE_NAMES: Record<UserRole, string> = {
  MANAGER: 'Dispatch Manager',
  DRIVER: 'Delivery Driver',
  CUSTOMER: 'Customer / Merchant',
};

export function Navbar() {
  const {
    currentUser,
    selectedCity,
    isSimulating,
    backendError,
    toggleSimulation,
    switchDemoRole,
    logout,
  } = useFleet();
  if (!currentUser) return null;

  return (
    <header className="role-navbar">
      <div className="role-navbar__brand" aria-label="LogiRoute">
        <LogiRouteLogo />
      </div>
      <div className="role-navbar__workspace">
        <span className="role-navbar__workspace-dot" />
        {selectedCity.toUpperCase()} CENTRAL
      </div>

      <div className="role-switcher" role="group" aria-label="Switch demo role">
        {ROLE_TABS.map(({ role, label }) => (
          <button
            className={currentUser.role === role ? 'role-switcher__tab role-switcher__tab--active' : 'role-switcher__tab'}
            key={role}
            type="button"
            aria-pressed={currentUser.role === role}
            onClick={() => void switchDemoRole(role).catch(() => undefined)}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="role-navbar__actions">
        <button
          className={`telemetry-toggle${isSimulating ? ' telemetry-toggle--active' : ''}`}
          type="button"
          role="switch"
          aria-checked={isSimulating}
          onClick={toggleSimulation}
        >
          <Radio size={15} />
          <span>{isSimulating ? 'Live GPS on' : 'Live GPS off'}</span>
          <i />
        </button>
        <div className="role-navbar__user">
          <span className="role-navbar__avatar"><UserRound size={16} /></span>
          <span className="role-navbar__user-copy">
            <strong>{currentUser.name}</strong>
            <small>{ROLE_NAMES[currentUser.role]}</small>
          </span>
        </div>
        <button className="role-navbar__logout" type="button" onClick={logout}>
          <LogOut size={15} />
          <span>Log out</span>
        </button>
      </div>
      {backendError && <p className="navbar-error" role="alert">{backendError}</p>}
      <span className="sr-only" aria-live="polite">Active role: {ROLE_NAMES[currentUser.role]}</span>
    </header>
  );
}
