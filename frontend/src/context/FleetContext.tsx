import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import type { City, Coordinates, DeliveryStop, Driver } from '../types/fleet';
import type { BackendAuthResponse, BackendShipment, AnalyticsSummary } from '../types/backend';
import { ADDITIONAL_DRIVERS, ADDITIONAL_ORDERS } from '../data/mockFleet';
import {
  AUTH_TOKEN_KEY,
  AUTH_USER_KEY,
  analyticsApi,
  authApi,
  driversApi,
  getApiErrorMessage,
  isBackendUnavailable,
  shipmentsApi,
} from '../services/api';
import { mapBackendDriver, mapBackendOrder, mapBackendShipment, mapBackendShipmentStop } from '../utils/geoMapper';
import { useFleetSocket } from '../hooks/useFleetSocket';
import type { DriverLocationUpdatedEvent, ShipmentStatusUpdatedEvent } from '../hooks/useFleetSocket';
import { getEligibleDriversForLocation } from '../utils/geoFence';

export type UserRole = 'MANAGER' | 'DRIVER' | 'CUSTOMER';
export type ShipmentStatus = 'PLACED' | 'PICKED_UP' | 'IN_TRANSIT' | 'DELIVERED';

export interface FleetUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  driverId?: string;
}

export interface CreateShipmentInput {
  city: City;
  customerName: string;
  customerPhone: string;
  packageDescription?: string;
  pickupAddress: string;
  dropoffAddress: string;
  pickupCoordinates: Coordinates;
  coordinates: Coordinates;
  packageWeightKg: number;
  priority: 'Priority' | 'Standard';
}

export interface UnassignedOrder extends CreateShipmentInput {
  id: string;
  customerId: string;
  initials: string;
  createdAt: string;
  etaExpiresAt: string;
}

export interface Shipment extends CreateShipmentInput {
  id: string;
  customerId: string;
  status: ShipmentStatus;
  driverId?: string;
  stopId?: string;
  createdAt: string;
  etaExpiresAt: string;
  estimatedMinutes: number;
}

interface FleetContextValue {
  currentUser: FleetUser | null;
  drivers: Driver[];
  unassignedOrders: UnassignedOrder[];
  shipments: Shipment[];
  isSimulating: boolean;
  backendMode: 'live' | 'mock';
  backendError: string | null;
  analyticsSummary: AnalyticsSummary | null;
  selectedCity: City;
  setSelectedCity: (city: City) => void;
  showBoundaries: boolean;
  setShowBoundaries: (show: boolean) => void;
  login: (email: string, password: string) => Promise<void>;
  signup: (name: string, email: string, password: string, role: UserRole) => Promise<void>;
  logout: () => void;
  switchDemoRole: (role: UserRole) => Promise<void>;
  createShipment: (orderData: CreateShipmentInput, driverId?: string) => Promise<Shipment>;
  assignOrderToDriver: (orderId: string, driverId: string) => Promise<boolean>;
  completeStopWithPOD: (driverId: string, stopId: string, otpOrSignature: string) => Promise<boolean>;
  setDriverShiftStatus: (driverId: string, status: 'ON_DUTY' | 'ON_BREAK') => void;
  toggleSimulation: () => void;
}

const DEMO_ACCOUNTS: Record<UserRole, Omit<FleetUser, 'role'>> = {
  MANAGER: {
    id: 'manager-demo',
    name: 'Alex Morgan',
    email: 'alex@logiroute.demo',
  },
  DRIVER: {
    id: 'driver-demo',
    name: 'Rohan Kulkarni',
    email: 'rohan@logiroute.demo',
    driverId: 'drv-1',
  },
  CUSTOMER: {
    id: 'customer-apex',
    name: 'Apex Electronics',
    email: 'apex@logiroute.demo',
  },
};

const DEMO_CREDENTIALS: Record<UserRole, { email: string; password: string }> = {
  MANAGER: { email: 'manager@logiroute.io', password: 'Password123!' },
  DRIVER: { email: 'driver@logiroute.io', password: 'Password123!' },
  CUSTOMER: { email: 'customer@logiroute.io', password: 'Password123!' },
};

