import { Global, Module } from '@nestjs/common';
import { CatalogsService } from './services/catalogs.service';
import { CatalogsResolver } from './graphql/catalogs.resolver';

@Global()
@Module({
  providers: [CatalogsService, CatalogsResolver],
  exports: [CatalogsService],
})
export class CatalogsModule {}
