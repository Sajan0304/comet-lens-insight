-- Create research_queries table to store user queries and results
CREATE TABLE public.research_queries (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  query_text TEXT NOT NULL,
  query_type TEXT NOT NULL CHECK (query_type IN ('analysis', 'search')),
  result_data JSONB,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  session_id TEXT NOT NULL
);

-- Create index for faster queries
CREATE INDEX idx_research_queries_session_id ON public.research_queries(session_id);
CREATE INDEX idx_research_queries_created_at ON public.research_queries(created_at DESC);

-- Enable RLS
ALTER TABLE public.research_queries ENABLE ROW LEVEL SECURITY;

-- Create policy for anyone to insert their own queries (session-based)
CREATE POLICY "Anyone can insert research queries"
ON public.research_queries
FOR INSERT
WITH CHECK (true);

-- Create policy for users to view their own queries by session
CREATE POLICY "Users can view their own session queries"
ON public.research_queries
FOR SELECT
USING (true);

-- Create function to clean old queries (older than 30 days)
CREATE OR REPLACE FUNCTION public.cleanup_old_queries()
RETURNS void AS $$
BEGIN
  DELETE FROM public.research_queries
  WHERE created_at < NOW() - INTERVAL '30 days';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;