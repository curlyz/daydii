# Documentation Automation

Automated documentation generation and maintenance processes for the Daydii project.

## Overview

This directory contains scripts and configurations for automating documentation tasks:

- **API Documentation**: Auto-generate API docs from tRPC schemas
- **Type Documentation**: Generate TypeScript interface documentation
- **Component Documentation**: Extract component props and usage examples
- **Architecture Updates**: Keep architecture diagrams current
- **Link Validation**: Ensure all internal/external links work
- **Documentation Metrics**: Track documentation coverage and quality

## Automation Scripts

### API Documentation Generator

```typescript
// scripts/generate-api-docs.ts
import fs from 'fs/promises';
import path from 'path';
import { z } from 'zod';

interface ApiEndpoint {
  method: string;
  path: string;
  input?: z.ZodSchema;
  output?: z.ZodSchema;
  description: string;
  examples: Array<{
    request: any;
    response: any;
  }>;
}

export class ApiDocGenerator {
  private endpoints: ApiEndpoint[] = [];
  
  async generateFromTRPCRouter(routerPath: string) {
    // Parse tRPC router files
    const routerFiles = await this.findRouterFiles(routerPath);
    
    for (const file of routerFiles) {
      const endpoints = await this.extractEndpoints(file);
      this.endpoints.push(...endpoints);
    }
    
    // Generate markdown documentation
    const markdown = this.generateMarkdown();
    await fs.writeFile('docs/api/generated/endpoints.md', markdown);
    
    // Generate OpenAPI spec
    const openApiSpec = this.generateOpenAPISpec();
    await fs.writeFile('docs/api/generated/openapi.json', JSON.stringify(openApiSpec, null, 2));
  }
  
  private generateMarkdown(): string {
    let markdown = '# API Endpoints (Auto-Generated)\n\n';
    markdown += `*Last Updated: ${new Date().toISOString()}*\n\n`;
    
    // Group by service
    const groupedEndpoints = this.groupEndpointsByService();
    
    for (const [service, endpoints] of Object.entries(groupedEndpoints)) {
      markdown += `## ${service}\n\n`;
      
      for (const endpoint of endpoints) {
        markdown += this.formatEndpoint(endpoint);
      }
    }
    
    return markdown;
  }
  
  private formatEndpoint(endpoint: ApiEndpoint): string {
    let md = `### ${endpoint.method.toUpperCase()} ${endpoint.path}\n\n`;
    md += `${endpoint.description}\n\n`;
    
    if (endpoint.input) {
      md += '**Request Schema:**\n```typescript\n';
      md += this.formatZodSchema(endpoint.input);
      md += '\n```\n\n';
    }
    
    if (endpoint.examples.length > 0) {
      md += '**Examples:**\n\n';
      for (const example of endpoint.examples) {
        md += '**Request:**\n```json\n';
        md += JSON.stringify(example.request, null, 2);
        md += '\n```\n\n';
        md += '**Response:**\n```json\n';
        md += JSON.stringify(example.response, null, 2);
        md += '\n```\n\n';
      }
    }
    
    return md;
  }
}

// Usage
async function main() {
  const generator = new ApiDocGenerator();
  await generator.generateFromTRPCRouter('apps/backend/src/trpc/routers');
  console.log('API documentation generated successfully');
}

if (require.main === module) {
  main().catch(console.error);
}
```

### Component Documentation Generator

```typescript
// scripts/generate-component-docs.ts
import fs from 'fs/promises';
import path from 'path';
import { parse } from '@typescript-eslint/parser';
import { TSESTree } from '@typescript-eslint/types';

interface ComponentInfo {
  name: string;
  props: Array<{
    name: string;
    type: string;
    required: boolean;
    description?: string;
    defaultValue?: any;
  }>;
  description: string;
  examples: string[];
  filePath: string;
}

export class ComponentDocGenerator {
  async generateComponentDocs() {
    const componentDirs = [
      'apps/mobile/src/components/ui',
      'apps/mobile/src/components/specialized',
      'apps/mobile/src/components/animations'
    ];
    
    const allComponents: ComponentInfo[] = [];
    
    for (const dir of componentDirs) {
      const components = await this.extractComponentsFromDir(dir);
      allComponents.push(...components);
    }
    
    // Generate component catalog
    const catalog = this.generateComponentCatalog(allComponents);
    await fs.writeFile('docs/components/generated/catalog.md', catalog);
    
    // Generate individual component docs
    for (const component of allComponents) {
      const componentDoc = this.generateComponentDoc(component);
      const fileName = `${component.name.toLowerCase()}.md`;
      await fs.writeFile(`docs/components/generated/${fileName}`, componentDoc);
    }
  }
  
