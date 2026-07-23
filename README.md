# SupportFlow — Frontend HTML, CSS y JavaScript

Frontend completo para una práctica de desarrollo backend. No utiliza React ni requiere instalar Node.js.

## Características

- Interfaz administrativa moderna inspirada en AdminLTE/CoreUI.
- Inicio de sesión con roles.
- Dashboard con más de 10 gráficas usando Chart.js.
- Gestión de incidencias con CRUD local.
- Búsqueda, filtros, ordenamiento y paginación.
- Exportación CSV.
- Reportes PDF corporativos con jsPDF.
- Métricas de rendimiento de dos APIs.
- Notificaciones simuladas en tiempo real.
- Modo claro y oscuro.
- Diseño responsivo.
- Persistencia temporal mediante localStorage.
- Archivos HTML, CSS y JavaScript separados.

## Abrir el proyecto

### Opción 1: Visual Studio Code

1. Descomprime el archivo ZIP.
2. Abre Visual Studio Code.
3. Selecciona **Archivo > Abrir carpeta**.
4. Abre la carpeta `supportflow-html-css-js`.
5. Instala la extensión **Live Server**.
6. Haz clic derecho sobre `index.html`.
7. Selecciona **Open with Live Server**.

### Opción 2: abrir directamente

Puedes hacer doble clic en `index.html`. Sin embargo, se recomienda Live Server.

## Credenciales

Administrador:

- Correo: `admin@supportflow.com`
- Contraseña: `Admin123.`

Usuario:

- Correo: `usuario@supportflow.com`
- Contraseña: `Usuario123.`

## Estructura

```text
supportflow-html-css-js/
├── index.html
├── css/
│   └── styles.css
├── js/
│   ├── data.js
│   ├── charts.js
│   ├── pdf.js
│   └── app.js
└── README.md
```

## Integración con backend

Los datos actuales se almacenan en `localStorage`. Los alumnos deberán reemplazar las funciones de `js/data.js` por solicitudes `fetch()` hacia sus APIs.

Ejemplo:

```javascript
async function getIncidents() {
  const token = localStorage.getItem("token");

  const response = await fetch("http://localhost:5000/api/incidencias", {
    headers: {
      Authorization: `Bearer ${token}`
    }
  });

  if (!response.ok) {
    throw new Error("No fue posible consultar las incidencias");
  }

  return response.json();
}
```

APIs esperadas:

### API 1: autenticación y usuarios

```text
POST   /api/auth/login
POST   /api/auth/registro
GET    /api/usuarios/perfil
GET    /api/usuarios
PUT    /api/usuarios/:id
DELETE /api/usuarios/:id
```

### API 2: incidencias, métricas y reportes

```text
GET    /api/incidencias
POST   /api/incidencias
PUT    /api/incidencias/:id
DELETE /api/incidencias/:id
GET    /api/metricas/resumen
GET    /api/metricas/rendimiento
GET    /api/reportes/incidencias/pdf
```

## Reiniciar los datos de prueba

Abre las herramientas de desarrollador del navegador y ejecuta:

```javascript
localStorage.clear();
location.reload();
```
# SupportFlow
