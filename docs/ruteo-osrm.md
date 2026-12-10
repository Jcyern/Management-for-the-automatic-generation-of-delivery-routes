# Ruteo con OSRM

La generación de rutas usa **OSRM** para ordenar las paradas y calcular distancias
y tiempos reales por calle. El mapa dibuja la geometría devuelta por el mismo
motor.

## Servicios usados

| Necesidad | Endpoint de OSRM |
| --- | --- |
| Orden óptimo de visita (TSP) + tramos | `/trip/v1/{perfil}/{lon,lat;...}` |
| Geometría con un orden ya fijado | `/route/v1/{perfil}/{lon,lat;...}` |

- El primer punto siempre es el **centro de distribución**.
- Las coordenadas se envían como `longitud,latitud` separadas por `;`.
- `/trip` usa `roundtrip=false&source=first` para una ruta abierta que empieza en
  el centro y no regresa.
- El orden se obtiene de `waypoints[].waypoint_index` y los tramos de
  `trips[0].legs[]`.
- La geometría se devuelve como pares `[latitud, longitud]` listos para Leaflet.

## Configuración

Variables de entorno del backend:

```env
OSRM_ENABLED="true"
OSRM_BASE_URL="https://router.project-osrm.org"
OSRM_PROFILE="driving"
OSRM_TIMEOUT_MS="5000"
```

- `OSRM_ENABLED=false` desactiva el ruteo: la generación usa el planificador
  local (vecino más cercano con Haversine/grafo) y el mapa dibuja líneas rectas.
- `OSRM_BASE_URL` permite cambiar del demo público a una instancia propia sin
  tocar código.

## Flujo

1. `POST /ruta` valida pedidos, centro, capacidad y coordenadas.
2. `GenerarRutaUseCase` llama a `/trip` y persiste las paradas en el orden
   devuelto, con `distanciaDesdeAnteriorKm` y `tiempoEstimadoMin` de cada tramo.
3. Si OSRM falla o está deshabilitado, se usa el planificador local como
   respaldo y se registra un `warn`.
4. `GET /ruta/:id/geometria` pide `/route` con el orden guardado y devuelve la
   geometría. El resultado se cachea en memoria durante 10 minutos.

## Demo público vs instancia propia

El demo `https://router.project-osrm.org` es la opción por defecto para
desarrollo: no requiere API key ni infraestructura, pero es *best-effort* y tiene
límites de uso. Para producción se recomienda una instancia propia.

### 1. Descargar el extracto de OpenStreetMap

```bash
mkdir -p Backend/osrm/data
cd Backend/osrm/data
curl -L -O https://download.geofabrik.de/central-america/cuba-latest.osm.pbf
```

El extracto de Cuba pesa ~64 MB y cubre toda La Habana y el resto del país.

### 2. Preprocesar (una sola vez)

El servicio `/trip` (TSP) que usa la generación de rutas **no está implementado
para MLD**; hay que usar el pipeline **CH**:

```bash
docker run --rm -v "$PWD:/data" osrm/osrm-backend:latest \
  osrm-extract -p /opt/car.lua /data/cuba-latest.osm.pbf

docker run --rm -v "$PWD:/data" osrm/osrm-backend:latest \
  osrm-contract /data/cuba-latest.osrm
```

Si Docker Hub está bloqueado en tu red, la imagen también está publicada en
GHCR: `ghcr.io/project-osrm/osrm-backend:latest`.

### 3. Servicio en `docker-compose.yml`

```yaml
osrm:
  image: osrm/osrm-backend:latest
  container_name: rutas-osrm
  command: osrm-routed --algorithm ch /data/cuba-latest.osrm
  ports:
    - "5000:5000"
  volumes:
    - ./Backend/osrm/data:/data
  restart: unless-stopped
```

### 4. Conectar el backend

- Backend dentro de Compose: `OSRM_BASE_URL=http://osrm:5000`.
- Backend local (`npm run start:dev`): `OSRM_BASE_URL=http://localhost:5000`
  en `Backend/.env`.

Los archivos de `Backend/osrm/data/` no se versionan (están en `.gitignore`).


## Notas

- OSRM ajusta cada punto a la vía más cercana; los marcadores del mapa siguen
  usando las coordenadas originales del pedido para no desplazarse.
- El perfil `driving` optimiza por tiempo de viaje. Si se necesita priorizar
  distancia, hay que usar un perfil propio ponderado por distancia.
- `/trip` resuelve un TSP: no modela ventanas horarias, prioridades ni
  capacidad. Esas validaciones siguen en el caso de uso.
- Con el algoritmo **CH**, OSRM no acepta `/trip` con `destination=any`
  (devuelve `NotImplemented`). El adaptador intenta primero la petición abierta
  y, si no está soportada, prueba cada pedido como destino final
  (`destination=last`) y se queda con el recorrido de menor duración. Para
  rutas de más de 20 pedidos se usa solo el más lejano al centro para acotar
  las peticiones.
- La primera petición fallida de `/trip` se recuerda en memoria: las
  generaciones posteriores van directamente a la estrategia de destinos fijos.
