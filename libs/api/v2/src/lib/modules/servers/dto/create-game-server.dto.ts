import { Type } from 'class-transformer';
import { IsBoolean, IsInt, IsNotEmpty, IsOptional, IsString, Max, Min } from 'class-validator';

import { GameServerConfigDto } from './game-server-config.dto';

export class CreateGameServerDto extends GameServerConfigDto {
  @IsString()
  @IsNotEmpty()
  public rconpass: string;

  @IsOptional()
  @IsBoolean()
  public shouldProcess?: boolean;

  @IsOptional()
  @IsString()
  public serverDirectory?: string;

  @IsOptional()
  @IsString()
  public serverAltDir?: string;

  @IsOptional()
  @IsString()
  public atlasRedisHost?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(65535)
  public atlasRedisPort?: number;

  @IsOptional()
  @IsString()
  public atlasRedisPassword?: string;
}
