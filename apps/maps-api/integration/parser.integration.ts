import { DataSource, IsNull } from 'typeorm';
import { firstValueFrom } from 'rxjs';
import { MapsService } from '@bsab/shared/maps/services/maps-service';
import { TagsService } from '@bsab/shared/maps/services/tags-service';
import { MapEntity } from '@bsab/shared/maps/entites/mapEntity';
import { SettingsService } from '@bsab/shared/settings/services/settings-service';
import { SettingsEntity } from '@bsab/shared/settings/entites/settings.entity';
import { ErrorsService } from '@utils/exceptions/errors-service';
import { ErrorEntity } from '@utils/exceptions/entities/error.entity';
import { SongsService } from '../src/app/parser/services/songs-service';
import { SongEntity } from '../src/app/parser/entites/song.entity';
import { SongsMetaApiService } from '../src/app/parser/services/songs-meta-api.service';
import { BeatLeaderService } from '../src/app/parser/services/beat-leader.service';
import { clearTables, createTestDataSource, makeMap } from './test-db';

let dataSource: DataSource;

beforeAll(async () => {
   dataSource = await createTestDataSource();
});

afterAll(() => dataSource?.destroy());

beforeEach(() => clearTables(dataSource));

describe('songs', () => {
   it('keeps a song without a band apart from a song with a band and the same name', async () => {
      const errorsService = new ErrorsService(dataSource);
      const mapsService = new MapsService(dataSource, errorsService);
      const songsService = new SongsService(
         mapsService,
         {} as SongsMetaApiService,
         new SettingsService(dataSource),
         {} as BeatLeaderService,
         dataSource
      );
      const maps = dataSource.getRepository(MapEntity);

      await maps.insert([
         makeMap('a', { songName: 'Intro', songAuthorName: 'Band' }),
         makeMap('b', { songName: 'Intro', songAuthorName: '' }),
      ]);
      await firstValueFrom(songsService.parseSongsFromMaps());

      await maps.insert([
         makeMap('c', { songName: 'INTRO ', songAuthorName: ' ' }),
      ]);
      await firstValueFrom(songsService.parseSongsFromMaps());

      const songs = await dataSource.getRepository(SongEntity).find();
      const withoutBand = await dataSource
         .getRepository(SongEntity)
         .findOneByOrFail({ band: IsNull() });
      const byId = Object.fromEntries(
         (await maps.find()).map((item) => [item.id, item.songId])
      );

      expect(songs).toHaveLength(2);
      expect(byId.b).toBe(withoutBand.id);
      expect(byId.c).toBe(withoutBand.id);
      expect(byId.a).not.toBe(withoutBand.id);
   });
});

describe('tags', () => {
   it('adds each tag one time when two requests add it together', async () => {
      const first = new TagsService(dataSource);
      const second = new TagsService(dataSource);

      const [firstIds, secondIds] = await Promise.all([
         firstValueFrom(first.getOrAddTags(['Hip Hop', 'pop', ''])),
         firstValueFrom(second.getOrAddTags(['pop', 'hip-hop'])),
      ]);
      const names = (await first.loadTags()).map((tag) => tag.name).sort();

      expect(names).toEqual(['hipHopRap', 'pop']);
      expect(firstIds).toHaveLength(2);
      expect([...secondIds].sort()).toEqual([...firstIds].sort());
   });
});

describe('settings and errors', () => {
   it('saves settings with a text ID two times', async () => {
      const service = new SettingsService(dataSource);

      await service.updateSettings('parserProcess', { page: 1 });
      await service.updateSettings('parserProcess', { page: 2 });

      const saved = await dataSource
         .getRepository(SettingsEntity)
         .findOneByOrFail({ id: 'parserProcess' });

      expect(saved.data).toEqual({ page: 2 });
   });

   it('deletes only the errors that are older than the limit', async () => {
      const service = new ErrorsService(dataSource);

      await service.addError(new Error('new'), { id: 1 });
      await dataSource.query(
         `INSERT INTO errors (error, data, date) VALUES ('old', '{}', now() - interval '31 days')`
      );

      expect(await service.deleteOlderThan(30)).toBe(1);
      expect(
         (await dataSource.getRepository(ErrorEntity).find()).map(
            (item) => item.error
         )
      ).toEqual(['Error: new']);
   });
});
