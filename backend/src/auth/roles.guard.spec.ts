import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RolesGuard } from './roles.guard.js';
import { UserRole } from '../users/user-role.enum.js';

describe('RolesGuard', () => {
  function context(role: UserRole | undefined) {
    return {
      getHandler: () => ({}),
      getClass: () => ({}),
      switchToHttp: () => ({
        getRequest: () => ({ user: role ? { id: 1, email: 'test@example.com', role } : undefined }),
      }),
    } as ExecutionContext;
  }

  it('allows a role included in the metadata', () => {
    const reflector = {
      getAllAndOverride: vi.fn(() => [UserRole.ADMIN]),
    } as unknown as Reflector;
    expect(new RolesGuard(reflector).canActivate(context(UserRole.ADMIN))).toBe(true);
  });

  it('rejects an insufficient role', () => {
    const reflector = {
      getAllAndOverride: vi.fn(() => [UserRole.ADMIN]),
    } as unknown as Reflector;
    expect(() =>
      new RolesGuard(reflector).canActivate(context(UserRole.GUEST)),
    ).toThrow(ForbiddenException);
  });

  it('allows endpoints without role metadata', () => {
    const reflector = {
      getAllAndOverride: vi.fn(() => undefined),
    } as unknown as Reflector;
    expect(new RolesGuard(reflector).canActivate(context(undefined))).toBe(true);
  });
});
