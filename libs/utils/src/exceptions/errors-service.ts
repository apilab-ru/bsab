import { Injectable, Logger } from '@nestjs/common';
import { Connection, Repository } from 'typeorm';
import { ErrorEntity } from './entities/error.entity';
import { StringableObject } from './stringable-object';
import { FindManyOptions } from 'typeorm/find-options/FindManyOptions';
import { ObjectId } from 'typeorm/driver/mongodb/typings';
import { FindOptionsWhere } from 'typeorm/find-options/FindOptionsWhere';
import { DeleteResult } from 'typeorm/query-builder/result/DeleteResult';

@Injectable()
export class ErrorsService {
   private readonly logger = new Logger(ErrorsService.name);
   private repository: Repository<ErrorEntity>;

   constructor(connection: Connection) {
      this.repository = connection.getRepository(ErrorEntity);
   }

   addError(error: Error | object, data: unknown): void {
      if (!(error instanceof Error)) {
         error = new StringableObject(error);
      }

      const text = error.toString();

      this.repository
         .save({
            error: text,
            data: JSON.stringify(data),
         })
         .catch((saveError) =>
            this.logger.error(`Error was not saved: ${text}`, saveError?.stack)
         );
   }

   loadErrors(options?: FindManyOptions<ErrorEntity>): Promise<ErrorEntity[]> {
      return this.repository.find(options);
   }

   deleteErrors(
      criteria:
         | string
         | string[]
         | number
         | number[]
         | Date
         | Date[]
         | ObjectId
         | ObjectId[]
         | FindOptionsWhere<ErrorEntity>
   ): Promise<DeleteResult> {
      return this.repository.delete(criteria);
   }
}
