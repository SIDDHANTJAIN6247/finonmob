import { query } from '../db.js';

export async function loanRoutes(fastify) {
  // Create loan
  fastify.post('/', async (request, reply) => {
    await request.jwtVerify();

    const {
      vehicleNumber,
      loanAmount,
      interestRate,
      tenure,
      customerName,
      customerPhone,
    } = request.body;

    try {
      const result = await query(
        `INSERT INTO loans (firm_id, vehicle_number, loan_amount, interest_rate, tenure_months, customer_name, customer_phone)
        VALUES ($1, $2, $3, $4, $5, $6, $7) 
        RETURNING *`,
        [request.user.firmId, vehicleNumber, loanAmount, interestRate, tenure, customerName, customerPhone]
      );

      return reply.code(201).send(result.rows[0]);
    } catch (error) {
      console.error('Create loan error:', error);
      return reply.code(500).send({ error: 'Failed to create loan' });
    }
  });

  // Get all loans for firm
  fastify.get('/', async (request, reply) => {
    await request.jwtVerify();

    try {
      const result = await query(
        'SELECT * FROM loans WHERE firm_id = $1 ORDER BY created_at DESC',
        [request.user.firmId]
      );

      return reply.send(result.rows);
    } catch (error) {
      console.error('Get loans error:', error);
      return reply.code(500).send({ error: 'Failed to fetch loans' });
    }
  });

  // Get single loan
  fastify.get('/:loanId', async (request, reply) => {
    await request.jwtVerify();

    try {
      const result = await query(
        'SELECT * FROM loans WHERE id = $1 AND firm_id = $2',
        [request.params.loanId, request.user.firmId]
      );

      if (result.rows.length === 0) {
        return reply.code(404).send({ error: 'Loan not found' });
      }

      return reply.send(result.rows[0]);
    } catch (error) {
      console.error('Get loan error:', error);
      return reply.code(500).send({ error: 'Failed to fetch loan' });
    }
  });

  // Update loan
  fastify.put('/:loanId', async (request, reply) => {
    await request.jwtVerify();

    try {
      const result = await query(
        'UPDATE loans SET vehicle_number = $1, loan_amount = $2, interest_rate = $3, tenure_months = $4 WHERE id = $5 AND firm_id = $6 RETURNING *',
        [
          request.body.vehicleNumber,
          request.body.loanAmount,
          request.body.interestRate,
          request.body.tenure,
          request.params.loanId,
          request.user.firmId,
        ]
      );

      if (result.rows.length === 0) {
        return reply.code(404).send({ error: 'Loan not found' });
      }

      return reply.send(result.rows[0]);
    } catch (error) {
      console.error('Update loan error:', error);
      return reply.code(500).send({ error: 'Failed to update loan' });
    }
  });

  // Delete loan
  fastify.delete('/:loanId', async (request, reply) => {
    await request.jwtVerify();

    try {
      const result = await query(
        'DELETE FROM loans WHERE id = $1 AND firm_id = $2 RETURNING id',
        [request.params.loanId, request.user.firmId]
      );

      if (result.rows.length === 0) {
        return reply.code(404).send({ error: 'Loan not found' });
      }

      return reply.send({ message: 'Loan deleted successfully' });
    } catch (error) {
      console.error('Delete loan error:', error);
      return reply.code(500).send({ error: 'Failed to delete loan' });
    }
  });
}
