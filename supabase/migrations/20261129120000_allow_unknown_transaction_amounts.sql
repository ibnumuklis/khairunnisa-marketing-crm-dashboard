-- Preserve unknown extracted order values as NULL instead of treating them as zero.
-- Existing values are not changed; this only allows future imports to represent missing financial fields accurately.
ALTER TABLE public.transactions
  ALTER COLUMN gross_amount DROP NOT NULL,
  ALTER COLUMN gross_amount DROP DEFAULT,
  ALTER COLUMN discount_amount DROP NOT NULL,
  ALTER COLUMN discount_amount DROP DEFAULT,
  ALTER COLUMN net_amount DROP NOT NULL,
  ALTER COLUMN net_amount DROP DEFAULT;

COMMENT ON COLUMN public.transactions.source_amount IS
  'Raw amount extracted from source documents; not automatically recognized as reconciled sales revenue.';
COMMENT ON COLUMN public.transactions.gross_amount IS
  'Financial gross amount after source/finance reconciliation; NULL means unknown or not yet verified.';
COMMENT ON COLUMN public.transactions.discount_amount IS
  'Verified discount amount; NULL means not supplied or not yet verified.';
COMMENT ON COLUMN public.transactions.net_amount IS
  'Verified net transaction amount; NULL means unknown or not yet reconciled.';
