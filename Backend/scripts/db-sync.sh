#!/usr/bin/env bash
set -euo pipefail

BACKEND_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
ROOT_DIR="$(cd "$BACKEND_DIR/.." && pwd)"
COMPOSE_FILE="$ROOT_DIR/docker-compose.yml"
CONTAINER="rutas-postgres"
POSTGRES_IMAGE="${POSTGRES_IMAGE:-postgres:17}"
PG_CLIENT_IMAGE="${PG_CLIENT_IMAGE:-postgres:18}"
BACKUP_DIR="$BACKEND_DIR/.backups"

COMPOSE=()
LOCAL_URL=""
LOCAL_DIRECT=""
LOCAL_USER=""
LOCAL_PASSWORD=""
LOCAL_DB=""
NEON_URL=""
WORK_DIR=""

# Parametros de conexion para Neon: timeouts + keepalive + corte de TCP muerto.
# Evita que una conexion colgada deje el script esperando para siempre.
NEON_ENV=(
  -e PGCONNECT_TIMEOUT=15
  -e "PGOPTIONS=-c statement_timeout=600000 -c lock_timeout=30000"
  -e PGKEEPALIVES=1
  -e PGKEEPALIVESIDLE=30
  -e PGKEEPALIVESINTERVAL=10
  -e PGKEEPALIVESCOUNT=5
  -e PGTCPUSER_TIMEOUT=60000
)

warn() { printf 'Aviso: %s\n' "$*" >&2; }
die() { printf 'Error: %s\n' "$*" >&2; exit 1; }

cleanup() {
  if [ -n "$WORK_DIR" ]; then
    rm -rf "$WORK_DIR"
  fi
}
trap cleanup EXIT

ensure_work_dir() {
  if [ -z "$WORK_DIR" ]; then
    mkdir -p "$BACKUP_DIR"
    chmod 700 "$BACKUP_DIR" 2>/dev/null || true
    WORK_DIR="$(mktemp -d "$BACKUP_DIR/.work.XXXXXX")"
    chmod 700 "$WORK_DIR" 2>/dev/null || true
  fi
}

usage() {
  cat <<'EOF'
Uso: db-sync.sh <comando>

Comandos:
  up                Levanta el PostgreSQL local (docker-compose)
  down              Detiene el PostgreSQL local (conserva los datos)
  check             Verifica git, migraciones locales y drift de esquema
  check:neon        Compara las migraciones de Neon con las del repo
  pull              Reemplaza los datos locales con los de Neon
  push              Respalda Neon y reemplaza sus datos con los locales
  restore <archivo> Restaura un respaldo (.dump o .sql) en Neon
  restore:local [archivo] Restaura un respaldo en local (por defecto, el más reciente)

Variables:
  CONFIRM=yes            Evita la confirmación interactiva
  ALLOW_SCHEMA_AHEAD=yes Permite pull aunque el repo esté adelante de Neon
  ALLOW_EMPTY_PUSH=yes   Permite push aunque la BD local esté vacía
  PG_CLIENT_IMAGE        Imagen cliente para Neon (por defecto postgres:18)
EOF
}

detect_compose() {
  if docker compose version >/dev/null 2>&1; then
    COMPOSE=(docker compose)
  elif command -v docker-compose >/dev/null 2>&1; then
    COMPOSE=(docker-compose)
  else
    die "No se encontró 'docker compose' ni 'docker-compose'."
  fi
}

compose() {
  "${COMPOSE[@]}" -f "$COMPOSE_FILE" "$@"
}

retry() {
  local attempts="$1" i
  shift
  for ((i = 1; i <= attempts; i++)); do
    if "$@"; then
      return 0
    fi
    if [ "$i" -lt "$attempts" ]; then
      warn "Intento $i/$attempts falló; reintentando en 3s..."
      sleep 3
    fi
  done
  return 1
}

