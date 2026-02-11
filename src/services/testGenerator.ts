/**
 * Test Generator Service
 * Auto-generates test stubs for functions, components, and modules
 * Supports Jest, Vitest, and Pytest patterns
 */

export type TestFramework = 'jest' | 'vitest' | 'pytest' | 'mocha'
export type TestType = 'unit' | 'integration' | 'e2e'

export interface ExtractedFunction {
    name: string
    params: FunctionParam[]
    returnType?: string
    isAsync: boolean
    isExported: boolean
    docstring?: string
    line: number
}

export interface FunctionParam {
    name: string
    type?: string
    optional: boolean
    defaultValue?: string
}

export interface GeneratedTest {
    functionName: string
    testCode: string
    framework: TestFramework
    testType: TestType
    filePath: string
}

export interface TestGenerationOptions {
    framework: TestFramework
    language: 'typescript' | 'javascript' | 'python'
    includeEdgeCases: boolean
    includeMocks: boolean
    testType: TestType
}

// Extract functions from TypeScript/JavaScript code
export function extractFunctions(code: string): ExtractedFunction[] {
    const functions: ExtractedFunction[] = []

    // Function patterns
    const patterns = [
        // Arrow functions: const name = (params) => 
        /(?:export\s+)?(?:const|let|var)\s+(\w+)\s*=\s*(?:async\s+)?\(([^)]*)\)\s*(?::\s*([^=>{]+))?\s*=>/g,
        // Regular functions: function name(params)
        /(?:export\s+)?(?:async\s+)?function\s+(\w+)\s*\(([^)]*)\)\s*(?::\s*([^{]+))?/g,
        // Class methods: name(params) { or async name(params) {
        /(?:async\s+)?(\w+)\s*\(([^)]*)\)\s*(?::\s*([^{]+))?\s*\{/g,
    ]

    for (const pattern of patterns) {
        let match
        while ((match = pattern.exec(code)) !== null) {
            const name = match[1]
            const paramsStr = match[2]
            const returnType = match[3]?.trim()

            // Skip constructors and lifecycle methods
            if (['constructor', 'componentDidMount', 'render', 'ngOnInit'].includes(name)) {
                continue
            }

            const params = parseParams(paramsStr)
            const isAsync = match[0].includes('async')
            const isExported = match[0].includes('export')
            const line = code.slice(0, match.index).split('\n').length

            functions.push({
                name,
                params,
                returnType,
                isAsync,
                isExported,
                line
            })
        }
    }

    // Dedupe by name
    const seen = new Set<string>()
    return functions.filter(f => {
        if (seen.has(f.name)) return false
        seen.add(f.name)
        return true
    })
}

function parseParams(paramsStr: string): FunctionParam[] {
    if (!paramsStr.trim()) return []

    return paramsStr.split(',').map(p => {
        const parts = p.trim().split(/[?:]/)
        const name = parts[0].trim().replace('...', '')
        const type = parts[1]?.trim()
        const optional = p.includes('?') || p.includes('=')
        const defaultMatch = p.match(/=\s*(.+)$/)

        return {
            name,
            type,
            optional,
            defaultValue: defaultMatch?.[1]?.trim()
        }
    }).filter(p => p.name)
}

/**
 * Generate test for a single function
 */
export function generateTest(
    func: ExtractedFunction,
    options: TestGenerationOptions
): string {
    switch (options.framework) {
        case 'jest':
        case 'vitest':
            return generateJestTest(func, options)
        case 'pytest':
            return generatePytestTest(func, options)
        case 'mocha':
            return generateMochaTest(func, options)
        default:
            return generateJestTest(func, options)
    }
}

function generateJestTest(func: ExtractedFunction, options: TestGenerationOptions): string {
    const { name, params, isAsync, returnType } = func
    const awaitKeyword = isAsync ? 'await ' : ''
    const asyncKeyword = isAsync ? 'async ' : ''

    // Generate mock parameters
    const mockParams = params.map(p => generateMockValue(p)).join(', ')

    // Generate test cases
    const testCases = []

    // Happy path test
    testCases.push(`
  it('should execute successfully with valid input', ${asyncKeyword}() => {
    ${options.includeMocks ? generateMockSetup(params) : ''}
    const result = ${awaitKeyword}${name}(${mockParams});
    
    ${returnType ? `expect(result).toBeDefined();` : 'expect(result).not.toThrow();'}
  });`)

    // Edge cases
    if (options.includeEdgeCases) {
        if (params.length > 0) {
            testCases.push(`
  it('should handle empty/null input', ${asyncKeyword}() => {
    ${isAsync ? 'await ' : ''}expect(${isAsync ? 'async ' : ''}() => ${awaitKeyword}${name}(${params.map(() => 'null').join(', ')}))${isAsync ? '' : '.not'}.toThrow();
  });`)
        }

        if (params.some(p => p.type?.includes('string'))) {
            testCases.push(`
  it('should handle empty string input', ${asyncKeyword}() => {
    const result = ${awaitKeyword}${name}(${params.map(p => p.type?.includes('string') ? '""' : generateMockValue(p)).join(', ')});
    expect(result).toBeDefined();
  });`)
        }

        if (params.some(p => p.type?.includes('[]') || p.type?.includes('Array'))) {
            testCases.push(`
  it('should handle empty array input', ${asyncKeyword}() => {
    const result = ${awaitKeyword}${name}(${params.map(p => (p.type?.includes('[]') || p.type?.includes('Array')) ? '[]' : generateMockValue(p)).join(', ')});
    expect(result).toBeDefined();
  });`)
        }
    }

    // Error handling test
    if (isAsync) {
        testCases.push(`
  it('should handle errors gracefully', async () => {
    // TODO: Mock to trigger error condition
    await expect(${name}(/* invalid input */)).rejects.toThrow();
  });`)
    }

    return `describe('${name}', () => {${testCases.join('\n')}
});`
}

function generatePytestTest(func: ExtractedFunction, options: TestGenerationOptions): string {
    const { name, params, isAsync } = func
    const mockParams = params.map(p => generatePythonMockValue(p)).join(', ')
    const asyncDef = isAsync ? 'async ' : ''
    const awaitKeyword = isAsync ? 'await ' : ''

    let test = `
${isAsync ? 'import pytest\nimport asyncio\n' : ''}
class Test${capitalizeFirst(name)}:
    ${asyncDef}def test_${name}_success(self):
        """Test ${name} with valid input"""
        result = ${awaitKeyword}${name}(${mockParams})
        assert result is not None
`

    if (options.includeEdgeCases) {
        test += `
    ${asyncDef}def test_${name}_empty_input(self):
        """Test ${name} with empty input"""
        ${isAsync ? 'with pytest.raises(Exception):' : 'try:'}
            ${awaitKeyword}${name}(${params.map(() => 'None').join(', ')})
        ${isAsync ? '' : 'except Exception:\n            pass'}
`
    }

    return test
}

function generateMochaTest(func: ExtractedFunction, options: TestGenerationOptions): string {
    const { name, params, isAsync } = func
    const mockParams = params.map(p => generateMockValue(p)).join(', ')
    const asyncKeyword = isAsync ? 'async ' : ''
    const awaitKeyword = isAsync ? 'await ' : ''

    return `
describe('${name}', function() {
  it('should work correctly', ${asyncKeyword}function() {
    ${options.includeMocks ? generateMockSetup(params) : ''}
    const result = ${awaitKeyword}${name}(${mockParams});
    expect(result).to.exist;
  });
  
  ${options.includeEdgeCases ? `
  it('should handle edge cases', ${asyncKeyword}function() {
    // Test with boundary values
  });` : ''}
});
`
}

function generateMockValue(param: FunctionParam): string {
    const type = param.type?.toLowerCase() || ''

    if (param.defaultValue) return param.defaultValue
    if (type.includes('string')) return `'test-${param.name}'`
    if (type.includes('number')) return '42'
    if (type.includes('boolean')) return 'true'
    if (type.includes('[]') || type.includes('array')) return '[]'
    if (type.includes('object') || type.includes('{}')) return '{}'
    if (type.includes('date')) return 'new Date()'
    if (type.includes('function') || type.includes('=>')) return 'jest.fn()'
    if (param.optional) return 'undefined'

    return `{} /* ${param.name}: ${param.type || 'unknown'} */`
}

function generatePythonMockValue(param: FunctionParam): string {
    const type = param.type?.toLowerCase() || ''

    if (type.includes('str')) return `"test_${param.name}"`
    if (type.includes('int') || type.includes('float')) return '42'
    if (type.includes('bool')) return 'True'
    if (type.includes('list')) return '[]'
    if (type.includes('dict')) return '{}'
    if (param.optional) return 'None'

    return `None  # ${param.name}: ${param.type || 'unknown'}`
}

function generateMockSetup(params: FunctionParam[]): string {
    const mocks = params
        .filter(p => p.type?.includes('function') || p.type?.includes('=>'))
        .map(p => `const mock${capitalizeFirst(p.name)} = jest.fn();`)

    return mocks.length > 0 ? mocks.join('\n    ') + '\n    ' : ''
}

function capitalizeFirst(str: string): string {
    return str.charAt(0).toUpperCase() + str.slice(1)
}

/**
 * Generate test file for an entire module
 */
export function generateTestFile(
    code: string,
    filePath: string,
    options: TestGenerationOptions
): GeneratedTest[] {
    const functions = extractFunctions(code)

    return functions
        .filter(f => f.isExported || f.name.match(/^[a-z]/)) // Only test exported or public functions
        .map(func => ({
            functionName: func.name,
            testCode: generateTest(func, options),
            framework: options.framework,
            testType: options.testType,
            filePath: generateTestPath(filePath, options.framework)
        }))
}

function generateTestPath(filePath: string, framework: TestFramework): string {
    const parts = filePath.split('/')
    const fileName = parts.pop() || ''
    const baseName = fileName.replace(/\.[^.]+$/, '')
    const ext = framework === 'pytest' ? '.py' : '.test.ts'

    // Put tests in __tests__ folder or tests/ folder
    parts.push('__tests__')
    parts.push(baseName + ext)

    return parts.join('/')
}

/**
 * Generate complete test suite as string
 */
export function generateTestSuite(
    code: string,
    filePath: string,
    options: TestGenerationOptions
): string {
    const tests = generateTestFile(code, filePath, options)
    const baseName = filePath.split('/').pop()?.replace(/\.[^.]+$/, '') || 'module'

    const imports = options.framework === 'vitest'
        ? `import { describe, it, expect } from 'vitest';`
        : options.framework === 'jest'
            ? `// Jest test suite`
            : options.framework === 'pytest'
                ? `import pytest`
                : `const { expect } = require('chai');`

    const importStatement = `import { ${tests.map(t => t.functionName).join(', ')} } from '../${baseName}';`

    return `${imports}
${options.framework !== 'pytest' ? importStatement : ''}

/**
 * Auto-generated tests for ${filePath}
 * Generated by Nero Test Generator
 */

${tests.map(t => t.testCode).join('\n\n')}
`
}
