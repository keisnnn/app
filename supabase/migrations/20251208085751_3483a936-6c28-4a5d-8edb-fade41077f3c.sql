-- Fix search_path for generate_shipment_number function
CREATE OR REPLACE FUNCTION public.generate_shipment_number()
RETURNS TEXT
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  new_number TEXT;
  prefix TEXT := 'LP-';
  year_part TEXT := to_char(now(), 'YY');
  seq_num INTEGER;
BEGIN
  SELECT COALESCE(MAX(CAST(SUBSTRING(shipment_number FROM 6) AS INTEGER)), 0) + 1
  INTO seq_num
  FROM public.shipments
  WHERE shipment_number LIKE prefix || year_part || '%';
  
  new_number := prefix || year_part || '-' || LPAD(seq_num::TEXT, 4, '0');
  RETURN new_number;
END;
$$;