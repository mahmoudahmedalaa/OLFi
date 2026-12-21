const { getDefaultConfig } = require('expo/metro-config');
const { withNativeWind } = require('nativewind/metro');

const config = getDefaultConfig(__dirname);

config.watchFolders = [...(config.watchFolders ?? []), require('path').resolve(__dirname, '../supabase/functions/_shared')];

module.exports = withNativeWind(config, { input: './global.css' });
