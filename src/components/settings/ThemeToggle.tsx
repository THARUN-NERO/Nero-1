import { Sun, Moon, Monitor } from 'lucide-react'
import { useThemeStore, Theme } from '../../stores/themeStore'

export default function ThemeToggle() {
    const { theme, setTheme, toggleTheme } = useThemeStore()

    const themes: { value: Theme; icon: typeof Sun; label: string }[] = [
        { value: 'light', icon: Sun, label: 'Light' },
        { value: 'dark', icon: Moon, label: 'Dark' },
        { value: 'system', icon: Monitor, label: 'System' },
    ]

    return (
        <div className="relative group">
            <button
                onClick={toggleTheme}
                className="p-2 rounded hover:bg-nero-border transition-colors"
                title="Toggle theme"
            >
                {theme === 'light' ? (
                    <Sun className="w-4 h-4 text-nero-text-muted" />
                ) : theme === 'dark' ? (
                    <Moon className="w-4 h-4 text-nero-text-muted" />
                ) : (
                    <Monitor className="w-4 h-4 text-nero-text-muted" />
                )}
            </button>

            {/* Dropdown */}
            <div className="absolute right-0 top-full mt-1 w-36 bg-nero-sidebar border border-nero-border rounded-lg shadow-xl opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all">
                <div className="py-1">
                    {themes.map(({ value, icon: Icon, label }) => (
                        <button
                            key={value}
                            onClick={() => setTheme(value)}
                            className={`w-full flex items-center gap-2 px-3 py-2 text-sm transition-colors ${theme === value
                                    ? 'text-nero-accent bg-nero-accent/10'
                                    : 'text-nero-text hover:bg-nero-border'
                                }`}
                        >
                            <Icon className="w-4 h-4" />
                            {label}
                        </button>
                    ))}
                </div>
            </div>
        </div>
    )
}
