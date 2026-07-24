import api from '@/lib/axios';

export async function gqlRequest<T>(query: string, variables?: Record<string, unknown>): Promise<T> {
  const { data } = await api.post<{ data: T; errors?: { message: string }[] }>('/graphql', {
    query,
    variables,
  });

  if (data.errors?.length) {
    throw new Error(data.errors[0].message);
  }

  return data.data;
}
