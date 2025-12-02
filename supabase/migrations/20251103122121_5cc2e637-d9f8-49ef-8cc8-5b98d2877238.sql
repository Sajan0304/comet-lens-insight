-- Create classrooms table
CREATE TABLE public.classrooms (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  teacher_name TEXT NOT NULL,
  subject TEXT,
  scheduled_at TIMESTAMP WITH TIME ZONE,
  duration_minutes INTEGER DEFAULT 60,
  max_students INTEGER DEFAULT 50,
  is_active BOOLEAN DEFAULT false,
  meeting_link TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create classroom_participants table for tracking who's in class
CREATE TABLE public.classroom_participants (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  classroom_id UUID NOT NULL REFERENCES public.classrooms(id) ON DELETE CASCADE,
  session_id TEXT NOT NULL,
  username TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('teacher', 'student')),
  joined_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  left_at TIMESTAMP WITH TIME ZONE,
  is_online BOOLEAN DEFAULT true,
  hand_raised BOOLEAN DEFAULT false,
  audio_enabled BOOLEAN DEFAULT false,
  video_enabled BOOLEAN DEFAULT false
);

-- Create classroom_messages table for chat
CREATE TABLE public.classroom_messages (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  classroom_id UUID NOT NULL REFERENCES public.classrooms(id) ON DELETE CASCADE,
  session_id TEXT NOT NULL,
  username TEXT NOT NULL,
  message TEXT NOT NULL,
  message_type TEXT DEFAULT 'text' CHECK (message_type IN ('text', 'file', 'system')),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create classroom_files table for file sharing
CREATE TABLE public.classroom_files (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  classroom_id UUID NOT NULL REFERENCES public.classrooms(id) ON DELETE CASCADE,
  uploaded_by TEXT NOT NULL,
  file_name TEXT NOT NULL,
  file_url TEXT NOT NULL,
  file_type TEXT,
  file_size INTEGER,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create classroom_polls table for interactive polls
CREATE TABLE public.classroom_polls (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  classroom_id UUID NOT NULL REFERENCES public.classrooms(id) ON DELETE CASCADE,
  question TEXT NOT NULL,
  options JSONB NOT NULL,
  created_by TEXT NOT NULL,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create classroom_poll_responses table
CREATE TABLE public.classroom_poll_responses (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  poll_id UUID NOT NULL REFERENCES public.classroom_polls(id) ON DELETE CASCADE,
  session_id TEXT NOT NULL,
  username TEXT NOT NULL,
  selected_option TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(poll_id, session_id)
);

-- Create indexes for better performance
CREATE INDEX idx_classroom_participants_classroom ON public.classroom_participants(classroom_id);
CREATE INDEX idx_classroom_participants_online ON public.classroom_participants(classroom_id, is_online);
CREATE INDEX idx_classroom_messages_classroom ON public.classroom_messages(classroom_id);
CREATE INDEX idx_classroom_files_classroom ON public.classroom_files(classroom_id);
CREATE INDEX idx_classroom_polls_classroom ON public.classroom_polls(classroom_id);

-- Enable Row Level Security
ALTER TABLE public.classrooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.classroom_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.classroom_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.classroom_files ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.classroom_polls ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.classroom_poll_responses ENABLE ROW LEVEL SECURITY;

-- RLS Policies for public access (no authentication required)
CREATE POLICY "Anyone can view classrooms" ON public.classrooms FOR SELECT USING (true);
CREATE POLICY "Anyone can create classrooms" ON public.classrooms FOR INSERT WITH CHECK (true);
CREATE POLICY "Anyone can update classrooms" ON public.classrooms FOR UPDATE USING (true);

CREATE POLICY "Anyone can view participants" ON public.classroom_participants FOR SELECT USING (true);
CREATE POLICY "Anyone can join classroom" ON public.classroom_participants FOR INSERT WITH CHECK (true);
CREATE POLICY "Anyone can update their participation" ON public.classroom_participants FOR UPDATE USING (true);

CREATE POLICY "Anyone can view messages" ON public.classroom_messages FOR SELECT USING (true);
CREATE POLICY "Anyone can send messages" ON public.classroom_messages FOR INSERT WITH CHECK (true);

CREATE POLICY "Anyone can view files" ON public.classroom_files FOR SELECT USING (true);
CREATE POLICY "Anyone can upload files" ON public.classroom_files FOR INSERT WITH CHECK (true);

CREATE POLICY "Anyone can view polls" ON public.classroom_polls FOR SELECT USING (true);
CREATE POLICY "Anyone can create polls" ON public.classroom_polls FOR INSERT WITH CHECK (true);
CREATE POLICY "Anyone can update polls" ON public.classroom_polls FOR UPDATE USING (true);

CREATE POLICY "Anyone can view poll responses" ON public.classroom_poll_responses FOR SELECT USING (true);
CREATE POLICY "Anyone can submit poll responses" ON public.classroom_poll_responses FOR INSERT WITH CHECK (true);

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION public.update_classroom_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger for updated_at
CREATE TRIGGER update_classrooms_updated_at
  BEFORE UPDATE ON public.classrooms
  FOR EACH ROW
  EXECUTE FUNCTION public.update_classroom_updated_at();