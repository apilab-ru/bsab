import { type SongEntity } from '../entites/song.entity';

/** A song whose tags the metadata import updated. */
export interface SongWithUpdatedTags extends SongEntity {
   discId: number;
   newTags: number[] | undefined;
}

/** The songs whose tags the metadata import updated. */
export interface SongMetadataImportResult {
   updatedSongsWithTags: SongWithUpdatedTags[];
}

/** The time a song import took to complete. */
export interface SongImportDuration {
   durationSeconds: number;
}

/** The updated songs and duration of a metadata import. */
export interface TimedSongMetadataImportResult
   extends SongMetadataImportResult,
      SongImportDuration {}