env_value() {
  local file="$1" key="$2" line k v
  [ -f "$file" ] || return 1
  while IFS= read -r line || [ -n "$line" ]; do
    line="${line%$'\r'}"
    case "$line" in
      ''|\#*) continue ;;
    esac
    line="${line#export }"
    k="${line%%=*}"
    k="${k#"${k%%[![:space:]]*}"}"
    k="${k%"${k##*[![:space:]]}"}"
    [ "$k" = "$key" ] || continue
    v="${line#*=}"
    v="${v#"${v%%[![:space:]]*}"}"
    v="${v%"${v##*[![:space:]]}"}"
    case "$v" in
      \"*\") v="${v#\"}"; v="${v%\"}" ;;
      \'*\') v="${v#\'}"; v="${v%\'}" ;;
    esac
    printf '%s' "$v"
    return 0
  done < "$file"
  return 1
}

# libpq no entiende parametros de Prisma como ?schema=public; los quitamos.
local_libpq_url() {
  printf '%s' "${1%%\?*}"
}

parse_local_url() {
  local url="$1" rest creds hostpart db
  rest="${url#*://}"
  if [[ "$rest" == *"@"* ]]; then
    creds="${rest%%@*}"
    hostpart="${rest#*@}"
  else
    creds=""
    hostpart="$rest"
  fi
  db="${hostpart#*/}"
  db="${db%%\?*}"
  hostpart="${hostpart%%/*}"
  LOCAL_USER="${creds%%:*}"
  LOCAL_PASSWORD=""
  if [[ "$creds" == *":"* ]]; then
    LOCAL_PASSWORD="${creds#*:}"
  fi
  LOCAL_DB="$db"
}

require_local_env() {
  [ -f "$BACKEND_DIR/.env" ] || die "Falta Backend/.env"
  LOCAL_URL="$(env_value "$BACKEND_DIR/.env" DATABASE_URL || true)"
  LOCAL_DIRECT="$(env_value "$BACKEND_DIR/.env" DIRECT_URL || true)"
  LOCAL_DIRECT="${LOCAL_DIRECT:-$LOCAL_URL}"
  [ -n "$LOCAL_URL" ] || die "Falta DATABASE_URL en Backend/.env"
  parse_local_url "$LOCAL_URL"
  [ -n "$LOCAL_USER" ] && [ -n "$LOCAL_DB" ] || die "No se pudo interpretar DATABASE_URL local."
}

require_neon_env() {
  [ -f "$BACKEND_DIR/.env.neon" ] || die "Falta Backend/.env.neon"
  NEON_URL="$(env_value "$BACKEND_DIR/.env.neon" DIRECT_URL || true)"
  if [ -z "$NEON_URL" ]; then
    NEON_URL="$(env_value "$BACKEND_DIR/.env.neon" DATABASE_URL || true)"
  fi
  [ -n "$NEON_URL" ] || die "Falta DIRECT_URL o DATABASE_URL en Backend/.env.neon"
  case "$NEON_URL" in
    *-pooler*) warn "La URL de Neon parece ser del pooler; para dumps/migraciones se recomienda la URL directa." ;;
  esac
}

ensure_local_image() {
  if ! docker image inspect "$POSTGRES_IMAGE" >/dev/null 2>&1; then
    die "Falta la imagen local '$POSTGRES_IMAGE'. Activa la VPN y ejecuta 'docker pull $POSTGRES_IMAGE'."
  fi
}

ensure_client_image() {
  if ! docker image inspect "$PG_CLIENT_IMAGE" >/dev/null 2>&1; then
    die "Falta la imagen cliente '$PG_CLIENT_IMAGE'. Activa la VPN, ejecuta 'docker pull $PG_CLIENT_IMAGE' y desactívala antes de conectarte a Neon."
  fi
}

ensure_db() {
  ensure_local_image
  compose up -d postgres
  local i
  for i in $(seq 1 60); do
    if docker exec "$CONTAINER" pg_isready -U "$LOCAL_USER" -d "$LOCAL_DB" >/dev/null 2>&1; then
      return 0
    fi
    sleep 1
  done
  die "Postgres local no respondió en 60s."
}

prisma_local() {
  ( cd "$BACKEND_DIR" && DATABASE_URL="$LOCAL_URL" DIRECT_URL="$LOCAL_DIRECT" npx prisma "$@" )
}

prisma_neon() {
  ( cd "$BACKEND_DIR" && DATABASE_URL="$NEON_URL" DIRECT_URL="$NEON_URL" npx prisma "$@" )
}

confirm() {
  local msg="$1" answer
  if [ "${CONFIRM:-no}" = "yes" ]; then
    return 0
  fi
  printf '%s\n' "$msg"
  printf 'Escribe "si" para continuar: '
  if ! read -r answer; then
    die "Cancelado."
  fi
  [ "$answer" = "si" ] || die "Cancelado."
}

git_behind() {
  local n
  n="$(git -C "$ROOT_DIR" rev-list --count 'HEAD..@{u}' 2>/dev/null || printf '0')"
  printf '%s' "${n:-0}"
}

check_git_warn() {
  if ! git -C "$ROOT_DIR" rev-parse --is-inside-work-tree >/dev/null 2>&1; then
    return 0
  fi
  if ! GIT_TERMINAL_PROMPT=0 git -C "$ROOT_DIR" fetch --quiet origin 2>/dev/null; then
    warn "No se pudo actualizar la información de git (¿sin red?)."
  fi
  local n
  n="$(git_behind)"
  if [ "$n" -gt 0 ]; then
    warn "Estás $n commit(s) atrás de la rama remota. Haz 'git pull'."
  fi
}

require_git_current() {
  if ! git -C "$ROOT_DIR" rev-parse --is-inside-work-tree >/dev/null 2>&1; then
    return 0
  fi
  if ! GIT_TERMINAL_PROMPT=0 git -C "$ROOT_DIR" fetch --quiet origin 2>/dev/null; then
    warn "No se pudo hacer git fetch; continúo sin verificar la rama remota."
  fi
  local n
  n="$(git_behind)"
  if [ "$n" -gt 0 ]; then
    die "Estás $n commit(s) atrás de la rama remota. Haz 'git pull' antes de continuar."
  fi
}

check_local_pending() {
  local out code
  set +e
  out="$(prisma_local migrate status 2>&1)"
  code=$?
  set -e
  if [ "$code" -ne 0 ]; then
    printf '%s\n' "$out" >&2
    die "Tu BD local tiene migraciones pendientes o fallidas. Ejecuta 'npm run db:local:migrate'."
  fi
}

check_schema_sync() {
  local label="$1" url="$2" code
  set +e
  ( cd "$BACKEND_DIR" && npx prisma migrate diff \
      --from-url "$url" \
      --to-schema-datamodel prisma/schema.prisma \
      --exit-code >/dev/null 2>&1 )
  code=$?
  set -e
  if [ "$code" -eq 2 ]; then
    die "$label: hay diferencias de esquema. Crea una migración con 'npx prisma migrate dev --name ...'."
  elif [ "$code" -ne 0 ]; then
    die "$label: no se pudo verificar el esquema (código $code)."
  fi
}

local_migrations() {
  local d
  for d in "$BACKEND_DIR"/prisma/migrations/*/; do
    [ -d "$d" ] || continue
    basename "$d"
  done | sort
}

neon_query() {
  docker run --rm --network host "${NEON_ENV[@]}" "$PG_CLIENT_IMAGE" \
    psql "$NEON_URL" -tAc "$1"
}

neon_migrations() {
  local exists
  if ! exists="$(neon_query "select to_regclass('public._prisma_migrations') is not null;")"; then
    return 1
  fi
  [ "$exists" = "t" ] || return 0
  neon_query "select migration_name from public._prisma_migrations where finished_at is not null and rolled_back_at is null order by migration_name;"
}

neon_failed_migrations() {
  local exists
  if ! exists="$(neon_query "select to_regclass('public._prisma_migrations') is not null;")"; then
    return 1
  fi
  [ "$exists" = "t" ] || return 0
  neon_query "select migration_name from public._prisma_migrations where finished_at is null and rolled_back_at is null;"
}

check_neon_migrations() {
  local mode="$1"
  local local_file neon_file missing_in_repo missing_in_neon failed
  local_file="$(mktemp)"
  neon_file="$(mktemp)"

  if ! local_migrations > "$local_file"; then
    rm -f "$local_file" "$neon_file"
    die "No se pudo leer prisma/migrations."
  fi
  if ! neon_migrations > "$neon_file"; then
    rm -f "$local_file" "$neon_file"
    die "No se pudieron leer las migraciones de Neon. Revisa la conexión."
  fi

  if ! failed="$(neon_failed_migrations)"; then
    rm -f "$local_file" "$neon_file"
    die "No se pudo verificar el estado de migraciones en Neon."
  fi
  if [ -n "$failed" ]; then
    rm -f "$local_file" "$neon_file"
    printf 'Migraciones fallidas en Neon:\n%s\n' "$failed" >&2
    die "Resuelve las migraciones fallidas en Neon antes de continuar."
  fi

  missing_in_repo="$(comm -13 "$local_file" "$neon_file" | sed 's/^[[:space:]]*//')"
  missing_in_neon="$(comm -23 "$local_file" "$neon_file" | sed 's/^[[:space:]]*//')"
  rm -f "$local_file" "$neon_file"

  if [ -n "$missing_in_repo" ]; then
    printf 'Migraciones en Neon que no están en tu repo:\n%s\n' "$missing_in_repo" >&2
    die "Haz 'git pull' o revisa con el equipo antes de continuar."
  fi

  if [ -n "$missing_in_neon" ]; then
    if [ "$mode" = "pull" ] && [ "${ALLOW_SCHEMA_AHEAD:-no}" != "yes" ]; then
      printf 'Migraciones en tu repo que Neon no tiene:\n%s\n' "$missing_in_neon" >&2
      die "Haz 'npm run db:push:neon' primero, o usa ALLOW_SCHEMA_AHEAD=yes si es seguro."
    elif [ "$mode" = "push" ]; then
      printf 'Se aplicarán en Neon estas migraciones:\n%s\n' "$missing_in_neon"
    else
      printf 'Tu repo está adelante de Neon. db:push:neon aplicará:\n%s\n' "$missing_in_neon"
    fi
  fi
}

local_total_rows() {
  docker exec "$CONTAINER" psql -U "$LOCAL_USER" -d "$LOCAL_DB" -tAc "
    SELECT COALESCE(sum(c), 0)
    FROM (
      SELECT COALESCE(
               (xpath('/row/c/text()',
                 query_to_xml(format('select count(*) as c from public.%I', tablename),
                              false, true, '')))[1]::text::bigint,
               0) AS c
      FROM pg_tables
      WHERE schemaname = 'public' AND tablename <> '_prisma_migrations'
    ) s;"
}

dump_local_data() {
  local out="$1"
  : > "$out"
  docker exec "$CONTAINER" pg_dump -U "$LOCAL_USER" -d "$LOCAL_DB" \
    --data-only --no-owner --no-acl \
    --exclude-table=public._prisma_migrations > "$out"
}

dump_neon_data() {
  local out="$1"
  : > "$out"
  docker run --rm --network host "${NEON_ENV[@]}" "$PG_CLIENT_IMAGE" \
    pg_dump "$NEON_URL" \
    --data-only --no-owner --no-acl \
    --exclude-table=public._prisma_migrations > "$out"
}

dump_neon_full() {
  local out="$1"
  : > "$out"
  docker run --rm --network host "${NEON_ENV[@]}" "$PG_CLIENT_IMAGE" \
    pg_dump "$NEON_URL" \
    --format=custom --compress=9 --no-owner --no-acl \
    --exclude-table=public._prisma_migrations > "$out"
}

restore_data_only() {
  local target="$1" dump="$2" script i
  [ -f "$dump" ] || { printf 'No existe el archivo: %s\n' "$dump" >&2; return 1; }
  if ! grep -q '^COPY ' "$dump"; then
    printf 'Aviso: el dump %s no contiene filas; no se vaciará %s.\n' "$dump" "$target" >&2
    return 0
  fi

  ensure_work_dir
  script="$WORK_DIR/restore.sql"
  {
    printf 'SET statement_timeout = 0;\nBEGIN;\n'
    cat <<'SQL'
CREATE TEMP TABLE _sync_fk_ddl ON COMMIT DROP AS
  SELECT format('ALTER TABLE public.%I ADD CONSTRAINT %I %s;',
                c.relname, con.conname, pg_get_constraintdef(con.oid)) AS ddl
  FROM pg_constraint con
  JOIN pg_class c ON c.oid = con.conrelid
  WHERE con.contype = 'f' AND connamespace = 'public'::regnamespace;

DO $$
DECLARE r record;
BEGIN
  FOR r IN
    SELECT c.relname, con.conname
    FROM pg_constraint con
    JOIN pg_class c ON c.oid = con.conrelid
    WHERE con.contype = 'f' AND connamespace = 'public'::regnamespace
  LOOP
    EXECUTE format('ALTER TABLE public.%I DROP CONSTRAINT %I', r.relname, r.conname);
  END LOOP;
END $$;

DO $$
DECLARE t text;
BEGIN
  SELECT string_agg(format('public.%I', tablename), ',') INTO t
  FROM pg_tables
  WHERE schemaname = 'public' AND tablename <> '_prisma_migrations';
  IF t IS NOT NULL THEN
    EXECUTE 'TRUNCATE ' || t || ' RESTART IDENTITY';
  END IF;
END $$;
SQL
    cat "$dump"
    cat <<'SQL'
-- pg_dump deja search_path vacío; restáuralo para resolver las REFERENCES sin calificar.
SET search_path = public, pg_catalog;

DO $$
DECLARE r record;
BEGIN
  FOR r IN SELECT ddl FROM _sync_fk_ddl LOOP EXECUTE r.ddl; END LOOP;
END $$;

-- Alinea cada secuencia con el max(id) restaurado para que los INSERT nuevos
-- no choquen con ids ya existentes.
DO $$
DECLARE
  r record;
  seq text;
  max_id bigint;
BEGIN
  FOR r IN
    SELECT c.relname AS tbl, a.attname AS col
    FROM pg_class c
    JOIN pg_namespace n ON n.oid = c.relnamespace
    JOIN pg_attribute a ON a.attrelid = c.oid AND a.attnum > 0 AND NOT a.attisdropped
    WHERE n.nspname = 'public' AND c.relkind = 'r'
  LOOP
    seq := pg_get_serial_sequence(format('public.%I', r.tbl), r.col);
    IF seq IS NOT NULL THEN
      EXECUTE format('SELECT COALESCE(max(%I), 0) FROM public.%I', r.col, r.tbl) INTO max_id;
      PERFORM setval(seq, GREATEST(max_id, 1), max_id > 0);
    END IF;
  END LOOP;
END $$;
COMMIT;
SQL
  } > "$script"

  for ((i = 1; i <= 2; i++)); do
    set +e
    case "$target" in
      local)
        docker exec -i "$CONTAINER" psql -U "$LOCAL_USER" -d "$LOCAL_DB" \
          -v ON_ERROR_STOP=1 -q < "$script"
        ;;
      neon)
        docker run --rm -i --network host "${NEON_ENV[@]}" "$PG_CLIENT_IMAGE" \
          psql "$NEON_URL" -v ON_ERROR_STOP=1 -q < "$script"
        ;;
      *)
        set -e
        printf 'Destino desconocido: %s\n' "$target" >&2
        return 1
        ;;
    esac
    local code=$?
    set -e
    if [ "$code" -eq 0 ]; then
      return 0
    fi
    if [ "$i" -lt 2 ]; then
      warn "Restauración en $target falló (código $code); reintentando..."
      sleep 3
    fi
  done
  return 1
}

