import { Injectable, Logger } from '@nestjs/common';
import { Connection, Repository } from 'typeorm';
import { SettingsEntity } from '../entites/settings.entity';

@Injectable()
export class SettingsService {
   private readonly logger = new Logger(SettingsService.name);
   private repository: Repository<SettingsEntity>;

   constructor(connection: Connection) {
      this.repository = connection.getRepository(SettingsEntity);
   }

   /**
    * Saves the settings. It writes a failed save to the log, so a caller does not have to wait.
    */
   updateSettings(id: string, data: unknown): Promise<void> {
      return this.repository
         .save({
            id,
            data,
         })
         .then(
            () => undefined,
            (error) =>
               this.logger.error(`Settings ${id} were not saved`, error?.stack)
         );
   }
}