  private async extractComponentsFromDir(dirPath: string): Promise<ComponentInfo[]> {
    const components: ComponentInfo[] = [];
    const files = await fs.readdir(dirPath, { recursive: true });
    
    for (const file of files) {
      if (file.endsWith('.tsx') && !file.endsWith('.test.tsx')) {
        const filePath = path.join(dirPath, file);
        const componentInfo = await this.parseComponentFile(filePath);
        if (componentInfo) {
          components.push(componentInfo);
        }
      }
    }
    
    return components;
  }
  
  private async parseComponentFile(filePath: string): Promise<ComponentInfo | null> {
    const content = await fs.readFile(filePath, 'utf-8');
    
    try {
      const ast = parse(content, {
        sourceType: 'module',
        ecmaVersion: 2020,
        ecmaFeatures: {
          jsx: true
        }
      });
      
      return this.extractComponentInfo(ast, filePath);
    } catch (error) {
      console.warn(`Failed to parse ${filePath}:`, error);
      return null;
    }
  }
  
  private generateComponentCatalog(components: ComponentInfo[]): string {
    let catalog = '# Component Catalog (Auto-Generated)\n\n';
    catalog += `*Last Updated: ${new Date().toISOString()}*\n\n`;
    catalog += `Total Components: ${components.length}\n\n`;
    
    // Group by category
    const categories = this.categorizeComponents(components);
    
    for (const [category, categoryComponents] of Object.entries(categories)) {
      catalog += `## ${category}\n\n`;
      catalog += '| Component | Props | Description |\n';
      catalog += '|-----------|-------|-------------|\n';
      
      for (const component of categoryComponents) {
        const propsCount = component.props.length;
        const description = component.description.substring(0, 100) + '...';
        catalog += `| [${component.name}](./${component.name.toLowerCase()}.md) | ${propsCount} | ${description} |\n`;
      }
      
      catalog += '\n';
    }
    
    return catalog;
  }
}
```

### Architecture Diagram Generator

```typescript
// scripts/generate-architecture-diagrams.ts
import { exec } from 'child_process';
import { promisify } from 'util';
import fs from 'fs/promises';

const execAsync = promisify(exec);

export class ArchitectureDiagramGenerator {
  async generateDiagrams() {
    const diagrams = [
      {
        name: 'system-architecture',
        mermaidFile: 'docs/architecture/diagrams/system-architecture.mmd',
        outputFile: 'docs/architecture/diagrams/system-architecture.svg'
      },
      {
        name: 'database-schema', 
        mermaidFile: 'docs/architecture/diagrams/database-schema.mmd',
        outputFile: 'docs/architecture/diagrams/database-schema.svg'
      },
      {
        name: 'api-flow',
        mermaidFile: 'docs/architecture/diagrams/api-flow.mmd', 
        outputFile: 'docs/architecture/diagrams/api-flow.svg'
      }
    ];
    
    for (const diagram of diagrams) {
      await this.generateSVGFromMermaid(diagram.mermaidFile, diagram.outputFile);
    }
  }
  
  private async generateSVGFromMermaid(inputFile: string, outputFile: string) {
    try {
      // Generate SVG using Mermaid CLI
      await execAsync(`npx @mermaid-js/mermaid-cli -i ${inputFile} -o ${outputFile}`);
      console.log(`Generated ${outputFile}`);
    } catch (error) {
      console.error(`Failed to generate ${outputFile}:`, error);
    }
  }
  
  async generateDatabaseERD() {
    // Generate ERD from Drizzle schema
    const schemaPath = 'apps/mobile/src/db/schema.ts';
    const schemaContent = await fs.readFile(schemaPath, 'utf-8');
    
    const tables = this.parseSchemaForTables(schemaContent);
    const mermaidERD = this.generateMermaidERD(tables);
    
    await fs.writeFile('docs/architecture/diagrams/database-erd.mmd', mermaidERD);
    await this.generateSVGFromMermaid(
      'docs/architecture/diagrams/database-erd.mmd',
      'docs/architecture/diagrams/database-erd.svg'
    );
  }
  
