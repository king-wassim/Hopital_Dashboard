import { Injectable } from '@nestjs/common';

@Injectable()
export class AppService {
  getRoot() {
    return {
      name: 'Hospital API',
      status: 'ok',
    };
  }
}