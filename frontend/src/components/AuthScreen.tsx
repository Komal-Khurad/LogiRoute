import { useState } from 'react';
import type { FormEvent } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Building2,
  Check,
  Eye,
  EyeOff,
  PackageCheck,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { UserRole } from '../context/FleetContext';
import { AuthDeliveryScene } from './AuthDeliveryScene';
import { LogiRouteLogo } from './BrandVisuals';

interface AuthScreenProps {
  backendError: string | null;
  onLogin: (email: string, password: string) => Promise<void>;
  onSignup: (name: string, email: string, password: string, role: UserRole) => Promise<void>;
  onDemo: (role: UserRole) => Promise<void>;
}

type AuthMode = 'SIGN_IN' | 'SIGN_UP';

interface RoleOption {
  role: UserRole;
  title: string;
  description: string;
  icon: LucideIcon;
}

const ROLE_OPTIONS: RoleOption[] = [
  {
    role: 'MANAGER',
    title: 'Dispatch Manager',
    description: 'Plan routes and keep the fleet moving.',
    icon: Building2,
  },
  {
    role: 'DRIVER',
    title: 'Delivery Driver',
    description: 'Manage your shift and complete stops.',
    icon: Truck,
  },
  {
    role: 'CUSTOMER',
    title: 'Customer / Merchant',
    description: 'Book a delivery and follow it live.',
    icon: PackageCheck,
  },
];

const DEMO_BUTTONS: Array<{ role: UserRole; label: string }> = [
  { role: 'MANAGER', label: 'Enter as Manager' },
  { role: 'DRIVER', label: 'Enter as Driver (Rohan)' },
  { role: 'CUSTOMER', label: 'Enter as Customer' },
];

