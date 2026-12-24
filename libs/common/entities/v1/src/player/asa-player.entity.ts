import { BaseEntity, Column, Entity, PrimaryColumn } from 'typeorm';

@Entity({ name: 'asa_players' })
export class AsaPlayerEntity extends BaseEntity {
  @PrimaryColumn({ generated: 'increment', nullable: false })
  public Id: number;

  @Column({ unique: true, type: 'varchar', length: 50, nullable: false })
  public EosId: string;

  @Column({ type: 'longtext', nullable: false })
  public Kits: string;

  @Column({ default: 0, nullable: true })
  public Points: number;

  @Column({ default: 0, nullable: true })
  public TotalSpent: number;
}
