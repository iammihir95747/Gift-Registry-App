import React, { useState } from 'react';
import { Image, View, StyleSheet } from 'react-native';
import { colors } from '@/constants/colors';

interface ImageComponentProps {
  uri?: string;
  style?: any;
  placeholder?: React.ReactNode;
  bucket?: string;
}

export const ImageComponent: React.FC<ImageComponentProps> = ({
  uri,
  style,
  placeholder,
  bucket = 'avatars'
}) => {
  const [error, setError] = useState(false);

  if (!uri || error) {
    return (
      <View style={[styles.placeholder, style]}>
        {placeholder}
      </View>
    );
  }

  // Direct URL construction for Supabase storage
  let imageUri = uri;
  if (!uri.startsWith('http')) {
    imageUri = `https://hynejcpugcdaolbyrwhy.supabase.co/storage/v1/object/public/avatars/${uri}`;
  }

  return (
    <Image
      source={{ uri: imageUri }}
      style={style}
      onError={() => setError(true)}
    />
  );
};

const styles = StyleSheet.create({
  placeholder: {
    backgroundColor: colors.lightGray,
    justifyContent: 'center',
    alignItems: 'center',
  },
});