restore_full() {
  local target="$1" dump="$2" i
  [ -f "$dump" ] || { printf 'No existe el archivo: %s\n' "$dump" >&2; return 1; }
  for ((i = 1; i <= 2; i++)); do
    set +e
    case "$target" in
      local)
        docker run --rm -i --network host "$PG_CLIENT_IMAGE" \
          pg_restore -d "$(local_libpq_url "$LOCAL_URL")" \
          --clean --if-exists --no-owner --no-acl --single-transaction --exit-on-error < "$dump"
        ;;
      neon)
        docker run --rm -i --network host "${NEON_ENV[@]}" "$PG_CLIENT_IMAGE" \
          pg_restore -d "$NEON_URL" \
          --clean --if-exists --no-owner --no-acl --single-transaction --exit-on-error < "$dump"
        ;;
      *)
        set -e
        printf 'Destino desconocido: %s\n' "$target" >&2
        return 1
        ;;
    esac
    local code=$?
    set -e
    if [ "$code" -eq 0 ]; then
      return 0
    fi
    if [ "$i" -lt 2 ]; then
      warn "Restauración completa en $target falló (código $code); reintentando..."
      sleep 3
    fi
  done
  return 1
}

is_custom_dump() {
  head -c 5 "$1" 2>/dev/null | grep -q 'PGDMP'
}