function isFleetUser(value: unknown): value is FleetUser {
  if (typeof value !== 'object' || value === null) return false;
  const user = value as Record<string, unknown>;
  return (
    typeof user.id === 'string' &&
    typeof user.name === 'string' &&
    typeof user.email === 'string' &&
    (user.role === 'MANAGER' || user.role === 'DRIVER' || user.role === 'CUSTOMER') &&
    (user.driverId === undefined || typeof user.driverId === 'string')
  );
}

function getStoredUser(): FleetUser | null {
  const stored = localStorage.getItem(AUTH_USER_KEY);
  if (!stored) return null;
  try {
    const parsed: unknown = JSON.parse(stored);
    if (isFleetUser(parsed)) return parsed;
  } catch {
    localStorage.removeItem(AUTH_USER_KEY);
  }
  return null;
}

function mapAuthUser(response: BackendAuthResponse): FleetUser {
  return {
    id: response.user.id,
    name: response.user.name,
    email: response.user.email,
    role: response.user.role,
    ...(response.user.driverProfileId ? { driverId: response.user.driverProfileId } : {}),
  };
}

const INITIAL_DRIVERS: Driver[] = [
  {
    id: 'drv-1',
    name: 'Rohan Kulkarni',
    city: 'Pune',
    territoryName: 'Hinjawadi North',
    territoryColor: '#10B981',
    territoryPolygon: [
      { lat: 18.55, lng: 73.69 },
      { lat: 18.55, lng: 73.79 },
      { lat: 18.63, lng: 73.79 },
      { lat: 18.63, lng: 73.69 },
    ],
    vehicleNumber: 'MH 12 PQ 4821',
    status: 'ACTIVE',
    shiftStatus: 'ON_DUTY',
    distanceDrivenKm: 86.4,
    fuelEfficiencyKmPerLitre: 8.4,
    currentLocation: { lat: 18.5913, lng: 73.7389 },
    stops: [
      {
        id: 'st-101',
        sequence: 1,
        address: 'Wakad Bridge Hub, Pune',
        coordinates: { lat: 18.5987, lng: 73.7688 },
        status: 'DELIVERED',
        customerName: 'Kiran Stores',
        packageWeightKg: 1.8,
      },
      {
        id: 'st-102',
        sequence: 2,
        address: 'Baner High Street, Pune',
        coordinates: { lat: 18.559, lng: 73.7868 },
        status: 'IN_TRANSIT',
        customerName: 'Apex Electronics',
        customerPhone: '+91 98765 43210',
        packageWeightKg: 3.2,
      },
      {
        id: 'st-103',
        sequence: 3,
        address: 'Aundh ITI Road, Pune',
        coordinates: { lat: 18.5632, lng: 73.807 },
        status: 'PENDING',
        customerName: 'Meera Joshi',
        customerPhone: '+91 98765 43211',
        packageWeightKg: 2.4,
      },
    ],
  },
  {
    id: 'drv-2',
    name: 'Ananya Deshmukh',
    city: 'Pune',
    territoryName: 'Wakad & Baner',
    territoryColor: '#F97316',
    territoryPolygon: [
      { lat: 18.53, lng: 73.73 },
      { lat: 18.53, lng: 73.82 },
      { lat: 18.61, lng: 73.82 },
      { lat: 18.61, lng: 73.73 },
    ],
    vehicleNumber: 'MH 14 KT 9076',
    status: 'ACTIVE',
    shiftStatus: 'ON_DUTY',
    distanceDrivenKm: 72.1,
    fuelEfficiencyKmPerLitre: 9.1,
    currentLocation: { lat: 18.5742, lng: 73.7601 },
    stops: [
      {
        id: 'st-201',
        sequence: 1,
        address: 'Hinjawadi Phase 1, Pune',
        coordinates: { lat: 18.5916, lng: 73.7382 },
        status: 'DELIVERED',
        customerName: 'Sonal Pharmacy',
        packageWeightKg: 1.2,
      },
      {
        id: 'st-202',
        sequence: 2,
        address: 'Balewadi High Street, Pune',
        coordinates: { lat: 18.5679, lng: 73.7797 },
        status: 'IN_TRANSIT',
        customerName: 'Arjun Mehta',
        customerPhone: '+91 98765 43212',
        packageWeightKg: 4.1,
      },
      {
        id: 'st-203',
        sequence: 3,
        address: 'Pashan Sus Road, Pune',
        coordinates: { lat: 18.5418, lng: 73.7901 },
        status: 'PENDING',
        customerName: 'Nisha Rao',
        customerPhone: '+91 98765 43213',
        packageWeightKg: 2.6,
      },
    ],
  },
  {
    id: 'drv-3',
    name: 'Kavya Patil',
    city: 'Pune',
    territoryName: 'Hinjawadi West',
    territoryColor: '#F59E0B',
    territoryPolygon: [
      { lat: 18.57, lng: 73.68 },
      { lat: 18.57, lng: 73.75 },
      { lat: 18.64, lng: 73.75 },
      { lat: 18.64, lng: 73.68 },
    ],
    vehicleNumber: 'MH 12 UV 3128',
    status: 'ACTIVE',
    shiftStatus: 'ON_DUTY',
    distanceDrivenKm: 64.8,
    fuelEfficiencyKmPerLitre: 7.8,
    currentLocation: { lat: 18.6021, lng: 73.7518 },
    stops: [
      {
        id: 'st-301',
        sequence: 1,
        address: 'Marunji Road, Hinjawadi',
        coordinates: { lat: 18.6072, lng: 73.7271 },
        status: 'IN_TRANSIT',
        customerName: 'Westline Supplies',
        customerPhone: '+91 98765 43214',
        packageWeightKg: 5.3,
      },
      {
        id: 'st-302',
        sequence: 2,
        address: 'Blue Ridge Township, Pune',
        coordinates: { lat: 18.5912, lng: 73.7095 },
        status: 'PENDING',
        customerName: 'Riya Shah',
        packageWeightKg: 2.1,
      },
    ],
  },
  {
    id: 'drv-4',
    name: 'Dev Shah',
    city: 'Pune',
    territoryName: 'PCMC Central',
    territoryColor: '#10B981',
    territoryPolygon: [
      { lat: 18.56, lng: 73.72 },
      { lat: 18.56, lng: 73.79 },
      { lat: 18.62, lng: 73.79 },
      { lat: 18.62, lng: 73.72 },
    ],
    vehicleNumber: 'MH 12 AB 6654',
    status: 'IDLE',
    shiftStatus: 'ON_BREAK',
    distanceDrivenKm: 59.3,
    fuelEfficiencyKmPerLitre: 8.7,
    currentLocation: { lat: 18.5828, lng: 73.7464 },
    stops: [],
  },
  ...ADDITIONAL_DRIVERS,
];

