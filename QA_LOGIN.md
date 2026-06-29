# QA - Inicio de sesion

Fecha: 2026-06-29

Alcance: pruebas funcionales, validaciones, seguridad y mejoras del flujo de inicio de sesion de la Agenda Virtual Personal.

## Resumen ejecutivo

El flujo actual permite registrar usuarios, iniciar sesion con usuario y contrasena, y cargar la agenda asociada al numero de documento. La contrasena se guarda con hash `scrypt` y sal aleatoria, lo cual es una buena practica.

Sin embargo, el sistema no crea una sesion real de servidor, cookie segura, JWT ni token de acceso. Despues del login, el frontend guarda el usuario solo en estado de React. Las rutas de agenda confian en el `userDocumentNumber` enviado por el cliente, por lo que una persona podria consultar, crear, modificar o borrar eventos de otro usuario si conoce o adivina su numero de documento.

Estado general: funcional para demo local, no listo para produccion sin correcciones de autenticacion y autorizacion.

## Lo que esta bien

- El endpoint `POST /api/auth/login` valida que usuario y contrasena sean obligatorios.
- Las credenciales incorrectas responden con `401`.
- La contrasena no se guarda en texto plano; se usa hash con `scrypt` y sal aleatoria.
- La comparacion del hash usa `timingSafeEqual`, reduciendo riesgo de ataques por tiempo.
- La respuesta de login no devuelve `passwordHash`.
- El formulario usa `type="password"` y `autoComplete` adecuado para login y registro.
- El logout limpia el usuario actual y la agenda del estado del cliente.
- `npm run lint` pasa correctamente.

## Hallazgos principales

| ID | Severidad | Area | Hallazgo | Impacto |
| --- | --- | --- | --- | --- |
| QA-LOGIN-001 | Critica | Autenticacion | No se crea sesion real al iniciar sesion. | El login no protege realmente las APIs. |
| QA-LOGIN-002 | Critica | Autorizacion | Las APIs de eventos aceptan `userDocumentNumber` enviado por el cliente. | Un usuario podria acceder a datos de otro usuario cambiando ese valor. |
| QA-LOGIN-003 | Alta | Persistencia de sesion | Al recargar la pagina se pierde la sesion. | Mala experiencia y evidencia de que no hay estado autenticado persistente. |
| QA-LOGIN-004 | Alta | Fuerza bruta | No hay rate limit ni bloqueo temporal por intentos fallidos. | Permite ataques de prueba masiva de contrasenas. |
| QA-LOGIN-005 | Media | Validacion | Se usa `trim()` sobre la contrasena en login y registro. | Impide contrasenas que empiezan o terminan con espacios y puede sorprender al usuario. |
| QA-LOGIN-006 | Media | Errores | `jsonError` devuelve `error.message` al cliente. | Puede filtrar informacion tecnica de servidor, base de datos o configuracion. |
| QA-LOGIN-007 | Media | Registro | Solo se valida unicidad por `documentNumber`, no por `username`. | Pueden existir usuarios con el mismo nombre de usuario y causar ambiguedad en login. |
| QA-LOGIN-008 | Baja | Texto | Mensajes sin tildes por estilo ASCII: `contrasena`, `sesion`. | No afecta seguridad, pero reduce pulido visual. |

## Casos de prueba funcionales

| Caso | Escenario | Datos | Resultado esperado | Estado actual |
| --- | --- | --- | --- | --- |
| F-001 | Login exitoso | Usuario existente y contrasena correcta | HTTP 200, mensaje de exito y usuario sin hash | Cumple |
| F-002 | Usuario vacio | `username=""`, contrasena valida | HTTP 400 | Cumple |
| F-003 | Contrasena vacia | Usuario valido, `password=""` | HTTP 400 | Cumple |
| F-004 | Usuario inexistente | Usuario no registrado | HTTP 401 generico | Cumple |
| F-005 | Contrasena incorrecta | Usuario existente, contrasena incorrecta | HTTP 401 generico | Cumple |
| F-006 | Respuesta sin hash | Login exitoso | No debe devolver `passwordHash` | Cumple |
| F-007 | Logout | Usuario autenticado pulsa Salir | Limpia usuario y agenda visible | Cumple en cliente |
| F-008 | Recargar despues de login | Login exitoso y refresh del navegador | Mantener sesion si existe autenticacion real | No cumple |

