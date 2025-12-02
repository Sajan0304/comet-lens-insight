-- Fix function search path security warning
-- Recreate the function with proper search_path
CREATE OR REPLACE FUNCTION public.update_classroom_updated_at()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$function$;