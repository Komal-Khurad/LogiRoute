import axios from 'axios';
import type { AxiosError, InternalAxiosRequestConfig } from 'axios';
import type { UserRole } from '../context/FleetContext';
import type {
  AnalyticsSummary,
  BackendAuthResponse,
  BackendDriver,
  BackendShipment,
  CreateShipmentPayload,
} from '../types/backend';
import type { City } from '../types/fleet';

export const AUTH_TOKEN_KEY = 'logiroute_token';
export const AUTH_USER_KEY = 'logiroute_user';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = localStorage.getItem(AUTH_TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export function isBackendUnavailable(error: unknown): boolean {
  if (!axios.isAxiosError(error)) return false;
  const networkError = error as AxiosError;
  return !networkError.response;
}

export function getApiErrorMessage(error: unknown): string {
  if (axios.isAxiosError<{ message?: string | string[] }>(error)) {
    const message = error.response?.data?.message;
    if (Array.isArray(message)) return message.join(' ');
    if (typeof message === 'string') return message;
  }
  return error instanceof Error ? error.message : 'The request could not be completed.';
}

export const authApi = {
  async login(email: string, password: string): Promise<BackendAuthResponse> {
    const { data } = await api.post<BackendAuthResponse>('/auth/login', { email, password });
    return data;
  },

  async register(
    name: string,
    email: string,
    password: string,
    role: UserRole,
  ): Promise<BackendAuthResponse> {
    const { data } = await api.post<BackendAuthResponse>('/auth/register', {
      name,
      email,
      password,
      role,
    });
    return data;
  },
};

export const driversApi = {
  async getByCity(city: City): Promise<BackendDriver[]> {
    const { data } = await api.get<BackendDriver[]>('/drivers', { params: { city } });
    return data;
  },

  async getEligible(city: City, lng: number, lat: number): Promise<BackendDriver[]> {
    const { data } = await api.get<BackendDriver[]>('/drivers/eligible', {
      params: { city, lng, lat },
    });
    return data;
  },

  async updateLocation(driverId: string, lng: number, lat: number): Promise<BackendDriver> {
    const { data } = await api.patch<BackendDriver>(`/drivers/${driverId}/location`, { lng, lat });
    return data;
  },
};

export const shipmentsApi = {
  async getByCity(city: City): Promise<BackendShipment[]> {
    const { data } = await api.get<BackendShipment[]>('/shipments', { params: { city } });
    return data;
  },

  async create(payload: CreateShipmentPayload): Promise<BackendShipment> {
    const { data } = await api.post<BackendShipment>('/shipments', payload);
    return data;
  },

  async assign(shipmentId: string, driverId: string): Promise<BackendShipment> {
    const { data } = await api.patch<BackendShipment>(`/shipments/${shipmentId}/assign`, { driverId });
    return data;
  },

  async deliver(shipmentId: string, otp: string): Promise<BackendShipment> {
    const { data } = await api.patch<BackendShipment>(`/shipments/${shipmentId}/deliver`, { otp });
    return data;
  },
};

export const analyticsApi = {
  async getSummary(city: City): Promise<AnalyticsSummary> {
    const { data } = await api.get<AnalyticsSummary>('/analytics/summary', { params: { city } });
    return data;
  },
};