## Casos de prueba de seguridad

| Caso | Riesgo probado | Pasos | Resultado esperado | Estado actual |
| --- | --- | --- | --- | --- |
| S-001 | Acceso sin sesion a agenda | Llamar `GET /api/events?userDocumentNumber=123` sin login | HTTP 401 o 403 | No cumple |
| S-002 | Suplantacion por documento | Login con usuario A y pedir eventos de documento B | HTTP 403 | No cumple |
| S-003 | Creacion de evento para otro usuario | Enviar `POST /api/events` con documento de otro usuario | HTTP 403 | No cumple |
| S-004 | Modificacion de evento ajeno | Enviar `PATCH /api/events/:id` con otro `userDocumentNumber` conocido | HTTP 403 | Parcial: depende de conocer id y documento; no hay sesion |
| S-005 | Borrado de evento ajeno | Enviar `DELETE /api/events/:id?userDocumentNumber=...` | HTTP 403 | Parcial: depende de conocer id y documento; no hay sesion |
| S-006 | Fuerza bruta | Repetir muchos intentos fallidos | Bloqueo temporal o rate limit | No cumple |
| S-007 | Mensajes tecnicos | Provocar error de MongoDB/configuracion | Mensaje generico sin detalles internos | No cumple completamente |
| S-008 | Inyeccion NoSQL basica | Enviar objetos en vez de strings en JSON | Rechazo con 400 | Parcial: puede terminar en error 500 |

## Pruebas sugeridas con API

Reemplazar los datos por usuarios de prueba controlados.

```bash
curl -i -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d "{\"username\":\"usuario_qa\",\"password\":\"clave_qa\"}"
```

```bash
curl -i -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d "{\"username\":\"usuario_qa\",\"password\":\"clave_incorrecta\"}"
```

```bash
curl -i "http://localhost:3000/api/events?userDocumentNumber=123456789"
```

La tercera prueba no deberia devolver eventos sin una sesion valida. En el estado actual, si existe ese documento, la API devuelve los eventos.

## Correcciones prioritarias

1. Implementar sesion real despues del login.
   - Opcion recomendada: cookie `HttpOnly`, `Secure`, `SameSite=Lax` o `Strict`, firmada y con expiracion.
   - Alternativa: NextAuth/Auth.js o JWT firmado, cuidando expiracion y revocacion.

2. Cambiar las APIs de eventos para obtener el usuario desde la sesion, no desde el body/query.
   - El frontend no debe enviar `userDocumentNumber` como fuente de autorizacion.
   - El servidor debe resolver el usuario autenticado y filtrar por ese usuario.

3. Agregar middleware/helper de autenticacion para rutas protegidas.
   - `GET /api/events`
   - `POST /api/events`
   - `PATCH /api/events/:id`
   - `DELETE /api/events/:id`

4. Agregar rate limiting al login.
   - Por IP y por usuario.
   - Responder con `429` cuando se excedan intentos.

5. Mejorar validaciones.
   - No hacer `trim()` a la contrasena.
   - Validar tipos antes de usar los campos.
   - Definir longitud minima y maxima de usuario y contrasena.
   - Crear indice unico para `username` o cambiar login para usar documento.

6. Evitar fuga de errores internos.
   - En produccion, devolver un mensaje generico.
   - Registrar el error en servidor, no enviarlo completo al cliente.

## Criterios de aceptacion para cerrar QA de login

- Un usuario puede iniciar sesion con credenciales correctas.
- Un usuario no puede iniciar sesion con credenciales incorrectas.
- El servidor crea una sesion valida y segura.
- La sesion sobrevive a refresh mientras no expire.
- Logout invalida la sesion.
- Ninguna ruta de agenda permite acceso sin sesion.
- Ninguna ruta de agenda acepta identidad de usuario enviada por el cliente como autorizacion.
- Intentos repetidos de login fallido son limitados.
- Errores internos no exponen detalles tecnicos al cliente.

## Verificacion ejecutada

- Revision estatica de `app/api/auth/login/route.ts`.
- Revision estatica de `app/api/users/route.ts`.
- Revision estatica de `app/api/events/route.ts`.
- Revision estatica de `app/api/events/[id]/route.ts`.
- Revision estatica de `lib/password.ts`.
- Revision estatica de `lib/api-error.ts`.
- `npm run lint`: correcto.
