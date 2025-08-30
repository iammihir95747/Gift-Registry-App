-- Fix user permissions for proper registry participation
-- Users can only claim/purchase gifts, not edit event/gift content

-- Drop existing conflicting policies
DROP POLICY IF EXISTS "Users can delete their own claims" ON public.claims;
DROP POLICY IF EXISTS "Users can delete their own contributions" ON public.contributions;
DROP POLICY IF EXISTS "Users can update claimed gifts" ON public.gifts;
DROP POLICY IF EXISTS "Gift creators and event hosts can update gifts" ON public.gifts;

-- Allow users to delete their own participation
CREATE POLICY "Users can delete their own claims" ON public.claims
  FOR DELETE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own contributions" ON public.contributions
  FOR DELETE USING (auth.uid() = user_id);

-- Separate gift update policies for different actions
-- 1. Only creators/hosts can edit gift content
CREATE POLICY "Creators and hosts can edit gift content" ON public.gifts
  FOR UPDATE USING (
    created_by = auth.uid() OR
    EXISTS (
      SELECT 1 FROM public.events 
      WHERE events.id = gifts.event_id 
      AND events.host_id = auth.uid()
    )
  );

-- 2. Users can claim/unclaim gifts
CREATE POLICY "Users can claim unclaim gifts" ON public.gifts
  FOR UPDATE USING (
    -- Can claim if not claimed
    (claimed_by IS NULL AND auth.uid() IS NOT NULL) OR
    -- Can unclaim if they claimed it
    (claimed_by = auth.uid())
  )
  WITH CHECK (
    -- Only allow changes to claim fields
    (OLD.name = NEW.name AND OLD.description = NEW.description AND OLD.price = NEW.price)
  );

-- 3. Users can mark their claimed gifts as purchased
CREATE POLICY "Users can mark claimed gifts purchased" ON public.gifts
  FOR UPDATE USING (claimed_by = auth.uid())
  WITH CHECK (
    -- Only allow purchase status changes
    (OLD.name = NEW.name AND OLD.description = NEW.description AND OLD.price = NEW.price AND
     OLD.claimed_by = NEW.claimed_by)
  );

-- Ensure proper indexes exist for performance
CREATE INDEX IF NOT EXISTS idx_claims_user_gift ON public.claims(user_id, gift_id);
CREATE INDEX IF NOT EXISTS idx_contributions_user_gift ON public.contributions(user_id, gift_id);
CREATE INDEX IF NOT EXISTS idx_gifts_claimed_by ON public.gifts(claimed_by);

-- Test queries to verify permissions
-- SELECT 'Claims for user' as test, count(*) FROM claims WHERE user_id = auth.uid();
-- SELECT 'Contributions for user' as test, count(*) FROM contributions WHERE user_id = auth.uid();