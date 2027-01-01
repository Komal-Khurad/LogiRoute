import 'dotenv/config';
import cluster from 'node:cluster';
import { availableParallelism } from 'node:os';
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module.js';

async function bootstrapWorker() {
  const app = await NestFactory.create(AppModule);
  
  // const rawOrigins = process.env.FRONTEND_URL || 'http://localhost:5173';
  // const origins = rawOrigins.split(',').map((o) => o.trim()).filter(Boolean);

  // app.enableCors({
  //   origin: origins.length === 1 ? origins[0] : origins,
  //   credentials: true,
  // });
  const rawOrigins =
  process.env.FRONTEND_URL || 'http://localhost:5173';

const allowedOrigins = rawOrigins
  .split(',')
  .map((origin) => origin.trim().replace(/\/$/, ''))
  .filter(Boolean);

app.enableCors({
  origin: allowedOrigins,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  optionsSuccessStatus: 204,
});

  app.setGlobalPrefix('api');
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  await app.listen(Number(process.env.PORT ?? 5000));
}

if (process.env.ENABLE_CLUSTERING === 'true' && cluster.isPrimary) {
  for (let worker = 0; worker < availableParallelism(); worker += 1) cluster.fork();
  cluster.on('exit', () => cluster.fork());
} else {
  await bootstrapWorker();
}

