// Test Avatar Functionality
// Run this in your browser console or as a Node.js script to test avatar functionality

const testAvatarFunctionality = async () => {
  console.log('🧪 Testing Avatar Functionality...');
  
  // Test 1: Check if avatars bucket exists
  console.log('1. Checking avatars bucket...');
  try {
    const { data: buckets, error } = await supabase.storage.listBuckets();
    if (error) throw error;
    
    const avatarsBucket = buckets.find(bucket => bucket.id === 'avatars');
    if (avatarsBucket) {
      console.log('✅ Avatars bucket exists and is public:', avatarsBucket.public);
    } else {
      console.log('❌ Avatars bucket not found');
      return;
    }
  } catch (error) {
    console.error('❌ Error checking buckets:', error);
    return;
  }
  
  // Test 2: Check RLS policies
  console.log('2. Checking RLS policies...');
  try {
    const { data, error } = await supabase
      .rpc('exec_sql', {
        sql: `
          SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual
          FROM pg_policies 
          WHERE schemaname = 'storage' AND tablename = 'objects'
          AND policyname LIKE '%avatar%';
        `
      });
    
    if (error) throw error;
    console.log('✅ Avatar policies found:', data?.length || 0);
  } catch (error) {
    console.log('⚠️ Could not check policies (this is normal):', error.message);
  }
  
  // Test 3: Check current user's avatar
  console.log('3. Checking current user avatar...');
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      console.log('❌ No authenticated user');
      return;
    }
    
    const { data: profile, error } = await supabase
      .from('profiles')
      .select('avatar_url')
      .eq('id', user.id)
      .single();
    
    if (error) throw error;
    console.log('✅ User profile avatar_url:', profile?.avatar_url || 'null');
  } catch (error) {
    console.error('❌ Error checking user avatar:', error);
  }
  
  // Test 4: Test public URL generation
  console.log('4. Testing public URL generation...');
  const testPath = 'test-user/test-avatar.jpg';
  try {
    const { data } = supabase.storage.from('avatars').getPublicUrl(testPath);
    console.log('✅ Public URL generated:', data.publicUrl);
  } catch (error) {
    console.error('❌ Error generating public URL:', error);
  }
  
  console.log('🏁 Avatar functionality test completed!');
};

// Export for use in React Native
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { testAvatarFunctionality };
}

// Auto-run in browser
if (typeof window !== 'undefined' && window.supabase) {
  testAvatarFunctionality();
}