export function AuthScreen({ backendError, onLogin, onSignup, onDemo }: AuthScreenProps) {
  const [mode, setMode] = useState<AuthMode>('SIGN_IN');
  const [role, setRole] = useState<UserRole>('MANAGER');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSubmitting(true);
    setError('');
    try {
      if (mode === 'SIGN_IN') {
        await onLogin(email, password);
      } else {
        await onSignup(name, email, password, role);
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Sign-in could not be completed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDemo = async (demoRole: UserRole) => {
    setIsSubmitting(true);
    setError('');
    try {
      await onDemo(demoRole);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Demo sign-in could not be completed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="auth-page min-h-dvh p-5 lg:h-dvh lg:overflow-hidden lg:p-8">
      <section className="auth-story flex flex-col justify-between h-full">
        <div className="auth-story__brand">
          <LogiRouteLogo />
          <span className="auth-story__tag"><ShieldCheck size={14} /> DISPATCH, WITH CLARITY</span>
        </div>
        <div className="auth-story__content">
          <motion.div
            className="auth-story__copy"
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55 }}
          >
            <span className="auth-eyebrow"><span /> THE LAST MILE, MADE VISIBLE</span>
            <h1>Every delivery<br />has a <em>clearer route.</em></h1>
            <p>
              One thoughtful workspace for the people who plan, deliver, and depend on every
              shipment.
            </p>
          </motion.div>
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.1 }}
          >
            <AuthDeliveryScene />
          </motion.div>
          <div className="auth-story__footer mt-auto pt-4">
            <div className="auth-story__avatars" aria-hidden="true">
              <span>RK</span><span>SD</span><span>VS</span>
            </div>
            <span>Designed for modern dispatch teams across every city.</span>
          </div>
        </div>
        <span className="auth-story__decoration auth-story__decoration--one" />
        <span className="auth-story__decoration auth-story__decoration--two" />
      </section>

      <section className="auth-panel">
        <div className="auth-panel__mobile-brand"><LogiRouteLogo /></div>
        <div className="auth-panel__topline">
          <span>{mode === 'SIGN_IN' ? 'Already part of the route?' : 'Have an account?'}</span>
          <button
            type="button"
            className="auth-text-button"
            onClick={() => setMode((current) => current === 'SIGN_IN' ? 'SIGN_UP' : 'SIGN_IN')}
          >
            {mode === 'SIGN_IN' ? 'Create account' : 'Sign in'}
          </button>
        </div>

        <motion.div
          className="auth-form-wrap"
          key={mode}
          initial={{ opacity: 0, x: 12 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.28 }}
        >
          <div className="auth-heading">
            <span className="auth-heading__icon"><PackageCheck size={20} /></span>
            <span className="auth-eyebrow">YOUR LOGISTICS WORKSPACE</span>
            <h2>{mode === 'SIGN_IN' ? 'Welcome back.' : 'Let’s get moving.'}</h2>
            <p>
              {mode === 'SIGN_IN'
                ? 'Sign in to see the day’s deliveries take shape.'
                : 'Create your account and choose your LogiRoute workspace.'}
            </p>
          </div>

          <form className="auth-form" onSubmit={(event) => void handleSubmit(event)}>
            {mode === 'SIGN_UP' && (
              <label className="field-label">
                Your name
                <input
                  type="text"
                  name="name"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="e.g. Alex Morgan"
                  autoComplete="name"
                  required
                />
              </label>
            )}
            <label className="field-label">
              Work email
              <input
                type="email"
                name="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@company.com"
                autoComplete="email"
                required
              />
            </label>
            <label className="field-label">
              Password
              <span className="password-field">
                <input
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder={mode === 'SIGN_IN' ? 'Enter your password' : 'Create a password'}
                  autoComplete={mode === 'SIGN_IN' ? 'current-password' : 'new-password'}
                  minLength={8}
                  required
                />
                <button
                  type="button"
                  className="password-toggle"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPassword((current) => !current)}
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </span>
            </label>

            <fieldset className="role-selector">
              <legend>Choose your role</legend>
              <div className="role-selector__grid">
                {ROLE_OPTIONS.map(({ role: optionRole, title, description, icon: Icon }) => (
                  <motion.button
                    className={`role-card${role === optionRole ? ' role-card--selected' : ''}`}
                    key={optionRole}
                    type="button"
                    aria-pressed={role === optionRole}
                    onClick={() => setRole(optionRole)}
                    whileHover={{ y: -2, rotateX: 2 }}
                    whileTap={{ scale: 0.98 }}
                    transition={{ type: 'spring', stiffness: 280, damping: 20 }}
                  >
                    <span className="role-card__icon"><Icon size={17} /></span>
                    <span className="role-card__copy">
                      <strong>{title}</strong>
                      <small>{description}</small>
                    </span>
                    {role === optionRole && <span className="role-card__check"><Check size={12} /></span>}
                  </motion.button>
                ))}
              </div>
            </fieldset>

            {(error || backendError) && (
              <p className="auth-error" role="alert">{error || backendError}</p>
            )}
            <button className="auth-submit" type="submit" disabled={isSubmitting}>
              {isSubmitting
                ? 'Connecting…'
                : mode === 'SIGN_IN'
                  ? 'Sign in to LogiRoute'
                  : 'Create my account'}
              <ArrowRight size={17} />
            </button>
            <p className="auth-demo-note">
              Demo accounts authenticate against the LogiRoute service. Sign-up is available for customers.
            </p>
          </form>
        </motion.div>

        <div className="instant-demo">
          <div className="instant-demo__heading">
            <span className="instant-demo__spark"><span /><span /><span /></span>
            <div>
              <strong>Instant Demo Access</strong>
              <small>Skip the form and explore a live role.</small>
            </div>
          </div>
          <div className="instant-demo__buttons">
            {DEMO_BUTTONS.map(({ role: demoRole, label }) => (
              <motion.button
                className="instant-demo__button"
                key={demoRole}
                type="button"
                disabled={isSubmitting}
                onClick={() => void handleDemo(demoRole)}
                whileHover={{ y: -2, scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                transition={{ type: 'spring', stiffness: 300, damping: 22 }}
              >
                {label}
                <ArrowRight size={14} />
              </motion.button>
            ))}
          </div>
        </div>

        <div className="auth-panel__legal">
          <span>© 2026 LogiRoute</span>
          <span>Thoughtful delivery operations.</span>
        </div>
      </section>
    </main>
  );
}
