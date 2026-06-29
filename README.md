# Agenda Virtual Personal

Aplicacion web creada con Next.js, React y MongoDB para administrar eventos, pendientes y recordatorios personales.

## Requisitos

- Node.js instalado
- Una base de datos MongoDB local o en MongoDB Atlas

## Configuracion

1. Instala dependencias:

```bash
npm install
```

2. Crea `.env.local` tomando como base `.env.example`:

```bash
MONGODB_URI=mongodb+srv://usuario:password@cluster.mongodb.net/agenda_virtual
MONGODB_DB=agenda_virtual
```

3. Ejecuta el servidor de desarrollo:

```bash
npm run dev
```

La aplicacion quedara disponible normalmente en `http://localhost:3000`.

## Funciones incluidas

- Crear actividades con titulo, descripcion, fecha, hora y categoria
- Editar actividades existentes
- Marcar actividades como completadas o pendientes
- Eliminar actividades
- Filtrar por todo, pendiente y completado
- Guardar la informacion en MongoDB mediante rutas API de Next.js
