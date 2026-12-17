import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiProperty, ApiTags } from '@nestjs/swagger';

export const HEALTH_STATUS_UP = 'up';

export class HealthResponseDto {
  @ApiProperty({ enum: [HEALTH_STATUS_UP], example: HEALTH_STATUS_UP })
  status!: typeof HEALTH_STATUS_UP;
}

@ApiTags('Health')
@Controller('health')
export class HealthController {
  @Get()
  @ApiOperation({
    summary: 'Liveness check',
    description: 'Responds while the service is running.',
  })
  @ApiOkResponse({ type: HealthResponseDto, description: 'The service is up.' })
  check(): HealthResponseDto {
    return { status: HEALTH_STATUS_UP };
  }
}
