import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, Alert, StyleSheet } from 'react-native';
import { supabase, pickAndUploadImage, getPublicImageUrl } from '@/lib/supabase';
import { useUserStore } from '@/store/userStore';
import { colors } from '@/constants/colors';
import { ImageComponent } from './ImageComponent';

export const AvatarDebug: React.FC = () => {
  const { user } = useUserStore();
  const [debugInfo, setDebugInfo] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);

  const runDiagnostics = async () => {
    if (!user) {
      setDebugInfo('❌ No user logged in');
      return;
    }

    setIsLoading(true);
    let info = '🔍 Avatar Diagnostics:\n\n';

    try {
      // Check user profile
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('avatar_url')
        .eq('id', user.id)
        .single();

      if (profileError) {
        info += `❌ Profile Error: ${profileError.message}\n`;
      } else {
        info += `✅ Profile found\n`;
        info += `📄 Avatar URL in DB: ${profile?.avatar_url || 'null'}\n`;
        
        if (profile?.avatar_url) {
          const publicUrl = getPublicImageUrl('avatars', profile.avatar_url);
          info += `🔗 Generated Public URL: ${publicUrl}\n`;
        }
      }

      // Check avatars bucket
      const { data: buckets, error: bucketsError } = await supabase.storage.listBuckets();
      if (bucketsError) {
        info += `❌ Buckets Error: ${bucketsError.message}\n`;
      } else {
        const avatarsBucket = buckets.find(b => b.id === 'avatars');
        info += `🪣 Avatars bucket: ${avatarsBucket ? '✅ exists' : '❌ missing'}\n`;
        if (avatarsBucket) {
          info += `🔓 Public: ${avatarsBucket.public ? '✅ yes' : '❌ no'}\n`;
        }
      }

      // List user's avatar files
      const { data: files, error: filesError } = await supabase.storage
        .from('avatars')
        .list(user.id);

      if (filesError) {
        info += `❌ Files Error: ${filesError.message}\n`;
      } else {
        info += `📁 User avatar files: ${files?.length || 0}\n`;
        files?.forEach(file => {
          info += `  - ${file.name}\n`;
        });
      }

    } catch (error) {
      info += `❌ Unexpected Error: ${error}\n`;
    }

    setDebugInfo(info);
    setIsLoading(false);
  };

  const testUpload = async () => {
    if (!user) {
      Alert.alert('Error', 'No user logged in');
      return;
    }

    setIsLoading(true);
    try {
      const result = await pickAndUploadImage('avatars', user.id);
      
      if (result.success) {
        Alert.alert('Success', `Avatar uploaded: ${result.data?.path}`);
        runDiagnostics(); // Refresh diagnostics
      } else {
        Alert.alert('Upload Failed', result.error || 'Unknown error');
      }
    } catch (error) {
      Alert.alert('Error', `Upload error: ${error}`);
    }
    setIsLoading(false);
  };

  useEffect(() => {
    if (user) {
      runDiagnostics();
    }
  }, [user]);

  if (!user) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Avatar Debug</Text>
        <Text style={styles.error}>Please log in to test avatar functionality</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Avatar Debug</Text>
      
      <View style={styles.avatarContainer}>
        <ImageComponent
          uri={user.avatar}
          style={styles.avatar}
          placeholder={<Text style={styles.placeholder}>No Avatar</Text>}
          bucket="avatars"
        />
      </View>

      <TouchableOpacity 
        style={styles.button} 
        onPress={testUpload}
        disabled={isLoading}
      >
        <Text style={styles.buttonText}>
          {isLoading ? 'Processing...' : 'Test Upload Avatar'}
        </Text>
      </TouchableOpacity>

      <TouchableOpacity 
        style={styles.button} 
        onPress={runDiagnostics}
        disabled={isLoading}
      >
        <Text style={styles.buttonText}>
          {isLoading ? 'Running...' : 'Run Diagnostics'}
        </Text>
      </TouchableOpacity>

      <View style={styles.debugContainer}>
        <Text style={styles.debugText}>{debugInfo}</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 20,
    backgroundColor: colors.background,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: colors.text,
    marginBottom: 20,
    textAlign: 'center',
  },
  avatarContainer: {
    alignItems: 'center',
    marginBottom: 20,
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
  },
  placeholder: {
    color: colors.textSecondary,
    fontSize: 12,
  },
  button: {
    backgroundColor: colors.primary,
    padding: 15,
    borderRadius: 8,
    marginBottom: 10,
    alignItems: 'center',
  },
  buttonText: {
    color: 'white',
    fontWeight: 'bold',
  },
  debugContainer: {
    backgroundColor: colors.lightGray,
    padding: 15,
    borderRadius: 8,
    marginTop: 10,
  },
  debugText: {
    fontFamily: 'monospace',
    fontSize: 12,
    color: colors.text,
  },
  error: {
    color: colors.error,
    textAlign: 'center',
    fontSize: 16,
  },
});