// 다른 React 프로젝트에서 쓰던 설정을 옮긴 것이다. Next용 규칙은 eslint-config-next를 쓰고,
// Tailwind 클래스 정렬은 prettier-plugin-tailwindcss가 맡는다.
// 이 앱에서 더한 것: 층 방향 위반 import 금지(no-restricted-imports), 접근성 규칙은 eslint-config-next에 든 것만.
import js from '@eslint/js';
import { defineConfig, globalIgnores } from 'eslint/config';
import prettier from 'eslint-config-prettier';
import nextVitals from 'eslint-config-next/core-web-vitals';
import importSort from 'eslint-plugin-simple-import-sort';
import unusedImports from 'eslint-plugin-unused-imports';
import globals from 'globals';
import tseslint from 'typescript-eslint';

// Next.js가 default export를 요구하는 파일과 도구 설정 파일만 default export를 허용한다.
const DEFAULT_EXPORT_ALLOWED = [
  'src/app/**/{page,layout,not-found,error,global-error,loading,template,default,sitemap,robots,manifest,opengraph-image,twitter-image}.tsx',
  'src/app/**/{sitemap,robots,manifest}.ts',
  'next.config.ts',
];

/** 한 층이 위 층을 불러오지 못하게 막는다. 별칭(@/)과 상대 경로 둘 다 막는다. */
const forbidLayers = (files, layers) => ({
  files,
  rules: {
    'no-restricted-imports': [
      'error',
      {
        patterns: [
          {
            group: layers.flatMap((layer) => [`@/${layer}`, `@/${layer}/**`, `**/${layer}/**`]),
            message: `의존 방향은 common → features → views → app 한쪽이다. ${layers.join(', ')} 층은 불러오지 않는다.`,
          },
        ],
      },
    ],
  },
});

export default defineConfig([
  globalIgnores(['.next/**', 'out/**', 'build/**', 'coverage/**', 'next-env.d.ts']),
  ...nextVitals,
  {
    files: ['**/*.{ts,tsx}'],
    extends: [js.configs.recommended, tseslint.configs.recommendedTypeChecked],
    languageOptions: {
      globals: { ...globals.node, ...globals.browser },
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    plugins: {
      'simple-import-sort': importSort,
      'unused-imports': unusedImports,
    },
    rules: {
      'curly': 'error',
      '@typescript-eslint/no-unused-vars': 'off',
      '@typescript-eslint/no-import-type-side-effects': 'error',
      '@typescript-eslint/no-deprecated': 'warn',
      'simple-import-sort/imports': 'error',
      'simple-import-sort/exports': 'error',
      'unused-imports/no-unused-imports': 'error',
      'unused-imports/no-unused-vars': ['warn', { varsIgnorePattern: '^_', argsIgnorePattern: '^_' }],
      'no-restricted-syntax': ['error', 'ExportDefaultDeclaration'],
    },
  },
  {
    files: DEFAULT_EXPORT_ALLOWED,
    rules: { 'no-restricted-syntax': 'off' },
  },
  forbidLayers(['src/common/**/*.{ts,tsx}'], ['features', 'views', 'app']),
  forbidLayers(['src/features/**/*.{ts,tsx}'], ['views', 'app']),
  forbidLayers(['src/views/**/*.{ts,tsx}'], ['app']),
  prettier,
]);
