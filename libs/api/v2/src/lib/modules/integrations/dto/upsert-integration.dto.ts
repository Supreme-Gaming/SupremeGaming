import { Type } from 'class-transformer';
import { Equals, IsInt, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class UpsertIntegrationDto {
  @Equals('mariadb')
  public type: 'mariadb';

  @IsString()
  @IsNotEmpty()
  public host: string;

  @Type(() => Number)
  @IsInt()
  public port: number;

  @IsString()
  @IsNotEmpty()
  public username: string;

  @IsOptional()
  @IsString()
  public password?: string;

  @IsString()
  @IsNotEmpty()
  public database: string;
}
