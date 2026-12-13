import { Injectable } from '@nestjs/common';
import {
   catchError,
   combineLatest,
   from,
   map,
   mapTo,
   Observable,
   of,
} from 'rxjs';
import { Connection, Repository, SelectQueryBuilder } from 'typeorm';
import { chunk, uniq } from 'lodash';
import { MapEntity } from '../entites/mapEntity';
import { ErrorsService } from '@utils/exceptions/errors-service';
import { MapsFilter, MapsSearch } from '../interfaces/maps-search';
import { OrderField } from '../interfaces/map';
import { MapDetail } from '@bsab/api/map/map-detail';
import { FindManyOptions } from 'typeorm/find-options/FindManyOptions';
import { UserMapShowEntity } from '../entites/userMapShowEntity';
import { PageResponse } from '@bsab/api/map/page';
import { OrderDirectionDTO } from '@bsab/api/request/request';

const COUNT_CACHE_TTL_MS = 5 * 60 * 1000;

const COUNT_CACHE_LIMIT = 500;

const FILTER_KEYS: (keyof MapsFilter)[] = [
   'tagsPositive',
   'tagsNegative',
   'search',
   'npsFrom',
   'npsTo',
   'dateFrom',
   'showed',
   'recommended',
   'ranked',
   'bpmFrom',
   'bpmTo',
   'durationFrom',
   'durationTo',
   'scoreFrom',
   'blRanked',
];

/** The search text of a map. It must be the same as the expression of `maps_search_idx`. */
const SEARCH_EXPRESSION =
   "search_key(maps.name || E'\\n' || maps.songName || E'\\n' || maps.description)";

/** A map is recommended when its song or artist is in the lists of the user. Case and accents do not matter. */
const RECOMMENDED_CONDITION = `(
   search_key(maps.songName) IN
      (SELECT search_key(song) FROM user_songs WHERE user_id = :userId)
   OR search_key(maps.songSubName) IN
      (SELECT search_key(song) FROM user_songs WHERE user_id = :userId)
   OR search_key(maps.songAuthorName) IN
      (SELECT search_key(artist) FROM user_artists WHERE user_id = :userId)
)`;

/** The maximum number of views in one insert. One query accepts a maximum of 65,535 parameters. */
const SHOWED_BATCH_SIZE = 1000;

/** The ID of a map and the columns to change. Other columns keep their values. */
export type MapFieldsUpdate = Pick<MapEntity, 'id'> & Partial<MapEntity>;

/** A cached count query. It keeps the promise, so parallel requests share one query. */
interface CountCacheEntry {
   expiresAt: number;
   total: Promise<number>;
}

/**
 * Builds the count cache key from the filter values and the user data that the filter uses.
 */
function buildCountKey(query: MapsFilter, userId?: number): string {
   const filters = FILTER_KEYS.map((key) => query[key] ?? null);
   const isUserFilter =
      query.showed !== undefined || query.recommended !== undefined;

   return JSON.stringify({
      filters,
      isAnonymous: !userId,
      userId: isUserFilter ? userId ?? null : null,
   });
}

/**
 * Reads a JSON list of tag IDs from a query parameter. Returns only integers.
 */
export function parseTagIds(value?: string): number[] {
   if (!value) {
      return [];
   }

   let list: unknown;

   try {
      list = JSON.parse(value);
   } catch {
      return [];
   }

   if (!Array.isArray(list)) {
      return [];
   }

   return list.map((item) => Number(item)).filter(Number.isInteger);
}

/**
 * Escapes the LIKE wildcards in a user text, so that they match literally.
 */
function escapeLike(value: string): string {
   return value.replace(/[\\%_]/g, '\\$&');
}

@Injectable()
export class MapsService {
   private repository: Repository<MapEntity>;
   private shownRepo: Repository<UserMapShowEntity>;
   private countCache = new Map<string, CountCacheEntry>();

