import { Resolver, ResolveField, Parent } from '@nestjs/graphql';
import { CommentEntity } from '../entities/comment.entity';
import { UserEntity } from '../../../modules/auth-cache/types/user.entity';
import { UsersLoader } from '../../../modules/auth-cache/loaders/users.loader';

@Resolver(() => CommentEntity)
export class CommentsResolver {
  constructor(private readonly usersLoader: UsersLoader) {}

  @ResolveField('author', () => UserEntity, { nullable: true })
  getAuthor(@Parent() comment: CommentEntity) {
    return this.usersLoader.batch.load(comment.authorId);
  }
}
