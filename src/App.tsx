import { useState } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import AppShell from './components/layout/AppShell'

const queryClient = new QueryClient({
    defaultOptions: {
        queries: {
            staleTime: 1000 * 60 * 5, // 5 minutes
            retry: 1,
        },
    },
})

function App() {
    const [isDarkMode] = useState(true)

    return (
        <QueryClientProvider client={queryClient}>
            <div className={isDarkMode ? 'dark' : ''}>
                <AppShell />
            </div>
        </QueryClientProvider>
    )
}

export default App