latest_backup() {
  local dir="$BACKUP_DIR" file
  [ -d "$dir" ] || return 1
  file="$(ls -1t "$dir"/*.dump "$dir"/*.sql 2>/dev/null | head -n 1)"
  [ -n "$file" ] || return 1
  printf '%s' "$file"
}

backup_neon() {
  local file
  mkdir -p "$BACKUP_DIR"
  chmod 700 "$BACKUP_DIR" 2>/dev/null || true
  file="$BACKUP_DIR/neon-$(date +%Y%m%d-%H%M%S).dump"
  if ! retry 3 dump_neon_full "$file"; then
    die "No se pudo respaldar Neon."
  fi
  [ -s "$file" ] || die "El respaldo de Neon quedó vacío."
  chmod 600 "$file"
  printf 'Respaldo guardado en: %s\n' "$file"
}

cmd_up() {
  require_local_env
  ensure_db
  printf 'Postgres local listo en localhost:5433 (BD %s).\n' "$LOCAL_DB"
}

cmd_down() {
  compose stop postgres
  printf 'Postgres local detenido. Los datos siguen en el volumen.\n'
}

cmd_check() {
  require_local_env
  ensure_db
  check_git_warn
  check_local_pending
  check_schema_sync "Local (BD vs schema.prisma)" "$LOCAL_URL"
  printf 'Check local OK.\n'
}

