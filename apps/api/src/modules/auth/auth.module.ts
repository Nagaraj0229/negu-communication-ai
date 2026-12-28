import crypto from 'node:crypto';
import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Injectable,
  Module,
  Param,
  Post,
  Req,
  Res,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import argon2 from 'argon2';
import type { Request, Response } from 'express';
import {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
} from '@negu/validation';
import type { AuthUserDto, UserRole } from '@negu/shared-types';
import { CurrentUser, Public, type AuthenticatedUser } from '../../common/auth.decorators';
import { ZodValidationPipe } from '../../common/zod-validation.pipe';
import { PrismaService } from '../prisma/prisma.module';
import { JwtAuthGuard, RolesGuard } from './auth.guards';

const ACCESS_COOKIE = 'negu_access_token';
const REFRESH_COOKIE = 'negu_refresh_token';

function hashToken(raw: string): string {
  return crypto.createHash('sha256').update(raw).digest('hex');
}

function generateOpaqueToken(): string {
  return crypto.randomBytes(40).toString('hex');
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
  ) {}

  toAuthUserDto(user: {
    id: string;
    email: string;
    role: string;
    createdAt: Date;
    profile: {
      fullName: string | null;
      onboardingCompleted: boolean;
      currentLevel: string;
      timezone: string;
    } | null;
    preference: {
      accentPreference: string;
      explanationLanguage: string;
      theme: string;
    } | null;
  }): AuthUserDto {
    return {
      id: user.id,
      email: user.email,
      role: user.role as UserRole,
      fullName: user.profile?.fullName ?? null,
      onboardingCompleted: user.profile?.onboardingCompleted ?? false,
      currentLevel: (user.profile?.currentLevel ?? 'ABSOLUTE_BEGINNER') as AuthUserDto['currentLevel'],
      accentPreference: (user.preference?.accentPreference ?? 'en-IN') as AuthUserDto['accentPreference'],
      explanationLanguage: (user.preference?.explanationLanguage ?? 'ta-en') as AuthUserDto['explanationLanguage'],
      timezone: user.profile?.timezone ?? 'Asia/Kolkata',
      theme: (user.preference?.theme ?? 'system') as AuthUserDto['theme'],
      createdAt: user.createdAt.toISOString(),
    };
  }

  private getCookieOptions(maxAgeMs: number) {
    const isSecure = this.config.get<string>('COOKIE_SECURE') === 'true';
    return {
      httpOnly: true,
      secure: isSecure,
      sameSite: 'lax' as const,
      path: '/',
      maxAge: maxAgeMs,
    };
  }

  async issueTokens(params: {
    userId: string;
    email: string;
    role: UserRole;
    sessionId: string;
    res: Response;
  }) {
    const accessSecret = this.config.getOrThrow<string>('JWT_ACCESS_SECRET');
    const accessToken = await this.jwtService.signAsync(
      { sub: params.userId, email: params.email, role: params.role, sid: params.sessionId },
      { secret: accessSecret, expiresIn: '15m' },
    );

    const rawRefresh = generateOpaqueToken();
    const refreshExpiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    const refreshRecord = await this.prisma.refreshToken.create({
      data: {
        userId: params.userId,
        sessionId: params.sessionId,
        tokenHash: hashToken(rawRefresh),
        expiresAt: refreshExpiresAt,
      },
    });

    params.res.cookie(ACCESS_COOKIE, accessToken, this.getCookieOptions(15 * 60 * 1000));
    params.res.cookie(REFRESH_COOKIE, rawRefresh, this.getCookieOptions(7 * 24 * 60 * 60 * 1000));

    return { accessToken, refreshTokenId: refreshRecord.id };
  }

  async register(
    dto: { email: string; password: string; fullName: string },
    req: Request,
    res: Response,
  ) {
    const existing = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (existing) {
      throw new ConflictException('An account with this email already exists');
    }

    const passwordHash = await argon2.hash(dto.password);
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    const user = await this.prisma.user.create({
      data: {
        email: dto.email,
        passwordHash,
        role: 'USER',
        profile: {
          create: {
            fullName: dto.fullName,
            nativeLanguage: 'Tamil',
            currentLevel: 'ABSOLUTE_BEGINNER',
            onboardingCompleted: false,
          },
        },
        preference: { create: {} },
        progress: { create: {} },
        streak: { create: {} },
        sessions: {
          create: {
            userAgent: req.headers['user-agent']?.slice(0, 250) ?? null,
            ipAddress: req.ip ?? null,
            expiresAt,
          },
        },
      },
      include: { profile: true, preference: true, sessions: true },
    });

    const sessionId = user.sessions[0].id;
    const { accessToken } = await this.issueTokens({
      userId: user.id,
      email: user.email,
      role: 'USER',
      sessionId,
      res,
    });

    await this.prisma.auditLog.create({
      data: { userId: user.id, action: 'USER_REGISTERED', ipAddress: req.ip ?? null },
    });

    return { user: this.toAuthUserDto(user), accessToken };
  }

  async login(dto: { email: string; password: string }, req: Request, res: Response) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
      include: { profile: true, preference: true },
    });

    if (!user || !user.isActive || user.deletedAt) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const valid = await argon2.verify(user.passwordHash, dto.password);
    if (!valid) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const session = await this.prisma.userSession.create({
      data: {
        userId: user.id,
        userAgent: req.headers['user-agent']?.slice(0, 250) ?? null,
        ipAddress: req.ip ?? null,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      },
    });

    const { accessToken } = await this.issueTokens({
      userId: user.id,
      email: user.email,
      role: user.role as UserRole,
      sessionId: session.id,
      res,
    });

    await this.prisma.auditLog.create({
      data: { userId: user.id, action: 'USER_LOGIN', ipAddress: req.ip ?? null },
    });

    return { user: this.toAuthUserDto(user), accessToken };
  }

  async refresh(req: Request, res: Response) {
    const rawRefresh = req.cookies?.[REFRESH_COOKIE] as string | undefined;
    if (!rawRefresh) {
      throw new UnauthorizedException('Refresh token missing');
    }

    const tokenHash = hashToken(rawRefresh);
    const existing = await this.prisma.refreshToken.findUnique({
      where: { tokenHash },
      include: { user: { include: { profile: true, preference: true } }, session: true },
    });

    if (
      !existing ||
      existing.expiresAt < new Date() ||
      existing.session.revokedAt ||
      !existing.user.isActive ||
      existing.user.deletedAt
    ) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    // Reuse detection: if an already-revoked token is presented, revoke the entire session
    if (existing.revokedAt) {
      await this.prisma.userSession.update({
        where: { id: existing.sessionId },
        data: { revokedAt: new Date() },
      });
      res.clearCookie(ACCESS_COOKIE, { path: '/' });
      res.clearCookie(REFRESH_COOKIE, { path: '/' });
      throw new UnauthorizedException('Refresh token reuse detected. Please log in again.');
    }

    const { accessToken, refreshTokenId } = await this.issueTokens({
      userId: existing.user.id,
      email: existing.user.email,
      role: existing.user.role as UserRole,
      sessionId: existing.sessionId,
      res,
    });

    await this.prisma.refreshToken.update({
      where: { id: existing.id },
      data: { revokedAt: new Date(), replacedByTokenId: refreshTokenId },
    });

    return { user: this.toAuthUserDto(existing.user), accessToken };
  }

  async logout(user: AuthenticatedUser | undefined, res: Response) {
    if (user?.sessionId) {
      await this.prisma.userSession.updateMany({
        where: { id: user.sessionId, userId: user.id },
        data: { revokedAt: new Date() },
      });
      await this.prisma.refreshToken.updateMany({
        where: { sessionId: user.sessionId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    }
    res.clearCookie(ACCESS_COOKIE, { path: '/' });
    res.clearCookie(REFRESH_COOKIE, { path: '/' });
    return { success: true };
  }

  async forgotPassword(email: string) {
    const user = await this.prisma.user.findUnique({ where: { email } });
    // Always return generic success message to prevent account enumeration
    if (!user || user.deletedAt) {
      return { message: 'If that email exists, a password reset link has been prepared.' };
    }

    const rawToken = generateOpaqueToken();
    await this.prisma.passwordResetToken.create({
      data: {
        userId: user.id,
        tokenHash: hashToken(rawToken),
        expiresAt: new Date(Date.now() + 60 * 60 * 1000),
      },
    });

    // In local dev without SMTP, return dev token hint only when explicitly non-production
    return {
      message: 'If that email exists, a password reset link has been prepared.',
      ...(this.config.get('NODE_ENV') === 'development'
        ? { devResetNote: 'Configure Mailpit SMTP (port 1025) to inspect reset emails.' }
        : {}),
    };
  }

  async resetPassword(token: string, newPassword: string) {
    const tokenHash = hashToken(token);
    const record = await this.prisma.passwordResetToken.findUnique({ where: { tokenHash } });
    if (!record || record.usedAt || record.expiresAt < new Date()) {
      throw new BadRequestException('Invalid or expired password reset token');
    }

    const passwordHash = await argon2.hash(newPassword);
    await this.prisma.$transaction([
      this.prisma.user.update({ where: { id: record.userId }, data: { passwordHash } }),
      this.prisma.passwordResetToken.update({ where: { id: record.id }, data: { usedAt: new Date() } }),
      this.prisma.userSession.updateMany({
        where: { userId: record.userId, revokedAt: null },
        data: { revokedAt: new Date() },
      }),
    ]);

    return { message: 'Password updated successfully. Please log in again.' };
  }

  async listSessions(userId: string) {
    return this.prisma.userSession.findMany({
      where: { userId, revokedAt: null, expiresAt: { gt: new Date() } },
      select: { id: true, userAgent: true, ipAddress: true, createdAt: true, expiresAt: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async revokeSession(userId: string, sessionId: string) {
    await this.prisma.userSession.updateMany({
      where: { id: sessionId, userId },
      data: { revokedAt: new Date() },
    });
    return { success: true };
  }
}

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @Throttle({ default: { limit: 15, ttl: 60000 } })
  @Post('register')
  register(
    @Body(new ZodValidationPipe(registerSchema)) body: { email: string; password: string; fullName: string },
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    return this.authService.register(body, req, res);
  }

  @Public()
  @Throttle({ default: { limit: 15, ttl: 60000 } })
  @HttpCode(HttpStatus.OK)
  @Post('login')
  login(
    @Body(new ZodValidationPipe(loginSchema)) body: { email: string; password: string },
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    return this.authService.login(body, req, res);
  }

  @Public()
  @HttpCode(HttpStatus.OK)
  @Post('refresh')
  refresh(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    return this.authService.refresh(req, res);
  }

  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @Post('logout')
  logout(@CurrentUser() user: AuthenticatedUser, @Res({ passthrough: true }) res: Response) {
    return this.authService.logout(user, res);
  }

  @Public()
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @HttpCode(HttpStatus.OK)
  @Post('forgot-password')
  forgotPassword(@Body(new ZodValidationPipe(forgotPasswordSchema)) body: { email: string }) {
    return this.authService.forgotPassword(body.email);
  }

  @Public()
  @HttpCode(HttpStatus.OK)
  @Post('reset-password')
  resetPassword(
    @Body(new ZodValidationPipe(resetPasswordSchema)) body: { token: string; password: string },
  ) {
    return this.authService.resetPassword(body.token, body.password);
  }

  @ApiBearerAuth()
  @Get('sessions')
  listSessions(@CurrentUser() user: AuthenticatedUser) {
    return this.authService.listSessions(user.id);
  }

  @ApiBearerAuth()
  @Delete('sessions/:id')
  revokeSession(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.authService.revokeSession(user.id, id);
  }
}

@Module({
  imports: [JwtModule.register({})],
  controllers: [AuthController],
  providers: [AuthService, JwtAuthGuard, RolesGuard],
  exports: [AuthService, JwtModule, JwtAuthGuard, RolesGuard],
})
export class AuthModule {}
