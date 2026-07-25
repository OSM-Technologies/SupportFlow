const SupportFlowCharts = (() => {
  const charts = {};
  const palette = ["#3457d5","#16a085","#f0a202","#e14d64","#7c5ce5","#2f9cc0"];
  const grid = () => getComputedStyle(document.documentElement).getPropertyValue("--border").trim() || "#e5eaf1";
  const text = () => getComputedStyle(document.documentElement).getPropertyValue("--muted").trim() || "#718096";

  function destroy(id) { if (charts[id]) { charts[id].destroy(); delete charts[id]; } }
  function make(id, config) {
    const canvas = document.getElementById(id);
    if (!canvas) return;
    destroy(id);
    config.options = config.options || {};
    config.options.responsive = true;
    config.options.maintainAspectRatio = false;
    config.options.plugins = config.options.plugins || {};
    config.options.plugins.legend = { labels: { color: text(), usePointStyle: true, boxWidth: 8 }, ...(config.options.plugins.legend || {}) };
    if (config.options.scales) {
      Object.values(config.options.scales).forEach(axis => {
        axis.ticks = { color: text(), ...(axis.ticks || {}) };
        axis.grid = { color: grid(), ...(axis.grid || {}) };
        axis.border = { color: grid(), ...(axis.border || {}) };
      });
    }
    charts[id] = new Chart(canvas, config);
  }

  function countBy(items, key, values) { return values.map(v => items.filter(i => i[key] === v).length); }

  function renderDashboard(incidents) {
    make("trendChart", {
      type:"line",
      data:{labels:["1 Jul","3 Jul","5 Jul","7 Jul","9 Jul","11 Jul","13 Jul"],datasets:[
        {label:"Registradas",data:[2,5,4,7,6,8,5],borderColor:palette[0],backgroundColor:"rgba(52,87,213,.12)",fill:true,tension:.35,pointRadius:3},
        {label:"Resueltas",data:[1,2,3,4,5,4,6],borderColor:palette[1],backgroundColor:"transparent",tension:.35,pointRadius:3}
      ]},
      options:{scales:{x:{grid:{display:false}},y:{beginAtZero:true}}}
    });

    make("statusChart", {
      type:"doughnut",
      data:{labels:["Pendiente","En proceso","Resuelta","Cancelada"],datasets:[{data:countBy(incidents,"status",["Pendiente","En proceso","Resuelta","Cancelada"]),backgroundColor:[palette[2],palette[0],palette[1],palette[3]],borderWidth:0}]},
      options:{cutout:"68%",plugins:{legend:{position:"bottom"}}}
    });

    make("categoryChart", {
      type:"bar",
      data:{labels:["Hardware","Software","Red","Acceso","Otro"],datasets:[{label:"Incidencias",data:countBy(incidents,"category",["Hardware","Software","Red","Acceso","Otro"]),backgroundColor:palette[0],borderRadius:7}]},
      options:{plugins:{legend:{display:false}},scales:{x:{grid:{display:false}},y:{beginAtZero:true,ticks:{precision:0}}}}
    });

    make("priorityChart", {
      type:"polarArea",
      data:{labels:["Baja","Media","Alta","Crítica"],datasets:[{data:countBy(incidents,"priority",["Baja","Media","Alta","Crítica"]),backgroundColor:["rgba(22,160,133,.75)","rgba(47,156,192,.75)","rgba(240,162,2,.75)","rgba(225,77,100,.75)"],borderWidth:0}]},
      options:{plugins:{legend:{position:"bottom"}},scales:{r:{ticks:{display:false},grid:{color:grid()}}}}
    });

    make("resolutionChart", {
      type:"bar",
      data:{labels:["Hardware","Software","Red","Acceso"],datasets:[{label:"Horas",data:[6.2,14.8,9.1,3.5],backgroundColor:[palette[0],palette[4],palette[1],palette[2]],borderRadius:7}]},
      options:{indexAxis:"y",plugins:{legend:{display:false}},scales:{x:{beginAtZero:true},y:{grid:{display:false}}}}
    });

    make("monthlyChart", {
      type:"line",
      data:{labels:["Feb","Mar","Abr","May","Jun","Jul"],datasets:[
        {label:"Registradas",data:[28,34,31,42,46,53],borderColor:palette[0],backgroundColor:"rgba(52,87,213,.12)",fill:true,tension:.35},
        {label:"Resueltas",data:[24,29,28,36,40,45],borderColor:palette[1],tension:.35}
      ]},
      options:{scales:{x:{grid:{display:false}},y:{beginAtZero:true}}}
    });

    make("agentChart", {
      type:"bar",
      data:{labels:["Carlos","Sofía","Diego","Sin asignar"],datasets:[
        {label:"Pendientes",data:[2,1,1,5],backgroundColor:palette[2],borderRadius:5},
        {label:"En proceso",data:[3,2,2,0],backgroundColor:palette[0],borderRadius:5}
      ]},
      options:{scales:{x:{stacked:true,grid:{display:false}},y:{stacked:true,beginAtZero:true}}}
    });

    make("satisfactionChart", {
      type:"line",
      data:{labels:["Sem 1","Sem 2","Sem 3","Sem 4","Sem 5","Sem 6"],datasets:[{label:"Calificación",data:[4.2,4.4,4.3,4.6,4.7,4.8],borderColor:palette[4],backgroundColor:"rgba(124,92,229,.12)",fill:true,tension:.4}]},
      options:{plugins:{legend:{display:false}},scales:{x:{grid:{display:false}},y:{min:3.5,max:5}}}
    });

    make("apiTrafficChart", {
      type:"line",
      data:{labels:["10:00","11:00","12:00","13:00","14:00","15:00"],datasets:[
        {label:"API Auth",data:[120,148,132,165,181,176],borderColor:palette[4],tension:.35},
        {label:"API Incidencias",data:[230,278,251,310,342,365],borderColor:palette[0],tension:.35}
      ]},
      options:{scales:{x:{grid:{display:false}},y:{beginAtZero:true}}}
    });

    make("httpCodesChart", {
      type:"doughnut",
      data:{labels:["2xx","4xx","5xx"],datasets:[{data:[93,5,2],backgroundColor:[palette[1],palette[2],palette[3]],borderWidth:0}]},
      options:{cutout:"68%",plugins:{legend:{position:"bottom"}}}
    });
  }

  function renderApiMetrics() {
    make("latencyChart", {
      type:"line",
      data:{labels:["15:34","15:35","15:36","15:37","15:38","15:39","15:40","15:41","15:42"],datasets:[
        {label:"API Auth",data:[75,69,83,72,88,65,91,78,84],borderColor:palette[4],tension:.35},
        {label:"API Incidencias",data:[118,102,133,121,145,126,139,114,128],borderColor:palette[0],tension:.35}
      ]},
      options:{scales:{x:{grid:{display:false}},y:{beginAtZero:true,title:{display:true,text:"ms",color:text()}}}}
    });

    make("uptimeChart", {
      type:"doughnut",
      data:{labels:["Disponible","Interrupciones"],datasets:[{data:[99.7,.3],backgroundColor:[palette[1],"#e6eaf0"],borderWidth:0}]},
      options:{cutout:"75%",plugins:{legend:{position:"bottom"}}}
    });

    make("endpointChart", {
      type:"bar",
      data:{labels:["GET /incidencias","POST /login","GET /metricas","POST /incidencias","PUT /incidencias"],datasets:[{label:"Solicitudes",data:[486,302,224,196,154],backgroundColor:palette[0],borderRadius:7}]},
      options:{indexAxis:"y",plugins:{legend:{display:false}},scales:{x:{beginAtZero:true},y:{grid:{display:false}}}}
    });

    make("errorRateChart", {
      type:"line",
      data:{labels:["15:34","15:35","15:36","15:37","15:38","15:39","15:40","15:41"],datasets:[{label:"Errores",data:[2.1,1.8,3.4,2.7,1.2,2.3,1.5,1.1],borderColor:palette[3],backgroundColor:"rgba(225,77,100,.12)",fill:true,tension:.35}]},
      options:{plugins:{legend:{display:false}},scales:{x:{grid:{display:false}},y:{beginAtZero:true,ticks:{callback:v=>v+"%"}}}}
    });
  }

  function refreshTheme() {
    Object.keys(charts).forEach(id => {
      charts[id].options.plugins.legend.labels.color = text();
      if (charts[id].options.scales) {
        Object.values(charts[id].options.scales).forEach(axis => {
          if (axis.ticks) axis.ticks.color = text();
          if (axis.grid) axis.grid.color = grid();
          if (axis.border) axis.border.color = grid();
        });
      }
      charts[id].update();
    });
  }

  return { renderDashboard, renderApiMetrics, refreshTheme };
})();
