import * as ImagePicker from 'expo-image-picker';
import { supabase } from '@/lib/supabase';

export const uploadEventImage = async (eventId: string) => {
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    quality: 0.7,
    allowsEditing: true,
    aspect: [16, 9],
  });

  if (result.canceled) return null;

  const asset = result.assets[0];
  const fileName = `${eventId}-${Date.now()}.jpg`;
  
  const response = await fetch(asset.uri);
  const arrayBuffer = await response.arrayBuffer();

  const { error } = await supabase.storage
    .from('event-covers')
    .upload(fileName, arrayBuffer, {
      upsert: true,
      contentType: 'image/jpeg'
    });

  if (error) throw error;

  return `https://hynejcpugcdaolbyrwhy.supabase.co/storage/v1/object/public/event-covers/${fileName}`;
};