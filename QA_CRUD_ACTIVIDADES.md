# QA - CRUD de actividades

Fecha: 2026-06-29

Alcance: pruebas funcionales, validaciones, errores posibles, seguridad y mejoras del CRUD de actividades despues de iniciar sesion.

## Resumen ejecutivo

El CRUD de actividades funciona a nivel basico: permite listar actividades, crear nuevas, editar datos, marcar como completadas o pendientes, eliminar registros y filtrar por estado, fecha y urgencia.

El principal problema no esta en la operacion CRUD como tal, sino en la autorizacion. Las rutas de actividades usan el `userDocumentNumber` enviado desde el frontend para decidir que datos consultar o modificar. Como no existe una sesion real de servidor, una persona podria manipular las peticiones y acceder a datos de otro usuario.

Estado general: funcional para uso local o demo, pero no seguro para produccion hasta corregir autenticacion, autorizacion y validaciones.

## Rutas revisadas

- `GET /api/events`: lista actividades por `userDocumentNumber`.
- `POST /api/events`: crea una actividad.
- `PATCH /api/events/:id`: actualiza una actividad o cambia su estado.
- `DELETE /api/events/:id`: elimina una actividad.

## Lo que esta bien

- El CRUD esta separado en rutas API claras.
- Las actividades se guardan en MongoDB con `createdAt` y `updatedAt`.
- El listado ordena por fecha, hora y fecha de creacion.
- Crear actividad exige titulo, fecha y usuario.
- Editar y eliminar validan que el `id` sea un `ObjectId` valido.
- Editar y eliminar usan filtro por `_id` y `userDocumentNumber`, lo cual evita modificar el evento si el documento no coincide.
- La interfaz recarga la agenda despues de crear, editar, completar o eliminar.
- El formulario distingue entre crear y editar.
- Existe opcion para cancelar edicion.
- Existen filtros por estado, fecha y urgencia.
- `npm run lint` pasa correctamente.

## Hallazgos principales

| ID | Severidad | Area | Hallazgo | Impacto |
| --- | --- | --- | --- | --- |
| QA-CRUD-001 | Critica | Autorizacion | Las rutas CRUD confian en `userDocumentNumber` enviado por el cliente. | Permite consultar o manipular actividades de otro usuario si se conoce su documento. |
| QA-CRUD-002 | Critica | Sesion | Las APIs no verifican una sesion real antes de operar. | Cualquier cliente HTTP puede llamar las rutas si conoce el formato. |
| QA-CRUD-003 | Alta | Validacion | No se valida formato real de fecha, hora ni categoria en servidor. | Pueden guardarse fechas, horas o categorias invalidas. |
| QA-CRUD-004 | Alta | Integridad | `PATCH` permite actualizar sin validar que haya campos utiles o que titulo/fecha no queden vacios. | Puede dejar actividades con datos incompletos o incoherentes. |
| QA-CRUD-005 | Media | Manejo de errores UI | `toggleDone` y `deleteItem` no validan si la respuesta fue exitosa. | El usuario podria creer que una accion funciono aunque haya fallado. |
| QA-CRUD-006 | Media | Confirmacion destructiva | Eliminar no pide confirmacion. | Riesgo de borrado accidental. |
| QA-CRUD-007 | Media | Validacion de longitud | No hay limites de longitud para titulo, descripcion o categoria. | Riesgo de datos excesivos, UI rota o abuso de almacenamiento. |
| QA-CRUD-008 | Media | UX | No hay mensajes de exito al crear, actualizar o eliminar. | El usuario depende de ver la lista recargada para confirmar. |
| QA-CRUD-009 | Baja | Filtros | El orden por urgencia solo compara hora, no fecha completa. | En filtros amplios, una actividad futura a las 08:00 puede aparecer antes que una de hoy a las 15:00. |
| QA-CRUD-010 | Baja | Estado inicial | `loading` queda en `true` al hacer logout hasta que haya otro login/carga. | No se ve mientras esta en login, pero es estado interno confuso. |

## Casos de prueba funcionales

