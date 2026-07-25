import { ObjectType, Field, ID, Int } from '@nestjs/graphql';

@ObjectType('IncidentAttachment')
export class IncidentAttachmentEntity {
  @Field(() => ID) id: string;
  @Field() originalName: string;
  @Field() mimeType: string;
  @Field(() => Int) sizeBytes: number;
  @Field() createdAt: Date;
  @Field() incidentId: string;
  @Field() storageKey: string;
}
