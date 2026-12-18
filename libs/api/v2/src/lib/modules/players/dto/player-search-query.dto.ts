import { Type } from 'class-transformer';
import { IsInt, IsNotEmpty, IsOptional, IsString, MaxLength, ValidateNested } from 'class-validator';

import { SearchPageQueryDto } from '../../../search/search-page-query.dto';
import { TrimString } from '../../../dto/transforms';
import { ServerRelationFilterDto, TribeRelationFilterDto } from './relation-filter.dto';

export class PlayerSearchQueryDto extends SearchPageQueryDto {
  @TrimString()
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  public game?: string;

  @TrimString()
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  public characterName?: string;

  @TrimString()
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  public playerName?: string;

  @TrimString()
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  public steamId?: string;

  @TrimString()
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  public eosId?: string;

  @Type(() => Number)
  @IsOptional()
  @IsInt()
  public playerId?: number;

  @IsOptional()
  @ValidateNested()
  @Type(() => TribeRelationFilterDto)
  public tribe?: TribeRelationFilterDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => ServerRelationFilterDto)
  public server?: ServerRelationFilterDto;
}
