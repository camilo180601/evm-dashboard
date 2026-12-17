import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ProjectsController } from './projects.controller';
import { ProjectsService } from './projects.service';
import { Project, ProjectSchema } from './schemas/project.schema';

const projectModel = MongooseModule.forFeature([{ name: Project.name, schema: ProjectSchema }]);

@Module({
  imports: [projectModel],
  controllers: [ProjectsController],
  providers: [ProjectsService],
  exports: [projectModel, ProjectsService],
})
export class ProjectsModule {}
