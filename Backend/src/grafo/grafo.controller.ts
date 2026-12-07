import { Controller, Get, Param, ParseIntPipe, Query } from '@nestjs/common';
import { CaminoMasCortoUseCase } from './application/use-cases/CaminoMasCortoUseCase.js';
import { RutasAlternativasUseCase } from './application/use-cases/RutasAlternativasUseCase.js';
import {
  CaminoQueryDto,
  RutasAlternativasQueryDto,
} from './dto/CaminoQueryDto.js';
import type { CaminoResult } from './dto/camino.dto.js';

/** HTTP adapter for graph route queries. */
@Controller('grafo')
export class GrafoController {
  constructor(
    private readonly caminoMasCortoUC: CaminoMasCortoUseCase,
    private readonly rutasAlternativasUC: RutasAlternativasUseCase,
  ) {}

  @Get('zonas/:origenId/camino-mas-corto')
  caminoMasCorto(
    @Param('origenId', ParseIntPipe) origenId: number,
    @Query() query: CaminoQueryDto,
  ): Promise<CaminoResult> {
    return this.caminoMasCortoUC.execute(
      origenId,
      query.destinoId,
      query.criterio,
    );
  }

  @Get('zonas/:origenId/rutas-alternativas')
  rutasAlternativas(
    @Param('origenId', ParseIntPipe) origenId: number,
    @Query() query: RutasAlternativasQueryDto,
  ): Promise<CaminoResult[]> {
    return this.rutasAlternativasUC.execute(
      origenId,
      query.destinoId,
      query.criterio,
      query.limite,
    );
  }
}
