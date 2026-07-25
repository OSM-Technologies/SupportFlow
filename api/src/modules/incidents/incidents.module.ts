import { Module } from '@nestjs/common';
import { IncidentsResolver } from './graphql/incidents.resolver';
import { IncidentsService } from './services/incidents.service';
import { AttachmentsController } from './controllers/attachments.controller';
import { CommentsLoader } from './loaders/comments.loader';
import { UsersModule } from '../users/users.module';
import { NotificationsModule } from '../notifications/notifications.module';

@Module({
  imports: [UsersModule, NotificationsModule],
  controllers: [AttachmentsController],
  providers: [IncidentsResolver, IncidentsService, CommentsLoader],
  exports: [IncidentsService, CommentsLoader],
})
export class IncidentsModule {}
