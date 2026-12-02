import { Body, Controller, Delete, Get, Param, ParseIntPipe, Post, Put, Req } from '@nestjs/common';
import { RutaService, type RutaContexto } from './Ruta.service.js';
import { CreateRutaDto, UpdateRutaDto, AsignarRutaDto, ValidarRutaDto, IniciarRutaDto } from './dto/Ruta.dto.js';
import { Roles } from '../features/auth/adapters/inbound/http/RolesDecorator.js';
import { RolEfectivo } from '../features/auth/domain/RolEfectivo.js';
import { ValidarRutaUseCase } from '../features/ruta/application/use-cases/ValidarRutaUseCase.js';

interface PeticionAutenticada {
  user: { userId: number; rol: RolEfectivo };
}

@Controller('ruta')
export class RutaController {
  constructor(
    private readonly rutaService: RutaService,
    private readonly validarRutaUseCase: ValidarRutaUseCase,
  ) {}

  /**
   * Crea una ruta generada automáticamente a partir de los pedidos indicados.
   */
  @Post()
  @Roles(RolEfectivo.LOGISTICO, RolEfectivo.ADMINISTRADOR)
  create(@Body() dto: CreateRutaDto, @Req() req: PeticionAutenticada) {
    return this.rutaService.create(dto, this.contexto(req));
  }

  @Get()
  @Roles(RolEfectivo.LOGISTICO, RolEfectivo.SUPERVISOR, RolEfectivo.ADMINISTRADOR)
  findAll(@Req() req: PeticionAutenticada) {
    return this.rutaService.findAll(this.contexto(req));
  }

  @Get('centro/:idCentro')
  @Roles(RolEfectivo.LOGISTICO, RolEfectivo.SUPERVISOR, RolEfectivo.ADMINISTRADOR)
  findByCentro(
    @Param('idCentro', ParseIntPipe) idCentro: number,
    @Req() req: PeticionAutenticada,
  ) {
    return this.rutaService.findByCentro(
      idCentro,
      req.user.userId,
      req.user.rol,
    );
  }

  @Get('mis-rutas')
  @Roles(RolEfectivo.REPARTIDOR)
  getMisRutas(@Req() req: PeticionAutenticada) {
    return this.rutaService.getMisRutas(req.user.userId);
  }

  @Get(':id')
  @Roles(
    RolEfectivo.LOGISTICO,
    RolEfectivo.SUPERVISOR,
    RolEfectivo.ADMINISTRADOR,
    RolEfectivo.REPARTIDOR,
  )
  findOne(
    @Param('id', ParseIntPipe) id: number,
    @Req() req: PeticionAutenticada,
  ) {
    return this.rutaService.findOne(id, this.contexto(req));
  }

  @Put(':id')
  @Roles(
    RolEfectivo.LOGISTICO,
    RolEfectivo.SUPERVISOR,
    RolEfectivo.ADMINISTRADOR,
  )
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateRutaDto,
    @Req() req: PeticionAutenticada,
  ) {
    return this.rutaService.update(id, dto, this.contexto(req));
  }

  @Delete(':id')
  @Roles(
    RolEfectivo.LOGISTICO,
    RolEfectivo.SUPERVISOR,
    RolEfectivo.ADMINISTRADOR,
  )
  remove(
    @Param('id', ParseIntPipe) id: number,
    @Req() req: PeticionAutenticada,
  ) {
    return this.rutaService.remove(id, this.contexto(req));
  }

  @Put(':id/asignar')
  @Roles(RolEfectivo.LOGISTICO, RolEfectivo.ADMINISTRADOR)
  asignarRuta(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: AsignarRutaDto,
    @Req() req: PeticionAutenticada,
  ) {
    return this.rutaService.asignarRuta(
      id,
      dto,
      req.user.userId,
      req.user.rol,
    );
  }

  @Put(':id/validar')
  @Roles(RolEfectivo.SUPERVISOR)
  validarRuta(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: ValidarRutaDto,
    @Req() req: PeticionAutenticada,
  ) {
    return this.validarRutaUseCase.execute({
      idRuta: id,
      idSupervisor: req.user.userId,
      rol: req.user.rol,
      fecha: new Date(dto.fecha),
      observaciones: dto.observaciones,
      aprobadoRechazado: dto.aprobadoRechazado,
    });
  }

  @Put(':id/iniciar')
  @Roles(RolEfectivo.REPARTIDOR)
  iniciarRuta(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: IniciarRutaDto,
    @Req() req: PeticionAutenticada,
  ) {
    return this.rutaService.iniciarRuta(id, dto, req.user.userId);
  }

  @Put(':id/terminar')
  @Roles(RolEfectivo.REPARTIDOR)
  terminarRuta(
    @Param('id', ParseIntPipe) id: number,
    @Req() req: PeticionAutenticada,
  ) {
    return this.rutaService.terminarRuta(id, req.user.userId);
  }

  private contexto(req: PeticionAutenticada): RutaContexto {
    return { userId: req.user.userId, rol: req.user.rol };
  }
}