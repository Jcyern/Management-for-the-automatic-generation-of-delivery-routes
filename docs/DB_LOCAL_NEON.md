# Guía de base de datos del equipo (local + Neon)

Esta es la guía para que cualquier integrante pueda trabajar con la base de datos del
proyecto sin romper la de los demás.

La idea es simple:

- **Cada quien trabaja contra un PostgreSQL local en Docker** (rápido, sin depender de la red).
- **Neon es la copia compartida** que se usa para sincronizar datos entre el equipo.
- **El esquema se versiona con migraciones de Prisma**; los datos se copian con
  `pg_dump`/`pg_restore` en una sola conexión.

---

## 1. Resumen rápido (lo que hay que saber)

| Aspecto | Valor |
|---|---|
| Base local | Docker, contenedor `rutas-postgres`, puerto **5433** |
| Credenciales locales | usuario `rutas` / contraseña `rutas` / BD `rutas` |
| Base compartida | Neon (`neondb`, PostgreSQL 18) |
| La app usa | `Backend/.env` → siempre apunta a **local** |
| La sincronización usa | `Backend/.env` + `Backend/.env.neon` |
| Migraciones | `Backend/prisma/migrations` (fuente de verdad del esquema) |
| Respaldos | `Backend/.backups/` (ignorado por git) |

Rutina mínima del día a día, desde `Backend/`:

```bash
npm run db:up          # 1. asegura que el Postgres local esté arriba
git pull               # 2. trae código y migraciones nuevas (VPN ON)

npm run db:local:migrate   # 3. aplica migraciones nuevas (si las hay)
npm run db:pull:neon       # 4. opcional: trae los datos de Neon (VPN OFF)

npm run start:dev      # 5. trabajar
```

Al terminar, si quieres compartir tus datos:

```bash
npm run db:push:neon   # VPN OFF
```

---

## 2. Cómo funciona

```text
┌─────────────────────────────┐        ┌──────────────────────────┐
│  Tu máquina                 │        │  Neon (nube, compartida) │
│                             │        │                          │
│  Backend (NestJS)           │        │  PostgreSQL 18           │
│      │  lee                 │        │  BD: neondb              │
│      ▼                      │        └────────────▲─────────────┘
│  Backend/.env               │                     │
│  DATABASE_URL → :5433       │     db:pull:neon    │    db:push:neon
│      │                      │   (Neon → local)    │   (local → Neon)
│      ▼                      │                     │
│  rutas-postgres (Docker)    │─────────────────────┘
│  PostgreSQL 17, volumen     │
└─────────────────────────────┘
```

Puntos clave:

- El **backend solo lee `Backend/.env`** y por tanto siempre trabaja contra la BD local.
- `Backend/.env.neon` **no lo lee la app**: solo lo usan los scripts `db:*` para
  sincronizar con Neon.
- El esquema de las dos bases se mantiene igual aplicando las **mismas migraciones**
  (`prisma migrate deploy`).
- `db:pull:neon` y `db:push:neon` **reemplazan toda la base destino**, no hacen merge.
  Por eso hay que coordinar al equipo (ver sección 5).

---

## 3. Instalación inicial (una sola vez por máquina)

### 3.1 Requisitos

- Docker (con `docker-compose`; el plugin `docker compose` puede no estar instalado).
- Node.js y npm.
- Cuenta/acceso a Neon con las URLs del equipo.

### 3.2 Imágenes de Docker

Se usan dos imágenes:

| Imagen | Para qué |
|---|---|
| `postgres:17` | servidor de la BD local |
| `postgres:18` | cliente `pg_dump`/`pg_restore` para hablar con Neon (que corre 18) |

Con VPN encendida (solo para descargar):

```bash
docker pull postgres:17
docker pull postgres:18
```

### 3.3 Variables de entorno

```bash
cd Backend
cp .env.example .env
```

`Backend/.env` debe quedar con el perfil local:

```env
DATABASE_URL="postgresql://rutas:rutas@localhost:5433/rutas"
DIRECT_URL="postgresql://rutas:rutas@localhost:5433/rutas"
```

Después crea **`Backend/.env.neon`** (pídele las URLs al equipo; **no se commitea**):

```env
DATABASE_URL="postgresql://USUARIO:PASSWORD@HOST-POOLER...neon.tech/neondb?sslmode=require&pgbouncer=true"
DIRECT_URL="postgresql://USUARIO:PASSWORD@HOST...neon.tech/neondb?sslmode=require"
```

