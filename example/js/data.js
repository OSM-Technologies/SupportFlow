const SupportFlowData = (() => {
  const API_BASE = "http://localhost:3000/api";

  const defaultIncidents = [
    {id:1,folio:"INC-2026-001",title:"No es posible acceder al sistema",description:"El usuario recibe un mensaje de credenciales inválidas al intentar ingresar.",category:"Acceso",priority:"Alta",status:"En proceso",requester:"Ana López",requesterEmail:"usuario@supportflow.com",responsible:"Carlos Méndez",createdAt:"2026-07-02",updatedAt:"2026-07-12",resolutionHours:0},
    {id:2,folio:"INC-2026-002",title:"Falla de conexión en laboratorio",description:"Varios equipos no tienen acceso a internet desde primera hora.",category:"Red",priority:"Crítica",status:"Pendiente",requester:"Luis Ramírez",requesterEmail:"luis@correo.com",responsible:"Sin asignar",createdAt:"2026-07-03",updatedAt:"2026-07-03",resolutionHours:0},
    {id:3,folio:"INC-2026-003",title:"Actualización de software pendiente",description:"Se requiere actualizar el navegador de quince equipos.",category:"Software",priority:"Media",status:"Resuelta",requester:"María Torres",requesterEmail:"maria@correo.com",responsible:"Sofía Herrera",createdAt:"2026-07-04",updatedAt:"2026-07-09",resolutionHours:18},
    {id:4,folio:"INC-2026-004",title:"Teclado con teclas dañadas",description:"El teclado del equipo 24 presenta fallas en varias teclas.",category:"Hardware",priority:"Baja",status:"Resuelta",requester:"Pedro Sánchez",requesterEmail:"pedro@correo.com",responsible:"Carlos Méndez",createdAt:"2026-07-05",updatedAt:"2026-07-06",resolutionHours:6},
    {id:5,folio:"INC-2026-005",title:"Error al generar reporte",description:"El módulo administrativo no genera correctamente el archivo PDF.",category:"Software",priority:"Alta",status:"En proceso",requester:"Ana López",requesterEmail:"usuario@supportflow.com",responsible:"Sofía Herrera",createdAt:"2026-07-06",updatedAt:"2026-07-13",resolutionHours:0},
    {id:6,folio:"INC-2026-006",title:"Solicitud de nueva cuenta",description:"Se solicita una cuenta institucional para un nuevo colaborador.",category:"Acceso",priority:"Media",status:"Pendiente",requester:"Jorge Pérez",requesterEmail:"jorge@correo.com",responsible:"Sin asignar",createdAt:"2026-07-07",updatedAt:"2026-07-07",resolutionHours:0},
    {id:7,folio:"INC-2026-007",title:"Monitor sin imagen",description:"El monitor del cubículo siete enciende pero no muestra señal.",category:"Hardware",priority:"Alta",status:"En proceso",requester:"Laura Gómez",requesterEmail:"laura@correo.com",responsible:"Carlos Méndez",createdAt:"2026-07-08",updatedAt:"2026-07-11",resolutionHours:0},
    {id:8,folio:"INC-2026-008",title:"Servidor de archivos lento",description:"La transferencia de documentos tarda más de lo habitual.",category:"Red",priority:"Crítica",status:"Resuelta",requester:"Miguel Ortiz",requesterEmail:"miguel@correo.com",responsible:"Diego Castillo",createdAt:"2026-07-09",updatedAt:"2026-07-10",resolutionHours:9},
    {id:9,folio:"INC-2026-009",title:"Licencia de aplicación vencida",description:"La herramienta de diseño solicita renovación de licencia.",category:"Software",priority:"Media",status:"Pendiente",requester:"Daniel Cruz",requesterEmail:"daniel@correo.com",responsible:"Sofía Herrera",createdAt:"2026-07-10",updatedAt:"2026-07-10",resolutionHours:0},
    {id:10,folio:"INC-2026-010",title:"Impresora no detectada",description:"El equipo administrativo no reconoce la impresora de red.",category:"Hardware",priority:"Media",status:"Resuelta",requester:"Elena Ruiz",requesterEmail:"elena@correo.com",responsible:"Carlos Méndez",createdAt:"2026-07-11",updatedAt:"2026-07-12",resolutionHours:5},
    {id:11,folio:"INC-2026-011",title:"Bloqueo de cuenta por intentos",description:"La cuenta quedó bloqueada después de varios intentos incorrectos.",category:"Acceso",priority:"Alta",status:"Resuelta",requester:"Hugo Medina",requesterEmail:"hugo@correo.com",responsible:"Diego Castillo",createdAt:"2026-07-12",updatedAt:"2026-07-12",resolutionHours:2},
    {id:12,folio:"INC-2026-012",title:"Intermitencia en WiFi",description:"La señal inalámbrica se desconecta en el segundo piso.",category:"Red",priority:"Alta",status:"En proceso",requester:"Rosa Vega",requesterEmail:"rosa@correo.com",responsible:"Diego Castillo",createdAt:"2026-07-13",updatedAt:"2026-07-13",resolutionHours:0},
    {id:13,folio:"INC-2026-013",title:"Error al guardar formulario",description:"El formulario pierde los datos al intentar guardar cambios.",category:"Software",priority:"Crítica",status:"Pendiente",requester:"Ana López",requesterEmail:"usuario@supportflow.com",responsible:"Sin asignar",createdAt:"2026-07-13",updatedAt:"2026-07-13",resolutionHours:0},
    {id:14,folio:"INC-2026-014",title:"Equipo se reinicia solo",description:"La computadora se reinicia de forma aleatoria durante la jornada.",category:"Hardware",priority:"Alta",status:"Cancelada",requester:"Mario Silva",requesterEmail:"mario@correo.com",responsible:"Carlos Méndez",createdAt:"2026-07-14",updatedAt:"2026-07-14",resolutionHours:0},
    {id:15,folio:"INC-2026-015",title:"Permisos insuficientes",description:"El usuario no puede editar documentos del área compartida.",category:"Acceso",priority:"Media",status:"Pendiente",requester:"Ana López",requesterEmail:"usuario@supportflow.com",responsible:"Sin asignar",createdAt:"2026-07-14",updatedAt:"2026-07-14",resolutionHours:0}
  ];

  const users = [
    {id:1,name:"Administrador General",email:"admin@supportflow.com",role:"admin",status:"Activo",department:"Sistemas"},
    {id:2,name:"Ana López",email:"usuario@supportflow.com",role:"usuario",status:"Activo",department:"Administración"},
    {id:3,name:"Carlos Méndez",email:"carlos@supportflow.com",role:"tecnico",status:"Activo",department:"Soporte"},
    {id:4,name:"Sofía Herrera",email:"sofia@supportflow.com",role:"tecnico",status:"Activo",department:"Desarrollo"},
    {id:5,name:"Diego Castillo",email:"diego@supportflow.com",role:"tecnico",status:"Activo",department:"Infraestructura"},
    {id:6,name:"María Torres",email:"maria@correo.com",role:"usuario",status:"Activo",department:"Recursos Humanos"},
    {id:7,name:"Pedro Sánchez",email:"pedro@correo.com",role:"usuario",status:"Inactivo",department:"Operaciones"}
  ];

  const notifications = [
    {id:1,title:"Incidencia crítica registrada",text:"INC-2026-013 requiere atención inmediata.",icon:"bi-exclamation-triangle",unread:true},
    {id:2,title:"Servicio restablecido",text:"La API de autenticación opera con normalidad.",icon:"bi-check-circle",unread:true},
    {id:3,title:"Reporte generado",text:"El reporte semanal se creó correctamente.",icon:"bi-file-earmark-pdf",unread:false}
  ];

  const apiLogs = [
    {time:"15:42:18",service:"API Incidencias",method:"GET",endpoint:"/api/incidencias",status:200,latency:82,user:"admin"},
    {time:"15:41:50",service:"API Auth",method:"POST",endpoint:"/api/auth/login",status:200,latency:114,user:"usuario"},
    {time:"15:40:33",service:"API Incidencias",method:"POST",endpoint:"/api/incidencias",status:201,latency:147,user:"usuario"},
    {time:"15:39:28",service:"API Auth",method:"GET",endpoint:"/api/usuarios/perfil",status:200,latency:63,user:"admin"},
    {time:"15:38:11",service:"API Incidencias",method:"GET",endpoint:"/api/metricas/resumen",status:200,latency:91,user:"admin"},
    {time:"15:37:55",service:"API Incidencias",method:"PUT",endpoint:"/api/incidencias/5",status:200,latency:133,user:"admin"},
    {time:"15:36:12",service:"API Auth",method:"POST",endpoint:"/api/auth/login",status:401,latency:72,user:"anónimo"},
    {time:"15:35:44",service:"API Incidencias",method:"DELETE",endpoint:"/api/incidencias/18",status:403,latency:58,user:"usuario"}
  ];

  let apiAvailable = false;

  function init() {
    if (!localStorage.getItem("sf_incidents")) localStorage.setItem("sf_incidents", JSON.stringify(defaultIncidents));
    if (!localStorage.getItem("sf_users")) localStorage.setItem("sf_users", JSON.stringify(users));
    if (!localStorage.getItem("sf_notifications")) localStorage.setItem("sf_notifications", JSON.stringify(notifications));
    syncWithAPI();
  }

  function getIncidents() { init(); return JSON.parse(localStorage.getItem("sf_incidents")); }
  function saveIncidents(items) { localStorage.setItem("sf_incidents", JSON.stringify(items)); }
  function getUsers() { init(); return JSON.parse(localStorage.getItem("sf_users")); }
  function getNotifications() { init(); return JSON.parse(localStorage.getItem("sf_notifications")); }
  function saveNotifications(items) { localStorage.setItem("sf_notifications", JSON.stringify(items)); }
  function getApiLogs() { return apiLogs; }

  async function syncWithAPI() {
    try {
      const response = await fetch(`${API_BASE}/incidencias`);
      if (!response.ok) throw new Error("API no disponible");
      const data = await response.json();
      apiAvailable = true;
      localStorage.setItem("sf_incidents", JSON.stringify(data));
    } catch (error) {
      apiAvailable = false;
      console.log("Backend no disponible, usando datos locales");
    }
  }

  async function apiCreateIncident(incidencia) {
    try {
      const response = await fetch(`${API_BASE}/incidencias`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(incidencia)
      });
      if (!response.ok) throw new Error("Error al crear");
      const data = await response.json();
      await syncWithAPI();
      return data;
    } catch (error) {
      console.error("Error API:", error);
      return null;
    }
  }

  async function apiUpdateIncident(id, updates) {
    try {
      const response = await fetch(`${API_BASE}/incidencias/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates)
      });
      if (!response.ok) throw new Error("Error al actualizar");
      const data = await response.json();
      await syncWithAPI();
      return data;
    } catch (error) {
      console.error("Error API:", error);
      return null;
    }
  }

  async function apiDeleteIncident(id) {
    try {
      const response = await fetch(`${API_BASE}/incidencias/${id}`, {
        method: "DELETE"
      });
      if (!response.ok) throw new Error("Error al eliminar");
      await syncWithAPI();
      return true;
    } catch (error) {
      console.error("Error API:", error);
      return false;
    }
  }

  return {
    init, getIncidents, saveIncidents, getUsers, getNotifications, saveNotifications, getApiLogs,
    syncWithAPI, apiCreateIncident, apiUpdateIncident, apiDeleteIncident, isAPIAvailable: () => apiAvailable
  };
})();