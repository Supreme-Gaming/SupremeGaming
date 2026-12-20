import { Type } from 'class-transformer';
import { IsBoolean, IsInt, IsMongoId, IsNotEmpty, IsOptional, IsString, Matches, Max, Min } from 'class-validator';

export class UpdateGameServerDto {
  @IsOptional()
  @IsMongoId()
  public host?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(65535)
  public port?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(65535)
  public rconport?: number;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  public game?: string;

  @IsOptional()
  @IsString()
  public mapName?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  public rconpass?: string;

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
  @Matches(/^[^:]+$/, { message: 'clusterKey cannot contain :' })
  public clusterKey?: string;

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
