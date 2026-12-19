import { Expose, Type } from 'class-transformer';
import { IsArray, IsInt, IsMongoId, IsNotEmpty, IsOptional, IsString, Min, ValidateNested } from 'class-validator';

import { PlayerLookupResponseDto } from '../../players/dto/player-lookup-response.dto';

export class TribeLookupResponseDto {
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
  public tribeId: number;

  @Expose()
  @IsOptional()
  @IsString()
  public name?: string;

  @Expose()
  @IsOptional()
  @IsInt()
  public ownerId?: number;

  @Expose()
  @IsOptional()
  @IsString()
  public fileUpdated?: string;

  @Expose()
  @IsOptional()
  @IsInt()
  @Min(0)
  public memberCount?: number;

  @Expose()
  @Type(() => PlayerLookupResponseDto)
  @IsArray()
  @ValidateNested({ each: true })
  public members: PlayerLookupResponseDto[];
}
