import { Type } from 'class-transformer';
import { Allow, IsArray, IsISO8601, IsNotEmpty, IsOptional, IsString, ValidateNested } from 'class-validator';

export class IngestGameDataPlayerDto {
  @Allow()
  public playerName?: string;

  @Allow()
  public level?: number;

  @Allow()
  public totalEngramPoints?: number;

  @Allow()
  public characterName?: string;

  @Allow()
  public tribeId?: number | null;

  @Allow()
  public eosId?: string;

  @Allow()
  public steamId?: string;

  @Allow()
  public playerId: number;

  @Allow()
  public fileCreated?: string;

  @Allow()
  public fileUpdated?: string;

  @Allow()
  public hostPort?: string;
}

export class IngestGameDataTribeDto {
  @Allow()
  public name?: string;

  @Allow()
  public ownerId?: number;

  @Allow()
  public tribeId: number;

  @Allow()
  public tribeLogs?: string[];

  @Allow()
  public tribeMemberNames?: string[];

  @Allow()
  public fileCreated?: string;

  @Allow()
  public fileUpdated?: string;
}

export class IngestGameDataDto {
  @IsString()
  @IsNotEmpty()
  public game: string;

  @IsISO8601()
  public collectedAt: string;

  @IsOptional()
  @IsString()
  public clusterKey?: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => IngestGameDataPlayerDto)
  public players: IngestGameDataPlayerDto[];

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => IngestGameDataTribeDto)
  public tribes: IngestGameDataTribeDto[];
}
