import { Controller, Get } from '@nestjs/common';

export const HEALTH_STATUS_UP = 'up';

export interface HealthResponse {
  status: typeof HEALTH_STATUS_UP;
}

@Controller('health')
export class HealthController {
  @Get()
  check(): HealthResponse {
    return { status: HEALTH_STATUS_UP };
  }
}
