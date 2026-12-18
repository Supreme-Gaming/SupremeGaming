import { Controller, Get, Param, Query } from '@nestjs/common';

import { ObjectIdParamsDto } from '@supremegaming/common/nest';

import { ResponseDto } from '../../decorators/response-dto.decorator';
import { TribeSearchQueryDto } from './dto/tribe-search-query.dto';
import { TribeLookupResponseDto } from './dto/tribe-lookup-response.dto';
import { TribesService } from './tribes.service';

@Controller('tribes')
export class TribesController {
  constructor(private readonly tribes: TribesService) {}

  @Get(':id')
  @ResponseDto(TribeLookupResponseDto)
  public getById(@Param() params: ObjectIdParamsDto) {
    return this.tribes.getById(params.id);
  }

  @Get()
  @ResponseDto(TribeLookupResponseDto)
  public search(@Query() query: TribeSearchQueryDto) {
    return this.tribes.search(query);
  }
}
