import {
   ApiBearerAuth,
   ApiBody,
   ApiParam,
   ApiQuery,
   ApiTags,
} from '@nestjs/swagger';
import {
   applyDecorators,
   BadRequestException,
   Body,
   Controller,
   Get,
   Param,
   Post,
   Query,
   Request,
   UseGuards,
} from '@nestjs/common';
import { MapsService } from '@bsab/shared/maps/services/maps-service';
import { TagsService } from '@bsab/shared/maps/services/tags-service';
import { TagEntity } from '@bsab/shared/maps/entites/tag.entity';
import {
   MapsFilter,
   MapsSearch,
} from '@bsab/shared/maps/interfaces/maps-search';
import { BASE_RESPONSE, BaseRequest } from '@bsab/api/request/interface';
import { MapDetail } from '@bsab/api/map/map-detail';
import { AuthGuard } from '@nestjs/passport';
import { OptionalJwtAuthGuard } from '@utils/auth/optional-auth-guard';
import { User } from '@bsab/api/user/user';
import { CountResponse, PageResponse } from '@bsab/api/map/page';
import { OrderField } from '@bsab/shared/maps/interfaces/map';
import { OrderDirection } from '@bsab/api/request/request';

const FILTER_QUERY_NAMES = [
   'tagsPositive',
   'tagsNegative',
   'search',
   'npsFrom',
   'npsTo',
];

/** Documents the maps filter query parameters in Swagger. */
function ApiMapsFilterQuery(): MethodDecorator {
   return applyDecorators(
      ...FILTER_QUERY_NAMES.map((name) =>
         ApiQuery({ name, type: 'string', required: false })
      )
   );
}

@ApiTags('maps')
@Controller('maps')
export class MapsController {
   constructor(
      private mapsService: MapsService,
      private tagsService: TagsService
   ) {}

   @Get('list')
   @UseGuards(OptionalJwtAuthGuard)
   @ApiQuery({
      name: 'limit',
      type: 'number',
      required: false,
   })
   @ApiQuery({
      name: 'offset',
      type: 'number',
      required: false,
   })
   @ApiMapsFilterQuery()
   @ApiQuery({
      name: 'orderField',
      type: 'string',
      enum: Object.keys(OrderField),
      required: false,
   })
   @ApiQuery({
      name: 'orderDirection',
      type: 'string',
      enum: OrderDirection,
      required: false,
   })
   @ApiBearerAuth()
   list(
      @Query() query: MapsSearch,
      @Request() { user }: { user: User }
   ): Promise<PageResponse<MapDetail>> {
      return this.mapsService.loadListDetails(query, user?.id);
   }

   @Get('count')
   @UseGuards(OptionalJwtAuthGuard)
   @ApiMapsFilterQuery()
   @ApiBearerAuth()
   count(
      @Query() query: MapsFilter,
      @Request() { user }: { user: User }
   ): Promise<CountResponse> {
      return this.mapsService
         .loadCount(query, user?.id)
         .then((total) => ({ total }));
   }

   @Get('tags')
   tags(): Promise<TagEntity[]> {
      return this.tagsService.loadTags();
   }

   // Keep after the static GET routes. Otherwise ':id' matches them first.
   @Get(':id')
   @ApiParam({
      name: 'id',
      type: 'string',
   })
   getById(@Param('id') id: string): Promise<MapDetail> {
      return this.mapsService.loadById(id);
   }

   @Post('showed')
   @UseGuards(AuthGuard())
   @ApiBody({
      schema: {
         properties: {
            id: { type: 'string' },
         },
      },
   })
   markShowed(
      @Body('id') id: string,
      @Request() { user }: { user: User }
   ): Promise<BaseRequest> {
      return this.mapsService
         .markAsShowed(id, user.id)
         .then(() => BASE_RESPONSE);
   }

   @Post('not-work')
   markNotWork(@Body('id') id: string): Promise<BaseRequest> {
      return this.mapsService.markAsNotWorking(id).then(() => BASE_RESPONSE);
   }

   @Post('showed-list')
   @UseGuards(AuthGuard())
   @ApiBearerAuth()
   @ApiBody({
      schema: {
         properties: {
            ids: { type: 'array', items: { type: 'string' } },
         },
      },
   })
   markShowedList(
      @Body('ids') ids: unknown,
      @Request() { user }: { user: User }
   ): Promise<BaseRequest> {
      if (
         !Array.isArray(ids) ||
         !ids.every((id) => typeof id === 'string' && id)
      ) {
         throw new BadRequestException('ids must be a list of map IDs');
      }

      return this.mapsService
         .markAsShowedList(user.id, ids)
         .then(() => BASE_RESPONSE);
   }
}
