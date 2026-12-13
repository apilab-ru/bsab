import { Column, Entity, PrimaryColumn, UpdateDateColumn } from 'typeorm';
import { ApiProperty } from '@nestjs/swagger';

@Entity({
   name: 'settings',
})
export class SettingsEntity {
   @PrimaryColumn({ type: 'text' })
   id: string;

   @ApiProperty()
   @Column({ type: 'jsonb' })
   data: unknown;

   @UpdateDateColumn({ type: 'timestamptz' })
   time?: Date;
}