> Importante: en `DIRECT_URL` usa la URL **directa** (sin `-pooler`). Los dumps y
> migraciones necesitan conexión directa.

### 3.4 Dependencias

```bash
cd Backend
npm install
```

### 3.5 Levantar la BD y traer los datos

```bash
cd Backend
npm run db:up              # crea/levanta rutas-postgres en :5433
npm run db:local:migrate   # aplica todas las migraciones
npm run db:pull:neon       # trae los datos de Neon (VPN OFF)
```

Al final debes poder conectarte y ver datos:

```bash
docker exec rutas-postgres psql -U rutas -d rutas -c 'select count(*) from "Pedido";'
```

---

## 4. Flujo diario

### 4.1 Al empezar a trabajar

```bash
cd Backend

# 1) BD local arriba
npm run db:up

# 2) código y migraciones nuevas (VPN ON si GitHub lo pide)
git pull
npm run db:local:migrate

# 3) datos frescos de Neon, solo si el equipo subió cambios (VPN OFF)
npm run db:pull:neon

# 4) arrancar el backend
npm run start:dev
```

> **No hace falta hacer `pull` cada vez que arrancas.** La BD local conserva los datos
> en el volumen de Docker entre ejecuciones. Haz `pull` solo si quieres refrescar con lo
> que haya nuevo en Neon.

### 4.2 Al terminar / para compartir datos

```bash
cd Backend

# 1) VPN OFF
# 2) subir local → Neon
npm run db:push:neon
```

El push:

1. verifica que no estés atrás en git;
2. verifica que tus migraciones locales estén aplicadas;
3. aborta si tu BD local está vacía;
4. comprueba las migraciones de Neon;
5. **respalda Neon** en `Backend/.backups/neon-<fecha>.dump`;
6. aplica migraciones pendientes en Neon;
7. copia **todos** tus datos locales a Neon en una sola transacción.

### 4.3 Antes de apagar el computador

No hay nada especial que hacer: el contenedor queda corriendo y, si reinicias,
Docker lo vuelve a levantar solo (política `unless-stopped`).

---

## 5. Reglas de trabajo en equipo (importante)

`db:push:neon` **no fusiona**: reemplaza toda la base de Neon con tu copia local.
Por eso:

1. **Un push a la vez.** Avisa en el grupo antes de subir. Si dos personas hacen push
   al mismo tiempo, la segunda borra lo de la primera.
2. **`pull` antes de trabajar, `push` al terminar.** Así partes de los datos más
   recientes y compartes los tuyos.
3. **Si tienes datos locales sin subir, no hagas `pull`**: el pull borra la BD local y
   perderías esos datos. Primero `push`.
4. **No edites datos en Neon directamente** (ni con Prisma Studio): pueden desaparecer
   en el próximo push de otra persona.
5. Si alguien más estuvo trabajando, haz `pull` **antes** de seguir para no pisar cambios.

> Para un equipo pequeño y un proyecto de curso esto es suficiente. Si en el futuro
> necesitan que varias personas creen datos en paralelo sin pisarse, habría que cambiar
> a un esquema de sincronización incremental (UUIDs/changesets) o compartir un único
> PostgreSQL; este documento asume el flujo de "pull antes / push después".

---

## 6. Comandos

Todos se ejecutan desde `Backend/` con `npm run <comando>`:

| Comando | Qué hace |
|---|---|
| `db:up` | Levanta `rutas-postgres` en `localhost:5433` |
| `db:down` | Detiene el contenedor (conserva los datos) |
| `db:init` | `db:up` + `db:local:migrate` |
| `db:check` | Verifica git, migraciones locales y drift de esquema |
| `db:check:neon` | Compara las migraciones de Neon con las del repo |
| `db:local:migrate` | Aplica migraciones en local (`migrate deploy`) |
| `db:local:migrate:dev` | Crea una migración nueva (`migrate dev`) |
| `db:local:reset` | Borra y recrea la BD local desde migraciones |
| `db:pull:neon` | Reemplaza los datos locales con los de Neon |
| `db:push:neon` | Respalda Neon y reemplaza sus datos con los locales |
| `db:restore:neon -- <archivo>` | Restaura un respaldo en Neon |
| `db:restore:local -- [archivo]` | Restaura un respaldo en local (si omites el archivo, usa el más reciente) |
| `db:local:seed` | Ejecuta el seed de PostgreSQL (ver `docs/SEED.md`) |
| `db:status` | Estado de migraciones |
| `db:generate` | Regenera Prisma Client |

