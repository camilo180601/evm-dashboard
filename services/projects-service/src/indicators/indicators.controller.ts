import { Controller, Get } from '@nestjs/common';
import {
  ApiInternalServerErrorResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiServiceUnavailableResponse,
  ApiTags,
} from '@nestjs/swagger';
import { ApiMalformedIdResponse } from '../common/api-error-responses';
import { ErrorResponseDto } from '../common/error-response.dto';
import { ApiProjectIdParam, PROJECT_ID_PARAM, ProjectIdParam } from '../common/route-params';
import { ProjectIndicatorsResponseDto } from './dto/project-indicators-response.dto';
import { IndicatorsService } from './indicators.service';

@ApiTags('Indicators')
@Controller(`projects/:${PROJECT_ID_PARAM}/indicators`)
export class IndicatorsController {
  constructor(private readonly indicatorsService: IndicatorsService) {}

  @Get()
  @ApiOperation({
    summary: 'Get the EVM indicators of a project',
    description:
      'Calculates PV, EV, CV, SV, CPI, SPI, EAC and VAC per activity and consolidated for the ' +
      'project, on every read (D-010). The calculation is done by evm-service. An indicator that ' +
      'cannot be calculated is null, with a status and a reason (D-006).',
  })
  @ApiProjectIdParam()
  @ApiOkResponse({ type: ProjectIndicatorsResponseDto, description: 'The indicators.' })
  @ApiMalformedIdResponse('Malformed projectId.')
  @ApiNotFoundResponse({ type: ErrorResponseDto, description: 'No project with that id.' })
  @ApiInternalServerErrorResponse({
    type: ErrorResponseDto,
    description:
      'evm-service rejected the request or answered outside the contract (D-021), or an ' +
      'unexpected error such as MongoDB not answering. The detail goes to the log.',
  })
  @ApiServiceUnavailableResponse({
    type: ErrorResponseDto,
    description: 'evm-service did not respond, timed out or failed. Projects stay available.',
  })
  findByProject(@ProjectIdParam() projectId: string): Promise<ProjectIndicatorsResponseDto> {
    return this.indicatorsService.findByProject(projectId);
  }
}
