import { Type } from 'class-transformer';
import { ArrayMinSize, IsArray, ValidateNested } from 'class-validator';

import { CreateGameServerDto } from './create-game-server.dto';

export class CreateGameServersDto {
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => CreateGameServerDto)
  public servers: CreateGameServerDto[];
}
