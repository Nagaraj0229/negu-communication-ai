import {
  Body,
  Controller,
  Delete,
  Get,
  Module,
  Patch,
  Res,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { updatePreferencesSchema, updateProfileSchema } from '@negu/validation';
import { CurrentUser, type AuthenticatedUser } from '../../common/auth.decorators';
import { ZodValidationPipe } from '../../common/zod-validation.pipe';
import { AuthModule, AuthService } from '../auth/auth.module';
import { PrismaService } from '../prisma/prisma.module';

@ApiTags('Users')
@ApiBearerAuth()
@Controller('users')
export class UsersController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly authService: AuthService,
  ) {}

  @Get('me')
  async getMe(@CurrentUser() user: AuthenticatedUser) {
    const record = await this.prisma.user.findUniqueOrThrow({
      where: { id: user.id },
      include: { profile: true, preference: true, streak: true, progress: true },
    });
    return {
      user: this.authService.toAuthUserDto(record),
      profile: record.profile,
      preferences: record.preference,
      streak: record.streak,
      progress: record.progress,
    };
  }

  @Patch('me')
  async updateProfile(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(updateProfileSchema))
    body: { fullName?: string; nativeLanguage?: string; bio?: string; timezone?: string },
  ) {
    return this.prisma.userProfile.upsert({
      where: { userId: user.id },
      update: body,
      create: { userId: user.id, ...body },
    });
  }

  @Get('preferences')
  async getPreferences(@CurrentUser() user: AuthenticatedUser) {
    return this.prisma.userPreference.upsert({
      where: { userId: user.id },
      update: {},
      create: { userId: user.id },
    });
  }

  @Patch('preferences')
  async updatePreferences(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(updatePreferencesSchema)) body: Record<string, unknown>,
  ) {
    return this.prisma.userPreference.upsert({
      where: { userId: user.id },
      update: body,
      create: { userId: user.id, ...body },
    });
  }

  @Delete('me')
  async deleteAccount(
    @CurrentUser() user: AuthenticatedUser,
    @Res({ passthrough: true }) res: Response,
  ) {
    // Hard delete cascades all personal learning data, AI conversations, and sessions
    await this.prisma.user.delete({ where: { id: user.id } });
    res.clearCookie('negu_access_token', { path: '/' });
    res.clearCookie('negu_refresh_token', { path: '/' });
    return { deleted: true };
  }
}

@Module({
  imports: [AuthModule],
  controllers: [UsersController],
})
export class UsersModule {}
