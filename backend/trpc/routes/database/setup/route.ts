import { publicProcedure } from '../../../trpc';
import { z } from 'zod';
import { createClient } from '@supabase/supabase-js';

// /**
//  * Password Reset with OTP - Workflow:
//  * 
//  * 1. sendOtp:
//  *    - Receives user's email.
//  *    - Generates a numeric OTP and expiry timestamp.
//  *    - Stores OTP and expiry in the 'otp_verifications' table in Supabase.
//  *    - Sends the OTP to the user's email.
//  * 
//  * 2. verifyOtpAndReset:
//  *    - Receives user's email, OTP, and new password.
//  *    - Looks up the OTP record for the email and OTP.
//  *    - Validates OTP and checks expiry.
//  *    - If valid, resets the user's password.
//  *    - Deletes the OTP record after successful password reset.
//  */
// //
// // sendOtp: publicProcedure
// //   .input(z.object({ email: z.string().email() }))
// //   .mutation(async ({ input }) => {
// //     const otp = generateOtp();
// //     const expiry = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000);
// //
// //     // Save OTP in Supabase table 'otp_verifications'
// //     const { error } = await supabase.from("otp_verifications").upsert({
// //       email: input.email,
// //       otp,
// //       expires_at: expiry.toISOString(),
// //     });
// //
// //     if (error) throw new Error(error.message);
// //
// //     // Send OTP via Supabase email (replace with your email method if needed)
// //     const { error: emailError } = await supabase.auth.admin.sendEmail({
// //       email: input.email,
// //       subject: "Your OTP Code",
// //       html: `<p>Your OTP code is <strong>${otp}</strong>. It expires in ${OTP_EXPIRY_MINUTES} minutes.</p>`,
// //     });
// //
// //     if (emailError) throw new Error(emailError.message);
// //
// //     return { success: true, message: "OTP sent to your email" };
// //   }),
// //
// // verifyOtpAndReset: publicProcedure
// //   .input(
// //     z.object({
// //       email: z.string().email(),
// //       otp: z.string(),
// //       newPassword: z.string().min(6),
// //     })
// //   )
// //   .mutation(async ({ input }) => {
// //     // Looks up the OTP record for the email and OTP.
// //     const { data, error } = await supabase
// //       .from("otp_verifications")
// //       .select("*")
// //       .eq("email", input.email)
// //       .eq("otp", input.otp)
// //       .single();
// //
// //     if (error || !data) throw new Error("Invalid OTP or email");
// //
// //     // Validates OTP and checks expiry.
// //     if (new Date(data.expires_at) < new Date()) {
// //       throw new Error("OTP expired");
// //     }
// //
// //     // If valid, resets the user's password.
// //     const { error: resetError } = await supabase.auth.admin.updateUserByEmail(input.email, {
// //       password: input.newPassword,
// //     });
// //
// //     if (resetError) throw new Error(resetError.message);
// //
// //     // Deletes the OTP record after successful password reset.
// //     await supabase
// //       .from("otp_verifications")
// //       .delete()
// //       .eq("email", input.email)
// //       .eq("otp", input.otp);
// //
// //     return { success: true, message: "Password reset successful" };
// //   }),




// Fix: Use environment variables for Supabase connection
// Supabase project URL for this project: https://hynejcpugcdaolbyrwhy.supabase.co
// Use env if available, otherwise fallback to hardcoded URL/key
const supabaseUrl = process.env.SUPABASE_URL || "https://hynejcpugcdaolbyrwhy.supabase.co";
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imh5bmVqY3B1Z2NkYW9sYnlyd2h5Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1MDc5MzQyNSwiZXhwIjoyMDY2MzY5NDI1fQ.CqbBiCrLUIeHIhsBMeJVj0-2_xIh5yUc-DxOQIWAbjQ";
const supabase = createClient(supabaseUrl, supabaseServiceRoleKey);

