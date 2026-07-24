import { Injectable, NotFoundException, ConflictException, BadRequestException, ForbiddenException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../../../infrastructure/prisma/prisma.service';
import { CreateUserInput, UpdateUserInput } from '../dto/user.input';
import { UserRole } from '../enums/user-role.enum';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(page: number, limit: number, role?: UserRole, search?: string) {
    const skip = (page - 1) * limit;
    const where: Record<string, unknown> = {};

    if (role) {
      where.role = role;
    }

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [users, total] = await Promise.all([
      this.prisma.user.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.user.count({ where }),
    ]);

    return {
      items: users.map(this.mapUser),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findById(id: string) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return this.mapUser(user);
  }

  async findByIds(ids: string[]) {
    const users = await this.prisma.user.findMany({
      where: { id: { in: ids } },
    });
    return users.map(this.mapUser);
  }

  async findByEmail(email: string) {
    const user = await this.prisma.user.findUnique({ where: { email } });
    return user ? this.mapUser(user) : null;
  }

  async create(input: CreateUserInput) {
    const existing = await this.prisma.user.findUnique({
      where: { email: input.email },
    });

    if (existing) {
      throw new ConflictException('Email already exists');
    }

    const hashedPassword = await bcrypt.hash(input.password, 12);

    const user = await this.prisma.user.create({
      data: {
        email: input.email,
        password: hashedPassword,
        name: input.name,
        role: input.role ?? UserRole.USER,
      },
    });

    return this.mapUser(user);
  }

  async update(id: string, input: UpdateUserInput, currentUserId?: string) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (currentUserId && id === currentUserId && input.isActive === false) {
      throw new ForbiddenException('You cannot deactivate yourself');
    }

    const data: Record<string, unknown> = {};

    if (input.name !== undefined) data.name = input.name;
    if (input.email !== undefined) data.email = input.email;
    if (input.role !== undefined) data.role = input.role;
    if (input.isActive !== undefined) data.isActive = input.isActive;
    if (input.password) {
      data.password = await bcrypt.hash(input.password, 12);
    }

    const updated = await this.prisma.user.update({
      where: { id },
      data,
    });

    return this.mapUser(updated);
  }

  async changePassword(id: string, currentPassword: string, newPassword: string) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (newPassword.length < 6) {
      throw new BadRequestException('Password must be at least 6 characters');
    }

    const hashedPassword = await bcrypt.hash(newPassword, 12);

    const updated = await this.prisma.user.update({
      where: { id },
      data: { password: hashedPassword },
    });

    return this.mapUser(updated);
  }

  async remove(id: string, currentUserId?: string) {
    if (currentUserId && id === currentUserId) {
      throw new ForbiddenException('You cannot delete yourself');
    }
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    const [incidentCount, commentCount] = await Promise.all([
      this.prisma.incident.count({
        where: {
          OR: [{ createdById: id }, { assignedToId: id }],
        },
      }),
      this.prisma.comment.count({ where: { authorId: id } }),
    ]);

    if (incidentCount > 0 || commentCount > 0) {
      throw new BadRequestException(
        `Cannot delete user: they have ${incidentCount} related incident(s) and ${commentCount} comment(s). Reassign or remove related records first.`,
      );
    }

    await this.prisma.user.delete({ where: { id } });
    return this.mapUser(user);
  }

  async getTechnicians() {
    const users = await this.prisma.user.findMany({
      where: {
        role: { in: [UserRole.TECHNICIAN, UserRole.ADMIN] },
        isActive: true,
      },
    });
    return users.map(this.mapUser);
  }

  async getStats() {
    const [total, byRole] = await Promise.all([
      this.prisma.user.count(),
      this.prisma.user.groupBy({
        by: ['role'],
        _count: { role: true },
      }),
    ]);

    return {
      total,
      byRole: byRole.map((r) => ({
        role: r.role,
        count: r._count.role,
      })),
    };
  }

  private mapUser(user: {
    id: string;
    email: string;
    name: string;
    role: string;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
  }) {
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role as UserRole,
      isActive: user.isActive,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };
  }
}
