import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';

import { ApiV2Module, AuthModule, userAuthOptions } from '@supremegaming/api/v2';

import { AppController } from './app.controller';
import { AppService } from './app.service';

const mongoDb = MongooseModule.forRoot(process.env.MONGO_URI, { autoIndex: false });

@Module({
  imports: [mongoDb, AuthModule.forRoot(userAuthOptions()), ApiV2Module],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
