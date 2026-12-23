import { Type } from 'class-transformer';
import { Equals, IsInt, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class TestIntegrationDto {
  @IsOptional()
  @Equals('mariadb')
  public type?: 'mariadb';

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  public host?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  public port?: number;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  public username?: string;

  @IsOptional()
  @IsString()
  public password?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  public database?: string;
}
