import { Settings, LogOut, User } from 'lucide-react'
import { useAuthStore } from '../../stores/authStore'

interface UserMenuProps {
    onShowAuth: () => void
}

export default function UserMenu({ onShowAuth }: UserMenuProps) {
    const { user, isAuthenticated, logout } = useAuthStore()

    if (!isAuthenticated || !user) {
        return (
            <button
                onClick={onShowAuth}
                className="flex items-center gap-2 px-3 py-1.5 rounded bg-nero-accent hover:bg-nero-accent-hover text-white text-sm font-medium transition-colors"
            >
                <User className="w-4 h-4" />
                Sign in
            </button>
        )
    }

    return (
        <div className="relative group">
            <button className="flex items-center gap-2 p-1.5 rounded hover:bg-nero-border transition-colors">
                <div className="w-7 h-7 rounded-full bg-gradient-to-br from-nero-accent to-indigo-600 flex items-center justify-center">
                    <span className="text-white text-xs font-medium">
                        {user.name.charAt(0).toUpperCase()}
                    </span>
                </div>
            </button>

            {/* Dropdown */}
            <div className="absolute right-0 top-full mt-1 w-48 bg-nero-sidebar border border-nero-border rounded-lg shadow-xl opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all">
                <div className="px-3 py-2 border-b border-nero-border">
                    <p className="text-sm text-white font-medium truncate">{user.name}</p>
                    <p className="text-xs text-nero-text-muted truncate">{user.email}</p>
                </div>
                <div className="py-1">
                    <button className="w-full flex items-center gap-2 px-3 py-2 text-sm text-nero-text hover:bg-nero-border transition-colors">
                        <Settings className="w-4 h-4" />
                        Settings
                    </button>
                    <button
                        onClick={logout}
                        className="w-full flex items-center gap-2 px-3 py-2 text-sm text-red-400 hover:bg-nero-border transition-colors"
                    >
                        <LogOut className="w-4 h-4" />
                        Sign out
                    </button>
                </div>
            </div>
        </div>
    )
}