### Variables de entorno de los scripts

| Variable | Efecto |
|---|---|
| `CONFIRM=yes` | Omite la confirmación interactiva (`si`) |
| `ALLOW_SCHEMA_AHEAD=yes` | Permite `pull` aunque tu repo tenga migraciones que Neon todavía no tiene |
| `ALLOW_EMPTY_PUSH=yes` | Permite hacer push con la BD local vacía (vaciaría Neon) |
| `PG_CLIENT_IMAGE` | Imagen del cliente para Neon (por defecto `postgres:18`) |
| `POSTGRES_IMAGE` | Imagen del Postgres local (por defecto `postgres:17`) |

Ejemplos:

```bash
CONFIRM=yes npm run db:push:neon
ALLOW_SCHEMA_AHEAD=yes npm run db:pull:neon
npm run db:restore:neon -- .backups/neon-20261209-145753.dump
npm run db:restore:local -- .backups/neon-20261209-145753.dump
```

---

## 7. Cómo funciona la sincronización

> Antes de un `pull` o `push`, **detén el backend** (`Ctrl+C`) si lo tienes corriendo.
> El pull recrea la BD local y el push restaura en Neon; con conexiones abiertas puede
> fallar por bloqueos.

### 7.1 Pull (Neon → local)

```bash
npm run db:pull:neon
```

1. Comprueba que no estés atrás en git.
2. Revisa las migraciones de Neon (no debe haber fallidas ni desconocidas).
3. Pide confirmación (escribe `si`).
4. Hace **un** `pg_dump` de Neon (formato custom comprimido).
5. Recrea la BD local con `prisma migrate reset` (aplica todas las migraciones).
6. Restaura los datos en local.
7. Regenera Prisma Client.

### 7.2 Push (local → Neon)

```bash
npm run db:push:neon
```

1. Guardas: git al día, migraciones locales aplicadas, BD local no vacía.
2. Respalda Neon antes de tocar nada.
3. `prisma migrate deploy` en Neon.
4. `pg_dump` de tu BD local.
5. Verifica que la BD local no cambió durante el proceso.
6. Restaura en Neon dentro de **una sola transacción** (si algo falla, se revierte).

### 7.3 Detalles técnicos

- Se usa **una sola conexión** para el dump y otra para el restore (antes eran ~150).
- `pg_dump`/`pg_restore` van en formato custom (`-Fc`), comprimido.
- Se excluye `_prisma_migrations`: el estado de migraciones se gestiona aparte.
- Se añaden `statement_timeout`, `lock_timeout`, keepalives TCP y reintentos
  automáticos para que una conexión muerta no deje el script colgado.
- Al restaurar se recrean las FKs y se **alinean las secuencias con el `max(id)`**,
  para que inserts nuevos no choquen con ids existentes.
- Tiempos normales en este proyecto: **~1–2 minutos** por operación.
- Respaldos: `Backend/.backups/` (permisos `600`, ignorado por git).

---

## 8. Cambios de esquema

El esquema vive en `Backend/prisma/schema.prisma` y **siempre** se cambia con una
migración:

```bash
cd Backend

# 1) editar prisma/schema.prisma
# 2) crear y aplicar la migración en local
npx prisma migrate dev --name describir_el_cambio

# 3) commitear la migración
git add prisma/migrations prisma/schema.prisma
git commit -m "db: <descripción>"

# 4) aplicarla en Neon (VPN OFF)
npm run db:push:neon
```

Reglas:

- No edites la base a mano con SQL y luego olvides la migración: `db:check` detecta el
  drift y aborta.
- Nunca borres ni edites migraciones ya aplicadas en Neon.
- Si `db:check` falla por diferencias de esquema, crea la migración que falta.

---

## 9. Inspeccionar la base

### Con `psql` (sin instalar nada en el host)

```bash
# Abrir una shell SQL en el contenedor
docker exec -it rutas-postgres psql -U rutas -d rutas

# Consultas rápidas
docker exec rutas-postgres psql -U rutas -d rutas -c '\dt'
docker exec rutas-postgres psql -U rutas -d rutas -c 'select count(*) from "Pedido";'
```

### Con Prisma Studio

```bash
cd Backend
npx prisma studio
```

Abre http://localhost:5555 apuntando a la BD local (`Backend/.env`).

### Credenciales

