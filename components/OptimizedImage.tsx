import React, { useState, memo } from 'react'
import { Image, View, StyleSheet, ActivityIndicator } from 'react-native'
import { colors } from '@/constants/colors'

interface OptimizedImageProps {
  uri: string
  style?: any
  resizeMode?: 'cover' | 'contain' | 'stretch' | 'repeat' | 'center'
  placeholder?: React.ReactNode
  fallback?: React.ReactNode
}

const OptimizedImage = memo<OptimizedImageProps>(({ 
  uri, 
  style, 
  resizeMode = 'cover', 
  placeholder,
  fallback 
}) => {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)

  if (error && fallback) {
    return <View style={style}>{fallback}</View>
  }

  return (
    <View style={style}>
      <Image
        source={{ uri }}
        style={[StyleSheet.absoluteFillObject, style]}
        resizeMode={resizeMode}
        onLoadStart={() => setLoading(true)}
        onLoadEnd={() => setLoading(false)}
        onError={() => {
          setLoading(false)
          setError(true)
        }}
        // Performance optimizations
        fadeDuration={200}
        progressiveRenderingEnabled={true}
        removeClippedSubviews={true}
      />
      {loading && placeholder && (
        <View style={[StyleSheet.absoluteFillObject, styles.loadingContainer]}>
          {placeholder}
        </View>
      )}
    </View>
  )
})

const styles = StyleSheet.create({
  loadingContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.lightGray,
  },
})

OptimizedImage.displayName = 'OptimizedImage'

export { OptimizedImage }