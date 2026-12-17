import type { EvmCalculationResult } from '@evm-dashboard/contracts';
import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiInternalServerErrorResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { ErrorResponseDto } from '../common/error-response.dto';
import { EvmCalculationRequestDto } from './dto/evm-calculation-request.dto';
import { EvmCalculationResultDto } from './dto/evm-calculation-result.dto';
import { EvmCalculationService } from './evm-calculation.service';

@ApiTags('EVM')
@Controller('evm')
export class EvmCalculationController {
  constructor(private readonly evmCalculationService: EvmCalculationService) {}

  @Post('calculations')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Calculate EVM indicators',
    description:
      'Calculates PV, EV, CV, SV, CPI, SPI, EAC and VAC for each activity and consolidated for the ' +
      'project, with the interpretation of CPI and SPI. Creates no resource, so it responds 200.',
  })
  @ApiOkResponse({ type: EvmCalculationResultDto, description: 'Indicators calculated.' })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description:
      'Invalid input: BAC must be > 0, percentages between 0 and 100, AC ≥ 0, id and name not empty, ' +
      'and no unknown properties.',
  })
  @ApiInternalServerErrorResponse({
    type: ErrorResponseDto,
    description: 'Unexpected error while calculating. The detail goes to the log.',
  })
  calculate(@Body() request: EvmCalculationRequestDto): EvmCalculationResult {
    return this.evmCalculationService.calculate(request);
  }
}