   constructor(connection: Connection, private errorsService: ErrorsService) {
      this.repository = connection.getRepository(MapEntity);
      this.shownRepo = connection.getRepository(UserMapShowEntity);
   }

   /**
    * Saves the views of a user. It ignores duplicate IDs and views that exist.
    */
   async markAsShowedList(userId: number, ids: string[]): Promise<void> {
      const list = uniq(ids).map((mapId) => ({ userId, mapId }));

      for (const batch of chunk(list, SHOWED_BATCH_SIZE)) {
         await this.shownRepo
            .createQueryBuilder()
            .insert()
            .values(batch)
            .orIgnore()
            .execute();
      }
   }

   getByIds(ids: string[]): Observable<MapEntity[]> {
      return from(this.repository.findByIds(ids));
   }

   /**
    * Saves only the given columns of each map. A failed map goes to the errors table.
    */
   updateFields(list: MapFieldsUpdate[]): Observable<void> {
      if (!list.length) {
         return of(undefined);
      }

      return combineLatest(
         list.map(({ id, ...fields }) =>
            from(this.repository.update(id, fields)).pipe(
               catchError((error) => {
                  this.errorsService.addError(error, { id, ...fields });

                  return of(null);
               })
            )
         )
      ).pipe(mapTo(undefined));
   }

   upsertItem(item: MapEntity): Observable<MapEntity> {
      return from(this.repository.upsert(item, ['id'])).pipe(map(() => item));
   }

   saveList(list: MapEntity[]): Observable<MapEntity[]> {
      if (!list.length) {
         return of([]);
      }

      return combineLatest(
         list.map((item) =>
            this.upsertItem(item).pipe(
               catchError((error) => {
                  this.errorsService.addError(error, item);

                  return of(null);
               })
            )
         )
      ).pipe(mapTo(list));
   }

   loadListDetails(
      query: MapsSearch,
      userId?: number
   ): Promise<PageResponse<MapDetail>> {
      const maxLimit = 100;

      return this.loadList(query, maxLimit, userId).then((res) => ({
         ...res,
         list: res.list.map((item) => this.mapConvert(item)),
      }));
   }

   loadById(id: string): Promise<MapDetail> {
      return this.repository
         .findOneBy({
            id,
         })
         .then((res) => {
            if (!res) {
               throw new Error('notFound');
            }

            return this.mapConvert(res);
         });
   }

   loadSource(options?: FindManyOptions<MapEntity>): Promise<MapEntity[]> {
      return this.repository.find(options);
   }

   async loadList(
      query: MapsSearch,
      maxLimit = 100,
      userId?: number
   ): Promise<PageResponse<MapEntity>> {
      const queryRunner = this.buildFilterQuery(query, userId);
      const limit = Math.min(query.limit || 10, maxLimit);
      const offset = query.offset || 0;

      queryRunner.limit(limit);
      queryRunner.offset(offset);

      const orderFiled = OrderField[query.orderField] || OrderField.createdAt;
      const orderDirection =
         OrderDirectionDTO[query.orderDirection] || OrderDirectionDTO.desc;

      queryRunner.orderBy(
         orderFiled,
         orderDirection,
         orderDirection === OrderDirectionDTO.desc
            ? 'NULLS LAST'
            : 'NULLS FIRST'
      );
      queryRunner.addOrderBy('maps.id', orderDirection);

      const list = await queryRunner.getMany();

      return {
         list,
         offset,
         limit,
      };
   }

   loadCount(query: MapsFilter, userId?: number): Promise<number> {
      const key = buildCountKey(query, userId);
      const now = Date.now();
      const cached = this.countCache.get(key);

      if (cached && cached.expiresAt > now) {
         return cached.total;
      }

      this.countCache.delete(key);

      if (this.countCache.size >= COUNT_CACHE_LIMIT) {
         const oldestKey = this.countCache.keys().next().value;

         this.countCache.delete(oldestKey);
      }

      const total = this.buildFilterQuery(query, userId).getCount();

      this.countCache.set(key, { expiresAt: now + COUNT_CACHE_TTL_MS, total });

      total.catch(() => {
         if (this.countCache.get(key)?.total === total) {
            this.countCache.delete(key);
         }
      });

      return total;
   }

