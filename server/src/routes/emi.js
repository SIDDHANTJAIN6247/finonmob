import { query } from '../db.js';

export async function emiRoutes(fastify) {
  // Get EMI schedule for a loan
  fastify.get('/loan/:loanId', async (request, reply) => {
    await request.jwtVerify();

    try {
      // First verify the loan belongs to this firm
      const loanCheck = await query(
        'SELECT * FROM loans WHERE id = $1 AND firm_id = $2',
        [request.params.loanId, request.user.firmId]
      );

      if (loanCheck.rows.length === 0) {
        return reply.code(404).send({ error: 'Loan not found' });
      }

      const result = await query(
        'SELECT * FROM emi_schedule WHERE loan_id = $1 ORDER BY emi_number ASC',
        [request.params.loanId]
      );

      return reply.send(result.rows);
    } catch (error) {
      console.error('Get EMI schedule error:', error);
      return reply.code(500).send({ error: 'Failed to fetch EMI schedule' });
    }
  });

  // Generate EMI schedule (called after loan creation)
  fastify.post('/generate', async (request, reply) => {
    await request.jwtVerify();

    const { loanId } = request.body;

    try {
      // Get loan details
      const loanResult = await query(
        'SELECT * FROM loans WHERE id = $1 AND firm_id = $2',
        [loanId, request.user.firmId]
      );

      if (loanResult.rows.length === 0) {
        return reply.code(404).send({ error: 'Loan not found' });
      }

      const loan = loanResult.rows[0];
      const monthlyRate = loan.interest_rate / 100 / 12;
      const emiAmount =
        (loan.loan_amount * monthlyRate * Math.pow(1 + monthlyRate, loan.tenure_months)) /
        (Math.pow(1 + monthlyRate, loan.tenure_months) - 1);

      // Generate EMI schedule
      let remainingBalance = loan.loan_amount;
      const schedule = [];

      for (let i = 1; i <= loan.tenure_months; i++) {
        const interestAmount = remainingBalance * monthlyRate;
        const principalAmount = emiAmount - interestAmount;
        remainingBalance -= principalAmount;

        schedule.push({
          loanId,
          emiNumber: i,
          emiAmount: Math.round(emiAmount * 100) / 100,
          principalAmount: Math.round(principalAmount * 100) / 100,
          interestAmount: Math.round(interestAmount * 100) / 100,
          remainingBalance: Math.max(0, Math.round(remainingBalance * 100) / 100),
          dueDate: new Date(new Date().setMonth(new Date().getMonth() + i)),
          status: 'pending',
        });
      }

      // Insert into database
      for (const emi of schedule) {
        await query(
          `INSERT INTO emi_schedule (loan_id, emi_number, emi_amount, principal_amount, interest_amount, remaining_balance, due_date, status)
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
          [
            emi.loanId,
            emi.emiNumber,
            emi.emiAmount,
            emi.principalAmount,
            emi.interestAmount,
            emi.remainingBalance,
            emi.dueDate,
            emi.status,
          ]
        );
      }

      return reply.code(201).send({ message: 'EMI schedule generated', schedule });
    } catch (error) {
      console.error('Generate EMI error:', error);
      return reply.code(500).send({ error: 'Failed to generate EMI schedule' });
    }
  });
}
