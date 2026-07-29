import DataLoader from 'dataloader';
import { Injectable } from '@nestjs/common';
import { UserCacheService } from '../services/user-cache.service';
import { UserDTO } from '../types/user-dto.type';

@Injectable()
export class UsersLoader {
  constructor(private readonly userCache: UserCacheService) {}

  readonly batch = new DataLoader<string, UserDTO | null>(
    async (ids) => {
      const users = await this.userCache.findByIds(ids as string[]);
      const map = new Map(users.map((u) => [u.id, u]));
      return ids.map((id) => map.get(id as string) ?? null);
    },
  );
}
