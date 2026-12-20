import { Expose, Type } from 'class-transformer';
import { IsBoolean, IsInt, IsNotEmpty, IsOptional, IsString, Max, Min } from 'class-validator';

import { GameServerResponseDto } from './game-server-response.dto';

export class AdminGameServerResponseDto extends GameServerResponseDto {
  @Expose()
  @IsString()
  @IsNotEmpty()
  public rconpass: string;

  @Expose()
  @IsOptional()
  @IsBoolean()
  public shouldProcess?: boolean;

  @Expose()
  @IsOptional()
  @IsString()
  public serverDirectory?: string;

  @Expose()
  @IsOptional()
  @IsString()
  public serverAltDir?: string;

  @Expose()
  @IsOptional()
  @IsString()
  public atlasRedisHost?: string;

  @Expose()
  @Type(() => Number)
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(65535)
  public atlasRedisPort?: number;

  @Expose()
  @IsOptional()
  @IsString()
  public atlasRedisPassword?: string;
}
