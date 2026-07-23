import DataLoader from 'dataloader';
import { Injectable } from '@nestjs/common';
import { IncidentsService } from '../services/incidents.service';
import { CommentDTO } from '../types/comment-dto.type';

@Injectable()
export class CommentsLoader {
  constructor(private readonly incidentsService: IncidentsService) {}

  readonly batch = new DataLoader<string, CommentDTO[]>(
    async (incidentIds) => {
      return this.incidentsService.getCommentsBatch(incidentIds as string[]);
    },
  );
}
