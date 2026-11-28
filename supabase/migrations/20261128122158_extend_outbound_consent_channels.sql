CREATE OR REPLACE FUNCTION private.enforce_customer_interaction_consent()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE v_status text; v_opt_out boolean;
BEGIN
  IF NEW.direction = 'outbound' AND NEW.channel IN ('whatsapp','email','instagram','facebook','phone','marketplace') THEN
    IF NEW.customer_id IS NOT NULL THEN
      SELECT consent_status, communication_opt_out INTO v_status, v_opt_out
      FROM public.customers WHERE id = NEW.customer_id;
      IF NOT FOUND OR v_status <> 'opted_in' OR v_opt_out THEN
        RAISE EXCEPTION 'Outbound marketing interaction blocked: customer consent is not opted-in.';
      END IF;
    END IF;
    IF NEW.lead_id IS NOT NULL THEN
      SELECT consent_status, communication_opt_out INTO v_status, v_opt_out
      FROM public.leads WHERE id = NEW.lead_id;
      IF NOT FOUND OR v_status <> 'opted_in' OR v_opt_out THEN
        RAISE EXCEPTION 'Outbound marketing interaction blocked: lead consent is not opted-in.';
      END IF;
    END IF;
    NEW.consent_checked := true;
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION private.enforce_customer_interaction_consent() FROM PUBLIC, anon, authenticated;