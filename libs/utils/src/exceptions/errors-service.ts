import { Injectable, Logger } from '@nestjs/common';
import { Connection, LessThan, Repository } from 'typeorm';
import { ErrorEntity } from './entities/error.entity';
import { StringableObject } from './stringable-object';

@Injectable()
export class ErrorsService {
   private readonly logger = new Logger(ErrorsService.name);
   private repository: Repository<ErrorEntity>;

   constructor(connection: Connection) {
      this.repository = connection.getRepository(ErrorEntity);
   }

   /**
    * Saves an error. It writes a failed save to the log, so a caller does not have to wait.
    */
   addError(error: Error | object, data: unknown): Promise<void> {
      if (!(error instanceof Error)) {
         error = new StringableObject(error);
      }

      const text = error.toString();

      return this.repository
         .save({
            error: text,
            data: JSON.stringify(data),
         })
         .then(
            () => undefined,
            (saveError) =>
               this.logger.error(
                  `Error was not saved: ${text}`,
                  saveError?.stack
               )
         );
   }

   /**
    * Deletes the errors that are older than the given number of days. Returns the number of deleted rows.
    */
   async deleteOlderThan(days: number): Promise<number> {
      const date = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
      const result = await this.repository.delete({ date: LessThan(date) });

      return result.affected ?? 0;
   }
}
