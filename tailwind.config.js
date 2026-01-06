/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        // 极简主义配色 - 大面积留白 + 单色高亮
        primary: {
          DEFAULT: "#002FA7", // 克莱因蓝
          50: "#E6EBFF",
          100: "#CCD7FF",
          200: "#99AEFF",
          300: "#6686FF",
          400: "#335DFF",
          500: "#002FA7",
          600: "#002485",
          700: "#001B64",
          800: "#001242",
          900: "#000921",
        },
        accent: {
          DEFAULT: "#9B2335", // 砖红
          50: "#FCE8EA",
          100: "#F9D1D6",
          200: "#F3A3AC",
          300: "#ED7583",
          400: "#E74759",
          500: "#9B2335",
          600: "#7C1C2A",
          700: "#5D1520",
          800: "#3E0E15",
          900: "#1F070B",
        },
        // 语义颜色
        study: "#3B82F6", // 蓝色 - 学习
        rest: "#22C55E", // 绿色 - 休息
        fun: "#EAB308", // 黄色 - 娱乐
        distraction: "#EF4444", // 红色 - 摸鱼
        chore: "#8B5CF6", // 紫色 - 家务
      },
      fontFamily: {
        sans: [
          "Inter",
          "system-ui",
          "-apple-system",
          "BlinkMacSystemFont",
          "Segoe UI",
          "Roboto",
          "Helvetica Neue",
          "Arial",
          "Noto Sans",
          "sans-serif",
        ],
        serif: [
          "Merriweather",
          "Georgia",
          "Cambria",
          "Times New Roman",
          "Times",
          "serif",
        ],
      },
    },
  },
  plugins: [],
};
