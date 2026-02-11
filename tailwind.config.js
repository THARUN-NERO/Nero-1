/** @type {import('tailwindcss').Config} */
export default {
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],
    darkMode: 'class',
    theme: {
        extend: {
            colors: {
                // Nero brand colors - VS Code inspired dark theme
                nero: {
                    bg: '#1e1e1e',
                    sidebar: '#252526',
                    panel: '#1e1e1e',
                    border: '#3c3c3c',
                    accent: '#007acc',
                    'accent-hover': '#1a8cd8',
                    text: '#cccccc',
                    'text-muted': '#858585',
                    success: '#89d185',
                    warning: '#cca700',
                    error: '#f14c4c',
                }
            },
            fontFamily: {
                sans: ['Inter', 'system-ui', 'sans-serif'],
                mono: ['JetBrains Mono', 'Fira Code', 'Consolas', 'monospace'],
            },
        },
    },
    plugins: [],
}
