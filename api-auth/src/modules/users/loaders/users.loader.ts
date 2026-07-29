import { Injectable } from '@nestjs/common';
import { UsersService } from '../services/users.service';

@Injectable()
export class UsersLoader {
  constructor(private readonly usersService: UsersService) {}

  async load(id: string) {
    return this.usersService.findById(id);
  }

  async loadMany(ids: string[]) {
    return this.usersService.findByIds(ids);
  }
}
