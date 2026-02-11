/**
 * Performance Optimization Utilities
 * Helps optimize the Nero application
 */

/**
 * Debounce function - delays execution until pause in calls
 */
export function debounce<T extends (...args: unknown[]) => unknown>(
    fn: T,
    delay: number
): (...args: Parameters<T>) => void {
    let timeoutId: ReturnType<typeof setTimeout>

    return (...args: Parameters<T>) => {
        clearTimeout(timeoutId)
        timeoutId = setTimeout(() => fn(...args), delay)
    }
}

/**
 * Throttle function - limits execution rate
 */
export function throttle<T extends (...args: unknown[]) => unknown>(
    fn: T,
    limit: number
): (...args: Parameters<T>) => void {
    let lastCall = 0

    return (...args: Parameters<T>) => {
        const now = Date.now()
        if (now - lastCall >= limit) {
            lastCall = now
            fn(...args)
        }
    }
}

/**
 * Memoize function results
 */
export function memoize<T extends (...args: unknown[]) => unknown>(
    fn: T,
    keyFn?: (...args: Parameters<T>) => string
): T {
    const cache = new Map<string, ReturnType<T>>()

    return ((...args: Parameters<T>) => {
        const key = keyFn ? keyFn(...args) : JSON.stringify(args)

        if (cache.has(key)) {
            return cache.get(key)
        }

        const result = fn(...args)
        cache.set(key, result as ReturnType<T>)

        // Limit cache size
        if (cache.size > 100) {
            const firstKey = cache.keys().next().value as string | undefined
            if (firstKey !== undefined) {
                cache.delete(firstKey)
            }
        }

        return result
    }) as T
}

/**
 * Lazy load a module
 */
export async function lazyLoad<T>(
    importFn: () => Promise<{ default: T }>
): Promise<T> {
    const module = await importFn()
    return module.default
}

/**
 * Virtual list helper for large lists
 */
export interface VirtualListOptions {
    itemHeight: number
    containerHeight: number
    items: unknown[]
    overscan?: number
}

export function getVirtualListRange(
    scrollTop: number,
    options: VirtualListOptions
): { start: number; end: number; offsetY: number } {
    const { itemHeight, containerHeight, items, overscan = 3 } = options

    const start = Math.max(0, Math.floor(scrollTop / itemHeight) - overscan)
    const visibleCount = Math.ceil(containerHeight / itemHeight)
    const end = Math.min(items.length, start + visibleCount + overscan * 2)
    const offsetY = start * itemHeight

    return { start, end, offsetY }
}

/**
 * Batch DOM updates using requestAnimationFrame
 */
export function batchUpdate(fn: () => void): void {
    requestAnimationFrame(() => {
        fn()
    })
}

/**
 * Split long tasks using idle callback
 */
export function splitLongTask<T>(
    items: T[],
    processItem: (item: T) => void,
    chunkSize: number = 10
): Promise<void> {
    return new Promise((resolve) => {
        let index = 0

        function processChunk() {
            const end = Math.min(index + chunkSize, items.length)

            while (index < end) {
                processItem(items[index])
                index++
            }

            if (index < items.length) {
                if ('requestIdleCallback' in window) {
                    (window as unknown as { requestIdleCallback: (fn: () => void) => void }).requestIdleCallback(processChunk)
                } else {
                    setTimeout(processChunk, 0)
                }
            } else {
                resolve()
            }
        }

        processChunk()
    })
}

/**
 * Performance timing helper
 */
export function measureTime(label: string): () => number {
    const start = performance.now()

    return () => {
        const duration = performance.now() - start
        console.log(`[Perf] ${label}: ${duration.toFixed(2)}ms`)
        return duration
    }
}

/**
 * Memory usage helper (if available)
 */
export function getMemoryUsage(): { used: number; total: number } | null {
    const perf = performance as unknown as { memory?: { usedJSHeapSize: number; totalJSHeapSize: number } }
    if (perf.memory) {
        return {
            used: perf.memory.usedJSHeapSize / 1024 / 1024,
            total: perf.memory.totalJSHeapSize / 1024 / 1024
        }
    }
    return null
}

/**
 * Code splitting hint - preload modules
 */
export function preloadModule(path: string): void {
    const link = document.createElement('link')
    link.rel = 'modulepreload'
    link.href = path
    document.head.appendChild(link)
}

/**
 * Detect slow operations
 */
export function warnIfSlow<T>(
    fn: () => T,
    label: string,
    threshold: number = 16 // One frame at 60fps
): T {
    const start = performance.now()
    const result = fn()
    const duration = performance.now() - start

    if (duration > threshold) {
        console.warn(`[Slow] ${label} took ${duration.toFixed(2)}ms (threshold: ${threshold}ms)`)
    }

    return result
}
