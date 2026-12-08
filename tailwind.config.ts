export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: { extend: { colors: {
    yellow: '#F9E400', 'yellow-pale': '#FAF3A6', green: '#3DFF14', cyan: '#00F0FF',
    lavender: '#F3D6FB', purple: '#7A1F86', ink: '#151515', bg: '#FCFEF4',
    surface: '#FFFFFF', cell: '#F0F0EA', border: '#E2E2DA',
  }, fontFamily: { sans: ['Inter', 'system-ui', 'sans-serif'] } } },
};
