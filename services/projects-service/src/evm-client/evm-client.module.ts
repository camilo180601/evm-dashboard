import { Module } from '@nestjs/common';
import { EvmClient } from './evm-client';
import { EVM_CLIENT_OPTIONS, evmClientOptionsFrom } from './evm-client-options';

@Module({
  providers: [
    { provide: EVM_CLIENT_OPTIONS, useFactory: () => evmClientOptionsFrom(process.env) },
    EvmClient,
  ],
  exports: [EvmClient],
})
export class EvmClientModule {}
