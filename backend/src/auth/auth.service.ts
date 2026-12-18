import { ConflictException, ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { compare, hash } from 'bcryptjs';
import type { UserRole } from '../common/domain.js';
import { UsersService } from '../users/users.service.js';
import type { UserDocument } from '../users/user.schema.js';
import type { JwtPayload } from './auth.types.js';
import type { RegisterDto } from './dto/register.dto.js';

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  driverProfileId?: string;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
  ) {}

  async register(input: RegisterDto): Promise<{ accessToken: string; user: PublicUser }> {
    if (input.role && input.role !== 'CUSTOMER') {
      throw new ForbiddenException('Only customer accounts can be self-registered.');
    }
    if (await this.usersService.findByEmail(input.email)) {
      throw new ConflictException('An account with this email already exists.');
    }
    const user = await this.usersService.create({
      name: input.name,
      email: input.email,
      passwordHash: await hash(input.password, 12),
      role: 'CUSTOMER',
    });
    return this.issueToken(user);
  }

  async login(email: string, password: string): Promise<{ accessToken: string; user: PublicUser }> {
    const user = await this.usersService.findByEmail(email);
    if (!user || !(await compare(password, user.passwordHash))) {
      throw new UnauthorizedException('Email or password is incorrect.');
    }
    return this.issueToken(user);
  }

  private async issueToken(user: UserDocument): Promise<{ accessToken: string; user: PublicUser }> {
    const userId = user._id.toString();
    const payload: JwtPayload = {
      sub: userId,
      email: user.email,
      role: user.role,
      ...(user.driverProfileId ? { driverProfileId: user.driverProfileId.toString() } : {}),
    };
    const publicUser: PublicUser = {
      id: userId,
      name: user.name,
      email: user.email,
      role: user.role,
      ...(user.driverProfileId ? { driverProfileId: user.driverProfileId.toString() } : {}),
    };
    return { accessToken: await this.jwtService.signAsync(payload), user: publicUser };
  }
}
