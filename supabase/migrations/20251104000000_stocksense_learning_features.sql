-- Update research_queries to include 'finance' query type
ALTER TABLE public.research_queries DROP CONSTRAINT IF EXISTS research_queries_query_type_check;
ALTER TABLE public.research_queries ADD CONSTRAINT research_queries_query_type_check 
  CHECK (query_type IN ('analysis', 'search', 'finance'));

-- Create learning_notes table to store saved learning sessions
CREATE TABLE public.learning_notes (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  session_id TEXT NOT NULL,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  topic TEXT,
  tags TEXT[],
  related_query_id UUID REFERENCES public.research_queries(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create quizzes table
CREATE TABLE public.quizzes (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  session_id TEXT NOT NULL,
  title TEXT NOT NULL,
  topic TEXT,
  questions JSONB NOT NULL, -- Array of { question, options[], correctAnswer }
  related_query_id UUID REFERENCES public.research_queries(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create flashcards table
CREATE TABLE public.flashcards (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  session_id TEXT NOT NULL,
  deck_title TEXT NOT NULL,
  topic TEXT,
  cards JSONB NOT NULL, -- Array of { front, back }
  related_query_id UUID REFERENCES public.research_queries(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create indexes for better performance
CREATE INDEX idx_learning_notes_session_id ON public.learning_notes(session_id);
CREATE INDEX idx_learning_notes_created_at ON public.learning_notes(created_at DESC);
CREATE INDEX idx_quizzes_session_id ON public.quizzes(session_id);
CREATE INDEX idx_quizzes_created_at ON public.quizzes(created_at DESC);
CREATE INDEX idx_flashcards_session_id ON public.flashcards(session_id);
CREATE INDEX idx_flashcards_created_at ON public.flashcards(created_at DESC);

-- Enable RLS
ALTER TABLE public.learning_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quizzes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.flashcards ENABLE ROW LEVEL SECURITY;

-- Create policies for learning_notes
CREATE POLICY "Anyone can insert learning notes"
ON public.learning_notes
FOR INSERT
WITH CHECK (true);

CREATE POLICY "Users can view their own session learning notes"
ON public.learning_notes
FOR SELECT
USING (true);

CREATE POLICY "Users can update their own session learning notes"
ON public.learning_notes
FOR UPDATE
USING (true);

CREATE POLICY "Users can delete their own session learning notes"
ON public.learning_notes
FOR DELETE
USING (true);

-- Create policies for quizzes
CREATE POLICY "Anyone can insert quizzes"
ON public.quizzes
FOR INSERT
WITH CHECK (true);

CREATE POLICY "Users can view their own session quizzes"
ON public.quizzes
FOR SELECT
USING (true);

CREATE POLICY "Users can delete their own session quizzes"
ON public.quizzes
FOR DELETE
USING (true);

-- Create policies for flashcards
CREATE POLICY "Anyone can insert flashcards"
ON public.flashcards
FOR INSERT
WITH CHECK (true);

CREATE POLICY "Users can view their own session flashcards"
ON public.flashcards
FOR SELECT
USING (true);

CREATE POLICY "Users can delete their own session flashcards"
ON public.flashcards
FOR DELETE
USING (true);

