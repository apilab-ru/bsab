import {
   Column,
   CreateDateColumn,
   Entity,
   PrimaryGeneratedColumn,
} from 'typeorm';
import { ApiProperty } from '@nestjs/swagger';

@Entity({
   name: 'errors',
})
export class ErrorEntity {
   @PrimaryGeneratedColumn('identity', { generatedIdentity: 'BY DEFAULT' })
   id: number;

   @ApiProperty()
   @Column({ type: 'text' })
   error: string;

   @ApiProperty()
   @CreateDateColumn({ type: 'timestamptz' })
   date: Date;

   @ApiProperty()
   @Column({ type: 'text' })
   data: string;
}
