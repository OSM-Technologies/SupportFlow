const SupportFlowPDF = (() => {
  function logo(doc, x, y) {
    doc.setFillColor(52, 87, 213);
    doc.roundedRect(x, y, 12, 12, 3, 3, "F");
    doc.setTextColor(255,255,255);
    doc.setFontSize(11);
    doc.setFont("helvetica","bold");
    doc.text("S", x + 4, y + 8.5);
    doc.setTextColor(28,39,58);
    doc.setFontSize(13);
    doc.text("SUPPORTFLOW", x + 17, y + 5);
    doc.setFontSize(7);
    doc.setFont("helvetica","normal");
    doc.setTextColor(110,124,145);
    doc.text("Gestión de incidencias", x + 17, y + 10);
  }

  function header(doc, title, subtitle) {
    logo(doc, 14, 10);
    doc.setDrawColor(52,87,213);
    doc.setLineWidth(.7);
    doc.line(14, 26, doc.internal.pageSize.getWidth()-14, 26);
    doc.setTextColor(28,39,58);
    doc.setFont("helvetica","bold");
    doc.setFontSize(19);
    doc.text(title, 14, 38);
    doc.setFont("helvetica","normal");
    doc.setFontSize(8.5);
    doc.setTextColor(110,124,145);
    doc.text(subtitle, 14, 44);
    doc.text(`Generado: ${new Date().toLocaleString("es-MX")}`, doc.internal.pageSize.getWidth()-14, 44, {align:"right"});
  }

  function metricBox(doc, x, y, w, title, value) {
    doc.setFillColor(244,247,252);
    doc.roundedRect(x,y,w,18,3,3,"F");
    doc.setFillColor(52,87,213);
    doc.rect(x,y,2,18,"F");
    doc.setFont("helvetica","normal");
    doc.setFontSize(7);
    doc.setTextColor(110,124,145);
    doc.text(title,x+6,y+6);
    doc.setFont("helvetica","bold");
    doc.setFontSize(13);
    doc.setTextColor(28,39,58);
    doc.text(String(value),x+6,y+14);
  }

  function generate(options, incidents) {
    const { jsPDF } = window.jspdf;
    const orientation = options.orientation || "landscape";
    const doc = new jsPDF({orientation, unit:"mm", format:"a4"});
    const width = doc.internal.pageSize.getWidth();
    const filtered = incidents.filter(i => {
      const dateOk = (!options.from || i.createdAt >= options.from) && (!options.to || i.createdAt <= options.to);
      const statusOk = !options.status || i.status === options.status;
      return dateOk && statusOk;
    });

    const titles = {
      general:"Reporte general de incidencias",
      executive:"Resumen ejecutivo",
      api:"Reporte de rendimiento de APIs"
    };
    header(doc, titles[options.type] || titles.general, `Periodo: ${options.from || "Inicio"} al ${options.to || "Actualidad"}`);

    const total = filtered.length;
    const pending = filtered.filter(i=>i.status==="Pendiente").length;
    const inProgress = filtered.filter(i=>i.status==="En proceso").length;
    const resolved = filtered.filter(i=>i.status==="Resuelta").length;

    if (options.includeMetrics) {
      const gap = 4;
      const w = (width - 28 - gap*3) / 4;
      metricBox(doc,14,50,w,"TOTAL",total);
      metricBox(doc,14+w+gap,50,w,"PENDIENTES",pending);
      metricBox(doc,14+(w+gap)*2,50,w,"EN PROCESO",inProgress);
      metricBox(doc,14+(w+gap)*3,50,w,"RESUELTAS",resolved);
    }

    let startY = options.includeMetrics ? 75 : 52;

    if (options.includeCharts && options.type !== "api") {
      const max = Math.max(pending,inProgress,resolved,1);
      doc.setFont("helvetica","bold");
      doc.setFontSize(9);
      doc.setTextColor(28,39,58);
      doc.text("Distribución por estado",14,startY);
      const chartY = startY + 5;
      const labels = [["Pendiente",pending,[240,162,2]],["En proceso",inProgress,[52,87,213]],["Resuelta",resolved,[22,160,133]]];
      labels.forEach((item,index)=>{
        const y = chartY + index*9;
        doc.setFont("helvetica","normal"); doc.setFontSize(7); doc.setTextColor(95,109,130); doc.text(item[0],14,y+5);
        doc.setFillColor(232,237,245); doc.roundedRect(35,y,70,6,2,2,"F");
        doc.setFillColor(...item[2]); doc.roundedRect(35,y,70*(item[1]/max),6,2,2,"F");
        doc.setTextColor(28,39,58); doc.text(String(item[1]),109,y+5);
      });
      startY += 37;
    }

    if (options.type === "api") {
      doc.autoTable({
        startY,
        head:[["Servicio","Disponibilidad","Latencia media","Solicitudes","Errores"]],
        body:[
          ["API de autenticación","99.8%","82 ms","1,264","1.7%"],
          ["API de incidencias","99.6%","126 ms","2,487","2.4%"]
        ],
        theme:"grid",
        headStyles:{fillColor:[52,87,213]},
        styles:{fontSize:8}
      });
    } else {
      doc.autoTable({
        startY,
        head:[["Folio","Título","Categoría","Prioridad","Estado","Responsable","Fecha"]],
        body:filtered.map(i=>[i.folio,i.title,i.category,i.priority,i.status,i.responsible,i.createdAt]),
        theme:"striped",
        headStyles:{fillColor:[52,87,213]},
        alternateRowStyles:{fillColor:[246,248,252]},
        styles:{fontSize:7,cellPadding:2.2},
        margin:{left:14,right:14},
        didDrawPage: data => {
          const page = doc.internal.getNumberOfPages();
          doc.setFontSize(7);
          doc.setTextColor(130,142,160);
          doc.text(`Página ${page}`,width-14,doc.internal.pageSize.getHeight()-8,{align:"right"});
        }
      });
    }

    doc.save(`supportflow-${options.type}-${options.from || "reporte"}.pdf`);
  }

  return { generate };
})();
