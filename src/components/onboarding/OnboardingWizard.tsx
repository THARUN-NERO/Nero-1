import { useState } from 'react'
import { Rocket, Code, Palette, Database, Server, Globe, ArrowRight, Check, Sparkles } from 'lucide-react'

interface OnboardingWizardProps {
    isOpen: boolean
    onClose: () => void
    onComplete: (config: ProjectConfig) => void
}

export interface ProjectConfig {
    projectName: string
    projectType: 'web' | 'api' | 'desktop' | 'mobile' | 'cli'
    framework: string
    features: string[]
    description: string
}

const PROJECT_TYPES = [
    { id: 'web', name: 'Web App', icon: <Globe className="w-6 h-6" />, description: 'React, Vue, Next.js' },
    { id: 'api', name: 'API / Backend', icon: <Server className="w-6 h-6" />, description: 'Express, FastAPI, Rust' },
    { id: 'desktop', name: 'Desktop App', icon: <Code className="w-6 h-6" />, description: 'Tauri, Electron' },
    { id: 'mobile', name: 'Mobile App', icon: <Palette className="w-6 h-6" />, description: 'React Native, Flutter' },
    { id: 'cli', name: 'CLI Tool', icon: <Database className="w-6 h-6" />, description: 'Node.js, Python, Rust' },
]

const FRAMEWORKS: Record<string, Array<{ id: string; name: string }>> = {
    web: [
        { id: 'react', name: 'React' },
        { id: 'nextjs', name: 'Next.js' },
        { id: 'vue', name: 'Vue.js' },
        { id: 'svelte', name: 'Svelte' },
        { id: 'vanilla', name: 'Vanilla JS' },
    ],
    api: [
        { id: 'express', name: 'Express.js' },
        { id: 'fastapi', name: 'FastAPI' },
        { id: 'django', name: 'Django' },
        { id: 'flask', name: 'Flask' },
        { id: 'rust-axum', name: 'Rust Axum' },
    ],
    desktop: [
        { id: 'tauri', name: 'Tauri' },
        { id: 'electron', name: 'Electron' },
    ],
    mobile: [
        { id: 'react-native', name: 'React Native' },
        { id: 'flutter', name: 'Flutter' },
        { id: 'expo', name: 'Expo' },
    ],
    cli: [
        { id: 'nodejs', name: 'Node.js' },
        { id: 'python', name: 'Python' },
        { id: 'rust', name: 'Rust' },
    ],
}

const FEATURES = [
    { id: 'auth', name: 'Authentication', icon: '🔐' },
    { id: 'database', name: 'Database', icon: '🗄️' },
    { id: 'api', name: 'API Integration', icon: '🔗' },
    { id: 'tests', name: 'Tests', icon: '🧪' },
    { id: 'ci', name: 'CI/CD', icon: '🚀' },
    { id: 'docker', name: 'Docker', icon: '🐳' },
    { id: 'i18n', name: 'Internationalization', icon: '🌍' },
    { id: 'analytics', name: 'Analytics', icon: '📊' },
]

