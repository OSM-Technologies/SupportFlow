import {
  Controller,
  Get,
  Param,
  Res,
  UseGuards,
  ForbiddenException,
  Request,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import type { Response } from 'express';
import { ReportsService } from '../services/reports.service';

// eslint-disable-next-line @typescript-eslint/no-var-requires
const JsPDF = require('jspdf').jsPDF;
// eslint-disable-next-line @typescript-eslint/no-var-requires
const autoTable = require('jspdf-autotable').default;

@Controller('reports')
@UseGuards(AuthGuard('jwt'))
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  private requireRole(req: { user?: { role?: string } }, ...roles: string[]) {
    if (!req.user || !roles.includes(req.user.role ?? '')) {
      throw new ForbiddenException('Insufficient permissions');
    }
  }

  @Get('general/pdf')
  async getGeneralPdf(
    @Request() req: { user: { role: string } },
    @Res({ passthrough: false }) res: Response,
  ) {
    this.requireRole(req, 'ADMIN', 'TECHNICIAN');
    const data = await this.reportsService.getGeneralReport();
    const pdfBuffer = await this.generatePdf('Reporte General', data);
    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': 'attachment; filename="reporte-general.pdf"',
      'Content-Length': String(pdfBuffer.length),
    });
    res.end(pdfBuffer);
  }

  @Get('user/:userId/pdf')
  async getUserPdf(
    @Request() req: { user: { role: string } },
    @Param('userId') userId: string,
    @Res({ passthrough: false }) res: Response,
  ) {
    this.requireRole(req, 'ADMIN');
    const data = await this.reportsService.getReportByUser(userId);
    const pdfBuffer = await this.generatePdf('Reporte por Usuario', data);
    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="reporte-usuario-${userId}.pdf"`,
      'Content-Length': String(pdfBuffer.length),
    });
    res.end(pdfBuffer);
  }

  @Get('technician/:technicianId/pdf')
  async getTechnicianPdf(
    @Request() req: { user: { role: string } },
    @Param('technicianId') technicianId: string,
    @Res({ passthrough: false }) res: Response,
  ) {
    this.requireRole(req, 'ADMIN', 'TECHNICIAN');
    const data = await this.reportsService.getReportByTechnician(technicianId);
    const pdfBuffer = await this.generatePdf('Reporte por Tecnico', data);
    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="reporte-tecnico-${technicianId}.pdf"`,
      'Content-Length': String(pdfBuffer.length),
    });
    res.end(pdfBuffer);
  }

  private formatDate(date: string | Date): string {
    const d = typeof date === 'string' ? new Date(date) : date;
    return d.toLocaleDateString('es-MX', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  private statusLabel(status: string): string {
    const labels: Record<string, string> = {
      PENDING: 'Pendiente',
      IN_PROGRESS: 'En Progreso',
      RESOLVED: 'Resuelta',
      CLOSED: 'Cerrada',
    };
    return labels[status] ?? status;
  }

  private priorityLabel(priority: string): string {
    const labels: Record<string, string> = {
      LOW: 'Baja',
      MEDIUM: 'Media',
      HIGH: 'Alta',
      CRITICAL: 'Critica',
    };
    return labels[priority] ?? priority;
  }

  private statusColor(status: string): [number, number, number] {
    const colors: Record<string, [number, number, number]> = {
      PENDING: [156, 163, 175],
      IN_PROGRESS: [59, 130, 246],
      RESOLVED: [34, 197, 94],
      CLOSED: [168, 85, 247],
    };
    return colors[status] ?? [107, 114, 128];
  }

  private statusBgColor(status: string): [number, number, number] {
    const colors: Record<string, [number, number, number]> = {
      PENDING: [243, 244, 246],
      IN_PROGRESS: [219, 234, 254],
      RESOLVED: [220, 252, 231],
      CLOSED: [243, 232, 255],
    };
    return colors[status] ?? [243, 244, 246];
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private async generatePdf(title: string, data: any): Promise<Buffer> {
    const doc: any = new JsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
    const primaryColor: [number, number, number] = [37, 99, 235];
    const today = new Date().toLocaleDateString('es-MX', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
    const totalIncidents: number = data.totalIncidents ?? 0;

    this.drawHeader(doc, title, today);
    this.drawSummaryBox(doc, data);

    const incidents: Array<Record<string, unknown>> = data.incidents ?? [];
    const tableRows = incidents.map((inc) => [
      String(inc.title ?? '').length > 55
        ? String(inc.title).slice(0, 52) + '...'
        : String(inc.title ?? ''),
      this.statusLabel(String(inc.status ?? '')),
      this.priorityLabel(String(inc.priority ?? '')),
      String(inc.category ?? 'N/A'),
      String(inc.createdBy ?? 'N/A'),
      String(inc.assignedTo ?? 'Sin asignar'),
      this.formatDate(String(inc.createdAt ?? '')),
    ]);

    let startY = 52;

    if (data.user) {
      doc.setFontSize(11);
      doc.setTextColor(60, 60, 60);
      doc.text(
        `Usuario: ${data.user.name} (${data.user.email}) — ${data.user.role}`,
        14,
        startY,
      );
      startY += 6;
    }
    if (data.technician) {
      doc.setFontSize(11);
      doc.setTextColor(60, 60, 60);
      doc.text(
        `Tecnico: ${data.technician.name} (${data.technician.email})`,
        14,
        startY,
      );
      startY += 6;
    }
    if (data.byStatus) {
      doc.setFontSize(9);
      let sx = 14;
      for (const s of data.byStatus) {
        const bg = this.statusBgColor(String(s.status));
        const fg = this.statusColor(String(s.status));
        doc.setFillColor(...bg);
        doc.setDrawColor(...fg);
        doc.setLineWidth(0.3);
        doc.roundedRect(sx, startY - 5, 38, 10, 2, 2, 'FD');
        doc.setTextColor(...fg);
        doc.text(`${s.count} ${this.statusLabel(String(s.status))}`, sx + 2, startY + 1.5);
        sx += 42;
      }
      startY += 10;
    }

    autoTable(doc, {
      head: [['Titulo', 'Estado', 'Prioridad', 'Categoria', 'Creador', 'Asignado', 'Fecha']],
      body: tableRows,
      startY,
      theme: 'grid',
      headStyles: {
        fillColor: primaryColor,
        textColor: [255, 255, 255],
        fontStyle: 'bold',
        fontSize: 8,
        halign: 'left',
        cellPadding: 2,
      },
      bodyStyles: {
        fontSize: 7.5,
        cellPadding: 2,
        lineColor: [226, 232, 240],
        lineWidth: 0.1,
      },
      columnStyles: {
        0: { cellWidth: 58 },
        1: { cellWidth: 22 },
        2: { cellWidth: 18 },
        3: { cellWidth: 24 },
        4: { cellWidth: 30 },
        5: { cellWidth: 30 },
        6: { cellWidth: 30 },
      },
      alternateRowStyles: {
        fillColor: [248, 250, 252],
      },
      margin: { left: 10, right: 10 },
    });

    this.drawFooter(doc, today, totalIncidents);

    const arrayBuffer = doc.output('arraybuffer');
    return Buffer.from(arrayBuffer);
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private drawHeader(doc: any, title: string, date: string): void {
    doc.setFillColor(37, 99, 235);
    doc.rect(0, 0, 297, 24, 'F');

    doc.setFontSize(18);
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.text(`SupportFlow — ${title}`, 14, 14);

    doc.setFontSize(8);
    doc.setTextColor(190, 210, 255);
    doc.setFont('helvetica', 'normal');
    doc.text(`Generado: ${date}`, 14, 21);
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private drawSummaryBox(doc: any, data: any): void {
    const totalIncidents: number = data.totalIncidents ?? 0;

    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(30, 30, 30);
    doc.text('Resumen', 14, 34);

    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(37, 99, 235);
    doc.text(String(totalIncidents), 14, 42);

    doc.setFontSize(7);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(120, 120, 120);
    doc.text('Incidencias totales', 14, 47);

    if (data.byStatus && data.byStatus.length > 0) {
      let x = 55;
      for (const s of data.byStatus) {
        const bg = this.statusBgColor(String(s.status));
        const fg = this.statusColor(String(s.status));
        doc.setFillColor(...bg);
        doc.setDrawColor(...fg);
        doc.setLineWidth(0.3);
        doc.roundedRect(x, 34, 42, 14, 2, 2, 'FD');

        doc.setFontSize(11);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(...fg);
        doc.text(String(s.count), x + 3, 42);

        doc.setFontSize(6);
        doc.setFont('helvetica', 'normal');
        doc.text(this.statusLabel(String(s.status)), x + 3, 46.5);

        x += 46;
      }
    }
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private drawFooter(doc: any, date: string, total: number): void {
    const pageCount: number = doc.getNumberOfPages();

    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i);
      doc.setFontSize(7);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(150, 150, 150);
      doc.text(
        `SupportFlow — ${total} incidencias — ${date} — Pagina ${i} de ${pageCount}`,
        10,
        205,
      );
    }
  }
}
