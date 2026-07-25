import {
  Controller,
  Get,
  Param,
  Res,
  UseGuards,
  ForbiddenException,
  Request,
  Inject,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import type { Response } from 'express';
import { ReportsService } from '../services/reports.service';
import { PrismaService } from '../../../infrastructure/prisma/prisma.service';
import type { StorageService } from '../../../infrastructure/storage/storage.interface';
import { STORAGE_SERVICE } from '../../../infrastructure/storage/storage.interface';

// eslint-disable-next-line @typescript-eslint/no-var-requires
const JsPDF = require('jspdf').jsPDF;
// eslint-disable-next-line @typescript-eslint/no-var-requires
const autoTable = require('jspdf-autotable').default;

const BLUE: [number, number, number] = [37, 99, 235];
const BLUE_LIGHT: [number, number, number] = [219, 234, 254];
const GRAY: [number, number, number] = [107, 114, 128];
const GRAY_LIGHT: [number, number, number] = [243, 244, 246];
const DARK: [number, number, number] = [30, 41, 59];

const CHART_COLORS: [number, number, number][] = [
  [37, 99, 235], [16, 185, 129], [245, 158, 11], [239, 68, 68],
  [139, 92, 246], [236, 72, 153], [6, 182, 212], [251, 146, 60],
  [34, 197, 94], [168, 85, 247],
];

@Controller('reports')
@UseGuards(AuthGuard('jwt'))
export class ReportsController {
  constructor(
    private readonly reportsService: ReportsService,
    private readonly prisma: PrismaService,
    @Inject(STORAGE_SERVICE) private readonly storage: StorageService,
  ) {}

  private requireRole(req: { user?: { role?: string } }, ...roles: string[]) {
    if (!req.user || !roles.includes(req.user.role ?? '')) {
      throw new ForbiddenException('Insufficient permissions');
    }
  }

  private async saveReport(pdfBuffer: Buffer, userId: string, type: string): Promise<string> {
    const key = `reports/${Date.now()}-${type}-${userId}.pdf`;
    try { await this.storage.upload(pdfBuffer, key, 'application/pdf'); } catch { /* ignore */ }
    return key;
  }

  @Get('general/pdf')
  async getGeneralPdf(
    @Request() req: { user: { id: string; role: string } },
    @Res({ passthrough: false }) res: Response,
  ) {
    this.requireRole(req, 'ADMIN', 'TECHNICIAN');
    const data = await this.reportsService.getGeneralReport();
    const pdfBuffer = await this.generatePdf('Reporte General', data);
    const storageKey = await this.saveReport(pdfBuffer, req.user.id, 'general');
    await this.prisma.report.create({
      data: { type: 'general', storageKey, generatedById: req.user.id },
    });
    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': 'attachment; filename="reporte-general.pdf"',
      'Content-Length': String(pdfBuffer.length),
    });
    res.end(pdfBuffer);
  }

  @Get('user/:userId/pdf')
  async getUserPdf(
    @Request() req: { user: { id: string; role: string } },
    @Param('userId') userId: string,
    @Res({ passthrough: false }) res: Response,
  ) {
    this.requireRole(req, 'ADMIN');
    const data = await this.reportsService.getReportByUser(userId);
    const pdfBuffer = await this.generatePdf('Reporte por Usuario', data);
    const storageKey = await this.saveReport(pdfBuffer, req.user.id, 'user');
    await this.prisma.report.create({
      data: { type: 'user', storageKey, generatedById: req.user.id },
    });
    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="reporte-usuario-${userId}.pdf"`,
      'Content-Length': String(pdfBuffer.length),
    });
    res.end(pdfBuffer);
  }

  @Get('technician/:technicianId/pdf')
  async getTechnicianPdf(
    @Request() req: { user: { id: string; role: string } },
    @Param('technicianId') technicianId: string,
    @Res({ passthrough: false }) res: Response,
  ) {
    this.requireRole(req, 'ADMIN', 'TECHNICIAN');
    const data = await this.reportsService.getReportByTechnician(technicianId);
    const pdfBuffer = await this.generatePdf('Reporte por Tecnico', data);
    const storageKey = await this.saveReport(pdfBuffer, req.user.id, 'technician');
    await this.prisma.report.create({
      data: { type: 'technician', storageKey, generatedById: req.user.id },
    });
    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="reporte-tecnico-${technicianId}.pdf"`,
      'Content-Length': String(pdfBuffer.length),
    });
    res.end(pdfBuffer);
  }

  @Get('history')
  async getHistory() {
    const reports = await this.prisma.report.findMany({
      orderBy: { createdAt: 'desc' },
      take: 50,
      include: { generatedBy: { select: { id: true, name: true } } },
    });
    return reports.map((r) => ({
      id: r.id,
      type: r.type,
      storageKey: r.storageKey,
      createdAt: r.createdAt,
      generatedBy: r.generatedBy.name,
    }));
  }

  @Get('download/:reportId')
  async downloadReport(
    @Param('reportId') reportId: string,
    @Res({ passthrough: false }) res: Response,
  ) {
    const report = await this.prisma.report.findUnique({ where: { id: reportId } });
    if (!report) {
      res.status(404).json({ message: 'Report not found' });
      return;
    }
    try {
      const { buffer } = await this.storage.getObject(report.storageKey);
      res.set({
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="reporte-${report.type}.pdf"`,
        'Content-Length': String(buffer.length),
      });
      res.end(buffer);
    } catch {
      res.status(404).json({ message: 'Report file not available' });
    }
  }

  // ===================== PDF GENERATION =====================

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private async generatePdf(title: string, data: any): Promise<Buffer> {
    const doc: any = new JsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const pageW = 210;
    const margin = 14;
    const today = this.fmtDate(new Date());

    let y = 16;

    this.drawTitlePage(doc, title, today, margin);
    y = 50;

    y = this.drawKpiCards(doc, data, margin, y);

    y = this.drawInfoBanner(doc, data, margin, y);

    if (data.byStatus && data.byStatus.length > 0) {
      if (y > 220) { doc.addPage(); y = 20; }
      y = this.drawBarChart(doc, 'Incidencias por Estado', data.byStatus, margin, y, pageW - margin * 2);
    }

    if (data.byPriority && data.byPriority.length > 0) {
      if (y > 220) { doc.addPage(); y = 20; }
      y = this.drawBarChart(doc, 'Incidencias por Prioridad', data.byPriority, margin, y, pageW - margin * 2);
    }

    if (data.byCategory && data.byCategory.length > 0) {
      if (y > 220) { doc.addPage(); y = 20; }
      y = this.drawBarChart(doc, 'Incidencias por Categoria', data.byCategory, margin, y, pageW - margin * 2);
    }

    if (data.byTechnician && data.byTechnician.length > 0) {
      if (y > 220) { doc.addPage(); y = 20; }
      y = this.drawBarChart(doc, 'Carga de Trabajo por Tecnico', data.byTechnician, margin, y, pageW - margin * 2);
    }

    const incidents: Array<Record<string, unknown>> = data.incidents ?? [];
    if (incidents.length > 0) {
      if (y > 200) { doc.addPage(); y = 20; }
      y = this.drawIncidentTable(doc, incidents, data, margin, y);
    }

    this.drawFooter(doc, today);

    const arrayBuffer = doc.output('arraybuffer');
    return Buffer.from(arrayBuffer);
  }

  // ===================== DRAWING METHODS =====================

  private drawTitlePage(doc: any, title: string, date: string, margin: number): void {
    // Blue header bar
    doc.setFillColor(...BLUE);
    doc.rect(0, 0, 210, 38, 'F');

    doc.setFontSize(22);
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.text('SupportFlow', margin, 18);

    doc.setFontSize(11);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(190, 210, 255);
    doc.text(title, margin, 26);

    doc.setFontSize(8);
    doc.text(`Generado: ${date}`, margin, 33);

    // Horizontal line separator
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.3);
    doc.line(margin, 44, 196, 44);
  }

  private drawKpiCards(doc: any, data: any, margin: number, startY: number): number {
    let y = startY;

    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...DARK);
    doc.text('Resumen Ejecutivo', margin, y);
    y += 8;

    const total = data.totalIncidents ?? 0;
    const resolved = data.resolvedCount ?? 0;
    const avgHours = data.avgResolutionHours ?? 0;
    const rate = data.resolutionRate ?? (total > 0 ? Math.round((resolved / total) * 100) : 0);
    const unassigned = data.unassignedCount ?? 0;

    const cards = [
      { label: 'Total Incidencias', value: String(total), color: BLUE },
      { label: 'Resueltas', value: String(resolved), color: [16, 185, 129] },
      { label: 'Tasa de Resolucion', value: `${rate}%`, color: [245, 158, 11] },
    ];
    if (data.avgResolutionHours !== undefined) {
      cards.push({ label: 'Tiempo Promedio', value: `${avgHours}h`, color: [139, 92, 246] });
    }
    if (data.unassignedCount !== undefined) {
      cards.push({ label: 'Sin Asignar', value: String(unassigned), color: [239, 68, 68] });
    }

    const cardW = (196 - margin) / cards.length;
    for (let i = 0; i < cards.length; i++) {
      const cx = margin + i * cardW;
      const c = cards[i];
      doc.setFillColor(...GRAY_LIGHT);
      doc.setDrawColor(226, 232, 240);
      doc.setLineWidth(0.2);
      doc.roundedRect(cx, y, cardW - 3, 20, 3, 3, 'FD');
      doc.setFontSize(16);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(...c.color);
      doc.text(c.value, cx + 3, y + 11);
      doc.setFontSize(6);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(...GRAY);
      doc.text(c.label, cx + 3, y + 17);
    }
    y += 26;
    return y;
  }

  private drawInfoBanner(doc: any, data: any, margin: number, y: number): number {
    if (data.user) {
      doc.setFontSize(9);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(...DARK);
      doc.text(`Usuario: ${data.user.name} (${data.user.email}) — Rol: ${data.user.role}`, margin, y);
      y += 8;
    }
    if (data.technician) {
      doc.setFontSize(9);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(...DARK);
      doc.text(`Tecnico: ${data.technician.name} (${data.technician.email})`, margin, y);
      y += 8;
    }
    return y;
  }

  private drawBarChart(
    doc: any,
    sectionTitle: string,
    items: Array<{ name: string; count: number }>,
    margin: number,
    startY: number,
    width: number,
  ): number {
    let y = startY;

    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...DARK);
    doc.text(sectionTitle, margin, y);
    y += 8;

    const maxCount = Math.max(...items.map((i) => i.count), 1);
    const barHeight = 7;
    const maxBarW = width - 100;
    const gap = 11;

    for (let i = 0; i < items.length; i++) {
      if (y + barHeight > 280) { doc.addPage(); y = 20; }
      const item = items[i];
      const color = CHART_COLORS[i % CHART_COLORS.length];
      const barW = Math.max((item.count / maxCount) * maxBarW, 4);

      // Label
      doc.setFontSize(7);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(...DARK);
      doc.text(item.name.length > 18 ? item.name.slice(0, 16) + '..' : item.name, margin, y + 5);

      // Bar
      doc.setFillColor(...color);
      doc.roundedRect(margin + 42, y + 1, barW, barHeight - 1, 1, 1, 'F');

      // Count
      doc.setFontSize(8);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(...DARK);
      doc.text(String(item.count), margin + 44 + barW, y + 5.5);

      y += gap;
    }
    y += 4;
    return y;
  }

  private drawIncidentTable(doc: any, incidents: Array<Record<string, unknown>>, _data: any, margin: number, startY: number): number {
    let y = startY + 4;

    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...DARK);
    doc.text('Listado de Incidencias', margin, y);
    y += 6;

    const hasCategory = incidents.some((i) => i.category);
    const hasCreator = incidents.some((i) => i.createdBy);
    const hasAssignee = incidents.some((i) => i.assignedTo);
    const hasResolved = incidents.some((i) => i.resolvedAt);

    const heads = ['Titulo', 'Estado', 'Prioridad'];
    if (hasCategory) heads.push('Categoria');
    if (hasCreator) heads.push('Creado por');
    if (hasAssignee) heads.push('Asignado');
    heads.push('Fecha');

    const colWidths = hasCategory
      ? (hasCreator ? [45, 24, 20, 22, 24, 22, 25] : [50, 25, 22, 25, 25, 35])
      : (hasCreator ? [52, 26, 22, 24, 24, 34] : [58, 28, 24, 24, 48]);

    const tableRows = incidents.map((inc) => {
      const row: string[] = [
        String(inc.title ?? '').length > 50 ? String(inc.title).slice(0, 47) + '...' : String(inc.title ?? ''),
        String(inc.status ?? ''),
        String(inc.priority ?? ''),
      ];
      if (hasCategory) row.push(String(inc.category ?? ''));
      if (hasCreator) row.push(String(inc.createdBy ?? ''));
      if (hasAssignee) row.push(String(inc.assignedTo ?? ''));
      row.push(this.fmtDate(inc.createdAt as string | Date));
      return row;
    });

    autoTable(doc, {
      head: [heads],
      body: tableRows,
      startY: y,
      theme: 'grid',
      headStyles: {
        fillColor: BLUE,
        textColor: [255, 255, 255],
        fontStyle: 'bold',
        fontSize: 7,
        halign: 'left',
        cellPadding: 2,
      },
      bodyStyles: {
        fontSize: 6.5,
        cellPadding: 2,
        lineColor: [226, 232, 240],
        lineWidth: 0.1,
      },
      columnStyles: (() => {
        const styles: Record<number, { cellWidth: number }> = {};
        colWidths.forEach((w, i) => { styles[i] = { cellWidth: w }; });
        return styles;
      })(),
      alternateRowStyles: { fillColor: [248, 250, 252] },
      margin: { left: margin, right: margin },
    });

    return (doc as any).lastAutoTable ? (doc as any).lastAutoTable.finalY + 6 : y;
  }

  private drawFooter(doc: any, date: string): void {
    const pageCount = doc.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i);
      doc.setFontSize(7);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(150, 150, 150);
      doc.text(`SupportFlow — Reporte generado ${date} — Pagina ${i} de ${pageCount}`, 14, 290);
    }
  }

  private fmtDate(d: string | Date): string {
    const date = typeof d === 'string' ? new Date(d) : d;
    return date.toLocaleDateString('es-MX', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  }
}