export default function OnboardingWizard({ isOpen, onClose, onComplete }: OnboardingWizardProps) {
    const [step, setStep] = useState(1)
    const [config, setConfig] = useState<ProjectConfig>({
        projectName: '',
        projectType: 'web',
        framework: 'react',
        features: [],
        description: '',
    })

    if (!isOpen) return null

    const handleNext = () => {
        if (step < 4) setStep(step + 1)
        else {
            onComplete(config)
            onClose()
        }
    }

    const handleBack = () => {
        if (step > 1) setStep(step - 1)
    }

    const toggleFeature = (id: string) => {
        setConfig(prev => ({
            ...prev,
            features: prev.features.includes(id)
                ? prev.features.filter(f => f !== id)
                : [...prev.features, id]
        }))
    }

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70">
            <div className="w-full max-w-2xl bg-nero-sidebar rounded-2xl border border-nero-border shadow-2xl overflow-hidden">
                {/* Header */}
                <div className="px-6 py-4 border-b border-nero-border">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center">
                            <Sparkles className="w-5 h-5 text-white" />
                        </div>
                        <div>
                            <h2 className="text-lg font-medium text-white">Create New Project</h2>
                            <p className="text-sm text-nero-text-muted">Step {step} of 4</p>
                        </div>
                    </div>
                    {/* Progress bar */}
                    <div className="mt-4 h-1 bg-nero-border rounded-full overflow-hidden">
                        <div
                            className="h-full bg-gradient-to-r from-purple-500 to-pink-500 transition-all"
                            style={{ width: `${(step / 4) * 100}%` }}
                        />
                    </div>
                </div>

                {/* Content */}
                <div className="p-6 min-h-[300px]">
                    {/* Step 1: Project Name */}
                    {step === 1 && (
                        <div className="space-y-4">
                            <h3 className="text-xl font-medium text-white">What's your project called?</h3>
                            <input
                                type="text"
                                value={config.projectName}
                                onChange={e => setConfig(prev => ({ ...prev, projectName: e.target.value }))}
                                placeholder="my-awesome-app"
                                className="w-full px-4 py-3 bg-nero-bg border border-nero-border rounded-lg text-white text-lg placeholder-nero-text-muted focus:outline-none focus:border-nero-accent"
                                autoFocus
                            />
                            <textarea
                                value={config.description}
                                onChange={e => setConfig(prev => ({ ...prev, description: e.target.value }))}
                                placeholder="Briefly describe what you're building... (optional)"
                                className="w-full px-4 py-3 bg-nero-bg border border-nero-border rounded-lg text-white placeholder-nero-text-muted focus:outline-none focus:border-nero-accent resize-none"
                                rows={3}
                            />
                        </div>
                    )}

                    {/* Step 2: Project Type */}
                    {step === 2 && (
                        <div className="space-y-4">
                            <h3 className="text-xl font-medium text-white">What are you building?</h3>
                            <div className="grid grid-cols-2 gap-3">
                                {PROJECT_TYPES.map(type => (
                                    <button
                                        key={type.id}
                                        onClick={() => setConfig(prev => ({ ...prev, projectType: type.id as any, framework: FRAMEWORKS[type.id][0].id }))}
                                        className={`p-4 rounded-lg border text-left transition-all ${config.projectType === type.id
                                                ? 'border-nero-accent bg-nero-accent/10'
                                                : 'border-nero-border hover:border-nero-text-muted'
                                            }`}
                                    >
                                        <div className="flex items-center gap-3">
                                            <span className="text-nero-accent">{type.icon}</span>
                                            <div>
                                                <div className="font-medium text-white">{type.name}</div>
                                                <div className="text-xs text-nero-text-muted">{type.description}</div>
                                            </div>
                                        </div>
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Step 3: Framework */}
                    {step === 3 && (
                        <div className="space-y-4">
                            <h3 className="text-xl font-medium text-white">Choose your framework</h3>
                            <div className="grid grid-cols-3 gap-3">
                                {FRAMEWORKS[config.projectType]?.map(fw => (
                                    <button
                                        key={fw.id}
                                        onClick={() => setConfig(prev => ({ ...prev, framework: fw.id }))}
                                        className={`p-4 rounded-lg border text-center transition-all ${config.framework === fw.id
                                                ? 'border-nero-accent bg-nero-accent/10'
                                                : 'border-nero-border hover:border-nero-text-muted'
                                            }`}
                                    >
                                        <span className="font-medium text-white">{fw.name}</span>
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Step 4: Features */}
                    {step === 4 && (
                        <div className="space-y-4">
                            <h3 className="text-xl font-medium text-white">Select features to include</h3>
                            <div className="grid grid-cols-2 gap-3">
                                {FEATURES.map(feature => (
                                    <button
                                        key={feature.id}
                                        onClick={() => toggleFeature(feature.id)}
                                        className={`p-3 rounded-lg border text-left transition-all flex items-center gap-3 ${config.features.includes(feature.id)
                                                ? 'border-nero-accent bg-nero-accent/10'
                                                : 'border-nero-border hover:border-nero-text-muted'
                                            }`}
                                    >
                                        <span className="text-xl">{feature.icon}</span>
                                        <span className="font-medium text-white">{feature.name}</span>
                                        {config.features.includes(feature.id) && (
                                            <Check className="w-4 h-4 text-green-400 ml-auto" />
                                        )}
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="flex items-center justify-between px-6 py-4 border-t border-nero-border">
                    <button
                        onClick={step === 1 ? onClose : handleBack}
                        className="px-4 py-2 text-nero-text-muted hover:text-white transition-colors"
                    >
                        {step === 1 ? 'Cancel' : 'Back'}
                    </button>
                    <button
                        onClick={handleNext}
                        disabled={step === 1 && !config.projectName}
                        className="flex items-center gap-2 px-6 py-2.5 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white rounded-lg transition-all disabled:opacity-50"
                    >
                        {step === 4 ? (
                            <>
                                <Rocket className="w-4 h-4" />
                                Create Project
                            </>
                        ) : (
                            <>
                                Next
                                <ArrowRight className="w-4 h-4" />
                            </>
                        )}
                    </button>
                </div>
            </div>
        </div>
    )
}
