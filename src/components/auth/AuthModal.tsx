import { useState } from 'react'
import { User, Mail, Lock, X, Loader2 } from 'lucide-react'
import { useAuthStore } from '../../stores/authStore'

interface AuthModalProps {
    isOpen: boolean
    onClose: () => void
}

export default function AuthModal({ isOpen, onClose }: AuthModalProps) {
    const [mode, setMode] = useState<'login' | 'register'>('login')
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [name, setName] = useState('')

    const { login, register, isLoading, error, clearError } = useAuthStore()

    if (!isOpen) return null

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        let success = false

        if (mode === 'login') {
            success = await login(email, password)
        } else {
            success = await register(email, password, name)
        }

        if (success) {
            onClose()
            setEmail('')
            setPassword('')
            setName('')
        }
    }

    const switchMode = () => {
        setMode(mode === 'login' ? 'register' : 'login')
        clearError()
    }

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60" onClick={onClose}>
            <div
                className="bg-nero-sidebar rounded-xl border border-nero-border w-full max-w-md shadow-2xl"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Header */}
                <div className="flex items-center justify-between px-6 py-4 border-b border-nero-border">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-nero-accent to-indigo-600 flex items-center justify-center">
                            <span className="text-white font-bold text-xl">N</span>
                        </div>
                        <div>
                            <h2 className="text-lg font-medium text-white">
                                {mode === 'login' ? 'Welcome back' : 'Create account'}
                            </h2>
                            <p className="text-xs text-nero-text-muted">
                                {mode === 'login' ? 'Sign in to your account' : 'Get started with Nero'}
                            </p>
                        </div>
                    </div>
                    <button onClick={onClose} className="p-1 rounded hover:bg-nero-border">
                        <X className="w-5 h-5 text-nero-text-muted" />
                    </button>
                </div>

                {/* Form */}
                <form onSubmit={handleSubmit} className="p-6 space-y-4">
                    {mode === 'register' && (
                        <div>
                            <label className="block text-sm text-nero-text-muted mb-1.5">Name</label>
                            <div className="relative">
                                <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-nero-text-muted" />
                                <input
                                    type="text"
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    placeholder="Your name"
                                    required={mode === 'register'}
                                    className="w-full pl-10 pr-4 py-2.5 bg-nero-bg border border-nero-border rounded-lg text-white placeholder-nero-text-muted focus:outline-none focus:border-nero-accent transition-colors"
                                />
                            </div>
                        </div>
                    )}

                    <div>
                        <label className="block text-sm text-nero-text-muted mb-1.5">Email</label>
                        <div className="relative">
                            <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-nero-text-muted" />
                            <input
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                placeholder="you@example.com"
                                required
                                className="w-full pl-10 pr-4 py-2.5 bg-nero-bg border border-nero-border rounded-lg text-white placeholder-nero-text-muted focus:outline-none focus:border-nero-accent transition-colors"
                            />
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm text-nero-text-muted mb-1.5">Password</label>
                        <div className="relative">
                            <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-nero-text-muted" />
                            <input
                                type="password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                placeholder="••••••••"
                                required
                                minLength={6}
                                className="w-full pl-10 pr-4 py-2.5 bg-nero-bg border border-nero-border rounded-lg text-white placeholder-nero-text-muted focus:outline-none focus:border-nero-accent transition-colors"
                            />
                        </div>
                        {mode === 'register' && (
                            <p className="text-xs text-nero-text-muted mt-1">At least 6 characters</p>
                        )}
                    </div>

                    {error && (
                        <div className="px-4 py-2.5 bg-red-500/10 border border-red-500/30 rounded-lg">
                            <p className="text-sm text-red-400">{error}</p>
                        </div>
                    )}

                    <button
                        type="submit"
                        disabled={isLoading}
                        className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-nero-accent hover:bg-nero-accent-hover disabled:opacity-50 text-white font-medium rounded-lg transition-colors"
                    >
                        {isLoading ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                        ) : mode === 'login' ? (
                            'Sign in'
                        ) : (
                            'Create account'
                        )}
                    </button>
                </form>

                {/* Footer */}
                <div className="px-6 py-4 border-t border-nero-border text-center">
                    <p className="text-sm text-nero-text-muted">
                        {mode === 'login' ? "Don't have an account?" : 'Already have an account?'}
                        <button
                            onClick={switchMode}
                            className="ml-1 text-nero-accent hover:underline"
                        >
                            {mode === 'login' ? 'Sign up' : 'Sign in'}
                        </button>
                    </p>
                </div>
            </div>
        </div>
    )
}