const CREATED_AT = new Date().toISOString();
const minutesFromNow = (minutes: number) => new Date(Date.now() + minutes * 60_000).toISOString();

const INITIAL_ORDERS: UnassignedOrder[] = [
  {
    id: 'st-104',
    customerId: 'customer-meera',
    city: 'Pune',
    customerName: 'Meera Joshi',
    customerPhone: '+91 98765 43211',
    pickupAddress: 'Hinjawadi Phase 2, Pune',
    dropoffAddress: 'Aundh, Parihar Chowk',
    pickupCoordinates: { lat: 18.591, lng: 73.726 },
    coordinates: { lat: 18.5598, lng: 73.8074 },
    packageWeightKg: 2.4,
    priority: 'Priority',
    initials: 'MJ',
    createdAt: CREATED_AT,
    etaExpiresAt: minutesFromNow(18),
  },
  {
    id: 'st-105',
    customerId: 'customer-arjun',
    city: 'Pune',
    customerName: 'Arjun Mehta',
    customerPhone: '+91 98765 43212',
    pickupAddress: 'Wakad, Datta Mandir Road',
    dropoffAddress: 'Baner, Pancard Club Road',
    pickupCoordinates: { lat: 18.598, lng: 73.763 },
    coordinates: { lat: 18.5636, lng: 73.7795 },
    packageWeightKg: 3.5,
    priority: 'Standard',
    initials: 'AM',
    createdAt: CREATED_AT,
    etaExpiresAt: minutesFromNow(32),
  },
  ...ADDITIONAL_ORDERS.map((order) => ({
    ...order,
    createdAt: CREATED_AT,
    etaExpiresAt: minutesFromNow(25),
  })),
];

