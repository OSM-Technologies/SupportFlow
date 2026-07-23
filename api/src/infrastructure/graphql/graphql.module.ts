import { Module } from '@nestjs/common';
import { GraphQLModule as NestGraphQLModule } from '@nestjs/graphql';
import { ApolloDriver, ApolloDriverConfig } from '@nestjs/apollo';
import { join } from 'path';
import { GraphQLJSON } from 'graphql-type-json';
import { DateScalar } from './scalars/date.scalar';
import { formatGqlError } from './filters/gql-error.filter';

@Module({
  imports: [
    NestGraphQLModule.forRoot<ApolloDriverConfig>({
      driver: ApolloDriver,
      autoSchemaFile: join(process.cwd(), 'src/schema.gql'),
      sortSchema: true,
      playground: true,
      introspection: true,
      context: ({ req, res }: { req: Request; res: Response }) => ({
        req,
        res,
      }),
      formatError: formatGqlError,
      resolvers: { JSON: GraphQLJSON },
      csrfPrevention: false,
    }),
  ],
  providers: [DateScalar],
  exports: [DateScalar],
})
export class GraphQLModule {}