| Caso | Escenario | Pasos | Resultado esperado | Estado actual |
| --- | --- | --- | --- | --- |
| F-001 | Listar agenda | Iniciar sesion con usuario con actividades | Se muestran solo sus actividades | Cumple en UI, inseguro en API |
| F-002 | Lista vacia | Iniciar sesion con usuario sin actividades | Muestra mensaje de agenda vacia | Cumple |
| F-003 | Crear actividad minima | Titulo y fecha validos, sin descripcion ni hora | Crea actividad con categoria por defecto | Cumple |
| F-004 | Crear sin titulo | Enviar formulario sin titulo | No permite guardar | Cumple en UI y API |
| F-005 | Crear sin fecha | Enviar formulario sin fecha | No permite guardar | Cumple en UI y API |
| F-006 | Crear con descripcion | Agregar titulo, descripcion, fecha, hora, categoria | Guarda y muestra los datos | Cumple |
| F-007 | Editar actividad | Pulsar editar, cambiar titulo y guardar | Actualiza el registro y sale de modo edicion | Cumple |
| F-008 | Cancelar edicion | Pulsar editar y luego cancelar | Limpia formulario y vuelve a nuevo evento | Cumple |
| F-009 | Marcar completado | Pulsar boton de completar | Cambia estado a completado | Cumple si API responde bien |
| F-010 | Marcar pendiente | Pulsar boton sobre actividad completada | Cambia estado a pendiente | Cumple si API responde bien |
| F-011 | Eliminar actividad | Pulsar eliminar | Elimina y recarga lista | Cumple si API responde bien |
| F-012 | Filtrar pendientes | Seleccionar Pendiente | Muestra solo no completadas | Cumple |
| F-013 | Filtrar completadas | Seleccionar Completado | Muestra solo completadas | Cumple |
| F-014 | Filtrar por fecha | Elegir una fecha | Muestra solo actividades de esa fecha | Cumple |
| F-015 | Ordenar por urgencia | Elegir Mas urgente o Menos urgente | Ordena por hora | Cumple parcialmente |

## Casos de prueba de API

| Caso | Peticion | Resultado esperado | Estado actual |
| --- | --- | --- | --- |
| API-001 | `GET /api/events` sin documento | HTTP 400 | Cumple |
| API-002 | `GET /api/events?userDocumentNumber=123` sin sesion | HTTP 401 o 403 | No cumple |
| API-003 | `POST /api/events` sin titulo | HTTP 400 | Cumple |
| API-004 | `POST /api/events` sin fecha | HTTP 400 | Cumple |
| API-005 | `POST /api/events` sin usuario | HTTP 400 | Cumple |
| API-006 | `POST /api/events` con fecha invalida | HTTP 400 | No cumple |
| API-007 | `POST /api/events` con hora invalida | HTTP 400 | No cumple |
| API-008 | `PATCH /api/events/id-invalido` | HTTP 400 | Cumple |
| API-009 | `PATCH /api/events/:id` sin usuario | HTTP 400 | Cumple |
| API-010 | `PATCH /api/events/:id` sin sesion | HTTP 401 o 403 | No cumple |
| API-011 | `PATCH /api/events/:id` con titulo vacio | HTTP 400 | No cumple completamente |
| API-012 | `DELETE /api/events/id-invalido` | HTTP 400 | Cumple |
| API-013 | `DELETE /api/events/:id` sin usuario | HTTP 400 | Cumple |
| API-014 | `DELETE /api/events/:id` sin sesion | HTTP 401 o 403 | No cumple |
| API-015 | `DELETE /api/events/:id` inexistente | HTTP 404 | Cumple |

## Pruebas sugeridas con API

Reemplazar valores de ejemplo por datos controlados de QA.

```bash
curl -i "http://localhost:3000/api/events?userDocumentNumber=123456789"
```

```bash
curl -i -X POST http://localhost:3000/api/events \
  -H "Content-Type: application/json" \
  -d "{\"title\":\"Actividad QA\",\"description\":\"Prueba CRUD\",\"date\":\"2026-06-29\",\"time\":\"10:30\",\"category\":\"Trabajo\",\"userDocumentNumber\":\"123456789\"}"
```

```bash
curl -i -X PATCH http://localhost:3000/api/events/ID_DEL_EVENTO \
  -H "Content-Type: application/json" \
  -d "{\"title\":\"Actividad QA actualizada\",\"userDocumentNumber\":\"123456789\"}"
```

```bash
curl -i -X PATCH http://localhost:3000/api/events/ID_DEL_EVENTO \
  -H "Content-Type: application/json" \
  -d "{\"completed\":true,\"userDocumentNumber\":\"123456789\"}"
```

