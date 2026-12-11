import { Reflector } from '@nestjs/core';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ROLES_KEY } from '../../../../auth/adapters/inbound/http/auth.constants.js';
import { RolEfectivo } from '../../../../auth/domain/RolEfectivo.js';
import { RutaController } from './RutaController.js';

const crear = { execute: vi.fn() };
const listar = { execute: vi.fn() };
const obtener = { execute: vi.fn() };
const actualizar = { execute: vi.fn() };
const eliminar = { execute: vi.fn() };
const listarPorCentro = { execute: vi.fn() };
const listarMisRutas = { execute: vi.fn() };
const asignar = { execute: vi.fn() };
const validar = { execute: vi.fn() };
const iniciar = { execute: vi.fn() };
const terminar = { execute: vi.fn() };
const registrar = { execute: vi.fn() };
const solicitarCambio = { execute: vi.fn() };
const geometria = { execute: vi.fn() };

const req = { user: { userId: 9, rol: RolEfectivo.SUPERVISOR } } as any;

describe('RutaController', () => {
  let controller: RutaController;
  const reflector = new Reflector();

  // SetMetadata guarda el metadata en la función del método.
  const getRoles = (methodName: keyof RutaController) =>
    reflector.get<RolEfectivo[]>(
      ROLES_KEY,
      RutaController.prototype[methodName] as Function,
    );

  beforeEach(() => {
    vi.resetAllMocks();
    controller = new RutaController(
      crear as any,
      listar as any,
      obtener as any,
      actualizar as any,
      eliminar as any,
      listarPorCentro as any,
      listarMisRutas as any,
      asignar as any,
      validar as any,
      iniciar as any,
      terminar as any,
      registrar as any,
      solicitarCambio as any,
      geometria as any,
    );
  });

  it('conserva los roles de POST /ruta', () => {
    expect(getRoles('create')).toEqual([
      RolEfectivo.LOGISTICO,
      RolEfectivo.ADMINISTRADOR,
    ]);
  });

  it('conserva los roles de GET /ruta y GET /ruta/centro/:id', () => {
    const esperados = [
      RolEfectivo.LOGISTICO,
      RolEfectivo.SUPERVISOR,
      RolEfectivo.ADMINISTRADOR,
    ];
    expect(getRoles('findAll')).toEqual(esperados);
    expect(getRoles('findByCentro')).toEqual(esperados);
  });

  it('conserva los roles de GET /ruta/mis-rutas', () => {
    expect(getRoles('getMisRutas')).toEqual([RolEfectivo.REPARTIDOR]);
  });

  it('permite actualizar y eliminar al logístico, supervisor y administrador', () => {
    const esperados = [
      RolEfectivo.LOGISTICO,
      RolEfectivo.SUPERVISOR,
      RolEfectivo.ADMINISTRADOR,
    ];
    expect(getRoles('update')).toEqual(esperados);
    expect(getRoles('remove')).toEqual(esperados);
  });

  it('conserva los roles de asignar, validar, iniciar y terminar', () => {
    expect(getRoles('asignarRuta')).toEqual([
      RolEfectivo.LOGISTICO,
      RolEfectivo.ADMINISTRADOR,
    ]);
    expect(getRoles('validarRuta')).toEqual([RolEfectivo.SUPERVISOR]);
    expect(getRoles('iniciarRuta')).toEqual([RolEfectivo.REPARTIDOR]);
    expect(getRoles('terminarRuta')).toEqual([RolEfectivo.REPARTIDOR]);
    expect(getRoles('registrarEntrega')).toEqual([RolEfectivo.REPARTIDOR]);
  });

  it('GET /ruta/:id no exige roles adicionales', () => {
    expect(getRoles('findOne')).toBeUndefined();
  });

  it('create delega en GenerarRutaUseCase', async () => {
    crear.execute.mockResolvedValue({ id: 7 });
    const dto = {
      pedidosIds: [1, 2],
      idLogistico: 1,
      idVehiculo: 10,
      fechaRealizacion: '2026-11-04T10:00:00Z',
    };

    await expect(controller.create(dto)).resolves.toEqual({ id: 7 });
    expect(crear.execute).toHaveBeenCalledWith(dto);
  });

  it('findAll, findOne y remove delegan en sus casos de uso', async () => {
    listar.execute.mockResolvedValue([]);
    obtener.execute.mockResolvedValue({ id: 1 });
    eliminar.execute.mockResolvedValue({ id: 1 });

    await controller.findAll();
    await controller.findOne(1);
    await expect(controller.remove(1, req)).resolves.toEqual({ id: 1 });

    expect(listar.execute).toHaveBeenCalledWith();
    expect(obtener.execute).toHaveBeenCalledWith(1);
    expect(eliminar.execute).toHaveBeenCalledWith(
      1,
      9,
      RolEfectivo.SUPERVISOR,
    );
  });

  it('findByCentro y getMisRutas usan req.user.userId', async () => {
    listarPorCentro.execute.mockResolvedValue([]);
    listarMisRutas.execute.mockResolvedValue([]);

    await controller.findByCentro(3, req);
    await controller.getMisRutas(req);

    expect(listarPorCentro.execute).toHaveBeenCalledWith(3, 9);
    expect(listarMisRutas.execute).toHaveBeenCalledWith(9);
  });

  it('update delega con los campos definidos y el usuario de la request', async () => {
    actualizar.execute.mockResolvedValue({ id: 1 });
    const dto = { idReporte: 5, zonasIds: [2] } as any;

    await controller.update(1, dto, req);

    expect(actualizar.execute).toHaveBeenCalledWith(
      1,
      dto,
      9,
      RolEfectivo.SUPERVISOR,
    );
  });

  it('asignar, validar, iniciar y terminar delegan con el usuario de la request', async () => {
    asignar.execute.mockResolvedValue({});
    validar.execute.mockResolvedValue({});
    iniciar.execute.mockResolvedValue({});
    terminar.execute.mockResolvedValue({});

    await controller.asignarRuta(
      1,
      { idRepartidor: 5, fecha: '2026-11-04T10:00:00Z' },
      req,
    );
    await controller.validarRuta(
      1,
      { fecha: '2026-11-04T10:00:00Z', aprobadoRechazado: true },
      req,
    );
    await controller.iniciarRuta(1, req);
    await controller.terminarRuta(1, req);

    expect(asignar.execute).toHaveBeenCalledWith(
      1,
      { idRepartidor: 5, fecha: '2026-11-04T10:00:00Z' },
      9,
    );
    expect(validar.execute).toHaveBeenCalledWith(
      1,
      { fecha: '2026-11-04T10:00:00Z', aprobadoRechazado: true },
      9,
      RolEfectivo.SUPERVISOR,
    );
    expect(iniciar.execute).toHaveBeenCalledWith(1, 9);
    expect(terminar.execute).toHaveBeenCalledWith(1, 9);
  });

  it('registrarEntrega delega con la parada y el usuario de la request', async () => {
    registrar.execute.mockResolvedValue({ id: 1 });

    await controller.registrarEntrega(
      1,
      10,
      { estado: 'Entregado', observacion: 'Recibido' },
      req,
    );

    expect(registrar.execute).toHaveBeenCalledWith(
      1,
      10,
      { estado: 'Entregado', observacion: 'Recibido' },
      9,
    );
  });

  it('getGeometria delega en su caso de uso', async () => {
    geometria.execute.mockResolvedValue({ geometria: [] });

    await expect(controller.getGeometria(1)).resolves.toEqual({
      geometria: [],
    });
    expect(geometria.execute).toHaveBeenCalledWith(1);
  });

  it('restringe la solicitud de cambio al supervisor', () => {
    expect(getRoles('solicitarCambioRuta')).toEqual([RolEfectivo.SUPERVISOR]);
  });

  it('solicitarCambioRuta delega los criterios y el usuario de la request', async () => {
    solicitarCambio.execute.mockResolvedValue({ idRuta: 1 });

    await controller.solicitarCambioRuta(
      1,
      {
        cambiarProporcion: true,
        cambiarCantidad: false,
        cambiarZonas: true,
        proporcionSugerida: 80,
        zonasSugeridasIds: [2, 3],
        observaciones: 'Priorizar zonas',
      },
      req,
    );

    expect(solicitarCambio.execute).toHaveBeenCalledWith(
      1,
      {
        cambiarProporcion: true,
        cambiarCantidad: false,
        cambiarZonas: true,
        proporcionSugerida: 80,
        zonasSugeridasIds: [2, 3],
        observaciones: 'Priorizar zonas',
      },
      9,
      RolEfectivo.SUPERVISOR,
    );
  });
});
