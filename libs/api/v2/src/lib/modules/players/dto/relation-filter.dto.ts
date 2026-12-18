import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

import { TrimString } from '../../../dto/transforms';

export class TribeRelationFilterDto {
  @TrimString()
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  public name?: string;
}

export class ServerRelationFilterDto {
  @TrimString()
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  public mapName?: string;
}
