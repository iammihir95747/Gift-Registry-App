-- Test avatar display by setting a test avatar
UPDATE public.profiles 
SET avatar_url = 'test-avatar.jpg' 
WHERE id = (SELECT auth.uid());