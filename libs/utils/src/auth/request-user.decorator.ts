import { createParamDecorator } from '@nestjs/common';

export const RequestUser = createParamDecorator((_: unknown, req) => {
   return req.user;
});
