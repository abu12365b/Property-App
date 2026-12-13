-- Apply once as the database owner in a transaction. Existing rows stay intact.
CREATE TABLE IF NOT EXISTS public."RentalUnit" (
  property_id integer NOT NULL REFERENCES public."Property"(id),
  number text NOT NULL CHECK (length(trim(number)) BETWEEN 1 AND 64),
  PRIMARY KEY (property_id, number)
);
ALTER TABLE public."RentalUnit" ENABLE ROW LEVEL SECURITY;
CREATE TABLE IF NOT EXISTS public."RentAllocation" (
  payment_id integer PRIMARY KEY REFERENCES public."Payment"(id) ON DELETE CASCADE,
  period text NOT NULL CHECK (period ~ '^[0-9]{4}-(0[1-9]|1[0-2])$'),
  request_id text NOT NULL UNIQUE
);
ALTER TABLE public."RentAllocation" ENABLE ROW LEVEL SECURITY;
