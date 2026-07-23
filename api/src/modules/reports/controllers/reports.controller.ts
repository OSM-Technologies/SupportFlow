import {
  Controller,
  Get,
  Param,
  Query,
  Res,
  UseGuards,
  StreamableFile,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import type { Response } from 'express';
import { ReportsService } from '../services/reports.service';

@Controller('reports')
@UseGuards(AuthGuard('jwt'))
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get('general/pdf')
  async getGeneralPdf(@Res({ passthrough: false }) res: Response) {
    const data = await this.reportsService.getGeneralReport();
    const pdfBuffer = await this.generateGeneralPdf(data);

    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': 'attachment; filename="reporte-general.pdf"',
    });
    res.send(pdfBuffer);
  }

  @Get('user/:userId/pdf')
  async getUserPdf(
    @Param('userId') userId: string,
    @Res({ passthrough: false }) res: Response,
  ) {
    const data = await this.reportsService.getReportByUser(userId);
    const pdfBuffer = await this.generateUserPdf(data);

    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="reporte-usuario-${userId}.pdf"`,
    });
    res.send(pdfBuffer);
  }

  @Get('technician/:technicianId/pdf')
  async getTechnicianPdf(
    @Param('technicianId') technicianId: string,
    @Res({ passthrough: false }) res: Response,
  ) {
    const data = await this.reportsService.getReportByTechnician(technicianId);
    const pdfBuffer = await this.generateTechnicianPdf(data);

    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="reporte-tecnico-${technicianId}.pdf"`,
    });
    res.send(pdfBuffer);
  }

  private async generateGeneralPdf(data: Record<string, unknown>): Promise<Buffer> {
    const { jsPDF } = await import('jspdf');
    const doc = new jsPDF();

    doc.setFontSize(18);
    doc.text('SupportFlow - Reporte General', 14, 20);

    doc.setFontSize(12);
    doc.text(`Fecha: ${new Date((data.generatedAt as string)).toLocaleDateString()}`, 14, 30);
    doc.text(`Total de incidencias: ${data.totalIncidents}`, 14, 38);

    let y = 48;
    doc.setFontSize(14);
    doc.text('Por Estado:', 14, y);
    y += 8;
    const byStatus = data.byStatus as Array<{ status: string; count: number }>;
    for (const s of byStatus) {
      doc.setFontSize(11);
      doc.text(`  ${s.status}: ${s.count}`, 14, y);
      y += 6;
    }

    y += 6;
    doc.setFontSize(14);
    doc.text('Incidencias:', 14, y);
    y += 8;

    const incidents = data.incidents as Array<Record<string, unknown>>;
    for (const inc of incidents.slice(0, 50)) {
      if (y > 270) {
        doc.addPage();
        y = 20;
      }
      doc.setFontSize(10);
      doc.text(
        `${inc.title} [${inc.status}] - ${inc.createdBy} - ${new Date(inc.createdAt as string).toLocaleDateString()}`,
        14,
        y,
      );
      y += 6;
    }

    return Buffer.from(doc.output('arraybuffer'));
  }

  private async generateUserPdf(data: Record<string, unknown>): Promise<Buffer> {
    const { jsPDF } = await import('jspdf');
    const doc = new jsPDF();

    doc.setFontSize(18);
    doc.text('SupportFlow - Reporte por Usuario', 14, 20);

    const user = data.user as Record<string, unknown>;
    doc.setFontSize(12);
    doc.text(`Usuario: ${user.name} (${user.email})`, 14, 30);
    doc.text(`Rol: ${user.role}`, 14, 38);
    doc.text(`Total de incidencias: ${data.totalIncidents}`, 14, 46);

    let y = 56;
    doc.setFontSize(14);
    doc.text('Incidencias:', 14, y);
    y += 8;

    const incidents = data.incidents as Array<Record<string, unknown>>;
    for (const inc of incidents.slice(0, 50)) {
      if (y > 270) {
        doc.addPage();
        y = 20;
      }
      doc.setFontSize(10);
      doc.text(
        `${inc.title} [${inc.status}] [${inc.priority}] - ${new Date(inc.createdAt as string).toLocaleDateString()}`,
        14,
        y,
      );
      y += 6;
    }

    return Buffer.from(doc.output('arraybuffer'));
  }

  private async generateTechnicianPdf(data: Record<string, unknown>): Promise<Buffer> {
    const { jsPDF } = await import('jspdf');
    const doc = new jsPDF();

    doc.setFontSize(18);
    doc.text('SupportFlow - Reporte por Tecnico', 14, 20);

    const tech = data.technician as Record<string, unknown>;
    doc.setFontSize(12);
    doc.text(`Tecnico: ${tech.name} (${tech.email})`, 14, 30);
    doc.text(`Total de incidencias: ${data.totalIncidents}`, 14, 38);

    let y = 48;
    doc.setFontSize(14);
    doc.text('Por Estado:', 14, y);
    y += 8;
    const byStatus = data.byStatus as Array<{ status: string; count: number }>;
    for (const s of byStatus) {
      doc.setFontSize(11);
      doc.text(`  ${s.status}: ${s.count}`, 14, y);
      y += 6;
    }

    y += 6;
    doc.setFontSize(14);
    doc.text('Incidencias:', 14, y);
    y += 8;

    const incidents = data.incidents as Array<Record<string, unknown>>;
    for (const inc of incidents.slice(0, 50)) {
      if (y > 270) {
        doc.addPage();
        y = 20;
      }
      doc.setFontSize(10);
      doc.text(
        `${inc.title} [${inc.status}] - ${inc.createdBy} - ${new Date(inc.createdAt as string).toLocaleDateString()}`,
        14,
        y,
      );
      y += 6;
    }

    return Buffer.from(doc.output('arraybuffer'));
  }
}
