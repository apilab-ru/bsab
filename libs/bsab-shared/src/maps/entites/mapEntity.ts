import { Column, Entity, PrimaryColumn } from 'typeorm';
import { ApiProperty } from '@nestjs/swagger';
import { Difficulty } from '@bsab/api/map/difficulty';
import { DifficultyDetail, MapStat } from '@bsab/api/map/map-detail';

@Entity({
   name: 'maps',
})
export class MapEntity {
   @ApiProperty()
   @PrimaryColumn({ type: 'text' })
   id: string;

   @ApiProperty()
   @Column({ type: 'text' })
   name: string;

   @ApiProperty()
   @Column({ type: 'text', nullable: true })
   version?: string | null;

   @ApiProperty()
   @Column({ type: 'text' })
   description: string;

   @ApiProperty()
   @Column({ type: 'integer', nullable: true })
   author: number | null;

   @ApiProperty()
   @Column({ type: 'double precision' })
   bpm: number;

   @ApiProperty()
   @Column({ type: 'integer' })
   duration: number;

   @ApiProperty()
   @Column({ type: 'text' })
   songName: string;

   @ApiProperty()
   @Column({ type: 'integer', nullable: true })
   songId: number | null;

   @ApiProperty()
   @Column({ type: 'text' })
   songSubName: string;

   @ApiProperty()
   @Column({ type: 'text' })
   songAuthorName: string;

   @ApiProperty()
   @Column({ type: 'text', array: true })
   difs: Difficulty[];

   @ApiProperty()
   @Column({ type: 'jsonb' })
   difsDetails: DifficultyDetail[];

   @ApiProperty()
   @Column({ type: 'double precision' })
   minNps: number;

   @ApiProperty()
   @Column({ type: 'double precision' })
   maxNps: number;

   @ApiProperty()
   @Column({ type: 'integer', array: true })
   tags: number[];

   @ApiProperty()
   @Column({ type: 'jsonb' })
   stats: MapStat;

   /** PostgreSQL calculates it from `stats`. The API does not return it. */
   @Column({
      type: 'double precision',
      select: false,
      insert: false,
      update: false,
      nullable: true,
   })
   score?: number;

   @ApiProperty()
   @Column({ type: 'timestamptz' })
   uploaded: Date;

   @ApiProperty()
   @Column({ type: 'boolean' })
   automapper: boolean;

   @ApiProperty()
   @Column({ type: 'boolean' })
   ranked: boolean;

   /** The map is ranked on BeatLeader. The ranked date can be unknown. */
   @ApiProperty()
   @Column({ type: 'boolean', default: false })
   blRanked: boolean;

   @ApiProperty()
   @Column({ type: 'timestamptz', nullable: true })
   blRankedDate: Date | null;

   @ApiProperty()
   @Column({ type: 'boolean' })
   qualified: boolean;

   @ApiProperty()
   @Column({ type: 'timestamptz' })
   createdAt: Date;

   @ApiProperty()
   @Column({ type: 'timestamptz' })
   updatedAt: Date;

   @ApiProperty()
   @Column({ type: 'timestamptz' })
   lastPublishedAt: Date;

   @ApiProperty()
   @Column({ type: 'text' })
   downloadURL: string;

   @ApiProperty()
   @Column({ type: 'text' })
   coverURL: string;

   @ApiProperty()
   @Column({ type: 'text' })
   soundURL: string;

   @ApiProperty()
   @Column({ type: 'text', nullable: true })
   originalDownloadURL: string | null;

   @ApiProperty()
   @Column({ type: 'text', nullable: true })
   originalCoverURL: string | null;

   @ApiProperty()
   @Column({ type: 'text', nullable: true })
   originalSoundURL: string | null;
}
