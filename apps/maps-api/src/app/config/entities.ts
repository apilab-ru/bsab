import { MapEntity } from '@bsab/shared/maps/entites/mapEntity';
import { TagEntity } from '@bsab/shared/maps/entites/tag.entity';
import { ErrorEntity } from '@utils/exceptions/entities/error.entity';
import { USER_ENTITIES } from '../users/entites';
import { UserMapShowEntity } from '@bsab/shared/maps/entites/userMapShowEntity';
import { SettingsEntity } from '@bsab/shared/settings/entites/settings.entity';
import { PARSER_ENTITIES } from '../parser/entites';

export const ENTITIES = [
   MapEntity,
   UserMapShowEntity,
   TagEntity,
   ErrorEntity,
   SettingsEntity,
   ...PARSER_ENTITIES,
   ...USER_ENTITIES,
];
