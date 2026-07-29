import { Global, Module } from '@nestjs/common';
import { S3StorageService } from './s3-storage.service';
import { LocalStorageService } from './local-storage.service';
import { STORAGE_SERVICE } from './storage.interface';

const storageEndpoint = process.env.S3_ENDPOINT || process.env.STORAGE_ENDPOINT || '';
const USE_LOCAL = storageEndpoint === '' || storageEndpoint.startsWith('/');

@Global()
@Module({
  providers: [
    {
      provide: STORAGE_SERVICE,
      useClass: USE_LOCAL ? LocalStorageService : S3StorageService,
    },
  ],
  exports: [STORAGE_SERVICE],
})
export class StorageModule {}

