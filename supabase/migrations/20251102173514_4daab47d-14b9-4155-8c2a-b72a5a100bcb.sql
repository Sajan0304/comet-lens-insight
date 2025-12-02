-- Fix the search_path security issue for cleanup_old_queries function
DROP FUNCTION IF EXISTS public.cleanup_old_queries();

CREATE OR REPLACE FUNCTION public.cleanup_old_queries()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  DELETE FROM public.research_queries
  WHERE created_at < NOW() - INTERVAL '30 days';
END;
$$;