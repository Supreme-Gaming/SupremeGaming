import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

import { TrimString } from '@supremegaming/common/nest';

import { SEARCH_TERM_LIMIT } from '../../../search/search';

export class TribeRelationFilterDto {
  @TrimString()
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(SEARCH_TERM_LIMIT)
  public name?: string;
}

export class ServerRelationFilterDto {
  @TrimString()
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(SEARCH_TERM_LIMIT)
  public mapName?: string;
}
