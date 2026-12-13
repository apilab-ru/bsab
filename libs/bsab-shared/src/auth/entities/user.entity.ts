import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';
import { ApiProperty } from '@nestjs/swagger';

@Entity({
   name: 'users',
})
export class UserEntity {
   @PrimaryGeneratedColumn('identity', { generatedIdentity: 'BY DEFAULT' })
   id: number;

   @ApiProperty()
   @Column({ type: 'text' })
   name: string;

   @ApiProperty()
   @Column({ type: 'text', nullable: true })
   email: string | null;

   @Column({ type: 'text', nullable: true })
   password: string | null;

   @ApiProperty()
   @Column({ type: 'text', nullable: true })
   token: string | null;
}
