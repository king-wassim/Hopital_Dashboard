import { Injectable, OnModuleInit, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { compare, hash } from 'bcryptjs';
import { Repository } from 'typeorm';
import { AccessTokenPayload } from './auth.types';
import { LoginDto } from './dto/login.dto';
import { HospitalEntity } from './hospital.entity';
import { UserEntity } from './user.entity';

const DEFAULT_HOSPITALS = [
  { id: 'HOSP_A', name: 'Hospital A' },
  { id: 'HOSP_B', name: 'Hospital B' },
  { id: 'HOSP_C', name: 'Hospital C' },
];

const DEFAULT_USERS = [
  { email: 'admin.a@hospital.local', hospitalId: 'HOSP_A', password: 'Passw0rdA!', role: 'admin' },
  { email: 'admin.b@hospital.local', hospitalId: 'HOSP_B', password: 'Passw0rdB!', role: 'admin' },
  { email: 'admin.c@hospital.local', hospitalId: 'HOSP_C', password: 'Passw0rdC!', role: 'admin' },
];

@Injectable()
export class AuthService implements OnModuleInit {
  constructor(
    @InjectRepository(UserEntity)
    private readonly userRepository: Repository<UserEntity>,
    @InjectRepository(HospitalEntity)
    private readonly hospitalRepository: Repository<HospitalEntity>,
    private readonly jwtService: JwtService,
  ) {}

  async onModuleInit(): Promise<void> {
    for (const hospital of DEFAULT_HOSPITALS) {
      const existing = await this.hospitalRepository.findOne({ where: { id: hospital.id } });
      if (!existing) {
        const created = this.hospitalRepository.create(hospital);
        await this.hospitalRepository.save(created);
      }
    }

    for (const seededUser of DEFAULT_USERS) {
      const existing = await this.userRepository.findOne({
        where: {
          email: seededUser.email,
          hospitalId: seededUser.hospitalId,
        },
      });

      if (!existing) {
        const passwordHash = await hash(seededUser.password, 10);
        const user = this.userRepository.create({
          email: seededUser.email,
          hospitalId: seededUser.hospitalId,
          passwordHash,
          role: seededUser.role,
        });
        await this.userRepository.save(user);
      }
    }
  }

  async login(dto: LoginDto): Promise<{ accessToken: string; user: { email: string; hospitalId: string; role: string } }> {
    const hospitalId = dto.hospitalId.trim().toUpperCase();
    const email = dto.email.trim().toLowerCase();

    const user = await this.userRepository.findOne({
      where: {
        email,
        hospitalId,
      },
    });

    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const isValidPassword = await compare(dto.password, user.passwordHash);
    if (!isValidPassword) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const payload: AccessTokenPayload = {
      sub: user.id,
      email: user.email,
      hospitalId: user.hospitalId,
      role: user.role,
    };

    const accessToken = await this.jwtService.signAsync(payload);

    return {
      accessToken,
      user: {
        email: user.email,
        hospitalId: user.hospitalId,
        role: user.role,
      },
    };
  }
}
