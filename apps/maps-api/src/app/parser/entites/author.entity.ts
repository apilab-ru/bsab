import { Column, Entity, PrimaryColumn } from 'typeorm';
import { ApiProperty } from '@nestjs/swagger';

/** A BeatSaver uploader. BeatSaver gives the ID. */
@Entity({
   name: 'authors',
})
export class AuthorEntity {
   @PrimaryColumn({ type: 'integer' })
   id: number;

   @ApiProperty()
   @Column({ type: 'text' })
   name: string;

   @ApiProperty()
   @Column({ type: 'text', nullable: true })
   hash: string | null;

   @ApiProperty()
   @Column({ type: 'text', nullable: true })
   avatar: string | null;

   @ApiProperty()
   @Column({ type: 'boolean', nullable: true })
   curator: boolean | null;
}
