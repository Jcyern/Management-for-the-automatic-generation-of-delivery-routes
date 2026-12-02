import { Controller, Get } from '@nestjs/common';
import { AppService } from './app.service.js';
import { Public } from './features/auth/adapters/inbound/http/PublicDecorator.js';

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Public()
  @Get()
  getHello(): string {
    return this.appService.getHello();
  }
}