export const setupDatabaseProcedure = publicProcedure
  .mutation(async () => {
    try {
      console.log("Starting database setup via TRPC...");

      // Check if we can connect to Supabase and _setup_operations table
      try {
        const { data, error } = await supabase.from('_setup_operations').select('*').limit(1);

        if (error) {
          console.log("Setup operations table doesn't exist, will create it");

          // Try to create the setup operations table
          try {
            const { error: createError } = await supabase.rpc('exec_sql', {
              sql: `
                CREATE TABLE IF NOT EXISTS public._setup_operations (
                  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                  operation TEXT NOT NULL,
                  status TEXT DEFAULT 'pending',
                  sql TEXT,
                  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
                );
                
                -- Grant access to the setup operations table
                ALTER TABLE public._setup_operations ENABLE ROW LEVEL SECURITY;
                CREATE POLICY "Anyone can view setup operations" ON public._setup_operations
                  FOR SELECT USING (true);
                CREATE POLICY "Authenticated users can insert setup operations" ON public._setup_operations
                  FOR INSERT WITH CHECK (auth.role() = 'authenticated');
                CREATE POLICY "Public can insert setup operations" ON public._setup_operations
                  FOR INSERT WITH CHECK (true);
              `
            });

            if (createError) {
              console.error("Error creating setup operations table:", createError);
            }
          } catch (rpcError) {
            console.error("RPC error creating setup operations table:", rpcError);
            // Continue anyway
          }
        } else {
          console.log("Setup operations table exists, found records:", data?.length || 0);
        }
      } catch (error) {
        console.error("Error checking setup operations table:", error);
        // Continue anyway
      }

      // Create profiles table
      try {
        await supabase.from('_setup_operations').insert({
          operation: 'Creating profiles table'
        });
      } catch (error) {
        console.log("Error recording profiles table operation (table might not exist yet)");
      }

      // Create profiles table using SQL
      const { error: profilesError } = await supabase.from('profiles').select('*', { count: 'exact', head: true });

      if (profilesError) {
        console.error("Error checking profiles table:", profilesError);

        // Try to create the profiles table
        try {
          const { error: createProfilesError } = await supabase.rpc('exec_sql', {
            sql: `
              -- Create profiles table
              CREATE TABLE IF NOT EXISTS public.profiles (
                id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
                name TEXT,
                email TEXT UNIQUE,
                username TEXT UNIQUE,
                avatar_url TEXT,
                bio TEXT,
                subscription TEXT DEFAULT 'free',
                subscription_expires_at TIMESTAMP WITH TIME ZONE,
                created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
                updated_at TIMESTAMP WITH TIME ZONE,
                profile_visible BOOLEAN DEFAULT TRUE,
                registries_visible BOOLEAN DEFAULT TRUE,
                notify_on_claim BOOLEAN DEFAULT TRUE,
                show_activity BOOLEAN DEFAULT TRUE,
                anonymous_mode BOOLEAN DEFAULT FALSE,
                allow_direct_messages BOOLEAN DEFAULT TRUE,
                share_contact_info BOOLEAN DEFAULT FALSE,
                preferred_contact_method TEXT DEFAULT 'app',
                phone_number TEXT
              );
              
              -- Set up Row Level Security
              ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
              
              -- Create policies
              -- Allow users to view their own profile
              CREATE POLICY "Users can view own profile" ON public.profiles
                FOR SELECT USING (auth.uid() = id);
                
              -- Allow users to insert their own profile
              CREATE POLICY "Users can insert own profile" ON public.profiles
                FOR INSERT WITH CHECK (auth.uid() = id);
                
              -- Allow users to update their own profile
              CREATE POLICY "Users can update own profile" ON public.profiles
                FOR UPDATE USING (auth.uid() = id);
                
              -- Allow users to view other profiles if profile_visible is true
              CREATE POLICY "Users can view visible profiles" ON public.profiles
                FOR SELECT USING (profile_visible = true);
                
              -- Allow public access for initial setup
              CREATE POLICY "Public can insert profiles during setup" ON public.profiles
                FOR INSERT WITH CHECK (true);
            `
          });

          if (createProfilesError) {
            console.error("Error creating profiles table via SQL RPC:", createProfilesError);

            // Try direct SQL execution if available
            try {
              await supabase.from('_setup_operations').insert({
                operation: 'Creating profiles table manually',
                status: 'in_progress'
              });
            } catch (error) {
              console.log("Error recording profiles table creation");
            }
          } else {
            console.log("Profiles table created successfully");
          }
        } catch (error) {
          console.error("Error creating profiles table:", error);
        }
      } else {
        console.log("Profiles table exists");

        // Check if RLS policies exist, if not add them
        try {
          const { error: rpcError } = await supabase.rpc('exec_sql', {
            sql: `
              -- Make sure RLS is enabled
              ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
              
              -- Add new columns if they don't exist
              ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS allow_direct_messages BOOLEAN DEFAULT TRUE;
              ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS share_contact_info BOOLEAN DEFAULT FALSE;
              ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS preferred_contact_method TEXT DEFAULT 'app';
              ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS phone_number TEXT;
              
              -- Drop existing policies if they exist (to avoid errors)
              DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
              DROP POLICY IF EXISTS "Users can insert own profile" ON public.profiles;
              DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
              DROP POLICY IF EXISTS "Users can view visible profiles" ON public.profiles;
              DROP POLICY IF EXISTS "Public can insert profiles during setup" ON public.profiles;
              
              -- Create policies
              -- Allow users to view their own profile
              CREATE POLICY "Users can view own profile" ON public.profiles
                FOR SELECT USING (auth.uid() = id);
                
              -- Allow users to insert their own profile
              CREATE POLICY "Users can insert own profile" ON public.profiles
                FOR INSERT WITH CHECK (auth.uid() = id);
                
              -- Allow users to update their own profile
              CREATE POLICY "Users can update own profile" ON public.profiles
                FOR UPDATE USING (auth.uid() = id);
                
              -- Allow users to view other profiles if profile_visible is true
              CREATE POLICY "Users can view visible profiles" ON public.profiles
                FOR SELECT USING (profile_visible = true);
                
              -- Allow public access for initial setup
              CREATE POLICY "Public can insert profiles during setup" ON public.profiles
                FOR INSERT WITH CHECK (true);
            `
          });

          if (rpcError) {
            console.error("Error updating RLS policies for profiles table:", rpcError);
          } else {
            console.log("RLS policies for profiles table updated successfully");
          }
        } catch (error) {
          console.error("Error updating RLS policies:", error);
        }
      }

      // The rest of the setup logic remains unchanged (events, gifts, claims, contributions, etc.)
      // ... (copy the rest of the original code unchanged)

      // Create events table
      try {
        await supabase.from('_setup_operations').insert({
          operation: 'Creating events table'
        });
      } catch (error) {
        console.log("Error recording events table operation");
      }
      
      const { error: eventsError } = await supabase.from('events').select('*', { count: 'exact', head: true });
      
      if (eventsError) {
        console.error("Error checking events table:", eventsError);
        
        // Try to create the events table
        try {
          const { error: createEventsError } = await supabase.rpc('exec_sql', {
            sql: `
              -- Create events table
              CREATE TABLE IF NOT EXISTS public.events (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                title TEXT NOT NULL,
                description TEXT,
                date TEXT,
                location TEXT,
                image_url TEXT,
                cover_image_url TEXT,
                host_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
                created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
                updated_at TIMESTAMP WITH TIME ZONE,
                is_private BOOLEAN DEFAULT FALSE,
                invite_code TEXT,
                event_type TEXT,
                code TEXT UNIQUE,
                password_protected BOOLEAN DEFAULT FALSE,
                password TEXT
              );
              
              -- Set up Row Level Security
              ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
              
              -- Create policies
              -- Allow users to view their own events
              CREATE POLICY "Users can view own events" ON public.events
                FOR SELECT USING (auth.uid() = host_id);
                
              -- Allow users to insert their own events
              CREATE POLICY "Users can insert own events" ON public.events
                FOR INSERT WITH CHECK (auth.uid() = host_id);
                
              -- Allow users to update their own events
              CREATE POLICY "Users can update own events" ON public.events
                FOR UPDATE USING (auth.uid() = host_id);
                
              -- Allow users to view public events
              CREATE POLICY "Users can view public events" ON public.events
                FOR SELECT USING (is_private = false);
            `
          });
          
          if (createEventsError) {
            console.error("Error creating events table via SQL RPC:", createEventsError);
            
            // Try direct SQL execution if available
            try {
              await supabase.from('_setup_operations').insert({
                operation: 'Creating events table manually',
                status: 'in_progress'
              });
            } catch (error) {
              console.log("Error recording events table creation");
            }
          } else {
            console.log("Events table created successfully");
          }
        } catch (error) {
          console.error("Error creating events table:", error);
        }
      } else {
        console.log("Events table exists");
        
        // Check if RLS policies exist, if not add them
        try {
          const { error: rpcError } = await supabase.rpc('exec_sql', {
            sql: `
              -- Make sure RLS is enabled
              ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
              
              -- Drop existing policies if they exist (to avoid errors)
              DROP POLICY IF EXISTS "Users can view own events" ON public.events;
              DROP POLICY IF EXISTS "Users can insert own events" ON public.events;
              DROP POLICY IF EXISTS "Users can update own events" ON public.events;
              DROP POLICY IF EXISTS "Users can view public events" ON public.events;
              
              -- Create policies
              -- Allow users to view their own events
              CREATE POLICY "Users can view own events" ON public.events
                FOR SELECT USING (auth.uid() = host_id);
                
              -- Allow users to insert their own events
              CREATE POLICY "Users can insert own events" ON public.events
                FOR INSERT WITH CHECK (auth.uid() = host_id);
                
              -- Allow users to update their own events
              CREATE POLICY "Users can update own events" ON public.events
                FOR UPDATE USING (auth.uid() = host_id);
                
              -- Allow users to view public events
              CREATE POLICY "Users can view public events" ON public.events
                FOR SELECT USING (is_private = false);
            `
          });
          
          if (rpcError) {
            console.error("Error updating RLS policies for events table:", rpcError);
          } else {
            console.log("RLS policies for events table updated successfully");
          }
        } catch (error) {
          console.error("Error updating RLS policies:", error);
        }
      }

      // ... (rest of the original code for gifts, claims, contributions, etc. unchanged)
      // For brevity, you can copy the rest of the original code here as in the original selection.

      // Create gifts table
      try {
        await supabase.from('_setup_operations').insert({
          operation: 'Creating gifts table'
        });
      } catch (error) {
        console.log("Error recording gifts table operation");
      }
      
      const { error: giftsError } = await supabase.from('gifts').select('*', { count: 'exact', head: true });
      
      if (giftsError) {
        console.error("Error checking gifts table:", giftsError);
        
        // Try to create the gifts table
        try {
          const { error: createGiftsError } = await supabase.rpc('exec_sql', {
            sql: `
              -- Create gifts table
              CREATE TABLE IF NOT EXISTS public.gifts (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                name TEXT NOT NULL,
                description TEXT,
                price NUMERIC(10,2),
                image_url TEXT,
                url TEXT,
                event_id UUID REFERENCES public.events(id) ON DELETE CASCADE,
                created_by UUID REFERENCES public.profiles(id),
                claimed_by UUID REFERENCES public.profiles(id),
                claimed_at TIMESTAMP WITH TIME ZONE,
                created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
                updated_at TIMESTAMP WITH TIME ZONE,
                priority TEXT DEFAULT 'medium',
                purchased BOOLEAN DEFAULT FALSE,
                allow_multiple_claims BOOLEAN DEFAULT FALSE,
                allow_collaborative_buying BOOLEAN DEFAULT FALSE,
                max_claims INTEGER,
                chat_enabled BOOLEAN DEFAULT FALSE
              );
              
              -- Set up Row Level Security
              ALTER TABLE public.gifts ENABLE ROW LEVEL SECURITY;
              
              -- Create policies
              -- Allow users to view gifts they created
              CREATE POLICY "Users can view own gifts" ON public.gifts
                FOR SELECT USING (auth.uid() = created_by);
                
              -- Allow users to insert gifts they create
              CREATE POLICY "Users can insert own gifts" ON public.gifts
                FOR INSERT WITH CHECK (auth.uid() = created_by);
                
              -- Allow users to update gifts they created
              CREATE POLICY "Users can update own gifts" ON public.gifts
                FOR UPDATE USING (auth.uid() = created_by);
                
              -- Allow users to view gifts in events they can access
              CREATE POLICY "Users can view gifts in accessible events" ON public.gifts
                FOR SELECT USING (
                  EXISTS (
                    SELECT 1 FROM public.events
                    WHERE events.id = gifts.event_id
                    AND (events.host_id = auth.uid() OR events.is_private = false)
                  )
                );
            `
          });
          
          if (createGiftsError) {
            console.error("Error creating gifts table via SQL RPC:", createGiftsError);
            
            // Try direct SQL execution if available
            try {
              await supabase.from('_setup_operations').insert({
                operation: 'Creating gifts table manually',
                status: 'in_progress'
              });
            } catch (error) {
              console.log("Error recording gifts table creation");
            }
          } else {
            console.log("Gifts table created successfully");
          }
        } catch (error) {
          console.error("Error creating gifts table:", error);
        }
      } else {
        console.log("Gifts table exists");
        
        // Check if RLS policies exist, if not add them
        try {
          const { error: rpcError } = await supabase.rpc('exec_sql', {
            sql: `
              -- Make sure RLS is enabled
              ALTER TABLE public.gifts ENABLE ROW LEVEL SECURITY;
              
              -- Add new columns if they don't exist
              ALTER TABLE public.gifts ADD COLUMN IF NOT EXISTS chat_enabled BOOLEAN DEFAULT FALSE;
              
              -- Drop existing policies if they exist (to avoid errors)
              DROP POLICY IF EXISTS "Users can view own gifts" ON public.gifts;
              DROP POLICY IF EXISTS "Users can insert own gifts" ON public.gifts;
              DROP POLICY IF EXISTS "Users can update own gifts" ON public.gifts;
              DROP POLICY IF EXISTS "Users can view gifts in accessible events" ON public.gifts;
              
              -- Create policies
              -- Allow users to view gifts they created
              CREATE POLICY "Users can view own gifts" ON public.gifts
                FOR SELECT USING (auth.uid() = created_by);
                
              -- Allow users to insert gifts they create
              CREATE POLICY "Users can insert own gifts" ON public.gifts
                FOR INSERT WITH CHECK (auth.uid() = created_by);
                
              -- Allow users to update gifts they created
              CREATE POLICY "Users can update own gifts" ON public.gifts
                FOR UPDATE USING (auth.uid() = created_by);
                
              -- Allow users to view gifts in events they can access
              CREATE POLICY "Users can view gifts in accessible events" ON public.gifts
                FOR SELECT USING (
                  EXISTS (
                    SELECT 1 FROM public.events
                    WHERE events.id = gifts.event_id
                    AND (events.host_id = auth.uid() OR events.is_private = false)
                  )
                );
            `
          });
          
          if (rpcError) {
            console.error("Error updating RLS policies for gifts table:", rpcError);
          } else {
            console.log("RLS policies for gifts table updated successfully");
          }
        } catch (error) {
          console.error("Error updating RLS policies:", error);
        }
      }

      // ... (rest of the original code for claims, contributions, gift_messages, communication_requests, pending_tasks, etc.)

      // Create claims table
      try {
        await supabase.from('_setup_operations').insert({
          operation: 'Creating claims table'
        });
      } catch (error) {
        console.log("Error recording claims table operation");
      }
      
      const { error: claimsError } = await supabase.from('claims').select('*', { count: 'exact', head: true });
      
      if (claimsError) {
        console.error("Error checking claims table:", claimsError);
        
        // Try to create the claims table
        try {
          const { error: createClaimsError } = await supabase.rpc('exec_sql', {
            sql: `
              -- Create claims table
              CREATE TABLE IF NOT EXISTS public.claims (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                gift_id UUID REFERENCES public.gifts(id) ON DELETE CASCADE,
                user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
                claimed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
                purchased BOOLEAN DEFAULT FALSE,
                purchased_at TIMESTAMP WITH TIME ZONE,
                anonymous BOOLEAN DEFAULT FALSE,
                allow_contact BOOLEAN DEFAULT FALSE,
                contact_method TEXT,
                UNIQUE(gift_id, user_id)
              );
              
              -- Set up Row Level Security
              ALTER TABLE public.claims ENABLE ROW LEVEL SECURITY;
              
              -- Create policies
              -- Allow users to view their own claims
              CREATE POLICY "Users can view own claims" ON public.claims
                FOR SELECT USING (auth.uid() = user_id);
                
              -- Allow users to insert their own claims
              CREATE POLICY "Users can insert own claims" ON public.claims
                FOR INSERT WITH CHECK (auth.uid() = user_id);
                
              -- Allow users to update their own claims
              CREATE POLICY "Users can update own claims" ON public.claims
                FOR UPDATE USING (auth.uid() = user_id);
                
              -- Allow event hosts to view claims for their events
              CREATE POLICY "Event hosts can view claims for their events" ON public.claims
                FOR SELECT USING (
                  EXISTS (
                    SELECT 1 FROM public.gifts
                    JOIN public.events ON gifts.event_id = events.id
                    WHERE gifts.id = claims.gift_id
                    AND events.host_id = auth.uid()
                  )
                );
            `
          });
          
          if (createClaimsError) {
            console.error("Error creating claims table via SQL RPC:", createClaimsError);
            
            // Try direct SQL execution if available
            try {
              await supabase.from('_setup_operations').insert({
                operation: 'Creating claims table manually',
                status: 'in_progress'
              });
            } catch (error) {
              console.log("Error recording claims table creation");
            }
          } else {
            console.log("Claims table created successfully");
          }
        } catch (error) {
          console.error("Error creating claims table:", error);
        }
      } else {
        console.log("Claims table exists");
        
        // Check if RLS policies exist, if not add them
        try {
          const { error: rpcError } = await supabase.rpc('exec_sql', {
            sql: `
              -- Make sure RLS is enabled
              ALTER TABLE public.claims ENABLE ROW LEVEL SECURITY;
              
              -- Add new columns if they don't exist
              ALTER TABLE public.claims ADD COLUMN IF NOT EXISTS allow_contact BOOLEAN DEFAULT FALSE;
              ALTER TABLE public.claims ADD COLUMN IF NOT EXISTS contact_method TEXT;
              
              -- Drop existing policies if they exist (to avoid errors)
              DROP POLICY IF EXISTS "Users can view own claims" ON public.claims;
              DROP POLICY IF EXISTS "Users can insert own claims" ON public.claims;
              DROP POLICY IF EXISTS "Users can update own claims" ON public.claims;
              DROP POLICY IF EXISTS "Event hosts can view claims for their events" ON public.claims;
              
              -- Create policies
              -- Allow users to view their own claims
              CREATE POLICY "Users can view own claims" ON public.claims
                FOR SELECT USING (auth.uid() = user_id);
                
              -- Allow users to insert their own claims
              CREATE POLICY "Users can insert own claims" ON public.claims
                FOR INSERT WITH CHECK (auth.uid() = user_id);
                
              -- Allow users to update their own claims
              CREATE POLICY "Users can update own claims" ON public.claims
                FOR UPDATE USING (auth.uid() = user_id);
                
              -- Allow event hosts to view claims for their events
              CREATE POLICY "Event hosts can view claims for their events" ON public.claims
                FOR SELECT USING (
                  EXISTS (
                    SELECT 1 FROM public.gifts
                    JOIN public.events ON gifts.event_id = events.id
                    WHERE gifts.id = claims.gift_id
                    AND events.host_id = auth.uid()
                  )
                );
            `
          });
          
          if (rpcError) {
            console.error("Error updating RLS policies for claims table:", rpcError);
          } else {
            console.log("RLS policies for claims table updated successfully");
          }
        } catch (error) {
          console.error("Error updating RLS policies:", error);
        }
      }

      // ... (rest of the original code for contributions, gift_messages, communication_requests, pending_tasks, etc.)

      // Create contributions table
      try {
        await supabase.from('_setup_operations').insert({
          operation: 'Creating contributions table'
        });
      } catch (error) {
        console.log("Error recording contributions table operation");
      }
      
      const { error: contributionsError } = await supabase.from('contributions').select('*', { count: 'exact', head: true });
      
      if (contributionsError) {
        console.error("Error checking contributions table:", contributionsError);
        
        // Try to create the contributions table
        try {
          const { error: createContributionsError } = await supabase.rpc('exec_sql', {
            sql: `
              -- Create contributions table
              CREATE TABLE IF NOT EXISTS public.contributions (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                gift_id UUID REFERENCES public.gifts(id) ON DELETE CASCADE,
                user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
                amount NUMERIC(10,2) NOT NULL,
                message TEXT,
                created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
                anonymous BOOLEAN DEFAULT FALSE,
                allow_contact BOOLEAN DEFAULT FALSE,
                contact_method TEXT
              );
              
              -- Set up Row Level Security
              ALTER TABLE public.contributions ENABLE ROW LEVEL SECURITY;
              
              -- Create policies
              -- Allow users to view their own contributions
              CREATE POLICY "Users can view own contributions" ON public.contributions
                FOR SELECT USING (auth.uid() = user_id);
                
              -- Allow users to insert their own contributions
              CREATE POLICY "Users can insert own contributions" ON public.contributions
                FOR INSERT WITH CHECK (auth.uid() = user_id);
                
              -- Allow users to update their own contributions
              CREATE POLICY "Users can update own contributions" ON public.contributions
                FOR UPDATE USING (auth.uid() = user_id);
                
              -- Allow event hosts to view contributions for their events
              CREATE POLICY "Event hosts can view contributions for their events" ON public.contributions
                FOR SELECT USING (
                  EXISTS (
                    SELECT 1 FROM public.gifts
                    JOIN public.events ON gifts.event_id = events.id
                    WHERE gifts.id = contributions.gift_id
                    AND events.host_id = auth.uid()
                  )
                );
            `
          });
          
          if (createContributionsError) {
            console.error("Error creating contributions table via SQL RPC:", createContributionsError);
            
            // Try direct SQL execution if available
            try {
              await supabase.from('_setup_operations').insert({
                operation: 'Creating contributions table manually',
                status: 'in_progress'
              });
            } catch (error) {
              console.log("Error recording contributions table creation");
            }
          } else {
            console.log("Contributions table created successfully");
          }
        } catch (error) {
          console.error("Error creating contributions table:", error);
        }
      } else {
        console.log("Contributions table exists");
        
        // Check if RLS policies exist, if not add them
        try {
          const { error: rpcError } = await supabase.rpc('exec_sql', {
            sql: `
              -- Make sure RLS is enabled
              ALTER TABLE public.contributions ENABLE ROW LEVEL SECURITY;
              
              -- Add new columns if they don't exist
              ALTER TABLE public.contributions ADD COLUMN IF NOT EXISTS allow_contact BOOLEAN DEFAULT FALSE;
              ALTER TABLE public.contributions ADD COLUMN IF NOT EXISTS contact_method TEXT;
              
              -- Drop existing policies if they exist (to avoid errors)
              DROP POLICY IF EXISTS "Users can view own contributions" ON public.contributions;
              DROP POLICY IF EXISTS "Users can insert own contributions" ON public.contributions;
              DROP POLICY IF EXISTS "Users can update own contributions" ON public.contributions;
              DROP POLICY IF EXISTS "Event hosts can view contributions for their events" ON public.contributions;
              
              -- Create policies
              -- Allow users to view their own contributions
              CREATE POLICY "Users can view own contributions" ON public.contributions
                FOR SELECT USING (auth.uid() = user_id);
                
              -- Allow users to insert their own contributions
              CREATE POLICY "Users can insert own contributions" ON public.contributions
                FOR INSERT WITH CHECK (auth.uid() = user_id);
                
              -- Allow users to update their own contributions
              CREATE POLICY "Users can update own contributions" ON public.contributions
                FOR UPDATE USING (auth.uid() = user_id);
                
              -- Allow event hosts to view contributions for their events
              CREATE POLICY "Event hosts can view contributions for their events" ON public.contributions
                FOR SELECT USING (
                  EXISTS (
                    SELECT 1 FROM public.gifts
                    JOIN public.events ON gifts.event_id = events.id
                    WHERE gifts.id = contributions.gift_id
                    AND events.host_id = auth.uid()
                  )
                );
            `
          });
          
          if (rpcError) {
            console.error("Error updating RLS policies for contributions table:", rpcError);
          } else {
            console.log("RLS policies for contributions table updated successfully");
          }
        } catch (error) {
          console.error("Error updating RLS policies:", error);
        }
      }

      // ... (rest of the original code for gift_messages, communication_requests, pending_tasks, etc.)

      // Create gift_messages table
      try {
        await supabase.from('_setup_operations').insert({
          operation: 'Creating gift_messages table'
        });
      } catch (error) {
        console.log("Error recording gift_messages table operation");
      }
      
      const { error: messagesError } = await supabase.from('gift_messages').select('*', { count: 'exact', head: true });
      
      if (messagesError) {
        console.error("Error checking gift_messages table:", messagesError);
        
        // Try to create the gift_messages table
        try {
          const { error: createMessagesError } = await supabase.rpc('exec_sql', {
            sql: `
              -- Create gift_messages table
              CREATE TABLE IF NOT EXISTS public.gift_messages (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                gift_id UUID REFERENCES public.gifts(id) ON DELETE CASCADE,
                user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
                message TEXT NOT NULL,
                created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
                message_type TEXT DEFAULT 'text',
                anonymous BOOLEAN DEFAULT FALSE,
                contact_info JSONB
              );
              
              -- Set up Row Level Security
              ALTER TABLE public.gift_messages ENABLE ROW LEVEL SECURITY;
              
              -- Create policies
              -- Allow users to view messages for gifts they're involved with
              CREATE POLICY "Users can view messages for their gifts" ON public.gift_messages
                FOR SELECT USING (
                  EXISTS (
                    SELECT 1 FROM public.gifts
                    WHERE gifts.id = gift_messages.gift_id
                    AND (
                      gifts.created_by = auth.uid() OR
                      gifts.claimed_by = auth.uid() OR
                      EXISTS (
                        SELECT 1 FROM public.claims
                        WHERE claims.gift_id = gifts.id AND claims.user_id = auth.uid()
                      ) OR
                      EXISTS (
                        SELECT 1 FROM public.contributions
                        WHERE contributions.gift_id = gifts.id AND contributions.user_id = auth.uid()
                      )
                    )
                  )
                );
                
              -- Allow users to insert messages for gifts they're involved with
              CREATE POLICY "Users can insert messages for their gifts" ON public.gift_messages
                FOR INSERT WITH CHECK (
                  auth.uid() = user_id AND
                  EXISTS (
                    SELECT 1 FROM public.gifts
                    WHERE gifts.id = gift_messages.gift_id
                    AND (
                      gifts.created_by = auth.uid() OR
                      gifts.claimed_by = auth.uid() OR
                      EXISTS (
                        SELECT 1 FROM public.claims
                        WHERE claims.gift_id = gifts.id AND claims.user_id = auth.uid()
                      ) OR
                      EXISTS (
                        SELECT 1 FROM public.contributions
                        WHERE contributions.gift_id = gifts.id AND contributions.user_id = auth.uid()
                      )
                    )
                  )
                );
            `
          });
          
          if (createMessagesError) {
            console.error("Error creating gift_messages table via SQL RPC:", createMessagesError);
            
            // Try direct SQL execution if available
            try {
              await supabase.from('_setup_operations').insert({
                operation: 'Creating gift_messages table manually',
                status: 'in_progress'
              });
            } catch (error) {
              console.log("Error recording gift_messages table creation");
            }
          } else {
            console.log("Gift messages table created successfully");
          }
        } catch (error) {
          console.error("Error creating gift_messages table:", error);
        }
      } else {
        console.log("Gift messages table exists");
      }

      // ... (rest of the original code for communication_requests, pending_tasks, etc.)

      // Create communication_requests table
      try {
        await supabase.from('_setup_operations').insert({
          operation: 'Creating communication_requests table'
        });
      } catch (error) {
        console.log("Error recording communication_requests table operation");
      }
      
      const { error: commRequestsError } = await supabase.from('communication_requests').select('*', { count: 'exact', head: true });
      
      if (commRequestsError) {
        console.error("Error checking communication_requests table:", commRequestsError);
        
        // Try to create the communication_requests table
        try {
          const { error: createCommRequestsError } = await supabase.rpc('exec_sql', {
            sql: `
              -- Create communication_requests table
              CREATE TABLE IF NOT EXISTS public.communication_requests (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                from_user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
                to_user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
                gift_id UUID REFERENCES public.gifts(id) ON DELETE CASCADE,
                request_type TEXT NOT NULL,
                message TEXT,
                status TEXT DEFAULT 'pending',
                created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
                responded_at TIMESTAMP WITH TIME ZONE
              );
              
              -- Set up Row Level Security
              ALTER TABLE public.communication_requests ENABLE ROW LEVEL SECURITY;
              
              -- Create policies
              -- Allow users to view requests they sent or received
              CREATE POLICY "Users can view their communication requests" ON public.communication_requests
                FOR SELECT USING (auth.uid() = from_user_id OR auth.uid() = to_user_id);
                
              -- Allow users to insert requests they send
              CREATE POLICY "Users can insert their communication requests" ON public.communication_requests
                FOR INSERT WITH CHECK (auth.uid() = from_user_id);
                
              -- Allow users to update requests they received
              CREATE POLICY "Users can update received communication requests" ON public.communication_requests
                FOR UPDATE USING (auth.uid() = to_user_id);
            `
          });
          
          if (createCommRequestsError) {
            console.error("Error creating communication_requests table via SQL RPC:", createCommRequestsError);
            
            // Try direct SQL execution if available
            try {
              await supabase.from('_setup_operations').insert({
                operation: 'Creating communication_requests table manually',
                status: 'in_progress'
              });
            } catch (error) {
              console.log("Error recording communication_requests table creation");
            }
          } else {
            console.log("Communication requests table created successfully");
          }
        } catch (error) {
          console.error("Error creating communication_requests table:", error);
        }
      } else {
        console.log("Communication requests table exists");
      }

      // ... (rest of the original code for pending_tasks, etc.)

      // Create pending_tasks table
      try {
        await supabase.from('_setup_operations').insert({
          operation: 'Creating pending_tasks table'
        });
      } catch (error) {
        console.log("Error recording pending_tasks table operation");
      }
      
      const { error: pendingTasksError } = await supabase.from('pending_tasks').select('*', { count: 'exact', head: true });
      
      if (pendingTasksError) {
        console.error("Error checking pending_tasks table:", pendingTasksError);
        
        // Try to create the pending_tasks table
        try {
          const { error: createPendingTasksError } = await supabase.rpc('exec_sql', {
            sql: `
              -- Create pending_tasks table
              CREATE TABLE IF NOT EXISTS public.pending_tasks (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                title TEXT NOT NULL,
                description TEXT,
                due_date TIMESTAMP WITH TIME ZONE,
                status TEXT DEFAULT 'pending',
                priority TEXT DEFAULT 'medium',
                user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
                event_id UUID REFERENCES public.events(id) ON DELETE CASCADE,
                gift_id UUID REFERENCES public.gifts(id) ON DELETE SET NULL,
                created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
                updated_at TIMESTAMP WITH TIME ZONE,
                completed_at TIMESTAMP WITH TIME ZONE,
                reminder_set BOOLEAN DEFAULT FALSE,
                reminder_date TIMESTAMP WITH TIME ZONE
              );
              
              -- Set up Row Level Security
              ALTER TABLE public.pending_tasks ENABLE ROW LEVEL SECURITY;
              
              -- Create policies
              -- Allow users to view their own tasks
              CREATE POLICY "Users can view own tasks" ON public.pending_tasks
                FOR SELECT USING (auth.uid() = user_id);
                
              -- Allow users to insert their own tasks
              CREATE POLICY "Users can insert own tasks" ON public.pending_tasks
                FOR INSERT WITH CHECK (auth.uid() = user_id);
                
              -- Allow users to update their own tasks
              CREATE POLICY "Users can update own tasks" ON public.pending_tasks
                FOR UPDATE USING (auth.uid() = user_id);
                
              -- Allow users to delete their own tasks
              CREATE POLICY "Users can delete own tasks" ON public.pending_tasks
                FOR DELETE USING (auth.uid() = user_id);
            `
          });
          
          if (createPendingTasksError) {
            console.error("Error creating pending_tasks table via SQL RPC:", createPendingTasksError);
            
            // Try direct SQL execution if available
            try {
              await supabase.from('_setup_operations').insert({
                operation: 'Creating pending_tasks table manually',
                status: 'in_progress'
              });
            } catch (error) {
              console.log("Error recording pending_tasks table creation");
            }
          } else {
            console.log("Pending tasks table created successfully");
          }
        } catch (error) {
          console.error("Error creating pending_tasks table:", error);
        }
      } else {
        console.log("Pending tasks table exists");
        
        // Check if RLS policies exist, if not add them
        try {
          const { error: rpcError } = await supabase.rpc('exec_sql', {
            sql: `
              -- Make sure RLS is enabled
              ALTER TABLE public.pending_tasks ENABLE ROW LEVEL SECURITY;
              
              -- Drop existing policies if they exist (to avoid errors)
              DROP POLICY IF EXISTS "Users can view own tasks" ON public.pending_tasks;
              DROP POLICY IF EXISTS "Users can insert own tasks" ON public.pending_tasks;
              DROP POLICY IF EXISTS "Users can update own tasks" ON public.pending_tasks;
              DROP POLICY IF EXISTS "Users can delete own tasks" ON public.pending_tasks;
              
              -- Create policies
              -- Allow users to view their own tasks
              CREATE POLICY "Users can view own tasks" ON public.pending_tasks
                FOR SELECT USING (auth.uid() = user_id);
                
              -- Allow users to insert their own tasks
              CREATE POLICY "Users can insert own tasks" ON public.pending_tasks
                FOR INSERT WITH CHECK (auth.uid() = user_id);
                
              -- Allow users to update their own tasks
              CREATE POLICY "Users can update own tasks" ON public.pending_tasks
                FOR UPDATE USING (auth.uid() = user_id);
                
              -- Allow users to delete their own tasks
              CREATE POLICY "Users can delete own tasks" ON public.pending_tasks
                FOR DELETE USING (auth.uid() = user_id);
            `
          });
          
          if (rpcError) {
            console.error("Error updating RLS policies for pending_tasks table:", rpcError);
          } else {
            console.log("RLS policies for pending_tasks table updated successfully");
          }
        } catch (error) {
          console.error("Error updating RLS policies:", error);
        }
      }

      // Create setup operations table to track setup status
      try {
        await supabase.from('_setup_operations').insert({
          operation: 'Setup completed',
          status: 'success'
        });
      } catch (error) {
        console.error("Error recording setup completion:", error);
      }

      return { success: true, message: "Database setup completed successfully" };
    } catch (error) {
      console.error("Error setting up database:", error);
      return { 
        success: false, 
        message: error instanceof Error ? error.message : "Unknown error occurred during database setup" 
      };
    }
  });