const INITIAL_SHIPMENTS: Shipment[] = [
  {
    id: 'st-102',
    customerId: 'customer-apex',
    city: 'Pune',
    customerName: 'Apex Electronics',
    customerPhone: '+91 98765 43210',
    pickupAddress: 'Hinjawadi Phase 1, Pune',
    dropoffAddress: 'Baner High Street, Pune',
    pickupCoordinates: { lat: 18.5916, lng: 73.7382 },
    coordinates: { lat: 18.559, lng: 73.7868 },
    packageWeightKg: 3.2,
    priority: 'Priority',
    status: 'IN_TRANSIT',
    driverId: 'drv-1',
    stopId: 'st-102',
    createdAt: CREATED_AT,
    estimatedMinutes: 14,
    etaExpiresAt: minutesFromNow(14),
  },
  ...INITIAL_ORDERS.map((order) => ({
    id: order.id,
    customerId: order.customerId,
    city: order.city,
    customerName: order.customerName,
    customerPhone: order.customerPhone,
    pickupAddress: order.pickupAddress,
    dropoffAddress: order.dropoffAddress,
    pickupCoordinates: order.pickupCoordinates,
    coordinates: order.coordinates,
    packageWeightKg: order.packageWeightKg,
    priority: order.priority,
    status: 'PLACED' as const,
    createdAt: order.createdAt,
    estimatedMinutes: 28,
    etaExpiresAt: order.etaExpiresAt,
  })),
];

const FleetContext = createContext<FleetContextValue | null>(null);

