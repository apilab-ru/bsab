import { createParamDecorator, type ExecutionContext } from '@nestjs/common';

/**
 * Injects the user that the auth guard put on the HTTP request.
 */
export const RequestUser = createParamDecorator(
   (_: unknown, ctx: ExecutionContext) => ctx.switchToHttp().getRequest().user
);
