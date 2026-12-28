import { Test, TestingModule } from '@nestjs/testing';
import { ConflictException, UnauthorizedException, ForbiddenException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { AuthService } from './auth.service.js';
import { UsersService } from '../users/users.service.js';
import { hash, compare } from 'bcryptjs';

describe('AuthService', () => {
  let service: AuthService;
  let usersService: {
    findByEmail: ReturnType<typeof vi.fn>;
    create: ReturnType<typeof vi.fn>;
  };
  let jwtService: {
    signAsync: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    usersService = {
      findByEmail: vi.fn(),
      create: vi.fn(),
    };
    jwtService = {
      signAsync: vi.fn().mockResolvedValue('mock-jwt-token'),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: UsersService, useValue: usersService },
        { provide: JwtService, useValue: jwtService },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('register', () => {
    it('should successfully register a customer account', async () => {
      usersService.findByEmail.mockResolvedValue(null);
      usersService.create.mockResolvedValue({
        _id: 'user-id-123',
        name: 'John Doe',
        email: 'john@example.com',
        role: 'CUSTOMER',
        passwordHash: 'hashed-password',
      });

      const result = await service.register({
        name: 'John Doe',
        email: 'john@example.com',
        password: 'securePassword123',
        role: 'CUSTOMER',
      });

      expect(usersService.findByEmail).toHaveBeenCalledWith('john@example.com');
      expect(usersService.create).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'John Doe',
          email: 'john@example.com',
          role: 'CUSTOMER',
        }),
      );
      expect(result).toEqual({
        accessToken: 'mock-jwt-token',
        user: {
          id: 'user-id-123',
          name: 'John Doe',
          email: 'john@example.com',
          role: 'CUSTOMER',
        },
      });
    });

    it('should throw ForbiddenException if registration role is not CUSTOMER', async () => {
      await expect(
        service.register({
          name: 'Admin User',
          email: 'admin@example.com',
          password: 'securePassword123',
          role: 'MANAGER',
        }),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should throw ConflictException if email already exists', async () => {
      usersService.findByEmail.mockResolvedValue({
        _id: 'existing-id',
        email: 'john@example.com',
      });

      await expect(
        service.register({
          name: 'John Doe',
          email: 'john@example.com',
          password: 'securePassword123',
          role: 'CUSTOMER',
        }),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('login', () => {
    it('should successfully login with valid credentials', async () => {
      const passwordHash = await hash('securePassword123', 10);
      usersService.findByEmail.mockResolvedValue({
        _id: 'user-id-123',
        name: 'John Doe',
        email: 'john@example.com',
        role: 'CUSTOMER',
        passwordHash,
      });

      const result = await service.login('john@example.com', 'securePassword123');

      expect(result).toEqual({
        accessToken: 'mock-jwt-token',
        user: {
          id: 'user-id-123',
          name: 'John Doe',
          email: 'john@example.com',
          role: 'CUSTOMER',
        },
      });
    });

    it('should throw UnauthorizedException on invalid email', async () => {
      usersService.findByEmail.mockResolvedValue(null);

      await expect(service.login('unknown@example.com', 'password')).rejects.toThrow(
        UnauthorizedException,
      );
    });

    it('should throw UnauthorizedException on invalid password', async () => {
      const passwordHash = await hash('correctPassword', 10);
      usersService.findByEmail.mockResolvedValue({
        _id: 'user-id-123',
        name: 'John Doe',
        email: 'john@example.com',
        role: 'CUSTOMER',
        passwordHash,
      });

      await expect(service.login('john@example.com', 'wrongPassword')).rejects.toThrow(
        UnauthorizedException,
      );
    });
  });
});
