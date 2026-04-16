import { query } from '../db.js';

export async function paymentRoutes(fastify) {
  // Record payment for EMI
  fastify.post('/', async (request, reply) => {
    await request.jwtVerify();

    const { loanId, emiId, paymentAmount, paymentDate, method } = request.body;

    try {
      // Verify loan belongs to firm
      const loanCheck = await query(
        'SELECT * FROM loans WHERE id = $1 AND firm_id = $2',
        [loanId, request.user.firmId]
      );

      if (loanCheck.rows.length === 0) {
        return reply.code(404).send({ error: 'Loan not found' });
      }

      // Record payment
      const paymentResult = await query(
        `INSERT INTO payments (loan_id, emi_id, payment_amount, payment_date, payment_method)
        VALUES ($1, $2, $3, $4, $5) 
        RETURNING *`,
        [loanId, emiId, paymentAmount, paymentDate || new Date(), method]
      );

      // Update EMI status
      await query(
        'UPDATE emi_schedule SET status = $1 WHERE id = $2',
        ['paid', emiId]
      );

      return reply.code(201).send(paymentResult.rows[0]);
    } catch (error) {
      console.error('Record payment error:', error);
      return reply.code(500).send({ error: 'Failed to record payment' });
    }
  });

  // Get all payments for a loan
  fastify.get('/loan/:loanId', async (request, reply) => {
    await request.jwtVerify();

    try {
      const result = await query(
        'SELECT p.* FROM payments p JOIN loans l ON p.loan_id = l.id WHERE p.loan_id = $1 AND l.firm_id = $2 ORDER BY p.payment_date DESC',
        [request.params.loanId, request.user.firmId]
      );

      return reply.send(result.rows);
    } catch (error) {
      console.error('Get payments error:', error);
      return reply.code(500).send({ error: 'Failed to fetch payments' });
    }
  });

  // Get all payments for firm
  fastify.get('/', async (request, reply) => {
    await request.jwtVerify();

    try {
      const result = await query(
        `SELECT p.* FROM payments p 
        JOIN loans l ON p.loan_id = l.id 
        WHERE l.firm_id = $1 
        ORDER BY p.payment_date DESC`,
        [request.user.firmId]
      );

      return reply.send(result.rows);
    } catch (error) {
      console.error('Get all payments error:', error);
      return reply.code(500).send({ error: 'Failed to fetch payments' });
    }
  });

  // Record partial payment
  fastify.post('/partial', async (request, reply) => {
    await request.jwtVerify();

    const { loanId, paymentAmount, paymentDate, method } = request.body;

    try {
      const result = await query(
        `INSERT INTO partial_payments (loan_id, payment_amount, payment_date, payment_method)
        VALUES ($1, $2, $3, $4) 
        RETURNING *`,
        [loanId, paymentAmount, paymentDate || new Date(), method]
      );

      return reply.code(201).send(result.rows[0]);
    } catch (error) {
      console.error('Record partial payment error:', error);
      return reply.code(500).send({ error: 'Failed to record partial payment' });
    }
  });
}
