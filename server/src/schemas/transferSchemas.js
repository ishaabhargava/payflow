const { z } = require('zod');
const { parseRupeesToPaise } = require('../utils/money');

const MAX_TRANSFER_PAISE = 10_000_000n; // ₹1,00,000

const transferSchema = z.object({
  recipientEmail: z.string().trim().toLowerCase().pipe(z.email('Invalid email address')),
  amount: z
    .union([z.string(), z.number()])
    .transform((v) => parseRupeesToPaise(v))
    .refine((p) => p !== null, 'Amount must be a number with at most 2 decimal places')
    .refine((p) => p === null || p > 0n, 'Amount must be greater than zero')
    .refine((p) => p === null || p <= MAX_TRANSFER_PAISE, 'Maximum transfer is ₹1,00,000'),
  note: z.string().trim().max(140).optional(),
});

module.exports = { transferSchema };