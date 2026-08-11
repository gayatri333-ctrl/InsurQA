/** @type {import('tailwindcss').Config} */
export default {
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],
    theme: {
        extend: {
            colors: {
                background: '#F8F9FB',
                foreground: '#1A1D23',
                primary: '#2954E5',
                'primary-hover': '#1e40af',
                'border': '#E5E7EB',
                card: '#FFFFFF',
                muted: '#F3F4F6',
                'muted-foreground': '#6B7280',
                success: '#10B981',
                warning: '#F59E0B',
                destructive: '#EF4444',
                'destructive-light': '#FEE2E2',
            },
            fontFamily: {
                sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
            },
            boxShadow: {
                'subtle': '0 1px 2px 0 rgba(0, 0, 0, 0.05), 0 1px 3px 0 rgba(0, 0, 0, 0.02)',
                'panel': '0 4px 6px -1px rgba(0, 0, 0, 0.05), 0 2px 4px -1px rgba(0, 0, 0, 0.03)',
            }
        },
    },
    plugins: [],
}