cmd_check_neon() {
  require_local_env
  require_neon_env
  ensure_db
  ensure_client_image
  check_git_warn
  check_neon_migrations check
  printf 'Check Neon OK.\n'
}

cmd_pull() {
  require_local_env
  require_neon_env
  ensure_db
  ensure_client_image
  require_git_current
  check_neon_migrations pull
  confirm "Se reemplazará TODA la BD local con los datos de Neon."
  ensure_work_dir
  local dump="$WORK_DIR/pull.sql"
  if ! retry 3 dump_neon_data "$dump"; then
    die "No se pudieron leer los datos de Neon."
  fi
  prisma_local migrate reset --force --skip-seed
  check_schema_sync "Local (BD vs schema.prisma)" "$LOCAL_URL"
  if ! restore_data_only local "$dump"; then
    die "No se pudieron cargar los datos en la BD local."
  fi
  prisma_local generate
  printf 'Pull completado: datos de Neon copiados a local.\n'
}

cmd_push() {
  local local_rows dump
  require_local_env
  require_neon_env
  ensure_db
  ensure_client_image
  require_git_current
  check_local_pending
  if ! local_rows="$(local_total_rows)"; then
    die "No se pudieron contar las filas de la BD local."
  fi
  if [ "$local_rows" -eq 0 ] && [ "${ALLOW_EMPTY_PUSH:-no}" != "yes" ]; then
    die "La BD local está vacía (0 filas). Ejecuta 'npm run db:pull:neon' primero. Si de verdad quieres vaciar Neon, usa ALLOW_EMPTY_PUSH=yes."
  fi
  check_neon_migrations push
  printf 'Filas locales a subir: %s\n' "$local_rows"
  confirm "Se reemplazarán TODOS los datos de Neon (se guardará respaldo previo)."
  backup_neon
  prisma_neon migrate deploy
  check_schema_sync "Neon (BD vs schema.prisma)" "$NEON_URL"
  ensure_work_dir
  dump="$WORK_DIR/push.sql"
  if ! retry 3 dump_local_data "$dump"; then
    die "No se pudieron leer los datos locales."
  fi
  # Revalidar que la BD local no cambió durante el push
  local local_rows_after
  if ! local_rows_after="$(local_total_rows)"; then
    die "No se pudieron contar las filas de la BD local después del dump."
  fi
  if [ "$local_rows_after" -ne "$local_rows" ]; then
    die "La BD local cambió durante el push ($local_rows -> $local_rows_after); abortando para preservar los datos."
  fi
  if ! restore_data_only neon "$dump"; then
    die "No se pudieron cargar los datos en Neon."
  fi
  printf 'Push completado: datos locales copiados a Neon.\n'
}

