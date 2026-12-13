import { createHash } from 'crypto';
import { DataSource } from 'typeorm';
import { UsersService } from '../src/app/users/services/users.service';
import { clearTables, createTestDataSource } from './test-db';

let dataSource: DataSource;
let service: UsersService;

beforeAll(async () => {
   dataSource = await createTestDataSource();
});

afterAll(() => dataSource?.destroy());

beforeEach(async () => {
   await clearTables(dataSource);
   service = new UsersService(dataSource);
});

describe('users', () => {
   it('logs in with an email in a different case', async () => {
      const user = await service.registration({
         name: 'Name',
         email: 'User@Example.com',
         password: 'secret',
      });

      const logged = await service.login({
         email: 'user@EXAMPLE.com',
         password: 'secret',
      });

      expect(logged.id).toBe(user.id);
      expect(logged.email).toBe('user@example.com');
   });

   it('finds an old email with upper-case letters', async () => {
      const hash = createHash('sha1').update('secret').digest('hex');

      await dataSource.query(
         `INSERT INTO users (name, email, password, token)
          VALUES ('Old', 'Old@Example.com', $1, 'token')`,
         [hash]
      );

      const logged = await service.login({
         email: 'old@example.com',
         password: 'secret',
      });

      expect(logged.name).toBe('Old');
   });

   it('does not register the same email two times', async () => {
      await service.registration({
         name: 'A',
         email: 'a@example.com',
         password: 'secret',
      });

      await expect(
         service.registration({
            name: 'B',
            email: 'A@example.com',
            password: 'other',
         })
      ).rejects.toThrow('userAlreadyExisted');
   });

   it('replaces the songs of the user', async () => {
      const songs = Array.from({ length: 2500 }, (_, index) => `song ${index}`);

      await service.updateUserSongs(['old'], 1);
      await service.updateUserSongs(songs, 1);

      const [{ count }] = await dataSource.query(
         'SELECT count(*)::int AS count FROM user_songs WHERE user_id = 1'
      );

      expect(count).toBe(songs.length);
   });
});
