import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { AuthService } from './auth.service.js';
import { PasswordService } from './password.service.js';
import { UserRole } from '../users/user-role.enum.js';
import { User } from '../users/user.entity.js';

describe('AuthService', () => {
  function createService(existingUser: User | null = null) {
    const users = {
      findOne: vi.fn().mockResolvedValue(existingUser),
      create: vi.fn((value) => ({ id: 1, ...value })),
      save: vi.fn(async (value) => value),
    };
    const passwords = new PasswordService();
    const jwt = { sign: vi.fn(() => 'signed-token') };
    const config = { get: vi.fn(() => undefined) };
    const service = new AuthService(users as never, passwords, jwt as never, config as never);
    return { service, users, passwords, jwt };
  }

  it('registers a guest and returns a token', async () => {
    const { service, jwt } = createService();
    const result = await service.register({
      name: 'Ana',
      email: 'ana@example.com',
      password: 'secret-123',
    });

    expect(result.user.role).toBe(UserRole.GUEST);
    expect(result.accessToken).toBe('signed-token');
    expect(jwt.sign).toHaveBeenCalled();
  });

  it('rejects duplicate registration', async () => {
    const existing = { id: 1, email: 'ana@example.com' };
    const { service } = createService(existing);

    await expect(
      service.register({
        name: 'Ana',
        email: 'ana@example.com',
        password: 'secret-123',
      }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('rejects invalid login credentials', async () => {
    const { service } = createService(null);

    await expect(
      service.login({ email: 'ana@example.com', password: 'secret-123' }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });
});