cmd_restore() {
  local file="${1:-}"
  [ -n "$file" ] || die "Uso: db-sync.sh restore <archivo.dump|archivo.sql>"
  [ -f "$file" ] || die "No existe el archivo: $file"
  require_local_env
  require_neon_env
  ensure_db
  ensure_client_image
  require_git_current
  check_neon_migrations check
  check_schema_sync "Neon (BD vs schema.prisma)" "$NEON_URL"
  confirm "Se reemplazará TODA la BD de Neon con el respaldo $file."
  if is_custom_dump "$file"; then
    restore_full neon "$file" || die "No se pudo restaurar el respaldo en Neon."
  else
    restore_data_only neon "$file" || die "No se pudo restaurar el respaldo en Neon."
  fi
  printf 'Restore completado: %s\n' "$file"
}

cmd_restore_local() {
  local file="${1:-}"
  if [ -z "$file" ]; then
    if ! file="$(latest_backup)"; then
      die "No hay respaldos en $BACKUP_DIR."
    fi
    printf 'Usando el respaldo más reciente: %s\n' "$file"
  fi
  [ -f "$file" ] || die "No existe el archivo: $file"
  require_local_env
  ensure_db
  check_local_pending
  check_schema_sync "Local (BD vs schema.prisma)" "$LOCAL_URL"
  confirm "Se reemplazará TODA la BD local con el respaldo $file."
  if is_custom_dump "$file"; then
    restore_full local "$file" || die "No se pudo restaurar el respaldo en la BD local."
  else
    restore_data_only local "$file" || die "No se pudo restaurar el respaldo en la BD local."
  fi
  printf 'Restore local completado: %s\n' "$file"
}

main() {
  local cmd="${1:-}"
  case "$cmd" in
    up|down|check|check:neon|pull|push|restore|restore:local) ;;
    *) usage; exit 1 ;;
  esac
  detect_compose
  case "$cmd" in
    up) cmd_up ;;
    down) cmd_down ;;
    check) cmd_check ;;
    check:neon) cmd_check_neon ;;
    pull) cmd_pull ;;
    push) cmd_push ;;
    restore) cmd_restore "${2:-}" ;;
    restore:local) cmd_restore_local "${2:-}" ;;
  esac
}

main "$@"
