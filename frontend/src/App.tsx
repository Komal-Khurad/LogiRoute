import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { AuthScreen } from './components/AuthScreen';
import { Navbar } from './components/Navbar';
import { FleetProvider, useFleet } from './context/FleetContext';
import { CustomerPortal } from './pages/CustomerPortal';
import { DriverMobileApp } from './pages/DriverMobileApp';
import { ManagerDashboard } from './pages/ManagerDashboard';
import './App.css';

function RoleWorkspace() {
  const { currentUser, login, signup, switchDemoRole, backendError } = useFleet();

  return (
    <MotionConfig reducedMotion="user">
      <div className="role-app">
        {currentUser ? (
          <>
            <Navbar />
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                className="role-view"
                key={currentUser.role}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -7 }}
                transition={{ duration: 0.22, ease: 'easeOut' }}
              >
                {currentUser.role === 'MANAGER' && <ManagerDashboard />}
                {currentUser.role === 'DRIVER' && <DriverMobileApp />}
                {currentUser.role === 'CUSTOMER' && <CustomerPortal />}
              </motion.div>
            </AnimatePresence>
          </>
        ) : (
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              className="role-auth"
              key="authentication"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22 }}
            >
              <AuthScreen
                backendError={backendError}
                onLogin={login}
                onSignup={signup}
                onDemo={switchDemoRole}
              />
            </motion.div>
          </AnimatePresence>
        )}
      </div>
    </MotionConfig>
  );
}

export function App() {
  return (
    <FleetProvider>
      <RoleWorkspace />
    </FleetProvider>
  );
}

export default App;
