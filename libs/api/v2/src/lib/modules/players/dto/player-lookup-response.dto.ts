import { Expose } from 'class-transformer';
import { IsInt, IsMongoId, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class PlayerLookupResponseDto {
  @Expose()
  @IsMongoId()
  public id: string;

  @Expose()
  @IsOptional()
  @IsMongoId()
  public serverId?: string;

  @Expose()
  @IsString()
  @IsNotEmpty()
  public game: string;

  @Expose()
  @IsOptional()
  @IsString()
  public mapName?: string;

  @Expose()
  @IsOptional()
  @IsInt()
  public port?: number;

  @Expose()
  @IsInt()
  public playerId: number;

  @Expose()
  @IsOptional()
  @IsString()
  public characterName?: string;

  @Expose()
  @IsOptional()
  @IsString()
  public playerName?: string;

  @Expose()
  @IsOptional()
  @IsInt()
  public level?: number;

  @Expose()
  @IsOptional()
  @IsString()
  public steamId?: string;

  @Expose()
  @IsOptional()
  @IsString()
  public eosId?: string;

  @Expose()
  @IsOptional()
  @IsInt()
  public tribeId: number | null;

  @Expose()
  @IsOptional()
  @IsString()
  public tribeName: string | null;

  @Expose()
  @IsOptional()
  @IsMongoId()
  public tribeDocumentId: string | null;

  @Expose()
  @IsOptional()
  @IsString()
  public fileUpdated?: string;
}
