import { type MapEntity } from '@bsab/shared/maps/entites/mapEntity';
import { type SongEntity } from '../entites/song.entity';

/** Song data taken from a map before the song is saved. */
export interface SongMinimal extends Omit<SongEntity, 'id' | 'discId'> {}

/** Song data and the map that supplied it. */
export interface MapWithSong extends SongMinimal {
   mapItem: MapEntity;
}
