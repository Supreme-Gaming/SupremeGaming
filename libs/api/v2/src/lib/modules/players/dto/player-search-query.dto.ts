import { Transform, Type } from 'class-transformer';
import { IsBoolean, IsInt, IsNotEmpty, IsOptional, IsString, MaxLength, ValidateNested } from 'class-validator';

import { TrimString } from '@supremegaming/common/nest';

import { SEARCH_TERM_LIMIT } from '../../../search/search';
import { SearchPageQueryDto } from '../../../search/search-page-query.dto';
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
  @MaxLength(SEARCH_TERM_LIMIT)
  public characterName?: string;

  @TrimString()
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(SEARCH_TERM_LIMIT)
  public playerName?: string;

  @TrimString()
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(SEARCH_TERM_LIMIT)
  public steamId?: string;

  @TrimString()
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(SEARCH_TERM_LIMIT)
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

  @Transform(({ value }) => {
    if (value === true || value === 'true') {
      return true;
    }

    if (value === false || value === 'false') {
      return false;
    }

    return value;
  })
  @IsOptional()
  @IsBoolean()
  public identified?: boolean;
}