export function FleetProvider({ children }: { children: ReactNode }) {
  const [currentUser, setCurrentUser] = useState<FleetUser | null>(() => getStoredUser());
  const [drivers, setDrivers] = useState<Driver[]>(INITIAL_DRIVERS);
  const [unassignedOrders, setUnassignedOrders] = useState<UnassignedOrder[]>(INITIAL_ORDERS);
  const [shipments, setShipments] = useState<Shipment[]>(INITIAL_SHIPMENTS);
  const [analyticsSummary, setAnalyticsSummary] = useState<AnalyticsSummary | null>(null);
  const [backendMode, setBackendMode] = useState<'live' | 'mock'>(() =>
    localStorage.getItem(AUTH_TOKEN_KEY) ? 'live' : 'mock',
  );
  const [backendError, setBackendError] = useState<string | null>(null);
  const [isSimulating, setIsSimulating] = useState(false);
  const [selectedCity, setSelectedCity] = useState<City>('Pune');
  const [showBoundaries, setShowBoundaries] = useState(true);
  const nextShipmentNumber = useRef(106);
  const latestFetchId = useRef(0);
  const hasLoadedLiveData = useRef(false);
  const driversRef = useRef(drivers);

  useEffect(() => {
    driversRef.current = drivers;
  }, [drivers]);

  const resetMockData = useCallback(() => {
    hasLoadedLiveData.current = false;
    setDrivers(INITIAL_DRIVERS);
    setUnassignedOrders(INITIAL_ORDERS);
    setShipments(INITIAL_SHIPMENTS);
    setAnalyticsSummary(null);
  }, []);

  const enterMockMode = useCallback((resetData: boolean) => {
    setBackendMode('mock');
    setBackendError(null);
    setAnalyticsSummary(null);
    if (resetData) resetMockData();
  }, [resetMockData]);

  const saveSession = useCallback((response: BackendAuthResponse) => {
    const user = mapAuthUser(response);
    localStorage.setItem(AUTH_TOKEN_KEY, response.accessToken);
    localStorage.setItem(AUTH_USER_KEY, JSON.stringify(user));
    setCurrentUser(user);
    setBackendMode('live');
    setBackendError(null);
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    try {
      saveSession(await authApi.login(email, password));
    } catch (error) {
      const message = isBackendUnavailable(error)
        ? 'LogiRoute backend is unavailable. Try Instant Demo Access to use mock data offline.'
        : getApiErrorMessage(error);
      setBackendError(message);
      throw new Error(message);
    }
  }, [saveSession]);

  const signup = useCallback(async (
    name: string,
    email: string,
    password: string,
    role: UserRole,
  ) => {
    try {
      saveSession(await authApi.register(name, email, password, role));
    } catch (error) {
      const message = getApiErrorMessage(error);
      setBackendError(message);
      throw new Error(message);
    }
  }, [saveSession]);

  const logout = useCallback(() => {
    localStorage.removeItem(AUTH_TOKEN_KEY);
    localStorage.removeItem(AUTH_USER_KEY);
    setCurrentUser(null);
    enterMockMode(true);
  }, [enterMockMode]);

  const switchDemoRole = useCallback(async (role: UserRole) => {
    const credentials = DEMO_CREDENTIALS[role];
    try {
      saveSession(await authApi.login(credentials.email, credentials.password));
    } catch (error) {
      if (!isBackendUnavailable(error)) {
        const message = getApiErrorMessage(error);
        setBackendError(message);
        throw new Error(message);
      }

      const demoUser: FleetUser = { ...DEMO_ACCOUNTS[role], role };
      localStorage.removeItem(AUTH_TOKEN_KEY);
      localStorage.setItem(AUTH_USER_KEY, JSON.stringify(demoUser));
      setCurrentUser(demoUser);
      enterMockMode(true);
    }
  }, [enterMockMode, saveSession]);

  const refreshFleet = useCallback(async () => {
    if (!currentUser || backendMode !== 'live') return;
    const fetchId = ++latestFetchId.current;
    try {
      const [backendDrivers, backendShipments, summary] = await Promise.all([
        driversApi.getByCity(selectedCity),
        shipmentsApi.getByCity(selectedCity),
        currentUser.role === 'MANAGER'
          ? analyticsApi.getSummary(selectedCity)
          : Promise.resolve(null),
      ]);
      if (fetchId !== latestFetchId.current) return;

      const mappedShipments = backendShipments.map(mapBackendShipment);
      setDrivers(backendDrivers.map((driver) => mapBackendDriver(driver, backendShipments)));
      setShipments(mappedShipments);
      setUnassignedOrders(
        backendShipments
          .filter((shipment) => shipment.status === 'UNASSIGNED')
          .map(mapBackendOrder),
      );
      setAnalyticsSummary(summary);
      hasLoadedLiveData.current = true;
      setBackendError(null);
      setBackendMode('live');
    } catch (error) {
      if (fetchId !== latestFetchId.current) return;
      if (isBackendUnavailable(error)) {
        enterMockMode(!hasLoadedLiveData.current);
        return;
      }
      const message = getApiErrorMessage(error);
      setBackendError(message);
      throw error;
    }
  }, [backendMode, currentUser, enterMockMode, selectedCity]);

  useEffect(() => {
    if (!currentUser) {
      latestFetchId.current += 1;
      return;
    }
    if (backendMode !== 'live') return;
    const timer = window.setTimeout(() => {
      void refreshFleet().catch(() => undefined);
    }, 0);
    return () => {
      window.clearTimeout(timer);
      latestFetchId.current += 1;
    };
  }, [backendMode, currentUser, refreshFleet]);

  const applyBackendShipment = useCallback((document: BackendShipment): Shipment => {
    const shipment = mapBackendShipment(document);
    setShipments((current) => [
      shipment,
      ...current.filter((candidate) => candidate.id !== shipment.id),
    ]);
    if (document.status === 'UNASSIGNED') {
      const order = mapBackendOrder(document);
      setUnassignedOrders((current) => [
        order,
        ...current.filter((candidate) => candidate.id !== order.id),
      ]);
    } else {
      setUnassignedOrders((current) => current.filter((order) => order.id !== shipment.id));
    }
    if (document.assignedDriverId) {
      const stop = mapBackendShipmentStop(document);
      setDrivers((current) =>
        current.map((driver) =>
          driver.id !== document.assignedDriverId
            ? driver
            : {
                ...driver,
                status: document.status === 'DELIVERED' ? driver.status : 'ACTIVE',
                shiftStatus: document.status === 'DELIVERED' ? driver.shiftStatus : 'ON_DUTY',
                stops: [
                  ...driver.stops.filter((candidate) => candidate.id !== stop.id),
                  stop,
                ].sort((a, b) => a.sequence - b.sequence),
              },
        ),
      );
    }
    return shipment;
  }, []);

  const onDriverLocationUpdated = useCallback((event: DriverLocationUpdatedEvent) => {
    setDrivers((current) =>
      current.map((driver) =>
        driver.id === event.driverId && driver.city === event.city
          ? {
              ...driver,
              currentLocation: {
                lng: event.coordinates[0],
                lat: event.coordinates[1],
              },
            }
          : driver,
      ),
    );
  }, []);

  const onShipmentStatusUpdated = useCallback((event: ShipmentStatusUpdatedEvent) => {
    const status: ShipmentStatus = event.status === 'UNASSIGNED'
      ? 'PLACED'
      : event.status === 'PENDING'
        ? 'PICKED_UP'
        : event.status;
    setShipments((current) =>
      current.map((shipment) =>
        shipment.id !== event.shipmentId
          ? shipment
          : {
              ...shipment,
              status,
              ...(event.driverId ? { driverId: event.driverId, stopId: event.shipmentId } : {}),
            },
      ),
    );
    if (event.status === 'UNASSIGNED') {
      const shipment = shipments.find((candidate) => candidate.id === event.shipmentId);
      if (shipment) {
        setUnassignedOrders((current) => [
          { ...shipment, initials: shipment.customerName.slice(0, 2).toUpperCase() },
          ...current.filter((order) => order.id !== event.shipmentId),
        ]);
      }
    } else {
      setUnassignedOrders((current) => current.filter((order) => order.id !== event.shipmentId));
    }
    if (event.driverId) {
      setDrivers((current) =>
        current.map((driver) => {
          if (driver.id !== event.driverId) return driver;
          return {
            ...driver,
            stops: driver.stops.map((stop) =>
              stop.id === event.shipmentId
                ? {
                    ...stop,
                    status: event.status === 'DELIVERED'
                      ? 'DELIVERED'
                      : event.status === 'IN_TRANSIT'
                        ? 'IN_TRANSIT'
                        : 'PENDING',
                  }
                : stop,
            ),
          };
        }),
      );
    }
    void refreshFleet().catch(() => undefined);
  }, [refreshFleet, shipments]);

  useFleetSocket({
    enabled: backendMode === 'live' && currentUser !== null,
    onDriverLocationUpdated,
    onShipmentStatusUpdated,
  });

  const createShipment = useCallback(
    async (orderData: CreateShipmentInput, assignedDriverId?: string): Promise<Shipment> => {
      if (!currentUser) throw new Error('Sign in before creating a shipment.');
      if (orderData.city !== selectedCity) {
        throw new Error('Select the shipment city before creating this delivery.');
      }
      const createMockShipment = (assignmentId?: string): Shipment => {
        const eligibleDrivers = getEligibleDriversForLocation(
          drivers.filter((driver) => driver.city === selectedCity && driver.status !== 'OFFLINE'),
          orderData.coordinates,
          selectedCity,
        );
        const assignedDriver = assignmentId
          ? eligibleDrivers.find((driver) => driver.id === assignmentId)
          : undefined;
        const id = `st-${nextShipmentNumber.current++}`;
        const createdAt = new Date().toISOString();
        const etaExpiresAt = minutesFromNow(35);
        const stop: DeliveryStop | undefined = assignedDriver
          ? {
              id,
              sequence: assignedDriver.stops.length + 1,
              address: orderData.dropoffAddress,
              coordinates: orderData.coordinates,
              status: assignedDriver.stops.some((candidate) => candidate.status === 'IN_TRANSIT')
                ? 'PENDING'
                : 'IN_TRANSIT',
              customerName: orderData.customerName,
              customerPhone: orderData.customerPhone,
              packageWeightKg: orderData.packageWeightKg,
            }
          : undefined;
        const shipment: Shipment = {
          ...orderData,
          id,
          customerId: currentUser.id,
          status: assignedDriver ? 'IN_TRANSIT' : 'PLACED',
          ...(assignedDriver && stop ? { driverId: assignedDriver.id, stopId: stop.id } : {}),
          createdAt,
          estimatedMinutes: 35,
          etaExpiresAt,
        };
        const order: UnassignedOrder = {
          ...orderData,
          id,
          customerId: currentUser.id,
          initials: orderData.customerName
            .split(/\s+/)
            .map((part) => part[0] ?? '')
            .slice(0, 2)
            .join('')
            .toUpperCase(),
          createdAt,
          etaExpiresAt,
        };
        if (assignmentId && !assignedDriver) throw new Error('No eligible mock driver covers this delivery location.');
        if (assignedDriver && stop) {
          setDrivers((current) =>
            current.map((driver) =>
              driver.id === assignedDriver.id
                ? { ...driver, status: 'ACTIVE', shiftStatus: 'ON_DUTY', stops: [...driver.stops, stop] }
                : driver,
            ),
          );
        }
        setShipments((current) => [shipment, ...current]);
        if (!assignedDriver) setUnassignedOrders((current) => [order, ...current]);
        return shipment;
      };

      if (backendMode === 'mock') return createMockShipment(assignedDriverId);
      const payload = {
        customerName: orderData.customerName,
        customerPhone: orderData.customerPhone,
        city: orderData.city,
        zone: orderData.dropoffAddress.split(',')[0]?.trim() || orderData.city,
        address: orderData.dropoffAddress,
        pickupAddress: orderData.pickupAddress,
        pickupLocation: orderData.pickupCoordinates,
        priority: orderData.priority,
        weightKg: orderData.packageWeightKg,
        location: orderData.coordinates,
      };
      let created: BackendShipment;
      try {
        created = await shipmentsApi.create(payload);
      } catch (error) {
        if (isBackendUnavailable(error)) {
          enterMockMode(!hasLoadedLiveData.current);
          return createMockShipment();
        }
        setBackendError(getApiErrorMessage(error));
        throw error;
      }

      if (!assignedDriverId) return applyBackendShipment(created);
      try {
        return applyBackendShipment(await shipmentsApi.assign(created._id, assignedDriverId));
      } catch (error) {
        if (isBackendUnavailable(error)) {
          setBackendMode('mock');
          return applyBackendShipment(created);
        }
        setBackendError(getApiErrorMessage(error));
        throw error;
      }
    },
    [applyBackendShipment, backendMode, currentUser, drivers, enterMockMode, selectedCity],
  );

  const assignOrderToDriver = useCallback(
    async (orderId: string, driverId: string): Promise<boolean> => {
      const order = unassignedOrders.find((candidate) => candidate.id === orderId);
      const driver = drivers.find((candidate) => candidate.id === driverId);
      const eligibleDrivers = order
        ? getEligibleDriversForLocation(
            drivers.filter((candidate) => candidate.city === selectedCity),
            order.coordinates,
            selectedCity,
          )
        : [];
      if (
        !order ||
        order.city !== selectedCity ||
        !driver ||
        driver.status === 'OFFLINE' ||
        !eligibleDrivers.some((candidate) => candidate.id === driver.id)
      ) return false;

      if (backendMode === 'live') {
        try {
          applyBackendShipment(await shipmentsApi.assign(orderId, driverId));
          return true;
        } catch (error) {
          if (!isBackendUnavailable(error)) {
            setBackendError(getApiErrorMessage(error));
            throw error;
          }
          enterMockMode(!hasLoadedLiveData.current);
        }
      }

      const stop: DeliveryStop = {
        id: order.id,
        sequence: driver.stops.length + 1,
        address: order.dropoffAddress,
        coordinates: order.coordinates,
        status: driver.stops.some((candidate) => candidate.status === 'IN_TRANSIT')
          ? 'PENDING'
          : 'IN_TRANSIT',
        customerName: order.customerName,
        customerPhone: order.customerPhone,
        packageWeightKg: order.packageWeightKg,
      };
      setDrivers((current) =>
        current.map((candidate) =>
          candidate.id === driverId
            ? { ...candidate, status: 'ACTIVE', shiftStatus: 'ON_DUTY', stops: [...candidate.stops, stop] }
            : candidate,
        ),
      );
      setUnassignedOrders((current) => current.filter((candidate) => candidate.id !== orderId));
      setShipments((current) =>
        current.map((shipment) =>
          shipment.id === orderId
            ? { ...shipment, status: 'IN_TRANSIT', driverId, stopId: stop.id }
            : shipment,
        ),
      );
      return true;
    },
    [applyBackendShipment, backendMode, drivers, enterMockMode, selectedCity, setBackendError, unassignedOrders],
  );

  const completeStopWithPOD = useCallback(
    async (driverId: string, stopId: string, otpOrSignature: string): Promise<boolean> => {
      const evidence = otpOrSignature.trim();
      const method = evidence === '1234' || evidence === '123456'
        ? 'OTP'
        : evidence.startsWith('SIGNATURE:')
          ? 'SIGNATURE'
          : null;
      const driver = drivers.find((candidate) => candidate.id === driverId);
      const stop = driver?.stops.find((candidate) => candidate.id === stopId);
      if (!method || !driver || !stop || stop.status === 'DELIVERED') return false;

      if (backendMode === 'live') {
        if (method !== 'OTP' || !/^\d{6}$/.test(evidence)) {
          throw new Error('Live proof of delivery requires the customer’s 6-digit OTP.');
        }
        try {
          applyBackendShipment(await shipmentsApi.deliver(stopId, evidence));
          return true;
        } catch (error) {
          if (!isBackendUnavailable(error)) {
            setBackendError(getApiErrorMessage(error));
            throw error;
          }
          enterMockMode(!hasLoadedLiveData.current);
        }
      }

      const pod: NonNullable<DeliveryStop['proofOfDelivery']> = {
        method,
        submittedAt: new Date().toISOString(),
        ...(method === 'SIGNATURE' ? { reference: evidence.slice('SIGNATURE:'.length).trim() } : {}),
      };
      setDrivers((current) =>
        current.map((candidate) =>
          candidate.id !== driverId
            ? candidate
            : {
                ...candidate,
                stops: candidate.stops.map((candidateStop) =>
                  candidateStop.id === stopId
                    ? { ...candidateStop, status: 'DELIVERED', proofOfDelivery: pod }
                    : candidateStop.status === 'PENDING' &&
                        candidateStop.sequence === stop.sequence + 1
                      ? { ...candidateStop, status: 'IN_TRANSIT' }
                      : candidateStop,
                ),
              },
        ),
      );
      setShipments((current) =>
        current.map((shipment) =>
          shipment.stopId === stopId || shipment.id === stopId
            ? { ...shipment, status: 'DELIVERED' }
            : shipment,
        ),
      );
      return true;
    },
    [applyBackendShipment, backendMode, drivers, enterMockMode, setBackendError],
  );

  const setDriverShiftStatus = useCallback((driverId: string, status: 'ON_DUTY' | 'ON_BREAK') => {
    setDrivers((current) =>
      current.map((driver) =>
        driver.id === driverId
          ? { ...driver, shiftStatus: status, status: status === 'ON_DUTY' ? 'ACTIVE' : 'IDLE' }
          : driver,
      ),
    );
  }, []);

  const toggleSimulation = useCallback(() => setIsSimulating((current) => !current), []);

  useEffect(() => {
    if (!isSimulating) return;
    let tick = 0;
    const timer = window.setInterval(() => {
      tick += 1;
      const updatedDrivers: Driver[] = [];
      const changedLocations: Array<{ driver: Driver; lat: number; lng: number }> = [];
      for (const [index, driver] of driversRef.current.entries()) {
        if (driver.status !== 'ACTIVE' || driver.shiftStatus === 'ON_BREAK') {
          updatedDrivers.push(driver);
          continue;
        }
        const phase = tick * 0.62 + index * 1.7;
        const lat = driver.currentLocation.lat + Math.sin(phase) * 0.00007;
        const lng = driver.currentLocation.lng + Math.cos(phase) * 0.00009;
        const updated = {
          ...driver,
          currentLocation: { lat, lng },
          distanceDrivenKm: (driver.distanceDrivenKm ?? 0) + 0.03,
        };
        updatedDrivers.push(updated);
        changedLocations.push({ driver: updated, lat, lng });
      }
      driversRef.current = updatedDrivers;
      setDrivers(updatedDrivers);
      if (backendMode !== 'live') return;

      for (const location of changedLocations) {
        if (currentUser?.role === 'DRIVER' && currentUser.driverId !== location.driver.id) continue;
        void driversApi.updateLocation(location.driver.id, location.lng, location.lat).catch((error: unknown) => {
          if (isBackendUnavailable(error)) enterMockMode(!hasLoadedLiveData.current);
          else setBackendError(getApiErrorMessage(error));
        });
      }
    }, 2200);
    return () => window.clearInterval(timer);
  }, [backendMode, currentUser, enterMockMode, isSimulating]);

  return (
    <FleetContext.Provider
      value={{
        currentUser,
        drivers,
        unassignedOrders,
        shipments,
        isSimulating,
        backendMode,
        backendError,
        analyticsSummary,
        selectedCity,
        setSelectedCity,
        showBoundaries,
        setShowBoundaries,
        login,
        signup,
        logout,
        switchDemoRole,
        createShipment,
        assignOrderToDriver,
        completeStopWithPOD,
        setDriverShiftStatus,
        toggleSimulation,
      }}
    >
      {children}
    </FleetContext.Provider>
  );
}

export function useFleet() {
  const context = useContext(FleetContext);
  if (!context) throw new Error('useFleet must be used within a FleetProvider.');
  return context;
}
