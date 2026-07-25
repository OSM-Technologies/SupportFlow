import { Module } from '@nestjs/common';
import { GraphQLModule as NestGraphQLModule } from '@nestjs/graphql';
import { ApolloDriver, ApolloDriverConfig } from '@nestjs/apollo';
import { join } from 'path';
import { DateScalar } from './scalars/date.scalar';
import { formatGqlError } from './filters/gql-error.filter';
import { depthLimitValidator } from './validators/depth-limit.validator';

@Module({
  imports: [
    NestGraphQLModule.forRoot<ApolloDriverConfig>({
      driver: ApolloDriver,
      autoSchemaFile: join(process.cwd(), 'src/schema.gql'),
      sortSchema: true,
      playground: true,
      introspection: true,
      subscriptions: {
        'graphql-ws': {
          path: '/graphql',
          onConnect: (_ctx: any) => {
            // Allow all connections; auth handled at resolver level
          },
        },
      },
      context: ({ req, res }: { req: Request; res: Response }) => ({
        req,
        res,
      }),
      formatError: formatGqlError,
      csrfPrevention: false,
      validationRules: [depthLimitValidator],
    }),
  ],
  providers: [DateScalar],
  exports: [DateScalar],
})
export class GraphQLModule {}
