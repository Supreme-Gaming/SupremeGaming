import { Type } from 'class-transformer';
import { IsInt, IsNotEmpty, IsOptional, IsString, MaxLength, ValidateNested } from 'class-validator';

import { SearchPageQueryDto } from '../../../search/search-page-query.dto';
import { TrimString } from '../../../dto/transforms';
import { ServerRelationFilterDto } from '../../players/dto/relation-filter.dto';

export class TribeSearchQueryDto extends SearchPageQueryDto {
  @IsString()
  @IsNotEmpty()
  public game: string;

  @TrimString()
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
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
