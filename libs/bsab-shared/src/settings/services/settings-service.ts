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

   updateSettings(id: string, data: unknown): void {
      this.repository
         .save({
            id,
            data,
         })
         .catch((error) =>
            this.logger.error(`Settings ${id} were not saved`, error?.stack)
         );
   }
}
