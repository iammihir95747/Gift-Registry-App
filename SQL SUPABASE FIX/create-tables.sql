-- Create profiles table
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  username TEXT,
  bio TEXT,
  avatar_url TEXT,
  subscription TEXT DEFAULT 'free',
  subscription_expires_at TIMESTAMP WITH TIME ZONE,
  profile_visible BOOLEAN DEFAULT true,
  registries_visible BOOLEAN DEFAULT true,
  notify_on_claim BOOLEAN DEFAULT true,
  show_activity BOOLEAN DEFAULT true,
  anonymous_mode BOOLEAN DEFAULT false,
  allow_direct_messages BOOLEAN DEFAULT true,
  share_contact_info BOOLEAN DEFAULT false,
  preferred_contact_method TEXT DEFAULT 'app',
  phone_number TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Users can view own profile" ON public.profiles
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can insert own profile" ON public.profiles
  FOR INSERT WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can update own profile" ON public.profiles
  FOR UPDATE USING (auth.uid() = id);