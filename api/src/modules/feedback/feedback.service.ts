import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../infrastructure/prisma/prisma.service';

@Injectable()
export class FeedbackService {
  constructor(private readonly prisma: PrismaService) {}

  async submit(userId: string, incidentId: string, rating: number, comment?: string) {
    if (rating < 1 || rating > 5) throw new Error('Rating must be between 1 and 5');
    return this.prisma.incidentFeedback.upsert({
      where: { userId_incidentId: { userId, incidentId } },
      update: { rating, comment: comment ?? null },
      create: { userId, incidentId, rating, comment: comment ?? null },
    });
  }

  async getForIncident(incidentId: string) {
    return this.prisma.incidentFeedback.findMany({ where: { incidentId } });
  }

  async getAverageSatisfaction() {
    const result = await this.prisma.incidentFeedback.aggregate({
      _avg: { rating: true },
      _count: { rating: true },
    });
    return {
      average: result._avg.rating ?? 0,
      total: result._count.rating ?? 0,
    };
  }

  async getRecentActivity(limit = 10) {
    return this.prisma.incidentEvent.findMany({
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
  }
}
