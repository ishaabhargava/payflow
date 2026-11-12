ALTER TABLE "transactions" DROP CONSTRAINT "transactions_sender_wallet_id_fkey";
ALTER TABLE "transactions"
  ADD CONSTRAINT "transactions_sender_wallet_id_fkey"
  FOREIGN KEY ("sender_wallet_id") REFERENCES "wallets"("id")
  ON UPDATE CASCADE ON DELETE RESTRICT;
