SALUDPLUS EPS - README
======================

Descripción general
-------------------
SaludPlus EPS es una plataforma web para la gestión integral de afiliados, citas médicas, historiales clínicos y comunicación interna entre médicos y pacientes. El backend está desarrollado en Node.js/Express con MongoDB (incluye GridFS para documentos y notificaciones), y el frontend es una app estática (HTML/Bootstrap/JS) servida por Nginx.

Características principales
---------------------------
- Autenticación con sesiones y roles (médico / paciente).
- Gestión de afiliados (CRUD con búsqueda en tiempo real y avatares dinámicos).
- Agenda de citas con creación/edición/eliminación, filtros avanzados y **solicitudes** desde el rol paciente (estado `solicitada`, confirmable por el médico).
- Historial clínico con línea de tiempo, adjuntos de documentos (PDF/imagenes almacenados en GridFS) y descarga/gestión de archivos.
- Sistema de notificaciones internas (campana en el navbar) que alerta al paciente cuando se confirma/rechaza una cita o se agrega un documento a su historial.
- Perfil editable para ambos roles (nombre/teléfono/foto base64) y cambio de contraseña con validación de bcrypt.
- Modo claro/oscuro con persistencia (toggle en el navbar).
- Página “Acerca de / Manual rápido” con pasos y datos de contacto.

Manual rápido
-------------
1. **Inicio de sesión**: ingresa con tu rol (credenciales demo más abajo).
2. **Dashboard**: revisa el hero personalizado y accesos rápidos; desde allí puedes ir a Afiliados, Citas, Historial o Perfil.
3. **Citas**:
   - Médico: crea citas, filtra agenda y gestiona solicitudes (botones Confirmar/Rechazar).
   - Paciente: usa “Solicitar cita” para proponer fecha/hora; revisa tu lista personal.
4. **Historial**:
   - Médico: documenta una consulta, adjunta archivos y consulta registros previos.
   - Paciente: visualiza tu línea de tiempo y descarga documentos añadidos por tu médico.
5. **Perfil**: actualiza datos, foto e incluso la contraseña desde la interfaz.
6. **Notificaciones**: revisa la campana para enterarte de cambios relevantes (click para marcar como leídas).
7. **Acerca de**: disponible desde el navbar para mostrar tour y contactos (útil al presentar el sistema).

Requisitos previos
------------------
- Docker y Docker Compose instalados.
- Puertos libres: 3000 (backend), 8080 (frontend) y 27017 (MongoDB).

Servicios (docker-compose)
--------------------------
1. **mongo**: base de datos (`mongo-init.js` crea usuarios/demo, colecciones y seed básico).
2. **backend**: Node.js + Express (carpeta `backend/`).
3. **frontend**: Nginx sirviendo la carpeta `frontend/`.

Cómo ejecutar
-------------
1. **Clonar**
   ```bash
   git clone https://github.com/tu-usuario/saludplus.git
   cd saludplus
   ```

2. **(Opcional) limpiar datos previos**
   ```bash
   docker-compose down -v
   ```

3. **Levantar el stack**
   ```bash
   docker-compose up --build
   ```
   - Backend: `http://localhost:3000`
   - Frontend: `http://localhost:8080`
   - MongoDB: `mongodb://root:rootpass@localhost:27017`

4. **Usuarios demo**
   - Médico: `admin@saludplus.com` / `admin123`
   - Paciente: `paciente@saludplus.com` / `admin123`

5. **Detener**
   ```bash
   docker-compose down
   ```

Notas técnicas
--------------
- Validaciones con Joi en todos los endpoints sensibles.
- GridFS almacena adjuntos de historial (`bucketName: historialDocs`).
- Notificaciones: colección `notificaciones` y endpoints `/notificaciones` + `/notificaciones/:id/leida`.
- Perfil/documents/solicitudes usan `fetch` con `credentials: "include"` para respetar la sesión.
- El frontend usa skeleton loaders, toasts y toggle de tema (`frontend/js/utils.js`, `frontend/js/theme.js`).
- La página “Acerca de” reside en `frontend/about.html`.

Soporte / mejoras
-----------------
- Crear issues con detalles (bug/mejora).
- Antes de desplegar a producción, se recomienda:
  * Externalizar `MONGO_URL`, `SESSION_SECRET` y límites de archivos en variables de entorno.
  * Configurar HTTPS y CDN para archivos si se desea reemplazar GridFS por un bucket externo.
  * Agregar pruebas (Jest/Supertest para backend, Playwright para smoke tests del frontend).
