// Metro config: map Node core modules used by Solana libs
const { getDefaultConfig } = require("expo/metro-config");

/** @type {import('metro-config').ConfigT} */
module.exports = (async () => {
  const config = await getDefaultConfig(__dirname);
  config.resolver.extraNodeModules = {
    crypto: require.resolve("react-native-quick-crypto"),
    buffer: require.resolve("buffer"),
    path: require.resolve("path-browserify")
  };
  config.resolver.assetExts = config.resolver.assetExts.filter((e) => e !== "db");
  return config;
})();
