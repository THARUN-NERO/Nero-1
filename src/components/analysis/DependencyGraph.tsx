import { useRef, useEffect, useMemo } from 'react'
import * as d3 from 'd3'
import { useEditorStore } from '../../stores/editorStore'
import { X, ZoomIn, ZoomOut, Maximize2 } from 'lucide-react'

interface DependencyNode {
    id: string
    name: string
    type: 'file' | 'package' | 'external'
    size: number
}

interface DependencyLink {
    source: string
    target: string
    type: 'import' | 'export' | 'dependency'
}

interface DependencyGraphProps {
    isOpen: boolean
    onClose: () => void
}

export default function DependencyGraph({ isOpen, onClose }: DependencyGraphProps) {
    const svgRef = useRef<SVGSVGElement>(null)
    const containerRef = useRef<HTMLDivElement>(null)
    const { openFiles } = useEditorStore()

    // Build dependency graph from open files
    const { nodes, links } = useMemo(() => {
        const nodeMap = new Map<string, DependencyNode>()
        const linkSet = new Map<string, DependencyLink>()

        openFiles.forEach(file => {
            const fileId = file.path
            nodeMap.set(fileId, {
                id: fileId,
                name: file.name,
                type: 'file',
                size: file.content.length
            })

            // Extract imports
            const importRegex = /import\s+.*?\s+from\s+['"]([^'"]+)['"]/g
            let match
            while ((match = importRegex.exec(file.content)) !== null) {
                const importPath = match[1]
                const isExternal = !importPath.startsWith('.') && !importPath.startsWith('/')

                if (isExternal) {
                    // External package
                    const packageName = importPath.split('/')[0].replace('@', '')
                    if (!nodeMap.has(packageName)) {
                        nodeMap.set(packageName, {
                            id: packageName,
                            name: packageName,
                            type: 'package',
                            size: 500
                        })
                    }
                    const linkId = `${fileId}->${packageName}`
                    if (!linkSet.has(linkId)) {
                        linkSet.set(linkId, {
                            source: fileId,
                            target: packageName,
                            type: 'dependency'
                        })
                    }
                } else {
                    // Local import (resolve relative path)
                    const resolvedPath = resolveImportPath(file.path, importPath)
                    if (!nodeMap.has(resolvedPath)) {
                        nodeMap.set(resolvedPath, {
                            id: resolvedPath,
                            name: resolvedPath.split('/').pop() || resolvedPath,
                            type: 'file',
                            size: 200
                        })
                    }
                    const linkId = `${fileId}->${resolvedPath}`
                    if (!linkSet.has(linkId)) {
                        linkSet.set(linkId, {
                            source: fileId,
                            target: resolvedPath,
                            type: 'import'
                        })
                    }
                }
            }
        })

        return {
            nodes: Array.from(nodeMap.values()),
            links: Array.from(linkSet.values())
        }
    }, [openFiles])

    useEffect(() => {
        if (!isOpen || !svgRef.current || !containerRef.current) return
        if (nodes.length === 0) return

        const container = containerRef.current
        const width = container.clientWidth
        const height = container.clientHeight

        // Clear previous
        d3.select(svgRef.current).selectAll('*').remove()

        const svg = d3.select(svgRef.current)
            .attr('width', width)
            .attr('height', height)

        // Create zoom behavior
        const zoom = d3.zoom<SVGSVGElement, unknown>()
            .scaleExtent([0.2, 4])
            .on('zoom', (event) => {
                g.attr('transform', event.transform)
            })

        svg.call(zoom)

        const g = svg.append('g')

        // Create force simulation
        const simulation = d3.forceSimulation(nodes as d3.SimulationNodeDatum[])
            .force('link', d3.forceLink(links).id((d: any) => d.id).distance(100))
            .force('charge', d3.forceManyBody().strength(-300))
            .force('center', d3.forceCenter(width / 2, height / 2))
            .force('collision', d3.forceCollide().radius(40))

        // Create links
        const link = g.append('g')
            .selectAll('line')
            .data(links)
            .join('line')
            .attr('stroke', d => d.type === 'dependency' ? '#6366f1' : '#3b82f6')
            .attr('stroke-opacity', 0.6)
            .attr('stroke-width', 1.5)
            .attr('marker-end', 'url(#arrowhead)')

        // Arrow marker
        svg.append('defs').append('marker')
            .attr('id', 'arrowhead')
            .attr('viewBox', '-0 -5 10 10')
            .attr('refX', 20)
            .attr('refY', 0)
            .attr('orient', 'auto')
            .attr('markerWidth', 6)
            .attr('markerHeight', 6)
            .append('path')
            .attr('d', 'M 0,-5 L 10 ,0 L 0,5')
            .attr('fill', '#6366f1')

        // Create nodes
        const node = g.append('g')
            .selectAll('g')
            .data(nodes)
            .join('g')
            .call(d3.drag<SVGGElement, DependencyNode>()
                .on('start', (event, d: any) => {
                    if (!event.active) simulation.alphaTarget(0.3).restart()
                    d.fx = d.x
                    d.fy = d.y
                })
                .on('drag', (event, d: any) => {
                    d.fx = event.x
                    d.fy = event.y
                })
                .on('end', (event, d: any) => {
                    if (!event.active) simulation.alphaTarget(0)
                    d.fx = null
                    d.fy = null
                }) as any)

        // Node circles
        node.append('circle')
            .attr('r', d => d.type === 'package' ? 12 : 10)
            .attr('fill', d => {
                switch (d.type) {
                    case 'package': return '#8b5cf6'
                    case 'external': return '#f59e0b'
                    default: return '#3b82f6'
                }
            })
            .attr('stroke', '#1e1e1e')
            .attr('stroke-width', 2)

        // Node labels
        node.append('text')
            .text(d => d.name)
            .attr('x', 15)
            .attr('y', 4)
            .attr('font-size', '11px')
            .attr('fill', '#cccccc')

        // Update positions on tick
        simulation.on('tick', () => {
            link
                .attr('x1', (d: any) => d.source.x)
                .attr('y1', (d: any) => d.source.y)
                .attr('x2', (d: any) => d.target.x)
                .attr('y2', (d: any) => d.target.y)

            node.attr('transform', (d: any) => `translate(${d.x},${d.y})`)
        })

        return () => {
            simulation.stop()
        }
    }, [isOpen, nodes, links])

    if (!isOpen) return null

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70">
            <div className="w-[90vw] h-[80vh] bg-nero-bg rounded-xl border border-nero-border shadow-2xl flex flex-col">
                {/* Header */}
                <div className="flex items-center justify-between px-4 py-3 border-b border-nero-border">
                    <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center">
                            <span className="text-white text-sm">🕸️</span>
                        </div>
                        <div>
                            <h2 className="text-lg font-medium text-white">Dependency Graph</h2>
                            <p className="text-xs text-nero-text-muted">
                                {nodes.length} nodes • {links.length} connections
                            </p>
                        </div>
                    </div>
                    <div className="flex items-center gap-2">
                        <button className="p-2 rounded hover:bg-nero-border" title="Zoom In">
                            <ZoomIn className="w-4 h-4 text-nero-text-muted" />
                        </button>
                        <button className="p-2 rounded hover:bg-nero-border" title="Zoom Out">
                            <ZoomOut className="w-4 h-4 text-nero-text-muted" />
                        </button>
                        <button className="p-2 rounded hover:bg-nero-border" title="Fit to Screen">
                            <Maximize2 className="w-4 h-4 text-nero-text-muted" />
                        </button>
                        <button onClick={onClose} className="p-2 rounded hover:bg-nero-border">
                            <X className="w-4 h-4 text-nero-text-muted" />
                        </button>
                    </div>
                </div>

                {/* Graph */}
                <div ref={containerRef} className="flex-1 overflow-hidden">
                    {nodes.length === 0 ? (
                        <div className="flex items-center justify-center h-full text-nero-text-muted">
                            <div className="text-center">
                                <p className="text-lg mb-2">No dependencies to show</p>
                                <p className="text-sm">Open some files to see their dependency graph</p>
                            </div>
                        </div>
                    ) : (
                        <svg ref={svgRef} className="w-full h-full" />
                    )}
                </div>

                {/* Legend */}
                <div className="flex items-center gap-6 px-4 py-2 border-t border-nero-border text-xs text-nero-text-muted">
                    <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full bg-blue-500" />
                        <span>Local File</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full bg-purple-500" />
                        <span>Package</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full bg-amber-500" />
                        <span>External</span>
                    </div>
                    <div className="flex-1" />
                    <span>Drag nodes to rearrange • Scroll to zoom</span>
                </div>
            </div>
        </div>
    )
}

function resolveImportPath(currentFile: string, importPath: string): string {
    const parts = currentFile.split('/')
    parts.pop() // Remove filename

    const importParts = importPath.split('/')
    for (const part of importParts) {
        if (part === '..') {
            parts.pop()
        } else if (part !== '.') {
            parts.push(part)
        }
    }

    // Add extension if missing
    let result = parts.join('/')
    if (!result.match(/\.\w+$/)) {
        result += '.ts'
    }

    return result
}
