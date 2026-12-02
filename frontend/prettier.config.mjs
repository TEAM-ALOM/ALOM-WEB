// 다른 React 프로젝트에서 쓰던 설정을 옮긴 것이다. tailwindStylesheet는 이 앱의 CSS 위치다.
const config = {
  printWidth: 120,
  singleQuote: true,
  quoteProps: 'consistent',
  trailingComma: 'all',
  plugins: ['prettier-plugin-tailwindcss'],
  tailwindStylesheet: './src/common/styles/globals.css',
};

export default config;
