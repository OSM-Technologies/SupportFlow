export interface CommentDTO {
  id: string;
  content: string;
  authorId: string;
  incidentId: string;
  createdAt: Date;
  updatedAt: Date;
}
