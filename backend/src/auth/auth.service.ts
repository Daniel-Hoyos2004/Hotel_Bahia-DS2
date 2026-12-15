import {
  ConflictException,
  Injectable,
  OnModuleInit,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../users/user.entity.js';
import { UserRole } from '../users/user-role.enum.js';
import { LoginDto } from './dto/login.dto.js';
import { RegisterDto } from './dto/register.dto.js';
import { PasswordService } from './password.service.js';

export type AuthResponse = {
  accessToken: string;
  user: { id: number; name: string; email: string; role: UserRole };
};

@Injectable()
export class AuthService implements OnModuleInit {
  constructor(
    @InjectRepository(User) private readonly users: Repository<User>,
    private readonly passwords: PasswordService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  async onModuleInit(): Promise<void> {
    await this.seedUser(
      this.config.get<string>('SEED_ADMIN_EMAIL'),
      this.config.get<string>('SEED_ADMIN_PASSWORD'),
      'Administrador',
      UserRole.ADMIN,
    );
    await this.seedUser(
      this.config.get<string>('SEED_RECEPTIONIST_EMAIL'),
      this.config.get<string>('SEED_RECEPTIONIST_PASSWORD'),
      'Recepcionista',
      UserRole.RECEPTIONIST,
    );
    await this.seedUser(
      this.config.get<string>('SEED_GUEST_EMAIL'),
      this.config.get<string>('SEED_GUEST_PASSWORD'),
      'Huésped',
      UserRole.GUEST,
    );
  }

  async register(dto: RegisterDto): Promise<AuthResponse> {
    const email = dto.email.trim().toLowerCase();
    const existing = await this.users.findOne({ where: { email } });
    if (existing) throw new ConflictException('El correo ya está registrado');

    const user = this.users.create({
      name: dto.name.trim(),
      email,
      passwordHash: this.passwords.hash(dto.password),
      role: UserRole.GUEST,
    });
    await this.users.save(user);
    return this.buildResponse(user);
  }

  async login(dto: LoginDto): Promise<AuthResponse> {
    const email = dto.email.trim().toLowerCase();
    const user = await this.users.findOne({ where: { email } });
    if (!user || !this.passwords.verify(dto.password, user.passwordHash)) {
      throw new UnauthorizedException('Credenciales inválidas');
    }
    return this.buildResponse(user);
  }

  async findById(id: number): Promise<User | null> {
    return this.users.findOne({ where: { id } });
  }

  private buildResponse(user: User): AuthResponse {
    const accessToken = this.jwt.sign({
      sub: user.id,
      email: user.email,
      role: user.role,
    });
    return {
      accessToken,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    };
  }

  private async seedUser(
    email: string | undefined,
    password: string | undefined,
    name: string,
    role: UserRole,
  ): Promise<void> {
    if (!email || !password) return;
    const normalizedEmail = email.trim().toLowerCase();
    const existing = await this.users.findOne({ where: { email: normalizedEmail } });
    if (existing) return;
    await this.users.save(
      this.users.create({
        name,
        email: normalizedEmail,
        passwordHash: this.passwords.hash(password),
        role,
      }),
    );
  }
}
