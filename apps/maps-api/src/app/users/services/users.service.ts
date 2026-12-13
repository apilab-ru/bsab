import { Injectable } from '@nestjs/common';
import { Connection, QueryFailedError, Raw, Repository } from 'typeorm';
import { UserSongsEntity } from '../entites/user-songs.entity';
import { UserArtistEntity } from '../entites/user-artist.entity';
import { User, UserAuthParams, UserRegParams } from '@bsab/api/user/user';
import { UserEntity } from '@bsab/shared/auth/entities/user.entity';
import * as crypto from 'crypto';

/** The maximum number of rows in one insert. */
const SAVE_CHUNK_SIZE = 1000;

/** The PostgreSQL error code of a unique index violation. */
const UNIQUE_VIOLATION = '23505';

/**
 * Makes the stored form of an email: no spaces at the ends and lower case.
 */
function normalizeEmail(email: string): string {
   return email.trim().toLowerCase();
}

/**
 * Makes a condition that compares the email without case. Old rows can have upper-case letters.
 */
function emailEquals(email: string) {
   return Raw((alias) => `lower(${alias}) = :email`, { email });
}

@Injectable()
export class UsersService {
   private repositorySongs: Repository<UserSongsEntity>;
   private repositoryArtists: Repository<UserArtistEntity>;
   private repositoryUser: Repository<UserEntity>;

   constructor(connection: Connection) {
      this.repositorySongs = connection.getRepository(UserSongsEntity);
      this.repositoryArtists = connection.getRepository(UserArtistEntity);
      this.repositoryUser = connection.getRepository(UserEntity);
   }

   async updateUserSongs(
      songs: string[],
      userId: number
   ): Promise<UserSongsEntity[]> {
      await this.repositorySongs
         .createQueryBuilder()
         .delete()
         .where('user_id = :userId', { userId })
         .execute();

      const songsList = songs.map((song) => ({
         user_id: userId,
         song,
      }));

      return this.repositorySongs.save(songsList, { chunk: SAVE_CHUNK_SIZE });
   }

   async updateUserArtists(
      artists: string[],
      userId: number
   ): Promise<UserArtistEntity[]> {
      await this.repositoryArtists
         .createQueryBuilder()
         .delete()
         .where('user_id = :userId', { userId })
         .execute();

      const entityList: Partial<UserArtistEntity>[] = artists.map((artist) => ({
         user_id: userId,
         artist,
      }));

      return this.repositoryArtists.save(entityList, {
         chunk: SAVE_CHUNK_SIZE,
      });
   }

   async registration({ name, email, password }: UserRegParams): Promise<User> {
      if (!email || !password) {
         throw new Error('notFillData');
      }

      const storedEmail = normalizeEmail(email);

      return this.repositoryUser
         .findOneBy({
            email: emailEquals(storedEmail),
         })
         .then((user) => {
            if (user) {
               throw new Error('userAlreadyExisted');
            }

            // Do not save other fields of the request. An `id` would overwrite an existing user.
            return this.repositoryUser.save({
               name,
               email: storedEmail,
               password: this.passwordHash(password),
               token: this.generateToken(),
            });
         })
         .catch((error) => {
            // A parallel registration with the same email.
            if (
               error instanceof QueryFailedError &&
               error.driverError?.code === UNIQUE_VIOLATION
            ) {
               throw new Error('userAlreadyExisted');
            }

            throw error;
         })
         .then((user) => this.toUser(user));
   }

   async login({ email, password }: UserAuthParams): Promise<User> {
      if (!email || !password) {
         throw new Error('notFillData');
      }

      return this.repositoryUser
         .findOneBy({
            email: emailEquals(normalizeEmail(email)),
            password: this.passwordHash(password),
         })
         .then((user) => {
            if (!user) {
               throw new Error('notFound');
            }

            if (user.token) {
               return user;
            }

            user.token = this.generateToken();

            return this.repositoryUser.save(user);
         })
         .then((user) => this.toUser(user));
   }

   /**
    * Returns the public fields of a user. The password hash must not leave the server.
    */
   private toUser({ id, name, email, token }: UserEntity): User {
      return { id, name, email, token };
   }

   private passwordHash(password: string): string {
      const shasum = crypto.createHash('sha1');
      shasum.update(password);

      return shasum.digest('hex');
   }

   // TODO share this code

   private generateToken(): string {
      return this.makeRandomString(22);
   }

   private makeRandomString(length): string {
      let result = '';
      const characters =
         'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
      const charactersLength = characters.length;
      for (let i = 0; i < length; i++) {
         result += characters.charAt(
            Math.floor(Math.random() * charactersLength)
         );
      }

      return result;
   }
}