  private generateMermaidERD(tables: any[]): string {
    let mermaid = 'erDiagram\n';
    
    for (const table of tables) {
      mermaid += `    ${table.name} {\n`;
      for (const column of table.columns) {
        mermaid += `        ${column.type} ${column.name}\n`;
      }
      mermaid += '    }\n\n';
    }
    
    // Add relationships
    for (const table of tables) {
      for (const relation of table.relations) {
        mermaid += `    ${table.name} ||--o{ ${relation.target} : ${relation.name}\n`;
      }
    }
    
    return mermaid;
  }
}
```

### Documentation Validation

```typescript
// scripts/validate-docs.ts
import fs from 'fs/promises';
import path from 'path';
import { glob } from 'glob';

interface ValidationResult {
  file: string;
  issues: Array<{
    type: 'broken-link' | 'missing-toc' | 'outdated-info' | 'formatting';
    message: string;
    line?: number;
  }>;
}

export class DocumentationValidator {
  async validateAllDocs(): Promise<ValidationResult[]> {
    const results: ValidationResult[] = [];
    
    // Find all markdown files
    const markdownFiles = await glob('docs/**/*.md');
    
    for (const file of markdownFiles) {
      const fileResults = await this.validateFile(file);
      if (fileResults.issues.length > 0) {
        results.push(fileResults);
      }
    }
    
    return results;
  }
  
  private async validateFile(filePath: string): Promise<ValidationResult> {
    const content = await fs.readFile(filePath, 'utf-8');
    const lines = content.split('\n');
    const issues: ValidationResult['issues'] = [];
    
    // Check for broken internal links
    const internalLinks = this.extractInternalLinks(content);
    for (const link of internalLinks) {
      const targetPath = path.resolve(path.dirname(filePath), link);
      try {
        await fs.access(targetPath);
      } catch {
        issues.push({
          type: 'broken-link',
          message: `Broken internal link: ${link}`
        });
      }
    }
    
    // Check for missing table of contents in long documents
    if (lines.length > 100 && !content.includes('## Table of Contents')) {
      issues.push({
        type: 'missing-toc',
        message: 'Long document missing table of contents'
      });
    }
    
    // Check for outdated "Last Updated" timestamps
    const lastUpdatedMatch = content.match(/Last Updated: ([\d-]+)/);
    if (lastUpdatedMatch) {
      const lastUpdated = new Date(lastUpdatedMatch[1]);
      const oneMonthAgo = new Date();
      oneMonthAgo.setMonth(oneMonthAgo.getMonth() - 1);
      
      if (lastUpdated < oneMonthAgo) {
        issues.push({
          type: 'outdated-info',
          message: `Documentation may be outdated (last updated: ${lastUpdatedMatch[1]})`
        });
      }
    }
    
    return {
      file: filePath,
      issues
    };
  }
  
  private extractInternalLinks(content: string): string[] {
    const linkRegex = /\[([^\]]+)\]\(([^)]+)\)/g;
    const links: string[] = [];
    let match;
    
    while ((match = linkRegex.exec(content)) !== null) {
      const url = match[2];
      // Internal links (not starting with http/https/mailto)
      if (!url.startsWith('http') && !url.startsWith('mailto:') && !url.startsWith('#')) {
        links.push(url);
      }
    }
    
    return links;
  }
}
```

## GitHub Actions Workflow

```yaml
# .github/workflows/documentation.yml
name: Documentation

on:
  push:
    branches: [main]
    paths: 
      - 'docs/**'
      - 'apps/backend/src/trpc/**'
      - 'apps/mobile/src/components/**'
  pull_request:
    paths:
      - 'docs/**'
  schedule:
    # Run weekly to check for outdated docs
    - cron: '0 0 * * 0'

