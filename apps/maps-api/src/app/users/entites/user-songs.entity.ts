import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';
import { ApiProperty } from '@nestjs/swagger';

@Entity({
   name: 'user_songs',
})
export class UserSongsEntity {
   @PrimaryGeneratedColumn('identity', { generatedIdentity: 'BY DEFAULT' })
   id: number;

   @ApiProperty()
   @Column({ type: 'integer' })
   user_id: number;

   @ApiProperty()
   @Column({ type: 'text' })
   song: string;
}
