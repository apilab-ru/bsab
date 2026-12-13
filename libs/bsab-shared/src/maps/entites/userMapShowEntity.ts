import { Column, Entity, PrimaryGeneratedColumn, Unique } from 'typeorm';
import { ApiProperty } from '@nestjs/swagger';

@Entity({
   name: 'user_map_show',
})
@Unique(['userId', 'mapId'])
export class UserMapShowEntity {
   @PrimaryGeneratedColumn('identity', { generatedIdentity: 'BY DEFAULT' })
   id: number;

   @ApiProperty()
   @Column({ type: 'text' })
   mapId: string;

   @ApiProperty()
   @Column({ type: 'integer' })
   userId: number;
}
