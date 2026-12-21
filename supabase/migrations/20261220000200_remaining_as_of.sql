ALTER TABLE public.user_loans ADD COLUMN IF NOT EXISTS remaining_as_of date;
ALTER TABLE public.user_loans ADD COLUMN IF NOT EXISTS settlement_fee_aed numeric(12,2) CHECK (settlement_fee_aed >= 0);
