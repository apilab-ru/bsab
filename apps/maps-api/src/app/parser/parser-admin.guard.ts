import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { type ParserAdminRequest } from './model-parser-admin-request';

@Injectable()
export class ParserAdminGuard implements CanActivate {
   canActivate(context: ExecutionContext): boolean {
      const { user } = context.switchToHttp().getRequest<ParserAdminRequest>();

      if (!user) return false;

      const adminIds = process.env.ADMIN_USER_IDS?.split(',') ?? [];

      return adminIds.some((id): boolean => id.trim() === String(user.id));
   }
}
