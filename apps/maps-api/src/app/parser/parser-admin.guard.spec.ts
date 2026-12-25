import { ExecutionContextHost } from '@nestjs/core/helpers/execution-context-host';
import { ParserAdminGuard } from './parser-admin.guard';

describe('ParserAdminGuard', (): void => {
   const previousAdminIds = process.env.ADMIN_USER_IDS;

   afterEach((): void => {
      if (previousAdminIds === undefined) {
         delete process.env.ADMIN_USER_IDS;
      } else {
         process.env.ADMIN_USER_IDS = previousAdminIds;
      }
   });

   it.each([
      { adminIds: '3, 17', user: { id: 17 }, allowed: true },
      { adminIds: '3, 17', user: { id: 7 }, allowed: false },
      { adminIds: '', user: { id: 17 }, allowed: false },
      { adminIds: undefined, user: { id: 17 }, allowed: false },
      { adminIds: '3, 17', user: undefined, allowed: false },
   ])(
      'returns $allowed for user $user with list $adminIds',
      (testCase): void => {
         if (testCase.adminIds === undefined) {
            delete process.env.ADMIN_USER_IDS;
         } else {
            process.env.ADMIN_USER_IDS = testCase.adminIds;
         }

         const context = new ExecutionContextHost([{ user: testCase.user }]);

         expect(new ParserAdminGuard().canActivate(context)).toBe(
            testCase.allowed
         );
      }
   );
});
