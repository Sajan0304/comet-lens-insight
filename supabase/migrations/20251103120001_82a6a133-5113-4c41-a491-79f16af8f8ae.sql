-- Drop the old check constraint
ALTER TABLE public.research_queries DROP CONSTRAINT IF EXISTS research_queries_query_type_check;

-- Add new check constraint that includes 'finance'
ALTER TABLE public.research_queries 
ADD CONSTRAINT research_queries_query_type_check 
CHECK (query_type IN ('analysis', 'search', 'finance'));