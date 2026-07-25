document.addEventListener("DOMContentLoaded", () => {
  SupportFlowData.init();

  const byId = id => document.getElementById(id);
  const all = selector => [...document.querySelectorAll(selector)];

  const state = {
    user: JSON.parse(localStorage.getItem("sf_session") || "null"),
    page: "dashboard",
    currentPage: 1,
    pageSize: 10,
    sortKey: "createdAt",
    sortDirection: "desc",
    incidents: SupportFlowData.getIncidents(),
    filtered: []
  };

  const pageTitles = {
    dashboard:["Panel principal","Dashboard"],
    incidents:["Operación","Gestión de incidencias"],
    newIncident:["Operación","Nueva incidencia"],
    users:["Administración","Usuarios"],
    apiMetrics:["Monitoreo","Rendimiento de APIs"],
    reports:["Documentos","Reportes PDF"],
    profile:["Cuenta","Mi perfil"]
  };

  const roleLabel = role => ({admin:"Administrador",usuario:"Usuario",tecnico:"Técnico"})[role] || role;

  function showToast(title, message, type="primary") {
    const id = `toast-${Date.now()}`;
    byId("toastContainer").insertAdjacentHTML("beforeend", `
      <div id="${id}" class="toast" role="alert">
        <div class="toast-header">
          <span class="rounded me-2 bg-${type}" style="width:10px;height:10px"></span>
          <strong class="me-auto">${title}</strong>
          <small>Ahora</small>
          <button class="btn-close" data-bs-dismiss="toast"></button>
        </div>
        <div class="toast-body">${message}</div>
      </div>`);
    const element = byId(id);
    new bootstrap.Toast(element,{delay:3500}).show();
    element.addEventListener("hidden.bs.toast",()=>element.remove());
  }

  function showLogin() {
    byId("loginView").classList.remove("d-none");
    byId("appView").classList.add("d-none");
  }

  function showApp() {
    byId("loginView").classList.add("d-none");
    byId("appView").classList.remove("d-none");
    applyUser();
    renderAll();
    navigate(state.user.role === "admin" ? "dashboard" : "incidents");
  }

  function applyUser() {
    const u = state.user;
    const initial = u.name.charAt(0).toUpperCase();
    ["sidebarAvatar","topAvatar","profileAvatar"].forEach(id=>byId(id).textContent=initial);
    byId("sidebarUserName").textContent=u.name;
    byId("sidebarUserRole").textContent=roleLabel(u.role);
    byId("topUserName").textContent=u.name;
    byId("topUserRole").textContent=roleLabel(u.role);
    byId("profileName").textContent=u.name;
    byId("profileEmail").textContent=u.email;
    byId("profileRole").textContent=roleLabel(u.role);
    byId("profileNameInput").value=u.name;
    byId("profileEmailInput").value=u.email;
    byId("profileRoleInput").value=roleLabel(u.role);
    all(".admin-only").forEach(el=>el.classList.toggle("d-none",u.role!=="admin"));
  }

  function navigate(page) {
    if (!state.user) return;
    if (state.user.role !== "admin" && ["dashboard","users","apiMetrics","reports"].includes(page)) page="incidents";
    state.page=page;
    all(".page-section").forEach(section=>section.classList.remove("active"));
    byId(`${page}Page`).classList.add("active");
    all(".nav-item").forEach(btn=>btn.classList.toggle("active",btn.dataset.page===page));
    byId("pageBreadcrumb").textContent=pageTitles[page][0];
    byId("pageHeaderTitle").textContent=pageTitles[page][1];
    closeSidebar();
    if (page==="dashboard") setTimeout(()=>SupportFlowCharts.renderDashboard(state.incidents),30);
    if (page==="apiMetrics") setTimeout(()=>SupportFlowCharts.renderApiMetrics(),30);
    window.scrollTo({top:0,behavior:"smooth"});
  }

  function openSidebar(){ byId("sidebar").classList.add("show"); byId("sidebarBackdrop").classList.add("show"); }
  function closeSidebar(){ byId("sidebar").classList.remove("show"); byId("sidebarBackdrop").classList.remove("show"); }

  function statusBadge(value) {
    const map={"Pendiente":"warning","En proceso":"primary","Resuelta":"success","Cancelada":"secondary","Baja":"success","Media":"info","Alta":"warning","Crítica":"danger"};
    return `<span class="status-pill ${map[value]||"secondary"}">${value}</span>`;
  }

  function httpBadge(code) {
    const cls = String(code).startsWith("2") ? "success" : String(code).startsWith("4") ? "warning" : "danger";
    return `<span class="status-pill ${cls}">${code}</span>`;
  }

  function renderMetricCards() {
    const incidents=state.incidents;
    const metrics=[
      {label:"Total de incidencias",value:incidents.length,icon:"bi-ticket-detailed",class:"primary",trend:"+8.4%",dir:"up"},
      {label:"Pendientes",value:incidents.filter(i=>i.status==="Pendiente").length,icon:"bi-hourglass-split",class:"warning",trend:"+2",dir:"up"},
      {label:"En proceso",value:incidents.filter(i=>i.status==="En proceso").length,icon:"bi-arrow-repeat",class:"info",trend:"-1",dir:"down"},
      {label:"Resueltas",value:incidents.filter(i=>i.status==="Resuelta").length,icon:"bi-check-circle",class:"success",trend:"+12%",dir:"up"},
      {label:"Críticas",value:incidents.filter(i=>i.priority==="Crítica").length,icon:"bi-exclamation-triangle",class:"danger",trend:"3 activas",dir:"down"},
      {label:"Resolución promedio",value:"9.4 h",icon:"bi-stopwatch",class:"primary",trend:"-1.2 h",dir:"up"}
    ];
    byId("metricCards").innerHTML=metrics.map(m=>`
      <div class="col-12 col-sm-6 col-xl-2">
        <article class="metric-card">
          <div class="metric-icon ${m.class}"><i class="bi ${m.icon}"></i></div>
          <div><div class="metric-value">${m.value}</div><div class="metric-label">${m.label}</div></div>
          <span class="metric-trend ${m.dir}">${m.trend}</span>
        </article>
      </div>`).join("");
  }

  function renderRecentActivity() {
    byId("recentActivity").innerHTML=state.incidents.slice().sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt)).slice(0,6).map(i=>`
      <div class="activity-item">
        <div class="activity-icon"><i class="bi bi-ticket"></i></div>
        <div class="activity-content"><strong>${i.title}</strong><span>${i.folio} · Actualizada ${i.updatedAt}</span></div>
        ${statusBadge(i.status)}
      </div>`).join("");
  }

  function renderServices() {
    const services=[
      {name:"API de autenticación",value:99.8,latency:"82 ms"},
      {name:"API de incidencias",value:99.6,latency:"126 ms"},
      {name:"Base de datos",value:99.9,latency:"34 ms"},
      {name:"Servicio de caché",value:100,latency:"8 ms"}
    ];
    byId("servicesStatus").innerHTML=services.map(s=>`
      <div class="service-row">
        <div class="service-row-top"><div><strong>${s.name}</strong><br><small>Latencia ${s.latency}</small></div><span class="status-pill success">Operativo</span></div>
        <div class="progress progress-thin"><div class="progress-bar bg-success" style="width:${s.value}%"></div></div>
      </div>`).join("");
  }

  function applyIncidentFilters() {
    const search=byId("incidentSearch").value.trim().toLowerCase();
    const status=byId("statusFilter").value;
    const priority=byId("priorityFilter").value;
    const category=byId("categoryFilter").value;
    let data=state.incidents.filter(i=>{
      const text=`${i.folio} ${i.title} ${i.requester} ${i.responsible} ${i.category}`.toLowerCase();
      const own=state.user.role==="admin" || i.requesterEmail===state.user.email;
      return own && (!search||text.includes(search)) && (!status||i.status===status) && (!priority||i.priority===priority) && (!category||i.category===category);
    });
    data.sort((a,b)=>{
      let av=a[state.sortKey],bv=b[state.sortKey];
      return state.sortDirection==="asc"
        ? String(av).localeCompare(String(bv),undefined,{numeric:true})
        : String(bv).localeCompare(String(av),undefined,{numeric:true});
    });
    state.filtered=data;
    const pages=Math.max(1,Math.ceil(data.length/state.pageSize));
    if(state.currentPage>pages)state.currentPage=pages;
    renderIncidentsTable();
  }

  function renderIncidentsTable() {
    const start=(state.currentPage-1)*state.pageSize;
    const items=state.filtered.slice(start,start+state.pageSize);
    byId("incidentsTableBody").innerHTML=items.length?items.map(i=>`
      <tr>
        <td><strong>${i.folio}</strong></td>
        <td><div class="incident-title"><strong>${i.title}</strong><span>${i.description}</span></div></td>
        <td>${i.category}</td>
        <td>${statusBadge(i.priority)}</td>
        <td>${statusBadge(i.status)}</td>
        <td>${i.responsible}</td>
        <td>${i.createdAt}</td>
        <td class="text-end action-buttons">
          <button class="btn btn-sm btn-soft view-incident" data-id="${i.id}" title="Editar"><i class="bi bi-pencil"></i></button>
          ${state.user.role==="admin"?`<button class="btn btn-sm btn-soft text-danger delete-incident" data-id="${i.id}" title="Eliminar"><i class="bi bi-trash"></i></button>`:""}
        </td>
      </tr>`).join(""):`<tr><td colspan="8" class="text-center py-5 text-secondary"><i class="bi bi-search fs-2 d-block mb-2"></i>No se encontraron incidencias.</td></tr>`;

    const total=state.filtered.length;
    const end=Math.min(start+state.pageSize,total);
    byId("incidentResultsCount").textContent=`${total} resultado${total===1?"":"s"}`;
    byId("paginationInfo").textContent=total?`Mostrando ${start+1} a ${end} de ${total}`:"Sin resultados";
    renderPagination();
    bindTableActions();
  }

  function renderPagination() {
    const pages=Math.max(1,Math.ceil(state.filtered.length/state.pageSize));
    let html=`<li class="page-item ${state.currentPage===1?"disabled":""}"><button class="page-link" data-page-num="${state.currentPage-1}"><i class="bi bi-chevron-left"></i></button></li>`;
    for(let p=1;p<=pages;p++) html+=`<li class="page-item ${p===state.currentPage?"active":""}"><button class="page-link" data-page-num="${p}">${p}</button></li>`;
    html+=`<li class="page-item ${state.currentPage===pages?"disabled":""}"><button class="page-link" data-page-num="${state.currentPage+1}"><i class="bi bi-chevron-right"></i></button></li>`;
    byId("pagination").innerHTML=html;
    all("[data-page-num]").forEach(btn=>btn.addEventListener("click",()=>{
      const p=Number(btn.dataset.pageNum);
      if(p>=1&&p<=pages){state.currentPage=p;renderIncidentsTable();}
    }));
  }

  function bindTableActions() {
    all(".view-incident").forEach(btn=>btn.addEventListener("click",()=>openIncidentModal(Number(btn.dataset.id))));
    all(".delete-incident").forEach(btn=>btn.addEventListener("click",()=>deleteIncident(Number(btn.dataset.id))));
  }

  function openIncidentModal(id) {
    const i=state.incidents.find(x=>x.id===id);
    if(!i)return;
    byId("editIncidentId").value=i.id;
    byId("editTitle").value=i.title;
    byId("editStatus").value=i.status;
    byId("editPriority").value=i.priority;
    byId("editResponsible").value=i.responsible;
    byId("editDescription").value=i.description;
    bootstrap.Modal.getOrCreateInstance(byId("incidentModal")).show();
  }

  async function deleteIncident(id) {
    if(!confirm("¿Deseas eliminar esta incidencia?"))return;
    if (SupportFlowData.isAPIAvailable()) {
      await SupportFlowData.apiDeleteIncident(id);
    }
    state.incidents=state.incidents.filter(i=>i.id!==id);
    SupportFlowData.saveIncidents(state.incidents);
    renderAll();
    showToast("Incidencia eliminada","El registro se eliminó correctamente.","danger");
  }

  function renderUsers() {
    const search=byId("userSearch").value.trim().toLowerCase();
    const users=SupportFlowData.getUsers().filter(u=>`${u.name} ${u.email}`.toLowerCase().includes(search));
    byId("usersGrid").innerHTML=users.map(u=>`
      <div class="col-12 col-md-6 col-xl-4">
        <article class="panel-card user-card">
          <div class="user-card-head">
            <div class="avatar avatar-md">${u.name.charAt(0)}</div>
            <div class="overflow-hidden"><strong class="text-truncate">${u.name}</strong><span class="text-truncate">${u.email}</span><span>${u.department}</span></div>
          </div>
          <div class="user-card-meta"><span class="status-pill ${u.role==="admin"?"primary":"secondary"}">${roleLabel(u.role)}</span><span class="status-pill ${u.status==="Activo"?"success":"danger"}">${u.status}</span></div>
        </article>
      </div>`).join("");
  }

  function renderApiMetricsCards() {
    const metrics=[
      {label:"Solicitudes totales",value:"3,751",icon:"bi-arrow-left-right",class:"primary"},
      {label:"Latencia promedio",value:"104 ms",icon:"bi-speedometer2",class:"info"},
      {label:"Disponibilidad",value:"99.7%",icon:"bi-activity",class:"success"},
      {label:"Errores",value:"1.9%",icon:"bi-exclamation-octagon",class:"danger"}
    ];
    byId("apiMetricCards").innerHTML=metrics.map(m=>`<div class="col-12 col-sm-6 col-xl-3"><article class="metric-card"><div class="metric-icon ${m.class}"><i class="bi ${m.icon}"></i></div><div><div class="metric-value">${m.value}</div><div class="metric-label">${m.label}</div></div></article></div>`).join("");
  }

  function renderApiLogs() {
    byId("apiLogsBody").innerHTML=SupportFlowData.getApiLogs().map(log=>`
      <tr><td>${log.time}</td><td>${log.service}</td><td><span class="api-method ${log.method.toLowerCase()}">${log.method}</span></td><td><code>${log.endpoint}</code></td><td>${httpBadge(log.status)}</td><td>${log.latency} ms</td><td>${log.user}</td></tr>`).join("");
  }

  function renderNotifications() {
    const items=SupportFlowData.getNotifications();
    byId("notificationDot").classList.toggle("d-none",!items.some(n=>n.unread));
    byId("notificationList").innerHTML=items.map(n=>`
      <div class="notification-item ${n.unread?"fw-semibold":""}">
        <div class="notification-icon"><i class="bi ${n.icon}"></i></div>
        <div><strong>${n.title}</strong><span>${n.text}</span></div>
      </div>`).join("");
  }

  function renderAll() {
    state.incidents=SupportFlowData.getIncidents();
    byId("incidentMenuCount").textContent=state.user?.role==="admin"
      ? state.incidents.length
      : state.incidents.filter(i=>i.requesterEmail===state.user.email).length;
    renderMetricCards();
    renderRecentActivity();
    renderServices();
    renderUsers();
    renderApiMetricsCards();
    renderApiLogs();
    renderNotifications();
    applyIncidentFilters();
    if(state.page==="dashboard")SupportFlowCharts.renderDashboard(state.incidents);
  }

  async function saveNewIncident(e) {
    e.preventDefault();
    const title=byId("newTitle").value.trim(), description=byId("newDescription").value.trim();
    byId("newTitle").classList.toggle("is-invalid",title.length<5);
    byId("newDescription").classList.toggle("is-invalid",description.length<20);
    if(title.length<5||description.length<20){showToast("Datos incompletos","Revisa el título y la descripción.","danger");return;}
    const id=Math.max(0,...state.incidents.map(i=>i.id))+1;
    const now=new Date().toISOString().slice(0,10);
    const newIncident={
      id,folio:`INC-2026-${String(id).padStart(3,"0")}`,title,description,
      category:byId("newCategory").value,priority:byId("newPriority").value,status:"Pendiente",
      requester:state.user.name,requesterEmail:state.user.email,responsible:"Sin asignar",createdAt:now,updatedAt:now,resolutionHours:0
    };
    if (SupportFlowData.isAPIAvailable()) {
      await SupportFlowData.apiCreateIncident(newIncident);
    }
    state.incidents.unshift(newIncident);
    SupportFlowData.saveIncidents(state.incidents);
    e.target.reset();
    byId("descriptionCounter").textContent="0 / 500";
    byId("selectedFileName").textContent="";
    renderAll();
    navigate("incidents");
    showToast("Incidencia registrada",`Se creó el folio INC-2026-${String(id).padStart(3,"0")}.`,"success");
    addRealtimeNotification("Nueva incidencia registrada",`${title} fue agregada al sistema.`);
  }

  function addRealtimeNotification(title,text) {
    const list=SupportFlowData.getNotifications();
    list.unshift({id:Date.now(),title,text,icon:"bi-bell",unread:true});
    SupportFlowData.saveNotifications(list.slice(0,8));
    renderNotifications();
  }

  function exportCsv() {
    const headers=["Folio","Título","Categoría","Prioridad","Estado","Responsable","Fecha"];
    const rows=state.filtered.map(i=>[i.folio,i.title,i.category,i.priority,i.status,i.responsible,i.createdAt]);
    const csv=[headers,...rows].map(row=>row.map(v=>`"${String(v).replaceAll('"','""')}"`).join(",")).join("\n");
    const blob=new Blob(["\ufeff"+csv],{type:"text/csv;charset=utf-8"});
    const a=document.createElement("a");
    a.href=URL.createObjectURL(blob); a.download="incidencias.csv"; a.click(); URL.revokeObjectURL(a.href);
  }

  function toggleTheme() {
    const html=document.documentElement;
    const dark=html.getAttribute("data-bs-theme")==="dark";
    html.setAttribute("data-bs-theme",dark?"light":"dark");
    byId("themeToggle").innerHTML=`<i class="bi ${dark?"bi-moon-stars":"bi-sun"}"></i>`;
    localStorage.setItem("sf_theme",dark?"light":"dark");
    setTimeout(()=>SupportFlowCharts.refreshTheme(),30);
  }

  function logout() {
    localStorage.removeItem("sf_session");
    state.user=null;
    showLogin();
  }

  // Login
  byId("loginForm").addEventListener("submit",e=>{
    e.preventDefault();
    const email=byId("loginEmail").value.trim(),password=byId("loginPassword").value;
    document.querySelector(".login-text").classList.add("d-none");
    document.querySelector(".login-loading").classList.remove("d-none");
    setTimeout(()=>{
      let user=null;
      if(email==="admin@supportflow.com"&&password==="Admin123.") user={id:1,name:"Administrador General",email,role:"admin"};
      if(email==="usuario@supportflow.com"&&password==="Usuario123.") user={id:2,name:"Ana López",email,role:"usuario"};
      document.querySelector(".login-text").classList.remove("d-none");
      document.querySelector(".login-loading").classList.add("d-none");
      if(!user){
        byId("loginAlert").textContent="Correo o contraseña incorrectos.";
        byId("loginAlert").classList.remove("d-none");
        return;
      }
      byId("loginAlert").classList.add("d-none");
      state.user=user;
      localStorage.setItem("sf_session",JSON.stringify(user));
      showApp();
    },650);
  });

  byId("togglePassword").addEventListener("click",()=>{
    const input=byId("loginPassword");
    input.type=input.type==="password"?"text":"password";
    byId("togglePassword").innerHTML=`<i class="bi ${input.type==="password"?"bi-eye":"bi-eye-slash"}"></i>`;
  });

  all(".nav-item,.quick-page").forEach(btn=>btn.addEventListener("click",()=>navigate(btn.dataset.page)));
  byId("openSidebar").addEventListener("click",openSidebar);
  byId("closeSidebar").addEventListener("click",closeSidebar);
  byId("sidebarBackdrop").addEventListener("click",closeSidebar);
  byId("themeToggle").addEventListener("click",toggleTheme);
  byId("logoutBtn").addEventListener("click",logout);
  byId("logoutDropdown").addEventListener("click",logout);

  ["incidentSearch","statusFilter","priorityFilter","categoryFilter"].forEach(id=>{
    byId(id).addEventListener(id==="incidentSearch"?"input":"change",()=>{state.currentPage=1;applyIncidentFilters();});
  });
  byId("clearFilters").addEventListener("click",()=>{
    ["incidentSearch","statusFilter","priorityFilter","categoryFilter"].forEach(id=>byId(id).value="");
    state.currentPage=1; applyIncidentFilters();
  });
  byId("pageSize").addEventListener("change",()=>{state.pageSize=Number(byId("pageSize").value);state.currentPage=1;applyIncidentFilters();});
  all(".data-table thead th[data-sort]").forEach(th=>th.addEventListener("click",()=>{
    const key=th.dataset.sort;
    if(state.sortKey===key)state.sortDirection=state.sortDirection==="asc"?"desc":"asc";
    else{state.sortKey=key;state.sortDirection="asc";}
    applyIncidentFilters();
  }));
  byId("exportCsvBtn").addEventListener("click",exportCsv);

  byId("newDescription").addEventListener("input",()=>{
    byId("newDescription").value=byId("newDescription").value.slice(0,500);
    byId("descriptionCounter").textContent=`${byId("newDescription").value.length} / 500`;
  });
  byId("evidenceInput").addEventListener("change",()=>{
    const file=byId("evidenceInput").files[0];
    byId("selectedFileName").textContent=file?`Archivo: ${file.name}`:"";
  });
  byId("newIncidentForm").addEventListener("submit",saveNewIncident);

  byId("saveIncidentChanges").addEventListener("click",async()=>{
    const id=Number(byId("editIncidentId").value);
    const index=state.incidents.findIndex(i=>i.id===id);
    if(index<0)return;
    const updates={
      ...state.incidents[index],
      title:byId("editTitle").value.trim(),
      status:byId("editStatus").value,
      priority:byId("editPriority").value,
      responsible:byId("editResponsible").value.trim()||"Sin asignar",
      description:byId("editDescription").value.trim(),
      updatedAt:new Date().toISOString().slice(0,10)
    };
    if (SupportFlowData.isAPIAvailable()) {
      await SupportFlowData.apiUpdateIncident(id, updates);
    }
    state.incidents[index]=updates;
    SupportFlowData.saveIncidents(state.incidents);
    bootstrap.Modal.getInstance(byId("incidentModal")).hide();
    renderAll();
    showToast("Cambios guardados","La incidencia se actualizó correctamente.","success");
  });

  byId("userSearch").addEventListener("input",renderUsers);
  byId("addUserBtn").addEventListener("click",()=>showToast("Función preparada","Conecta este botón con POST /api/usuarios.","primary"));

  byId("refreshDashboard").addEventListener("click",()=>{
    SupportFlowCharts.renderDashboard(state.incidents);
    showToast("Dashboard actualizado","Las métricas fueron recalculadas.","success");
  });
  byId("dashboardPeriod").addEventListener("change",()=>SupportFlowCharts.renderDashboard(state.incidents));
  byId("refreshApiMetrics").addEventListener("click",()=>{
    SupportFlowCharts.renderApiMetrics();
    showToast("Métricas actualizadas","Se consultaron nuevamente los servicios.","success");
  });

  byId("generatePdfBtn").addEventListener("click",()=>{
    SupportFlowPDF.generate({
      type:byId("reportType").value,
      from:byId("reportFrom").value,
      to:byId("reportTo").value,
      status:byId("reportStatus").value,
      orientation:byId("reportOrientation").value,
      includeMetrics:byId("includeMetrics").checked,
      includeCharts:byId("includeCharts").checked
    },state.incidents);
    showToast("PDF generado","El documento corporativo se descargó correctamente.","success");
  });

  byId("profileForm").addEventListener("submit",e=>{
    e.preventDefault();
    state.user.name=byId("profileNameInput").value.trim();
    state.user.email=byId("profileEmailInput").value.trim();
    localStorage.setItem("sf_session",JSON.stringify(state.user));
    applyUser();
    showToast("Perfil actualizado","Los datos de tu cuenta fueron guardados.","success");
  });

  byId("markNotificationsRead").addEventListener("click",()=>{
    const items=SupportFlowData.getNotifications().map(n=>({...n,unread:false}));
    SupportFlowData.saveNotifications(items);
    renderNotifications();
  });

  // Simulación ligera de notificación en tiempo real.
  let realtimeTriggered=false;
  setInterval(()=>{
    if(!state.user || realtimeTriggered)return;
    realtimeTriggered=true;
    addRealtimeNotification("Actualización en tiempo real","La API de incidencias reportó nuevos datos disponibles.");
    showToast("Nueva notificación","Se recibió una actualización del servidor.","primary");
  },25000);

  // Sincronización con el backend cada 30 segundos.
  setInterval(async()=>{
    if(!state.user)return;
    await SupportFlowData.syncWithAPI();
    const refreshed=SupportFlowData.getIncidents();
    if(JSON.stringify(refreshed)!==JSON.stringify(state.incidents)){
      state.incidents=refreshed;
      renderAll();
    }
  },30000);

  // Tema guardado.
  const savedTheme=localStorage.getItem("sf_theme")||"light";
  document.documentElement.setAttribute("data-bs-theme",savedTheme);
  byId("themeToggle").innerHTML=`<i class="bi ${savedTheme==="dark"?"bi-sun":"bi-moon-stars"}"></i>`;

  if(state.user) showApp(); else showLogin();
});
