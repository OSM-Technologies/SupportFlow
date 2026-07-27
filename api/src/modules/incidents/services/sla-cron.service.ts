import { Injectable, Logger } from "@nestjs/common";
import { Cron, CronExpression } from "@nestjs/schedule";
import { PrismaService } from "../../../infrastructure/prisma/prisma.service";
import { NotificationsService } from "../../notifications/notifications.service";

@Injectable()
export class SlaCronService {
  private readonly logger = new Logger(SlaCronService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
  ) {}

  @Cron(CronExpression.EVERY_MINUTE)
  async handleSlaBreaches() {
    this.logger.log("Checking for breached SLAs...");
    const now = new Date();

    const breachedIncidents = await this.prisma.incident.findMany({
      where: {
        slaBreached: false,
        slaResolveAt: { lt: now },
        resolvedAt: null,
        closedAt: null,
      },
    });

    if (breachedIncidents.length === 0) return;

    const highestPriority = await this.prisma.priority.findFirst({
      orderBy: { order: "desc" },
    });

    for (const incident of breachedIncidents) {
      this.logger.log(`Incident ${incident.id} breached SLA.`);
      
      const updateData: any = { slaBreached: true, slaEscalated: true };
      if (highestPriority) {
          updateData.priorityId = highestPriority.id;
      }
      
      await this.prisma.incident.update({
        where: { id: incident.id },
        data: updateData,
      });

      await this.prisma.incidentEvent.create({
        data: {
          incidentId: incident.id,
          type: "PRIORITY_CHANGED" as any,
          actorId: incident.createdById,
          metadata: { reason: "SLA Breach", escalated: true },
        },
      });

      if (incident.assignedToId) {
        await this.notifications.create(
          incident.assignedToId,
          "SLA_BREACH",
          "SLA Incumplido",
          `La incidencia "${incident.title}" ha incumplido su SLA y fue escalada.`,
        );
      }
    }
  }
}
