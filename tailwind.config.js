/** @type {import('tailwindcss').Config} */

export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    container: {
      center: true,
    },
    extend: {
      colors: {
        sand: {
          DEFAULT: '#d4a574',
          light: '#deb887',
          dark: '#c9956c',
        },
      },
    },
  },
  plugins: [],
};
