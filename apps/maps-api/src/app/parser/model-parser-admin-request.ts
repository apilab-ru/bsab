import { type UserEntity } from '@bsab/shared/auth/entities/user.entity';

/** Request data used to check parser administrator access. */
export interface ParserAdminRequest {
   user?: Pick<UserEntity, 'id'>;
}
