import { ApiBearerAuth, ApiQuery, ApiTags } from '@nestjs/swagger';
import { Controller, Get, Logger, Query, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ParserBeatSaverService } from './services/parser-beat-saver.service';
import { SettingsService } from '@bsab/shared/settings/services/settings-service';
import { Cron } from '@nestjs/schedule';
import { environment } from '../../environments/environment';
import { SongsService } from './services/songs-service';
import { firstValueFrom, map } from 'rxjs';
import { BeatLeaderService } from './services/beat-leader.service';
import { ErrorsService } from '@utils/exceptions/errors-service';
import { ParserAdminGuard } from './parser-admin.guard';

/** The errors table keeps the rows of the last 30 days. */
const ERRORS_KEEP_DAYS = 30;

@ApiTags('parser')
@ApiBearerAuth()
@UseGuards(AuthGuard(), ParserAdminGuard)
@Controller('parser')
export class ParserController {
   private readonly logger = new Logger(ParserController.name);
   private parsingStopped = false;
   private lastMetaParsed = {};

   constructor(
      private parserService: ParserBeatSaverService,
      private songsService: SongsService,
      private beatLeaderService: BeatLeaderService,
      private settingsService: SettingsService,
      private errorsService: ErrorsService
   ) {}

   @Cron('0 23 22 * * *')
   parserBeatReload() {
      return this.parserBeat({ page: 0, reload: 'true' });
   }

   @Cron('0 */15 * * * *')
   parserBeatNew() {
      return this.parserBeat({ page: 0, reload: 'false' });
   }

   @Get('beat')
   @ApiQuery({
      name: 'page',
      type: 'number',
      required: false,
   })
   @ApiQuery({
      name: 'reload',
      type: 'boolean',
      required: false,
   })
   parserBeat(@Query() params: { page?: number; reload?: string }): string {
      this.parsingStopped = false;
      const page = params?.page ? +params.page : 1;
      const reload = params?.reload === 'true' || false;

      this.lastMetaParsed = {
         date: new Date().toISOString(),
      };

      this.parserPage(page, reload);

      return 'success';
   }

   @Cron('0 */5 * * * *')
   parseSongsJob(): Promise<void> {
      return this.runJob('parseSongs', () => this.parserSongs());
   }

   @Cron('30 */5 * * * *')
   loadSongsJob(): Promise<void> {
      return this.runJob('loadSongs', () => this.loadSongs());
   }

   // https://crontab.guru/#0_0_*_*_*/3
   @Cron('0 0 0 * * */3')
   updateBlRankedJob(): Promise<void> {
      return this.runJob('updateBlRanked', () => this.updateBlRanked());
   }

   @Cron('0 0 3 * * *')
   deleteOldErrorsJob(): Promise<void> {
      return this.runJob('deleteOldErrors', () =>
         this.errorsService.deleteOlderThan(ERRORS_KEEP_DAYS)
      );
   }

   @Get('songs')
   parserSongs() {
      const timeStart = new Date().getTime();

      return this.songsService
         .parseSongsFromMaps()
         .pipe(
            map(() => ({
               durationSeconds: (new Date().getTime() - timeStart) / 1000,
            }))
         )
         .toPromise();
   }

   @Get('songs/load')
   loadSongs() {
      const timeStart = new Date().getTime();

      return this.songsService
         .loadSongs()
         .pipe(
            map((res) => ({
               ...res,
               durationSeconds: (new Date().getTime() - timeStart) / 1000,
            }))
         )
         .toPromise();
   }

   @Get('songs/bl-ranked')
   @ApiQuery({
      name: 'full',
      type: 'boolean',
      required: false,
      description: 'Load all the ranked maps, not only the new ones.',
   })
   updateBlRanked(@Query('full') full?: string) {
      return firstValueFrom(
         this.beatLeaderService.updateBeatLeaders(full === 'true')
      );
   }

   @Get('info')
   parserInfo() {
      return this.lastMetaParsed;
   }

   @Get('stop')
   parserStop() {
      this.parsingStopped = true;

      return this.lastMetaParsed;
   }

   /**
    * Runs a cron job and writes its error to the log. An error must not stop the process.
    */
   private runJob(name: string, job: () => Promise<unknown>): Promise<void> {
      return Promise.resolve()
         .then(job)
         .then(
            () => undefined,
            (error) =>
               this.logger.error(`Cron job ${name} failed`, error?.stack)
         );
   }

   private parserPage(page: number, reload: boolean) {
      const start = new Date().getTime();

      this.parserService.loadPage(page, reload).subscribe({
         next: (list) => this.onPageParsed(list.length, page, reload, start),
         error: (error) => {
            this.logger.error(`Parser page ${page} failed`, error?.stack);
            this.lastMetaParsed = {
               ...this.lastMetaParsed,
               stopDate: new Date().toISOString(),
            };
         },
      });
   }

   private onPageParsed(
      count: number,
      page: number,
      reload: boolean,
      start: number
   ): void {
      const time = Math.ceil((new Date().getTime() - start) / 1000);
      this.settingsService.updateSettings('parserProcess', {
         time,
         page,
      });

      this.lastMetaParsed = {
         ...this.lastMetaParsed,
         time,
         page,
      };

      if (!this.parsingStopped && count) {
         setTimeout(
            () => this.parserPage(page + 1, reload),
            environment.timeout
         );
      } else {
         this.lastMetaParsed = {
            ...this.lastMetaParsed,
            stopDate: new Date().toISOString(),
         };
      }
   }
}
