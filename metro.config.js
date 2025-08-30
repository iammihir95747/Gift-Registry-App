const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Enable caching for better performance
config.transformer.enableBabelRCLookup = false;
config.transformer.enableBabelRuntime = false;

// Optimize bundle size
config.resolver.platforms = ['ios', 'android', 'native', 'web'];

module.exports = config;