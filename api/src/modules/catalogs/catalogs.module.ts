import { Global, Module } from '@nestjs/common';
import { CatalogsService } from './services/catalogs.service';

@Global()
@Module({
  providers: [CatalogsService],
  exports: [CatalogsService],
})
export class CatalogsModule {}
