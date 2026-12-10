import { type UserRegParams } from '@bsab/api/user/user';
import { type Connection } from 'typeorm';
import { UsersService } from './users.service';

describe('UsersService', () => {
   it('registers a user without the extra fields and does not return the password hash', async () => {
      const save = jest.fn(async (user) => ({ id: 7, ...user }));
      const repository = { findOneBy: async () => null, save };
      const service = new UsersService({
         getRepository: () => repository,
      } as unknown as Connection);

      const user = await service.registration({
         id: 1,
         name: 'Name',
         email: 'a@example.com',
         password: 'secret',
      } as UserRegParams);

      expect(save.mock.calls[0][0]).not.toHaveProperty('id');
      expect(user).toEqual({
         id: 7,
         name: 'Name',
         email: 'a@example.com',
         token: expect.any(String),
      });
   });
});
