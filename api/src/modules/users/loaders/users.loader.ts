import DataLoader from 'dataloader';
import { Injectable } from '@nestjs/common';
import { UsersService } from '../services/users.service';

interface UserDTO {
  id: string;
  email: string;
  name: string;
  role: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

@Injectable()
export class UsersLoader {
  constructor(private readonly usersService: UsersService) {}

  readonly batch = new DataLoader<string, UserDTO | null>(
    async (ids) => {
      const users = await this.usersService.findByIds(ids as string[]);
      const map = new Map(users.map((u) => [u.id, u]));
      return ids.map((id) => map.get(id as string) ?? null);
    },
  );
}
