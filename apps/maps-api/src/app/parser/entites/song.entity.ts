import {
   Column,
   Entity,
   PrimaryGeneratedColumn,
   UpdateDateColumn,
} from 'typeorm';
import { ApiProperty } from '@nestjs/swagger';

@Entity({
   name: 'songs',
})
export class SongEntity {
   @PrimaryGeneratedColumn('identity', { generatedIdentity: 'BY DEFAULT' })
   id: number;

   @ApiProperty()
   @Column({ type: 'integer', nullable: true })
   discId: number | null;

   @ApiProperty()
   @Column({ type: 'text' })
   name: string;

   @ApiProperty()
   @Column({ type: 'text', nullable: true })
   subName: string | null;

   @ApiProperty()
   @Column({ type: 'text', nullable: true })
   band: string | null;

   @ApiProperty()
   @Column({ type: 'integer' })
   duration: number;

   @ApiProperty()
   @Column({ type: 'integer', array: true })
   tags: number[];

   @UpdateDateColumn({ type: 'timestamptz' })
   updatedAt?: Date;
}
