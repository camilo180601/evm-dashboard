import { Module } from '@nestjs/common';
import { EVM_CLIENT_OPTIONS, EvmClient, type EvmClientOptions } from './evm-client';

const DEFAULT_EVM_SERVICE_URL = 'http://localhost:3001';
const DEFAULT_TIMEOUT_MS = 3000;

@Module({
  providers: [
    {
      provide: EVM_CLIENT_OPTIONS,
      useFactory: (): EvmClientOptions => ({
        baseUrl: process.env.EVM_SERVICE_URL ?? DEFAULT_EVM_SERVICE_URL,
        timeoutMs: Number(process.env.EVM_SERVICE_TIMEOUT_MS ?? DEFAULT_TIMEOUT_MS),
      }),
    },
    EvmClient,
  ],
  exports: [EvmClient],
})
export class EvmClientModule {}
