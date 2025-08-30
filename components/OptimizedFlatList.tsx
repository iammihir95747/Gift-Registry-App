import React, { memo, useMemo } from 'react'
import { FlatList, FlatListProps } from 'react-native'

interface OptimizedFlatListProps<T> extends FlatListProps<T> {
  data: T[]
}

function OptimizedFlatListComponent<T>({ 
  data, 
  renderItem, 
  keyExtractor,
  ...props 
}: OptimizedFlatListProps<T>) {
  
  // Memoize the data to prevent unnecessary re-renders
  const memoizedData = useMemo(() => data, [data])
  
  // Memoize the renderItem function
  const memoizedRenderItem = useMemo(() => renderItem, [renderItem])
  
  return (
    <FlatList
      data={memoizedData}
      renderItem={memoizedRenderItem}
      keyExtractor={keyExtractor}
      // Performance optimizations
      removeClippedSubviews={true}
      maxToRenderPerBatch={10}
      updateCellsBatchingPeriod={50}
      initialNumToRender={8}
      windowSize={10}
      getItemLayout={props.getItemLayout}
      // Prevent unnecessary re-renders
      extraData={props.extraData}
      {...props}
    />
  )
}

export const OptimizedFlatList = memo(OptimizedFlatListComponent) as typeof OptimizedFlatListComponent