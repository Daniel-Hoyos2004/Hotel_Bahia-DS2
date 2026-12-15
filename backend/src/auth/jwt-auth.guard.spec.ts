import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { JwtAuthGuard } from './jwt-auth.guard.js';
import { UserRole } from '../users/user-role.enum.js';

describe('JwtAuthGuard', () => {
  function contextWith(header?: string) {
    const request: { headers: { authorization?: string }; user?: unknown } = {
      headers: header ? { authorization: header } : {},
    };
    return {
      context: {
        switchToHttp: () => ({ getRequest: () => request }),
      } as ExecutionContext,
      request,
    };
  }

  it('rejects a missing token', async () => {
    const guard = new JwtAuthGuard({} as never);
    const { context } = contextWith();
    await expect(guard.canActivate(context)).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('maps the JWT subject to the authenticated user', async () => {
    const jwt = {
      verifyAsync: vi.fn().mockResolvedValue({
        sub: 7,
        email: 'ana@example.com',
        role: UserRole.GUEST,
      }),
    };
    const guard = new JwtAuthGuard(jwt as never);
    const { context, request } = contextWith('Bearer valid-token');

    await expect(guard.canActivate(context)).resolves.toBe(true);
    expect(request.user).toEqual({
      id: 7,
      email: 'ana@example.com',
      role: UserRole.GUEST,
    });
  });
});
