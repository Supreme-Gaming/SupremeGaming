import { Controller, Get, Param, Query } from '@nestjs/common';

import { ObjectIdParamsDto } from '@supremegaming/common/nest';

import { ResponseDto } from '../../decorators/response-dto.decorator';
import { PlayerSearchQueryDto } from './dto/player-search-query.dto';
import { PlayerLookupResponseDto } from './dto/player-lookup-response.dto';
import { PlayersService } from './players.service';

@Controller('players')
export class PlayersController {
  constructor(private readonly players: PlayersService) {}

  @Get(':id')
  @ResponseDto(PlayerLookupResponseDto)
  public getById(@Param() params: ObjectIdParamsDto) {
    return this.players.getById(params.id);
  }

  @Get()
  @ResponseDto(PlayerLookupResponseDto)
  public search(@Query() query: PlayerSearchQueryDto) {
    return this.players.search(query);
  }
}
