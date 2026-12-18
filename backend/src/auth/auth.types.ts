import type { UserRole } from '../common/domain.js';

export interface AuthenticatedUser {
  userId: string;
  email: string;
  role: UserRole;
  driverProfileId?: string;
}

export interface JwtPayload {
  sub: string;
  email: string;
  role: UserRole;
  driverProfileId?: string;
}