jobs:
  generate-docs:
    runs-on: ubuntu-latest
    
    steps:
    - uses: actions/checkout@v4
    
    - name: Setup Node.js
      uses: actions/setup-node@v4
      with:
        node-version: '20'
        cache: 'yarn'
    
    - name: Install dependencies
      run: yarn install --frozen-lockfile
    
    - name: Generate API documentation
      run: yarn docs:generate-api
    
    - name: Generate component documentation
      run: yarn docs:generate-components
    
    - name: Generate architecture diagrams
      run: yarn docs:generate-diagrams
    
    - name: Validate documentation
      run: yarn docs:validate
    
    - name: Check for documentation updates
      run: |
        if [[ `git status --porcelain` ]]; then
          echo "Documentation updates detected"
          git config --local user.email "action@github.com"
          git config --local user.name "GitHub Action"
          git add docs/
          git commit -m "docs: auto-update generated documentation"
          git push
        else
          echo "No documentation updates needed"
        fi

  validate-links:
    runs-on: ubuntu-latest
    
    steps:
    - uses: actions/checkout@v4
    
    - name: Validate internal links
      run: |
        # Check for broken internal links
        find docs -name "*.md" -exec markdown-link-check {} \;
    
    - name: Validate external links
      run: |
        # Check external links (allowed to fail)
        find docs -name "*.md" -exec markdown-link-check --config .markdown-link-check.json {} \; || true

  documentation-metrics:
    runs-on: ubuntu-latest
    
    steps:
    - uses: actions/checkout@v4
    
    - name: Calculate documentation metrics
      run: |
        echo "## Documentation Metrics" >> $GITHUB_STEP_SUMMARY
        echo "| Metric | Value |" >> $GITHUB_STEP_SUMMARY
        echo "|--------|-------|" >> $GITHUB_STEP_SUMMARY
        
        # Count documentation files
        DOC_COUNT=$(find docs -name "*.md" | wc -l)
        echo "| Total Docs | $DOC_COUNT |" >> $GITHUB_STEP_SUMMARY
        
        # Count words
        WORD_COUNT=$(find docs -name "*.md" -exec wc -w {} + | tail -1 | awk '{print $1}')
        echo "| Total Words | $WORD_COUNT |" >> $GITHUB_STEP_SUMMARY
        
        # Check coverage
        CODE_FILES=$(find apps -name "*.ts" -o -name "*.tsx" | wc -l)
        COMPONENT_DOCS=$(find docs -name "*component*" -o -name "*api*" | wc -l)
        COVERAGE=$((COMPONENT_DOCS * 100 / CODE_FILES))
        echo "| Documentation Coverage | $COVERAGE% |" >> $GITHUB_STEP_SUMMARY
```

## Package.json Scripts

```json
{
  "scripts": {
    "docs:generate": "concurrently \"yarn docs:generate-api\" \"yarn docs:generate-components\" \"yarn docs:generate-diagrams\"",
    "docs:generate-api": "tsx scripts/generate-api-docs.ts",
    "docs:generate-components": "tsx scripts/generate-component-docs.ts", 
    "docs:generate-diagrams": "tsx scripts/generate-architecture-diagrams.ts",
    "docs:validate": "tsx scripts/validate-docs.ts",
    "docs:serve": "docsify serve docs",
    "docs:build": "yarn docs:generate && yarn docs:validate",
    "docs:dev": "concurrently \"yarn docs:serve\" \"yarn docs:watch\"",
    "docs:watch": "nodemon --watch apps/backend/src/trpc --watch apps/mobile/src/components --ext ts,tsx --exec \"yarn docs:generate\""
  },
  "devDependencies": {
    "concurrently": "^8.2.2",
    "docsify-cli": "^4.4.4",
    "markdown-link-check": "^3.11.2",
    "nodemon": "^3.0.2",
    "@mermaid-js/mermaid-cli": "^10.6.1"
  }
}
```

## Configuration Files

### Docsify Configuration

```javascript
// docs/.docsify/config.js
window.$docsify = {
  name: 'Daydii Documentation',
  repo: 'https://github.com/daydii/mobile-app',
  loadSidebar: true,
  loadNavbar: true,
  subMaxLevel: 2,
  auto2top: true,
  search: {
    maxAge: 86400000, // 1 day
    paths: 'auto',
    placeholder: 'Search documentation...',
    noData: 'No results found',
    depth: 6
  },
  plugins: [
    function(hook, vm) {
      hook.beforeEach(function (html) {
        // Add last updated footer
        const lastUpdated = new Date().toISOString().split('T')[0];
        return html + `\n\n---\n*Last updated: ${lastUpdated}*`;
      });
    }
  ]
};
```

### Markdown Link Check Configuration

```json
{
  "ignorePatterns": [
    {
      "pattern": "^http://localhost"
    },
    {
      "pattern": "^https://api.daydii.com"
    }
  ],
  "timeout": "20s",
  "retryOn429": true,
  "retryCount": 3,
  "fallbackRetryDelay": "30s",
  "aliveStatusCodes": [200, 206]
}
```

## Usage

### Development Workflow

```bash
# Start documentation development server
yarn docs:dev

# Generate all documentation
yarn docs:generate

# Validate documentation
yarn docs:validate

# Build production documentation
yarn docs:build
```

### Automated Updates

The system automatically:

1. **Monitors changes** to API and component files
2. **Regenerates documentation** when code changes
3. **Validates links** and formatting
4. **Commits updates** to the repository
5. **Tracks metrics** on documentation coverage

### Manual Maintenance

Monthly tasks:
- Review and update outdated documentation
- Add new examples and use cases
- Improve documentation based on user feedback
- Update architecture diagrams for major changes