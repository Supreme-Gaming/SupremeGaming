import nx from '@nx/eslint-plugin';
import baseConfig from '../../../eslint.config.mjs';

const eslintConfig = [
  ...nx.configs['flat/angular'],
  ...nx.configs['flat/angular-template'],
  ...baseConfig,
  {
    files: ['**/*.ts'],
    rules: {
      '@angular-eslint/directive-selector': [
        'error',
        {
          type: 'attribute',
          prefix: ['hlm', 'supremegaming'],
          style: 'camelCase',
        },
      ],
      '@angular-eslint/component-selector': [
        'error',
        {
          type: 'element',
          prefix: ['hlm', 'supremegaming'],
          style: 'kebab-case',
        },
      ],
      // Helm overlay binds the public `class` input alias.
      '@angular-eslint/no-input-rename': 'off',
    },
  },
  {
    files: ['**/*.html'],
    // Override or add rules here
    rules: {},
  },
];

export default eslintConfig;
