import { Global, Module } from '@nestjs/common';
import { ProjectsService } from './services/projects.service';
import { ProjectsResolver } from './graphql/projects.resolver';

@Global()
@Module({
  providers: [ProjectsService, ProjectsResolver],
  exports: [ProjectsService],
})
export class ProjectsModule {}