- Local: `rutas` / `rutas` / `rutas` en `localhost:5433`.
- Usuarios de la app: ver `docs/SEED.md` (por ejemplo `admin@deliveryroutes.com`).

---

## 10. Verificación rápida

```bash
cd Backend

# ¿La BD local está arriba?
docker ps | grep rutas-postgres

# ¿El esquema local está al día?
npx prisma migrate status

# ¿Hay drift o migraciones pendientes?
npm run db:check

# ¿Las migraciones coinciden con Neon?
npm run db:check:neon

# ¿Cuántas filas hay en local?
docker exec rutas-postgres psql -U rutas -d rutas -tAc \
  'select count(*) from "Pedido";'
```

---

## 11. Problemas comunes

| Síntoma | Causa / solución |
|---|---|
| `docker compose` no existe | Usa `docker-compose` (el script lo detecta solo) |
| El puerto 5432 está ocupado | Es normal: el PostgreSQL del sistema usa 5432; el proyecto usa **5433** |
| Falta `postgres:17` o `postgres:18` | VPN ON → `docker pull postgres:17` y `docker pull postgres:18` |
| Neon da timeout / error SSL | **Desactiva la VPN** (ProtonVPN rompe la conexión con Neon) |
| `Estás N commit(s) atrás de la rama remota` | `git pull` y reintenta |
| `La BD local está vacía (0 filas)` | `npm run db:pull:neon` antes de hacer push |
| `Neon tiene migraciones que no están en tu repo` | `git pull` (alguien del equipo subió una migración) |
| `Tu repo está adelante de Neon` al hacer pull | Haz `db:push:neon` primero, o usa `ALLOW_SCHEMA_AHEAD=yes` si es seguro |
| El push se corta | El script reintenta; si persiste, revisa la VPN y vuelve a lanzarlo (Neon queda intacto si falla el restore) |
| `db:check` reporta drift | Crea la migración que falta con `prisma migrate dev` |
| Quiero empezar de cero en local | `docker-compose -f ../docker-compose.yml down -v`, luego `db:up`, `db:local:migrate`, `db:pull:neon` |

> `down -v` **borra los datos locales**. Asegúrate de haber hecho `push` si los
> necesitas, o vuelve a hacer `pull` después.

---

## 12. Preguntas frecuentes

**¿La BD local se queda corriendo o tengo que levantarla cada vez?**

Se queda corriendo. Docker arranca con el sistema y el contenedor tiene política
`unless-stopped`. Solo se apaga si haces `db:down`/`stop`, y en ese caso no vuelve hasta
que la levantes con `db:up`.

**¿Pierdo los datos si borro el contenedor?**

No, si usas `docker-compose down` o `stop`. Los datos viven en el volumen
`rutas_postgres_data`. Se pierden solo con `down -v` o borrando el volumen a mano.

**¿Tengo que hacer `pull` antes de cada arranque?**

No. Solo si quieres traer datos nuevos de Neon. Si tienes datos locales sin subir,
haz `push` antes de cualquier `pull`.

**¿El push mezcla mis datos con los de Neon?**

No. Reemplaza toda la BD de Neon con tu copia local. Por eso hay que coordinar quién
sube y cuándo.

**¿Puedo editar directamente en Neon?**

No es recomendable: el siguiente push de otra persona lo sobrescribe. Edita en local,
`push`, y avisa al equipo.

**¿Puedo trabajar sin conexión / sin Neon?**

Sí. `db:up` + `db:local:migrate` y trabajas contra local. Neon solo hace falta para
compartir o recibir datos.

**¿Dónde están los respaldos?**

En `Backend/.backups/` (ignorado por git). El push crea uno antes de tocar Neon.

---

## 13. Referencia de archivos

| Archivo | Contenido |
|---|---|
| `docker-compose.yml` | Servicios `postgres` (5433), `redis`, `neo4j`, `backend`, `frontend` |
| `Backend/.env` | Perfil local (gitignored) |
| `Backend/.env.neon` | Perfil Neon (gitignored) |
| `Backend/.env.example` | Plantilla de ambos perfiles |
| `Backend/scripts/db-sync.sh` | Lógica de `up/down/check/pull/push/restore` |
| `Backend/package.json` | Scripts `db:*` |
| `Backend/prisma/schema.prisma` | Esquema |
| `Backend/prisma/migrations/` | Migraciones versionadas |
| `Backend/.backups/` | Respaldos de Neon (gitignored) |
| `docs/SEED.md` | Datos iniciales y usuarios de prueba |
