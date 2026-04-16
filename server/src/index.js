import fastify from 'fastify';
import cors from '@fastify/cors';
import jwt from '@fastify/jwt';
import dotenv from 'dotenv';
import { authRoutes } from './routes/auth.js';
import { loanRoutes } from './routes/loans.js';
import { emiRoutes } from './routes/emi.js';
import { paymentRoutes } from './routes/payments.js';

dotenv.config();

const app = fastify({ logger: true });

// Register CORS
app.register(cors, {
  origin: process.env.CLIENT_URL || 'http://localhost:5173',
  credentials: true,
});

// Register JWT
app.register(jwt, {
  secret: process.env.JWT_SECRET || 'your-secret-key',
});

// Health check
app.get('/api/health', async (request, reply) => {
  return { status: 'ok', timestamp: new Date().toISOString() };
});

// Routes
app.register(authRoutes, { prefix: '/api/auth' });
app.register(loanRoutes, { prefix: '/api/loans' });
app.register(emiRoutes, { prefix: '/api/emi' });
app.register(paymentRoutes, { prefix: '/api/payments' });

const start = async () => {
  try {
    await app.listen({ port: process.env.PORT || 3000, host: '0.0.0.0' });
    console.log(`Server running on port ${process.env.PORT || 3000}`);
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }
};

start();

export default app;