   private buildFilterQuery(
      query: MapsFilter,
      userId?: number
   ): SelectQueryBuilder<MapEntity> {
      const queryRunner = this.repository.createQueryBuilder('maps');

      if (!userId) {
         queryRunner.andWhere('maps.originalCoverURL IS NOT NULL');
      }

      if (query.search) {
         // The expression must be the same as in `maps_search_idx`.
         queryRunner.andWhere(`${SEARCH_EXPRESSION} LIKE search_key(:search)`, {
            search: `%${escapeLike(query.search)}%`,
         });
      }

      const tagsPositive = parseTagIds(query.tagsPositive);

      if (tagsPositive.length) {
         queryRunner.andWhere('maps.tags @> :tagsPositive', { tagsPositive });
      }

      const tagsNegative = parseTagIds(query.tagsNegative);

      if (tagsNegative.length) {
         queryRunner.andWhere('NOT (maps.tags && :tagsNegative)', {
            tagsNegative,
         });
      }

      if (query.npsFrom) {
         queryRunner.andWhere('maps.maxNps >= :npsFrom', {
            npsFrom: query.npsFrom,
         });
      }

      if (query.npsTo) {
         queryRunner.andWhere('maps.minNps <= :npsTo', {
            npsTo: query.npsTo,
         });
      }

      if (query.dateFrom) {
         // Do not use DATE(). It prevents the use of the index.
         queryRunner.andWhere('maps.createdAt >= :dateFrom', {
            dateFrom: query.dateFrom,
         });
      }

      if (query.showed !== undefined && userId) {
         const exists = query.showed === 'true' ? 'EXISTS' : 'NOT EXISTS';

         queryRunner.andWhere(
            `${exists} (SELECT 1 FROM user_map_show shown ` +
               'WHERE shown."mapId" = maps.id AND shown."userId" = :userId)',
            { userId }
         );
      }

      if (query.bpmFrom) {
         queryRunner.andWhere('maps.bpm >= :bpmFrom', {
            bpmFrom: query.bpmFrom,
         });
      }

      if (query.bpmTo) {
         queryRunner.andWhere('maps.bpm <= :bpmTo', {
            bpmTo: query.bpmTo,
         });
      }

      if (query.recommended && userId) {
         queryRunner.andWhere(RECOMMENDED_CONDITION, { userId });
      }

      if (query.ranked) {
         queryRunner.andWhere('maps.ranked = :ranked', {
            ranked: query.ranked === 'true',
         });
      }

      if (query.durationFrom) {
         queryRunner.andWhere('maps.duration >= :durationFrom', {
            durationFrom: query.durationFrom,
         });
      }

      if (query.durationTo) {
         queryRunner.andWhere('maps.duration <= :durationTo', {
            durationTo: query.durationTo,
         });
      }

      if (query.scoreFrom) {
         queryRunner.andWhere('maps.score >= :score', {
            score: +query.scoreFrom / 100,
         });
      }

      if (query.blRanked) {
         queryRunner.andWhere('maps.blRanked');
      }

      return queryRunner;
   }

   private mapConvert(item: MapEntity): MapDetail {
      return {
         ...item,
         showed: false,
         sourceUrl: item.downloadURL,
         author: '',
         createdAt: item.createdAt as undefined as string,
         updatedAt: item.updatedAt as undefined as string,
      };
   }

   markAsShowed(id: string, userId: number): Promise<void> {
      return this.markAsShowedList(userId, [id]);
   }

   markAsNotWorking(id: string): Promise<void> {
      return this.repository
         .findOneBy({
            id,
         })
         .then((entity) => {
            if (!entity) {
               throw new Error('notFound');
            }

            entity.version = '3';

            return this.repository.save(entity).then(() => {});
         });
   }
}
