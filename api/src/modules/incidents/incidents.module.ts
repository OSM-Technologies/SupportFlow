import { Module } from '@nestjs/common';
import { IncidentsResolver } from './graphql/incidents.resolver';
import { CommentsResolver } from './graphql/comments.resolver';
import { IncidentsService } from './services/incidents.service';
import { SlaCronService } from './services/sla-cron.service';
import { AttachmentsController } from './controllers/attachments.controller';
import { CommentsLoader } from './loaders/comments.loader';
import { NotificationsModule } from '../notifications/notifications.module';

@Module({
  imports: [NotificationsModule],
  controllers: [AttachmentsController],
  providers: [IncidentsResolver, CommentsResolver, IncidentsService, CommentsLoader, SlaCronService],
  exports: [IncidentsService, CommentsLoader],
})
export class IncidentsModule {}
