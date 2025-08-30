import * as ImagePicker from 'expo-image-picker';
import { supabase } from '@/lib/supabase';

export const uploadAvatar = async (userId: string) => {
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    quality: 0.7,
    allowsEditing: true,
    aspect: [1, 1],
  });

  if (result.canceled) return null;

  const asset = result.assets[0];
  const fileName = `${userId}-${Date.now()}.jpg`;
  
  const formData = new FormData();
  formData.append('file', {
    uri: asset.uri,
    name: fileName,
    type: 'image/jpeg',
  } as any);

  const { error } = await supabase.storage
    .from('avatars')
    .upload(fileName, formData, { upsert: true });

  if (error) throw error;

  const publicUrl = `https://hynejcpugcdaolbyrwhy.supabase.co/storage/v1/object/public/avatars/${fileName}`;
  return publicUrl;
};