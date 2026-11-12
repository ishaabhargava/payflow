const { z } = require('zod');
const { parseRupeesToPaise } = require('../utils/money');

const MAX_DEPOSIT_PAISE = 10_000_000n; // ₹1,00,000

const depositSchema = z.object({
  amount: z
    .union([z.string(), z.number()])
    .transform((v) => parseRupeesToPaise(v))
    .refine((p) => p !== null, 'Amount must be a number with at most 2 decimal places')
    .refine((p) => p === null || p > 0n, 'Amount must be greater than zero')
    .refine((p) => p === null || p <= MAX_DEPOSIT_PAISE, 'Maximum deposit is ₹1,00,000'),
});

module.exports = { depositSchema };
