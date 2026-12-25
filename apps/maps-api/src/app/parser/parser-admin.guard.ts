import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { type UserEntity } from '@bsab/shared/auth/entities/user.entity';

@Injectable()
export class ParserAdminGuard implements CanActivate {
   canActivate(context: ExecutionContext): boolean {
      const { user } = context
         .switchToHttp()
         .getRequest<{ user?: UserEntity }>();

      if (!user) return false;

      const adminIds = process.env.ADMIN_USER_IDS?.split(',') ?? [];

      return adminIds.some((id) => id.trim() === String(user.id));
   }
}
