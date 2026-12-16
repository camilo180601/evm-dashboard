import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { HealthModule } from './health/health.module';
import { ProjectsModule } from './projects/projects.module';

const DEFAULT_MONGODB_URI = 'mongodb://localhost:27017/evm';

@Module({
  imports: [
    MongooseModule.forRootAsync({
      useFactory: () => ({ uri: process.env.MONGODB_URI ?? DEFAULT_MONGODB_URI }),
    }),
    HealthModule,
    ProjectsModule,
  ],
})
export class AppModule {}
