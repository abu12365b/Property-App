ALTER TABLE public."Tenant" ADD COLUMN IF NOT EXISTS currency text CHECK (currency IN ('CAD','USD','GHS','XOF','XAF'));
ALTER TABLE public."Payment" ADD COLUMN IF NOT EXISTS currency text CHECK (currency IN ('CAD','USD','GHS','XOF','XAF'));
ALTER TABLE public."Expense" ADD COLUMN IF NOT EXISTS currency text CHECK (currency IN ('CAD','USD','GHS','XOF','XAF'));
ALTER TABLE public."Financial" ADD COLUMN IF NOT EXISTS currency text CHECK (currency IN ('CAD','USD','GHS','XOF','XAF'));
ALTER TABLE public."Property" ADD COLUMN IF NOT EXISTS currency text CHECK (currency IN ('CAD','USD','GHS','XOF','XAF'));
ALTER TABLE public."Expense" ADD COLUMN IF NOT EXISTS request_id text UNIQUE;
