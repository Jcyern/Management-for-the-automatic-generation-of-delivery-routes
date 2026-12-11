/**
 * Public landing page of the delivery route management system.
 *
 * It explains what the panel does, shows a faithful preview of the route
 * screen and opens the access with a single call to action. The sign-in
 * itself happens on the animated login at /login.
 */

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Check,
  ClipboardCheck,
  Gauge,
  ListChecks,
  MapPin,
  Minus,
  Package,
  RefreshCw,
  Route,
  ShieldCheck,
  Truck,
  Users,
} from 'lucide-react';
import logo from '../../../../assets/logo.png';
import './Landing.css';

/** Tells whether the visitor asked the system to reduce motion. */
function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return false;
    }
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReduced(query.matches);
    query.addEventListener?.('change', onChange);
    return () => query.removeEventListener?.('change', onChange);
  }, []);

  return reduced;
}

/** Counts up to `value` the first time it shows, and rests when motion is reduced. */
function CountUp({ value }: { value: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [shown, setShown] = useState(value);
  const reduced = usePrefersReducedMotion();

  useLayoutEffect(() => {
    const node = ref.current;
    if (!node || reduced || typeof IntersectionObserver === 'undefined') {
      setShown(value);
      return;
    }

    setShown(0);
    let frame = 0;
    let started = false;

    const observer = new IntersectionObserver(
      (entries) => {
        if (started || !entries.some((entry) => entry.isIntersecting)) return;
        started = true;
        observer.disconnect();

        const duration = 700;
        const start = performance.now();
        const tick = (now: number) => {
          const progress = Math.min(1, (now - start) / duration);
          const eased = 1 - Math.pow(1 - progress, 3);
          setShown(Math.round(eased * value));
          if (progress < 1) frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);
      },
      { threshold: 0.6 },
    );

    observer.observe(node);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [reduced, value]);

  return <span ref={ref}>{shown}</span>;
}


interface FlowStep {
  number: string;
  title: string;
  description: string;
  icon: typeof Package;
}

interface Capability {
  title: string;
  description: string;
  icon: typeof Package;
}

interface RoleCard {
  name: string;
  description: string;
  tags: string[];
  icon: typeof Package;
}

interface RouteRow {
  id: number;
  zone: string;
  orders: number;
  state: string;
  validation: string;
  tone: 'ok' | 'wait' | 'warn';
}

interface StopRow {
  order: number;
  id: number;
  state: string;
  tone: 'ok' | 'wait' | 'bad';
}

interface PermissionRow {
  role: string;
  orders: boolean;
  routes: boolean;
  validate: boolean;
  deliver: boolean;
  reports: boolean;
}

const FLOW_STEPS: FlowStep[] = [
  {
    number: '01',
    title: 'Pedidos y zonas de entrega',
    description: 'Cada pedido llega con su zona, su centro y su fecha.',
    icon: Package,
  },
  {
    number: '02',
    title: 'Ruta y vehículo',
    description: 'Eliges los pedidos y un vehículo con capacidad suficiente.',
    icon: Truck,
  },
  {
    number: '03',
    title: 'Validación de la ruta',
    description: 'El supervisor aprueba la ruta o pide ajustes antes de salir.',
    icon: ClipboardCheck,
  },
  {
    number: '04',
    title: 'Ejecución de la entrega',
    description: 'El repartidor cierra cada parada y reprograma las fallidas.',
    icon: MapPin,
  },
];

const CAPABILITIES: Capability[] = [
  {
    title: 'Generación de rutas',
    description: 'Agrupa pedidos por zona y respeta la capacidad del vehículo.',
    icon: Route,
  },
  {
    title: 'Capacidad del vehículo',
    description: 'La ruta no se genera si el vehículo no admite los pedidos.',
    icon: Gauge,
  },
  {
    title: 'Paradas y entregas',
    description: 'Cada parada guarda su estado y la observación del repartidor.',
    icon: ListChecks,
  },
  {
    title: 'Reprogramar la ruta',
    description: 'El repartidor solicita el cambio; el logístico fija la fecha.',
    icon: RefreshCw,
  },
  {
    title: 'Reportes de entrega',
    description: 'Consulta el resultado de las rutas y compáralas entre sí.',
    icon: BarChart3,
  },
  {
    title: 'Usuarios y roles',
    description: 'Cuatro accesos distintos sobre la misma ruta de entrega.',
    icon: Users,
  },
];

const ROLES: RoleCard[] = [
  {
    name: 'Administrador',
    description: 'Configura usuarios, flotas y vehículos.',
    tags: ['Usuarios', 'Flotas'],
    icon: ShieldCheck,
  },
  {
    name: 'Supervisor',
    description: 'Revisa y aprueba las rutas propuestas.',
    tags: ['Validación', 'Reportes'],
    icon: ClipboardCheck,
  },
  {
    name: 'Logístico',
    description: 'Agrupa pedidos y resuelve reprogramaciones.',
    tags: ['Rutas', 'Pedidos'],
    icon: Route,
  },
  {
    name: 'Repartidor',
    description: 'Ejecuta su ruta y cierra cada parada.',
    tags: ['Mis entregas', 'Paradas'],
    icon: Truck,
  },
];

const SAMPLE_ROUTES: RouteRow[] = [
  {
    id: 16,
    zone: 'Centro-Norte',
    orders: 8,
    state: 'En curso',
    validation: 'Aprobada',
    tone: 'ok',
  },
  {
    id: 17,
    zone: 'Sur',
    orders: 6,
    state: 'Pendiente',
    validation: 'Por validar',
    tone: 'wait',
  },
  {
    id: 18,
    zone: 'Occidente',
    orders: 5,
    state: 'Pendiente',
    validation: 'Ajustes solicitados',
    tone: 'warn',
  },
];

const SAMPLE_STOPS: StopRow[] = [
  { order: 1, id: 104, state: 'Entregada', tone: 'ok' },
  { order: 2, id: 105, state: 'Entregada', tone: 'ok' },
  { order: 3, id: 107, state: 'Pendiente', tone: 'wait' },
  { order: 4, id: 109, state: 'Pendiente', tone: 'wait' },
  { order: 5, id: 111, state: 'Fallida', tone: 'bad' },
];

const PERMISSIONS: PermissionRow[] = [
  {
    role: 'Administrador',
    orders: true,
    routes: false,
    validate: false,
    deliver: false,
    reports: true,
  },
  {
    role: 'Supervisor',
    orders: true,
    routes: false,
    validate: true,
    deliver: false,
    reports: true,
  },
  {
    role: 'Logístico',
    orders: true,
    routes: true,
    validate: false,
    deliver: false,
    reports: false,
  },
  {
    role: 'Repartidor',
    orders: false,
    routes: false,
    validate: false,
    deliver: true,
    reports: false,
  },
];

/**
 * Schematic route map shown in the process section: one distribution centre
 * and four numbered stops.
 */
function FlowMap() {
  const reduced = usePrefersReducedMotion();

  return (
    <div className="flow-map" data-diagram>
      <div className="flow-map-head">
        <span>Ruta propuesta</span>
        <span className="flow-map-badge">4 paradas</span>
      </div>
      <svg
        className="flow-map-svg"
        viewBox="0 0 440 300"
        role="img"
        aria-label="Esquema de una ruta con un centro de distribución y cuatro paradas"
      >
        <defs>
          <pattern
            id="flow-grid"
            width="40"
            height="40"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M40 0H0V40"
              fill="none"
              stroke="rgba(40,47,55,0.07)"
              strokeWidth="1"
            />
          </pattern>
        </defs>

        <rect width="440" height="300" fill="url(#flow-grid)" />

        <path
          d="M76 250 C 118 250 128 204 174 204 S 230 242 268 196 S 304 132 346 112 S 382 68 382 44"
          fill="none"
          stroke="#84F7EE"
          strokeWidth="12"
          strokeLinecap="round"
          opacity="0.55"
        />
        <path
          d="M76 250 C 118 250 128 204 174 204 S 230 242 268 196 S 304 132 346 112 S 382 68 382 44"
          fill="none"
          stroke="#0B7C73"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeDasharray="7 8"
        />

        {!reduced && (
          <circle r="5" fill="#0B7C73" stroke="#FFFFFF" strokeWidth="2">
            <animateMotion
              dur="3.2s"
              repeatCount="indefinite"
              path="M76 250 C 118 250 128 204 174 204 S 230 242 268 196 S 304 132 346 112 S 382 68 382 44"
            />
          </circle>
        )}

        <g>
          <rect x="46" y="228" width="44" height="44" rx="12" fill="#282F37" />
          <text
            x="68"
            y="256"
            textAnchor="middle"
            fill="#84F7EE"
            fontSize="15"
            fontWeight="700"
          >
            C
          </text>
          <text
            x="68"
            y="290"
            textAnchor="middle"
            fill="#52625E"
            fontSize="10"
            fontWeight="700"
            letterSpacing="1"
          >
            CENTRO
          </text>
        </g>

        {[
          { x: 174, y: 204, n: 1 },
          { x: 268, y: 196, n: 2 },
          { x: 346, y: 112, n: 3 },
          { x: 382, y: 44, n: 4 },
        ].map((stop) => (
          <g key={stop.n}>
            <circle
              cx={stop.x}
              cy={stop.y}
              r="15"
              fill="#FFFFFF"
              stroke="#0B7C73"
              strokeWidth="2"
            />
            <text
              x={stop.x}
              y={stop.y + 4}
              textAnchor="middle"
              fill="#0B7C73"
              fontSize="11"
              fontWeight="700"
            >
              {stop.n}
            </text>
          </g>
        ))}

        <circle
          cx="174"
          cy="204"
          r="24"
          fill="none"
          stroke="#84F7EE"
          strokeWidth="2"
        />
      </svg>
    </div>
  );
}

/**
 * Role-permission matrix used in the closing section.
 */
function PermissionCard() {
  return (
    <div className="perm-wrap" data-ui>
      <table className="perm-card">
        <caption>
          Permisos por rol
          <span className="perm-badge">4 roles</span>
        </caption>
        <thead>
          <tr>
            <th scope="col">Rol</th>
            <th scope="col">Pedidos</th>
            <th scope="col">Rutas</th>
            <th scope="col">Validar</th>
            <th scope="col">Entregas</th>
            <th scope="col">Reportes</th>
          </tr>
        </thead>
        <tbody>
          {PERMISSIONS.map((row) => (
            <tr key={row.role}>
              <th scope="row">{row.role}</th>
              {[
                row.orders,
                row.routes,
                row.validate,
                row.deliver,
                row.reports,
              ].map((allowed, index) => (
                <td key={index}>
                  {allowed ? (
                    <span className="perm-yes">
                      <Check size={14} aria-hidden="true" />
                      <span className="sr-only">Sí</span>
                    </span>
                  ) : (
                    <span className="perm-no">
                      <Minus size={14} aria-hidden="true" />
                      <span className="sr-only">No</span>
                    </span>
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Landing() {
  const reduced = usePrefersReducedMotion();

  return (
    <div className="landing">
      <header className="nav">
        <a className="skip" href="#contenido">
          Saltar al contenido
        </a>
        <div className="wrap nav-inner">
          <Link className="nav-brand" to="/">
            <img src={logo} alt="" width="32" height="32" />
            <span>Rutas</span>
          </Link>

          <nav className="nav-links" aria-label="Secciones de la página">
            <a className="nav-link" href="#producto">
              Pantalla
            </a>
            <a className="nav-link" href="#como-funciona">
              Ciclo
            </a>
            <a className="nav-link" href="#roles">
              Roles
            </a>
          </nav>

          <Link className="btn nav-cta" to="/login">
            Iniciar sesión
          </Link>
        </div>
      </header>

      <main id="contenido">
        <section className="hero" data-enter>
          <div className="wrap">
            <div className="hero-text">
              <div className="hero-copy">
                <p className="kicker">
                  <span className="kicker-dot" aria-hidden="true" />
                  Gestión de rutas de entrega
                </p>
  
                <h1 className="hero-title">
                  Planifica, valida y ejecuta cada ruta de entrega
                  <span className="hero-title-dot">.</span>
                </h1>
  
                <p className="hero-lead">
                  Pedidos, zonas y capacidad del vehículo se convierten en una
                  ruta ordenada. Los 4 roles la validan, la ejecutan y la cierran
                  parada por parada.
                </p>
  
                <dl className="hero-stats">
                  <div>
                    <dt>roles conectados</dt>
                    <dd>
                      <CountUp value={4} />
                    </dd>
                  </div>
                  <div>
                    <dt>estados de parada</dt>
                    <dd>
                      <CountUp value={3} />
                    </dd>
                  </div>
                  <div>
                    <dt>validación por ruta</dt>
                    <dd>
                      <CountUp value={1} />
                    </dd>
                  </div>
                </dl>
              </div>
  
              <div className="access">
                <div className="access-card">
                  <div className="access-top">
                    <span className="access-top-label">Acceso al panel</span>
                    <svg
                      className="access-route"
                      viewBox="0 0 96 24"
                      role="presentation"
                      aria-hidden="true"
                    >
                      <path
                        d="M2 18c14 0 14-12 28-12s14 12 28 12 14-12 28-12"
                        fill="none"
                        stroke="#0B7C73"
                        strokeWidth="1.6"
                        strokeLinecap="round"
                      />
                      <g fill="#FFFFFF" stroke="#0B7C73" strokeWidth="1.6">
                        <circle cx="2" cy="18" r="3" />
                        <circle cx="58" cy="18" r="3" />
                        <circle cx="94" cy="6" r="3" />
                      </g>
                    </svg>
                  </div>
  
                  <div className="access-body">
                    <div className="access-mark">
                      <img src={logo} alt="" width="40" height="40" />
                    </div>
  
                    <p className="access-title">Accede a tu panel</p>
                    <p className="access-sub">
                      Usa las credenciales que te asignó el administrador.
                    </p>

                    <ul className="access-steps">
                      <li>
                        <Package size={16} aria-hidden="true" />
                        Pedidos y zonas
                      </li>
                      <li>
                        <Route size={16} aria-hidden="true" />
                        Ruta y vehículo
                      </li>
                      <li>
                        <Truck size={16} aria-hidden="true" />
                        Entrega y cierre
                      </li>
                    </ul>

                    <Link className="btn access-submit" to="/login">
                      Iniciar sesión
                      <ArrowRight size={18} aria-hidden="true" />
                    </Link>

                    <p className="access-roles">
                      Administrador · Supervisor · Logístico · Repartidor
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="product" id="producto">
          <div className="wrap">
            <h2 className="section-title">La pantalla de rutas</h2>
            <p className="section-lead">
              Pedidos, rutas y paradas en una sola pantalla, con el estado de
              cada entrega a la vista.
            </p>

            <figure
              className="app-frame"
              data-ui
              role="img"
              aria-label="Vista de la pantalla de rutas: tabla con las rutas 16, 17 y 18, su zona, pedidos, estado y validación, el detalle de las paradas de la ruta 16 y su recorrido"
            >
              <div className="app-bar">
                <span className="app-dots">
                  <i />
                  <i />
                  <i />
                </span>
                <span className="app-url">rutas / panel / rutas</span>
                <span className="app-user">Coordinador logístico</span>
              </div>

              <div className="app-body">
                <aside className="app-side">
                  <div className="app-side-brand">
                    <img src={logo} alt="" width="22" height="22" />
                    Rutas
                  </div>
                  <span className="app-side-item">Panel</span>
                  <span className="app-side-item">Pedidos</span>
                  <span className="app-side-item active">Rutas</span>
                  <span className="app-side-item">Zonas</span>
                  <span className="app-side-item">Reportes</span>
                </aside>

                <div className="app-main">
                  <div className="app-head">
                    <div>
                      <p className="app-head-title">Generación de Rutas</p>
                      <p className="app-head-sub">
                        Selecciona los pedidos para generar una ruta.
                      </p>
                    </div>
                    <span className="app-button">Generar Ruta (8)</span>
                  </div>

                  <div className="app-stats">
                    <div>
                      <span>Pedidos</span>
                      <strong>8</strong>
                    </div>
                    <div>
                      <span>Capacidad</span>
                      <strong>12</strong>
                    </div>
                    <div>
                      <span>Centro</span>
                      <strong>Norte</strong>
                    </div>
                  </div>

                  <div className="app-content">
                    <div className="app-table">
                      <div className="app-row app-row-head">
                        <span>Ruta</span>
                        <span>Zona</span>
                        <span>Pedidos</span>
                        <span>Estado</span>
                        <span>Validación</span>
                      </div>
                      {SAMPLE_ROUTES.map((route) => (
                        <div className="app-row" key={route.id}>
                          <span className="app-id">#{route.id}</span>
                          <span>{route.zone}</span>
                          <span>{route.orders}</span>
                          <span>
                            <span className={`app-pill is-${route.tone}`}>
                              {route.state}
                            </span>
                          </span>
                          <span>
                            <span className={`app-pill is-${route.tone}`}>
                              {route.validation}
                            </span>
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="app-side-col">
                      <div className="app-map">
                        <div className="app-map-head">
                          <span>Ruta #16</span>
                          <span>8 paradas · 24,6 km</span>
                        </div>
                        <svg
                          className="app-map-svg"
                          viewBox="0 0 260 96"
                          role="presentation"
                          aria-hidden="true"
                        >
                          <defs>
                            <pattern
                              id="app-grid"
                              width="26"
                              height="26"
                              patternUnits="userSpaceOnUse"
                            >
                              <path
                                d="M26 0H0V26"
                                fill="none"
                                stroke="rgba(40,47,55,0.08)"
                                strokeWidth="1"
                              />
                            </pattern>
                          </defs>
                          <rect width="260" height="96" rx="8" fill="#F4F9F7" />
                          <rect
                            width="260"
                            height="96"
                            rx="8"
                            fill="url(#app-grid)"
                          />
                          <path
                            d="M28 78 C 58 78 62 52 94 52 S 128 72 154 48 S 186 26 226 18"
                            fill="none"
                            stroke="#0B7C73"
                            strokeWidth="2"
                            strokeDasharray="5 5"
                            strokeLinecap="round"
                          />
                          {!reduced && (
                            <circle r="3.4" fill="#0B7C73" stroke="#FFFFFF" strokeWidth="1.6">
                              <animateMotion
                                dur="3.2s"
                                repeatCount="indefinite"
                                path="M28 78 C 58 78 62 52 94 52 S 128 72 154 48 S 186 26 226 18"
                              />
                            </circle>
                          )}
                          {[
                            { x: 94, y: 52, n: 1 },
                            { x: 154, y: 48, n: 2 },
                            { x: 226, y: 18, n: 3 },
                            { x: 28, y: 78, n: 0 },
                          ].map((stop) => (
                            <g key={stop.n}>
                              <circle
                                cx={stop.x}
                                cy={stop.y}
                                r={stop.n === 0 ? 7 : 9}
                                fill="#FFFFFF"
                                stroke="#0B7C73"
                                strokeWidth="2"
                              />
                              {stop.n > 0 && (
                                <text
                                  x={stop.x}
                                  y={stop.y + 3}
                                  textAnchor="middle"
                                  fill="#0B7C73"
                                  fontSize="8"
                                  fontWeight="700"
                                >
                                  {stop.n}
                                </text>
                              )}
                            </g>
                          ))}
                          <circle
                            cx="226"
                            cy="18"
                            r="14"
                            fill="none"
                            stroke="#84F7EE"
                            strokeWidth="2"
                          />
                        </svg>
                      </div>

                      <div className="app-stops">
                        <div className="app-stops-head">
                          <span>Paradas · Ruta #16</span>
                          <span className="app-stops-count">2 de 5</span>
                        </div>
                        {SAMPLE_STOPS.map((stop) => (
                          <div className="app-stop" key={stop.order}>
                            <span className="app-stop-num">{stop.order}</span>
                            <span className="app-stop-name">
                              Pedido #{stop.id}
                            </span>
                            <span className={`app-pill is-${stop.tone}`}>
                              {stop.state}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </figure>
          </div>
        </section>

        <section className="flow" id="como-funciona">
          <div className="wrap">
            <h2 className="section-title">El ciclo de una ruta</h2>
            <p className="section-lead">
              Cuatro pasos que dejan la ruta lista para el siguiente rol, sin
              hojas de cálculo por medio.
            </p>

            <div className="flow-layout">
              <ol className="flow-grid">
                {FLOW_STEPS.map((step) => {
                  const Icon = step.icon;
                  return (
                    <li className="flow-step" key={step.number}>
                      <span className="flow-number">{step.number}</span>
                      <span className="flow-icon" aria-hidden="true">
                        <Icon size={20} />
                      </span>
                      <h3>{step.title}</h3>
                      <p>{step.description}</p>
                    </li>
                  );
                })}
              </ol>

              <FlowMap />
            </div>
          </div>
        </section>

        <section className="caps" id="capacidades">
          <div className="wrap">
            <h2 className="section-title">Las reglas de la ruta</h2>
            <p className="section-lead">
              Las mismas reglas de la operación, aplicadas por el sistema antes
              de mover un pedido.
            </p>

            <div className="cap-grid">
              {CAPABILITIES.map((capability) => {
                const Icon = capability.icon;
                return (
                  <article className="cap-card" key={capability.title}>
                    <span className="cap-icon" aria-hidden="true">
                      <Icon size={20} />
                    </span>
                    <h3>{capability.title}</h3>
                    <p>{capability.description}</p>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        <section className="roles" id="roles">
          <div className="wrap">
            <h2 className="section-title">Los cuatro roles de la ruta</h2>
            <p className="section-lead">
              Cada persona ve solo las acciones que le corresponden.
            </p>

            <div className="role-grid">
              {ROLES.map((role) => {
                const Icon = role.icon;
                return (
                  <article className="role-card" key={role.name}>
                    <span className="role-icon" aria-hidden="true">
                      <Icon size={20} />
                    </span>
                    <h3>{role.name}</h3>
                    <p>{role.description}</p>
                    <ul className="role-tags">
                      {role.tags.map((tag) => (
                        <li key={tag}>{tag}</li>
                      ))}
                    </ul>
                  </article>
                );
              })}
            </div>

            <PermissionCard />

            <div className="roles-cta">
              <Link className="btn" to="/login">
                Iniciar sesión
                <ArrowUpRight size={17} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="closing">
        <div className="wrap">
          <div className="closing-call">
            <div className="closing-copy">
              <h2>La última ruta la cierras tú</h2>
              <p>
                Entra con tu cuenta y sigue la ruta desde el primer pedido
                hasta la última parada.
              </p>
              <Link className="btn" to="/login">
                Iniciar sesión
                <ArrowUpRight size={17} aria-hidden="true" />
              </Link>
              <nav className="closing-links" aria-label="Enlaces del proyecto">
                <a href="#producto">Pantalla de rutas</a>
                <a href="#como-funciona">Ciclo de una ruta</a>
                <a href="#roles">Roles</a>
                <Link to="/login">Pantalla de acceso</Link>
                <a
                  href="https://github.com/Jcyern/Management-for-the-automatic-generation-of-delivery-routes"
                  target="_blank"
                  rel="noreferrer"
                >
                  Repositorio
                  <ArrowUpRight size={13} aria-hidden="true" />
                </a>
              </nav>
            </div>

            <div className="closing-route" data-ui>
              <div className="closing-route-head">
                <span>Ruta #16</span>
                <span>Centro-Norte</span>
              </div>

              <ol className="closing-stops">
                {SAMPLE_STOPS.map((stop) => (
                  <li key={stop.order}>
                    <span className="closing-stop-num">{stop.order}</span>
                    <span>Pedido #{stop.id}</span>
                    <span className={`closing-stop-state is-${stop.tone}`}>
                      {stop.state}
                    </span>
                  </li>
                ))}
              </ol>

              <div className="closing-progress">
                <span>2 de 5 paradas cerradas</span>
                <span className="closing-bar">
                  <i style={{ width: '40%' }} />
                </span>
              </div>
            </div>
          </div>

          <div className="closing-legal">
            <p>Proyecto académico de Ingeniería de Software y Bases de Datos.</p>
            <p>© 2026 Rutas</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
