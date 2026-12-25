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
import {
   type ParserBeatQuery,
   type ParserProgress,
} from './model-parser-controller';
import { type BeatLeaderUpdate } from './models/beat-leader-update';
import {
   type SongImportDuration,
   type TimedSongMetadataImportResult,
} from './models/song-import-result';

/** The errors table keeps the rows of the last 30 days. */
const ERRORS_KEEP_DAYS = 30;

@ApiTags('parser')
@ApiBearerAuth()
@UseGuards(AuthGuard(), ParserAdminGuard)
@Controller('parser')
export class ParserController {
   private readonly logger = new Logger(ParserController.name);
   private parsingStopped = false;
   private lastMetaParsed: ParserProgress = {};

   constructor(
      private parserService: ParserBeatSaverService,
      private songsService: SongsService,
      private beatLeaderService: BeatLeaderService,
      private settingsService: SettingsService,
      private errorsService: ErrorsService
   ) {}

   @Cron('0 23 22 * * *')
   parserBeatReload(): string {
      return this.parserBeat({ page: 0, reload: 'true' });
   }

   @Cron('0 */15 * * * *')
   parserBeatNew(): string {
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
   parserBeat(@Query() params: ParserBeatQuery): string {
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
      return this.runJob(
         'parseSongs',
         (): Promise<unknown> => this.parserSongs()
      );
   }

   @Cron('30 */5 * * * *')
   loadSongsJob(): Promise<void> {
      return this.runJob('loadSongs', (): Promise<unknown> => this.loadSongs());
   }

   // https://crontab.guru/#0_0_*_*_*/3
   @Cron('0 0 0 * * */3')
   updateBlRankedJob(): Promise<void> {
      return this.runJob(
         'updateBlRanked',
         (): Promise<unknown> => this.updateBlRanked()
      );
   }

   @Cron('0 0 3 * * *')
   deleteOldErrorsJob(): Promise<void> {
      return this.runJob(
         'deleteOldErrors',
         (): Promise<unknown> =>
            this.errorsService.deleteOlderThan(ERRORS_KEEP_DAYS)
      );
   }

   @Get('songs')
   parserSongs(): Promise<SongImportDuration | undefined> {
      const timeStart = new Date().getTime();

      return this.songsService
         .parseSongsFromMaps()
         .pipe(
            map(
               (): SongImportDuration => ({
                  durationSeconds: (new Date().getTime() - timeStart) / 1000,
               })
            )
         )
         .toPromise();
   }

   @Get('songs/load')
   loadSongs(): Promise<TimedSongMetadataImportResult | undefined> {
      const timeStart = new Date().getTime();

      return this.songsService
         .loadSongs()
         .pipe(
            map(
               (res): TimedSongMetadataImportResult => ({
                  ...res,
                  durationSeconds: (new Date().getTime() - timeStart) / 1000,
               })
            )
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
   updateBlRanked(@Query('full') full?: string): Promise<BeatLeaderUpdate[]> {
      return firstValueFrom(
         this.beatLeaderService.updateBeatLeaders(full === 'true')
      );
   }

   @Get('info')
   parserInfo(): ParserProgress {
      return this.lastMetaParsed;
   }

   @Get('stop')
   parserStop(): ParserProgress {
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
            (): void => undefined,
            (error): void =>
               this.logger.error(`Cron job ${name} failed`, error?.stack)
         );
   }

   private parserPage(page: number, reload: boolean): void {
      const start = new Date().getTime();

      this.parserService.loadPage(page, reload).subscribe({
         next: (list): void =>
            this.onPageParsed(list.length, page, reload, start),
         error: (error): void => {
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
            (): void => this.parserPage(page + 1, reload),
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
