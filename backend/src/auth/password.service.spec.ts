import { PasswordService } from './password.service.js';

describe('PasswordService', () => {
  const passwords = new PasswordService();

  it('hashes and verifies a password', () => {
    const hash = passwords.hash('secret-123');
    expect(hash).not.toBe('secret-123');
    expect(passwords.verify('secret-123', hash)).toBe(true);
  });

  it('rejects an incorrect password', () => {
    const hash = passwords.hash('secret-123');
    expect(passwords.verify('incorrect', hash)).toBe(false);
  });
});
