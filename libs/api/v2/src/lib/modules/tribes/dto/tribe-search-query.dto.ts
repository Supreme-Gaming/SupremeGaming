import { Type } from 'class-transformer';
import { IsInt, IsNotEmpty, IsOptional, IsString, MaxLength, ValidateNested } from 'class-validator';

import { TrimString } from '@supremegaming/common/nest';

import { SEARCH_TERM_LIMIT } from '../../../search/search';
import { SearchPageQueryDto } from '../../../search/search-page-query.dto';
import { ServerRelationFilterDto } from '../../players/dto/relation-filter.dto';

export class TribeSearchQueryDto extends SearchPageQueryDto {
  @IsString()
  @IsNotEmpty()
  public game: string;

  @TrimString()
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(SEARCH_TERM_LIMIT)
  public name?: string;

  @Type(() => Number)
  @IsOptional()
  @IsInt()
  public tribeId?: number;

  @IsOptional()
  @ValidateNested()
  @Type(() => ServerRelationFilterDto)
  public server?: ServerRelationFilterDto;
}
