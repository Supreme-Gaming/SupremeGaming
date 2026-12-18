import { Type } from 'class-transformer';
import { IsInt, IsNotEmpty, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

import { TrimString } from '../dto/transforms';
import { SEARCH_PAGE_MAX_LIMIT, SEARCH_TERM_LIMIT } from './game-data-search';

export class SearchPageQueryDto {
  @TrimString()
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(SEARCH_TERM_LIMIT)
  public q?: string;

  @Type(() => Number)
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(SEARCH_PAGE_MAX_LIMIT)
  public limit?: number;

  @Type(() => Number)
  @IsOptional()
  @IsInt()
  @Min(0)
  public offset?: number;
}
