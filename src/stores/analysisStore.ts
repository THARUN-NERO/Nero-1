import { create } from 'zustand'
import {
    DependencyGraph,
    DependencyReport,
    buildDependencyGraph,
    generateDependencyReport
} from '../services/dependencyAnalysis'
import {
    IssueReport,
    ProjectHealth,
    analyzeProjectIssues,
    getProjectHealth
} from '../services/issueDetection'

interface ProjectAnalysisState {
    // Dependency tracking
    dependencyGraph: DependencyGraph | null
    dependencyReport: DependencyReport | null

    // Issue tracking
    issueReports: Map<string, IssueReport>
    projectHealth: ProjectHealth | null

    // Files being tracked
    trackedFiles: Map<string, string>

    // Actions
    addFile: (path: string, content: string) => void
    updateFile: (path: string, content: string) => void
    removeFile: (path: string) => void
    analyzeAll: () => void
    getIssuesForFile: (path: string) => IssueReport | null
}

export const useProjectAnalysisStore = create<ProjectAnalysisState>()((set, get) => ({
    dependencyGraph: null,
    dependencyReport: null,
    issueReports: new Map(),
    projectHealth: null,
    trackedFiles: new Map(),

    addFile: (path, content) => {
        set((state) => {
            const newFiles = new Map(state.trackedFiles)
            newFiles.set(path, content)
            return { trackedFiles: newFiles }
        })

        // Auto-analyze after adding
        get().analyzeAll()
    },

    updateFile: (path, content) => {
        set((state) => {
            const newFiles = new Map(state.trackedFiles)
            newFiles.set(path, content)
            return { trackedFiles: newFiles }
        })

        // Re-analyze
        get().analyzeAll()
    },

    removeFile: (path) => {
        set((state) => {
            const newFiles = new Map(state.trackedFiles)
            newFiles.delete(path)
            return { trackedFiles: newFiles }
        })

        get().analyzeAll()
    },

    analyzeAll: () => {
        const { trackedFiles } = get()

        if (trackedFiles.size === 0) {
            set({
                dependencyGraph: null,
                dependencyReport: null,
                issueReports: new Map(),
                projectHealth: null,
            })
            return
        }

        // Build dependency graph
        const graph = buildDependencyGraph(trackedFiles)
        const depReport = generateDependencyReport(graph)

        // Analyze issues
        const issues = analyzeProjectIssues(trackedFiles)
        const health = getProjectHealth(issues)

        set({
            dependencyGraph: graph,
            dependencyReport: depReport,
            issueReports: issues,
            projectHealth: health,
        })
    },

    getIssuesForFile: (path) => {
        return get().issueReports.get(path) || null
    },
}))
