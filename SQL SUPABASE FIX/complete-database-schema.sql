-- Complete database schema for gift registry app
-- Run this in Supabase SQL editor to create all required tables

-- Create profiles table (if not exists)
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

-- Create events table
CREATE TABLE IF NOT EXISTS public.events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  host_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  date TIMESTAMP WITH TIME ZONE NOT NULL,
  location TEXT,
  cover_image_url TEXT,
  event_type TEXT NOT NULL,
  is_private BOOLEAN DEFAULT false,
  code TEXT NOT NULL UNIQUE,
  password_protected BOOLEAN DEFAULT false,
  password TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create gifts table
CREATE TABLE IF NOT EXISTS public.gifts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  price DECIMAL(10,2),
  image_url TEXT,
  url TEXT,
  event_id UUID REFERENCES public.events(id) ON DELETE CASCADE NOT NULL,
  created_by UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  claimed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  claimed_at TIMESTAMP WITH TIME ZONE,
  priority TEXT DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high')),
  purchased BOOLEAN DEFAULT false,
  allow_multiple_claims BOOLEAN DEFAULT false,
  allow_collaborative_buying BOOLEAN DEFAULT false,
  max_claims INTEGER,
  chat_enabled BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create claims table for multiple claims support
CREATE TABLE IF NOT EXISTS public.claims (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  gift_id UUID REFERENCES public.gifts(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  claimed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  purchased BOOLEAN DEFAULT false,
  purchased_at TIMESTAMP WITH TIME ZONE,
  anonymous BOOLEAN DEFAULT false,
  allow_contact BOOLEAN DEFAULT false,
  contact_method TEXT CHECK (contact_method IN ('app', 'email', 'phone')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(gift_id, user_id)
);

-- Create contributions table for collaborative buying
CREATE TABLE IF NOT EXISTS public.contributions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  gift_id UUID REFERENCES public.gifts(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  amount DECIMAL(10,2) NOT NULL,
  message TEXT,
  anonymous BOOLEAN DEFAULT false,
  allow_contact BOOLEAN DEFAULT false,
  contact_method TEXT CHECK (contact_method IN ('app', 'email', 'phone')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create gift messages table for chat functionality
CREATE TABLE IF NOT EXISTS public.gift_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  gift_id UUID REFERENCES public.gifts(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  message TEXT NOT NULL,
  message_type TEXT DEFAULT 'text' CHECK (message_type IN ('text', 'system', 'contact_share')),
  anonymous BOOLEAN DEFAULT false,
  contact_info JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create communication requests table
CREATE TABLE IF NOT EXISTS public.communication_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  from_user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  to_user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  gift_id UUID REFERENCES public.gifts(id) ON DELETE CASCADE NOT NULL,
  request_type TEXT DEFAULT 'contact_info',
  message TEXT,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'declined')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  responded_at TIMESTAMP WITH TIME ZONE
);

-- Enable RLS on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gifts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.claims ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contributions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gift_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.communication_requests ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can insert own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;

-- Profiles policies
CREATE POLICY "Users can view own profile" ON public.profiles
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can insert own profile" ON public.profiles
  FOR INSERT WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can update own profile" ON public.profiles
  FOR UPDATE USING (auth.uid() = id);

-- Events policies
CREATE POLICY "Anyone can view public events" ON public.events
  FOR SELECT USING (NOT is_private OR host_id = auth.uid());

CREATE POLICY "Users can create events" ON public.events
  FOR INSERT WITH CHECK (auth.uid() = host_id);

CREATE POLICY "Hosts can update their events" ON public.events
  FOR UPDATE USING (auth.uid() = host_id);

CREATE POLICY "Hosts can delete their events" ON public.events
  FOR DELETE USING (auth.uid() = host_id);

-- Gifts policies
CREATE POLICY "Anyone can view gifts in accessible events" ON public.gifts
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.events 
      WHERE events.id = gifts.event_id 
      AND (NOT events.is_private OR events.host_id = auth.uid())
    )
  );

CREATE POLICY "Event hosts can create gifts" ON public.gifts
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.events 
      WHERE events.id = gifts.event_id 
      AND events.host_id = auth.uid()
    )
  );

CREATE POLICY "Gift creators and event hosts can update gifts" ON public.gifts
  FOR UPDATE USING (
    created_by = auth.uid() OR
    EXISTS (
      SELECT 1 FROM public.events 
      WHERE events.id = gifts.event_id 
      AND events.host_id = auth.uid()
    )
  );

CREATE POLICY "Gift creators and event hosts can delete gifts" ON public.gifts
  FOR DELETE USING (
    created_by = auth.uid() OR
    EXISTS (
      SELECT 1 FROM public.events 
      WHERE events.id = gifts.event_id 
      AND events.host_id = auth.uid()
    )
  );

-- Claims policies
CREATE POLICY "Users can view claims for accessible gifts" ON public.claims
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.gifts 
      JOIN public.events ON gifts.event_id = events.id
      WHERE gifts.id = claims.gift_id 
      AND (NOT events.is_private OR events.host_id = auth.uid() OR claims.user_id = auth.uid())
    )
  );

CREATE POLICY "Users can create their own claims" ON public.claims
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own claims" ON public.claims
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own claims" ON public.claims
  FOR DELETE USING (auth.uid() = user_id);

-- Contributions policies
CREATE POLICY "Users can view contributions for accessible gifts" ON public.contributions
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.gifts 
      JOIN public.events ON gifts.event_id = events.id
      WHERE gifts.id = contributions.gift_id 
      AND (NOT events.is_private OR events.host_id = auth.uid() OR contributions.user_id = auth.uid())
    )
  );

CREATE POLICY "Users can create their own contributions" ON public.contributions
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own contributions" ON public.contributions
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own contributions" ON public.contributions
  FOR DELETE USING (auth.uid() = user_id);

-- Gift messages policies
CREATE POLICY "Users can view messages for accessible gifts" ON public.gift_messages
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.gifts 
      JOIN public.events ON gifts.event_id = events.id
      WHERE gifts.id = gift_messages.gift_id 
      AND (NOT events.is_private OR events.host_id = auth.uid())
    )
  );

CREATE POLICY "Users can create messages" ON public.gift_messages
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Communication requests policies
CREATE POLICY "Users can view their communication requests" ON public.communication_requests
  FOR SELECT USING (auth.uid() = from_user_id OR auth.uid() = to_user_id);

CREATE POLICY "Users can create communication requests" ON public.communication_requests
  FOR INSERT WITH CHECK (auth.uid() = from_user_id);

CREATE POLICY "Users can update requests they received" ON public.communication_requests
  FOR UPDATE USING (auth.uid() = to_user_id);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_events_code ON public.events(code);
CREATE INDEX IF NOT EXISTS idx_events_host_id ON public.events(host_id);
CREATE INDEX IF NOT EXISTS idx_gifts_event_id ON public.gifts(event_id);
CREATE INDEX IF NOT EXISTS idx_gifts_created_by ON public.gifts(created_by);
CREATE INDEX IF NOT EXISTS idx_claims_gift_id ON public.claims(gift_id);
CREATE INDEX IF NOT EXISTS idx_claims_user_id ON public.claims(user_id);
CREATE INDEX IF NOT EXISTS idx_contributions_gift_id ON public.contributions(gift_id);
CREATE INDEX IF NOT EXISTS idx_contributions_user_id ON public.contributions(user_id);
CREATE INDEX IF NOT EXISTS idx_gift_messages_gift_id ON public.gift_messages(gift_id);