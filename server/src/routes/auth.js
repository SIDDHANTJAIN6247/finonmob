import bcrypt from 'bcryptjs';
import { query } from '../db.js';

export async function authRoutes(fastify) {
  // Authenticate user (login)
  fastify.post('/login', async (request, reply) => {
    const { firmName, password } = request.body;

    if (!firmName || !password) {
      return reply.code(400).send({ error: 'Firm name and password required' });
    }

    try {
      const result = await query(
        'SELECT * FROM firms WHERE firm_name = $1',
        [firmName]
      );

      if (result.rows.length === 0) {
        return reply.code(401).send({ error: 'Invalid credentials' });
      }

      const firm = result.rows[0];
      const validPassword = await bcrypt.compare(password, firm.password_hash);

      if (!validPassword) {
        return reply.code(401).send({ error: 'Invalid credentials' });
      }

      const token = fastify.jwt.sign(
        { firmId: firm.id, firmName: firm.firm_name, role: firm.role },
        { expiresIn: '24h' }
      );

      return reply.send({
        token,
        firm: {
          id: firm.id,
          firmName: firm.firm_name,
          role: firm.role,
        },
      });
    } catch (error) {
      console.error('Login error:', error);
      return reply.code(500).send({ error: 'Server error' });
    }
  });

  // Register new firm
  fastify.post('/register', async (request, reply) => {
    const { firmName, password } = request.body;

    if (!firmName || !password) {
      return reply.code(400).send({ error: 'Firm name and password required' });
    }

    try {
      const hashedPassword = await bcrypt.hash(password, 10);

      const result = await query(
        'INSERT INTO firms (firm_name, password_hash, role) VALUES ($1, $2, $3) RETURNING id, firm_name, role',
        [firmName, hashedPassword, 'admin']
      );

      const firm = result.rows[0];
      const token = fastify.jwt.sign(
        { firmId: firm.id, firmName: firm.firm_name, role: firm.role },
        { expiresIn: '24h' }
      );

      return reply.code(201).send({
        token,
        firm: {
          id: firm.id,
          firmName: firm.firm_name,
          role: firm.role,
        },
      });
    } catch (error) {
      console.error('Register error:', error);
      if (error.code === '23505') {
        return reply.code(409).send({ error: 'Firm already exists' });
      }
      return reply.code(500).send({ error: 'Server error' });
    }
  });

  // Verify token
  fastify.get('/verify', async (request, reply) => {
    try {
      await request.jwtVerify();
      return reply.send({ valid: true, user: request.user });
    } catch (error) {
      return reply.code(401).send({ error: 'Invalid token' });
    }
  });
}
