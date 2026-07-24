import { Module } from '@nestjs/common';
import { SettingsService } from './services/settings.service';

@Module({
  providers: [SettingsService],
  exports: [SettingsService],
})
export class SettingsModule {}
