const { NxAppWebpackPlugin } = require('@nx/webpack/app-plugin');

const configValues = {
  build: {
    default: {
      outputPath: '../../dist/apps/ini-notifier-node',
      main: './src/main.ts',
      tsConfig: './tsconfig.app.json',
      assets: ['./src/assets', './src/Dockerfile'],
      generatePackageJson: true,
      target: 'node',
      compiler: 'tsc',
      outputHashing: 'none',
    },
    development: {},
    production: {
      optimization: true,
      extractLicenses: true,
      inspect: false,
      fileReplacements: [{ replace: './src/environments/environment.ts', with: './src/environments/environment.prod.ts' }],
    },
  },
};

module.exports = () => {
  const configuration = process.env.NX_TASK_TARGET_CONFIGURATION || 'default';
  const buildOptions = {
    ...configValues.build.default,
    ...configValues.build[configuration],
  };

  return {
    plugins: [new NxAppWebpackPlugin(buildOptions)],
  };
};