```bash
curl -i -X DELETE "http://localhost:3000/api/events/ID_DEL_EVENTO?userDocumentNumber=123456789"
```

Estas pruebas ayudan a confirmar el funcionamiento, pero tambien muestran el problema principal: actualmente se pueden ejecutar sin una sesion real.

## Vulnerabilidades y riesgos

### Acceso horizontal entre usuarios

Riesgo: critico.

Un usuario podria cambiar `userDocumentNumber` en una peticion y consultar actividades de otra persona.

Correccion esperada: el servidor debe obtener el usuario desde una sesion segura y nunca desde el body o query como fuente de autorizacion.

### Escritura de datos para otro usuario

Riesgo: critico.

`POST /api/events` acepta `userDocumentNumber` desde el cliente. Esto permite crear eventos asociados a otro documento.

Correccion esperada: ignorar cualquier usuario recibido desde el cliente y usar el usuario autenticado en servidor.

### Validaciones insuficientes

Riesgo: alto.

La API permite guardar valores invalidos como:

- `date: "hola"`
- `time: "99:99"`
- `category: "cualquier cosa"`
- titulo excesivamente largo
- descripcion excesivamente larga

Correccion esperada: validar tipos, formatos, longitudes y categorias permitidas en servidor.

### Errores no visibles en acciones rapidas

Riesgo: medio.

`toggleDone` y `deleteItem` ejecutan `fetch`, pero no revisan `response.ok`. Si la API falla, la UI recarga y puede terminar mostrando el estado anterior sin explicar que paso.

Correccion esperada: validar la respuesta, mostrar error y evitar ocultar fallos.

## Correcciones prioritarias

1. Proteger todas las rutas CRUD con sesion real.
   - Si no hay sesion: `401`.
   - Si la actividad no pertenece al usuario autenticado: `403` o `404` segun politica de seguridad.

2. Eliminar `userDocumentNumber` del contrato publico del CRUD.
   - `GET /api/events` no deberia recibir documento.
   - `POST /api/events` deberia asignar el usuario desde la sesion.
   - `PATCH` y `DELETE` deberian validar pertenencia en servidor.

3. Agregar validaciones de servidor.
   - Titulo: requerido, longitud minima y maxima.
   - Descripcion: longitud maxima.
   - Fecha: formato `YYYY-MM-DD` y fecha valida.
   - Hora: formato `HH:mm` valido.
   - Categoria: una de las categorias permitidas.
   - `completed`: booleano real.

4. Mejorar manejo de errores en UI.
   - Revisar `response.ok` en completar y eliminar.
   - Mostrar mensaje de error si falla la accion.
   - Mantener estado visual consistente.

5. Agregar confirmacion al eliminar.
   - Modal o confirmacion clara antes de borrar.
   - Idealmente permitir cancelar.

6. Mejorar orden por urgencia.
   - Ordenar por fecha y hora juntas, no solo por hora.
   - Definir como tratar actividades sin hora.

7. Agregar pruebas automatizadas.
   - Tests de API para validaciones y autorizacion.
   - Tests de UI para crear, editar, completar, filtrar y eliminar.

## Criterios de aceptacion para cerrar QA del CRUD

- El usuario autenticado puede listar solo sus actividades.
- El usuario autenticado puede crear actividades validas.
- El usuario autenticado no puede crear actividades para otro usuario.
- El usuario autenticado puede editar solo sus actividades.
- El usuario autenticado puede marcar como completadas o pendientes solo sus actividades.
- El usuario autenticado puede eliminar solo sus actividades.
- Las rutas CRUD rechazan llamadas sin sesion.
- La API rechaza fechas, horas, categorias y textos invalidos.
- La UI muestra errores cuando una accion falla.
- Eliminar requiere confirmacion.
- Los filtros de estado, fecha y urgencia funcionan correctamente.
- El logout impide seguir usando el CRUD.

## Verificacion ejecutada

- Revision estatica de `app/api/events/route.ts`.
- Revision estatica de `app/api/events/[id]/route.ts`.
- Revision estatica de `app/page.tsx`.
- `npm run lint`: correcto.

## Nota de alcance

Este QA fue realizado por revision estatica del codigo y validacion de lint. Para cerrar completamente la fase, conviene ejecutar pruebas manuales con una base de datos de QA y dos usuarios distintos, porque los riesgos mas importantes aparecen al comparar acceso entre usuarios.
