// Expo SDK 58 ships a Metro config that already handles React Native Web and
// the native module resolution that previously needed custom aliases.
const { getDefaultConfig } = require('expo/metro-config');

module.exports = getDefaultConfig(__dirname);
