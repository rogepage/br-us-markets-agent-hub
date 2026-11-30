import fs from 'fs';
import path from 'path';
import type { KnowledgeItem, RawFaqJsonItem } from '../../../domain/entities/knowledge-item';
import type { MarketScope } from '../../../domain/value-objects/market-scope';

const DIRECTORY_MARKET_MAP: Record<string, MarketScope> = {
  br_market: 'BR',
  us_market: 'US',
  shared: 'SHARED',
};

function parseRawFaqObject(
  raw: RawFaqJsonItem,
  defaultMarket: MarketScope,
  relativeSourceFile: string,
  fallbackIndex: number
): KnowledgeItem | null {
  const question = (raw.pergunta ?? raw.question ?? '').trim();
  const answer = (raw.resposta ?? raw.answer ?? '').trim();
  if (!question || !answer) {
    return null;
  }

  const variations = raw.variações ?? raw.variacoes ?? raw.variations ?? [];
  const market: MarketScope = raw.market ?? defaultMarket;
  const topic = (
    raw.topic ??
    path.basename(relativeSourceFile, path.extname(relativeSourceFile))
  ).trim();
  const id = (raw.id ?? `${market.toLowerCase()}_${fallbackIndex}`).trim();
  const tags = raw.tags ?? [];

  return Object.freeze({
    id,
    market,
    topic,
    question,
    variations: Object.freeze([...variations]),
    answer,
    tags: Object.freeze([...tags]),
    sourceFile: relativeSourceFile,
  });
}

function extractItemsFromJsonValue(
  parsed: unknown,
  defaultMarket: MarketScope,
  relativeSourceFile: string
): KnowledgeItem[] {
  const results: KnowledgeItem[] = [];

  if (Array.isArray(parsed)) {
    parsed.forEach((entry, idx) => {
      if (entry && typeof entry === 'object') {
        const item = parseRawFaqObject(
          entry as RawFaqJsonItem,
          defaultMarket,
          relativeSourceFile,
          idx + 1
        );
        if (item) {
          results.push(item);
        }
      }
    });
    return results;
  }

  if (parsed && typeof parsed === 'object') {
    const obj = parsed as Record<string, unknown>;
    if ('pergunta' in obj || 'question' in obj) {
      const single = parseRawFaqObject(
        obj as unknown as RawFaqJsonItem,
        defaultMarket,
        relativeSourceFile,
        1
      );
      if (single) {
        results.push(single);
      }
      return results;
    }

    for (const value of Object.values(obj)) {
      if (Array.isArray(value)) {
        value.forEach((entry, idx) => {
          if (entry && typeof entry === 'object') {
            const item = parseRawFaqObject(
              entry as RawFaqJsonItem,
              defaultMarket,
              relativeSourceFile,
              idx + 1
            );
            if (item) {
              results.push(item);
            }
          }
        });
      }
    }
  }

  return results;
}

function parseMarkdownFile(
  content: string,
  defaultMarket: MarketScope,
  relativeSourceFile: string
): KnowledgeItem[] {
  // Remove o título principal H1 (# ...) caso exista antes da primeira seção H2 (## ...)
  const normalized = content.replace(/^#\s+[^\n]+\n*/m, '').trim();
  const sections = normalized
    .split(/^##\s+/m)
    .map((s) => s.trim())
    .filter(Boolean);

  return sections.map((section, idx) => {
    const lines = section.split('\n');
    const title = lines[0].replace(/^#+\s*/, '').trim();
    const restLines = lines.slice(1);

    let tags: string[] = [];
    const bodyLines: string[] = [];
    for (const line of restLines) {
      const tagMatch = line.match(/^Tags:\s*(.+)$/i);
      if (tagMatch) {
        tags = tagMatch[1]
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean);
      } else {
        bodyLines.push(line);
      }
    }

    const body = bodyLines.join('\n').trim() || section;
    const baseName = path.basename(relativeSourceFile, '.md');
    const rootPrefix = relativeSourceFile.startsWith('rag/') ? 'rag_' : '';

    return Object.freeze({
      id: `${rootPrefix}${defaultMarket.toLowerCase()}_md_${baseName}_${idx + 1}`,
      market: defaultMarket,
      topic: title,
      question: title,
      variations: Object.freeze([]),
      answer: body,
      tags: Object.freeze(tags),
      sourceFile: relativeSourceFile,
    });
  });
}

function loadFromDirectoryRoot(
  rootFolderName: string,
  rootDir: string
): KnowledgeItem[] {
  if (!fs.existsSync(rootDir)) {
    return [];
  }

  const loaded: KnowledgeItem[] = [];

  // 1. Subpastas tipadas por mercado (br_market, us_market, shared)
  for (const [subDir, marketScope] of Object.entries(DIRECTORY_MARKET_MAP)) {
    const fullSubDir = path.join(rootDir, subDir);
    if (!fs.existsSync(fullSubDir)) {
      continue;
    }

    const entries = fs.readdirSync(fullSubDir, { withFileTypes: true });
    for (const entry of entries) {
      if (!entry.isFile()) {
        continue;
      }

      const fullPath = path.join(fullSubDir, entry.name);
      const relativeSourceFile = path.posix.join(rootFolderName, subDir, entry.name);

      if (entry.name.endsWith('.json')) {
        const rawText = fs.readFileSync(fullPath, 'utf-8');
        const parsed = JSON.parse(rawText) as unknown;
        loaded.push(...extractItemsFromJsonValue(parsed, marketScope, relativeSourceFile));
      } else if (entry.name.endsWith('.md')) {
        const rawMd = fs.readFileSync(fullPath, 'utf-8');
        loaded.push(...parseMarkdownFile(rawMd, marketScope, relativeSourceFile));
      }
    }
  }

  // 2. Arquivos soltos na raiz da pasta (ex.: rag/*.md ou rag/*.json), tratados como SHARED
  const rootEntries = fs.readdirSync(rootDir, { withFileTypes: true });
  for (const entry of rootEntries) {
    if (!entry.isFile()) {
      continue;
    }
    const fullPath = path.join(rootDir, entry.name);
    const relativeSourceFile = path.posix.join(rootFolderName, entry.name);

    if (entry.name.endsWith('.json')) {
      const rawText = fs.readFileSync(fullPath, 'utf-8');
      const parsed = JSON.parse(rawText) as unknown;
      loaded.push(...extractItemsFromJsonValue(parsed, 'SHARED', relativeSourceFile));
    } else if (entry.name.endsWith('.md')) {
      const rawMd = fs.readFileSync(fullPath, 'utf-8');
      loaded.push(...parseMarkdownFile(rawMd, 'SHARED', relativeSourceFile));
    }
  }

  return loaded;
}

export function loadKnowledgeItemsFromDisk(baseDataDir?: string): KnowledgeItem[] {
  if (baseDataDir) {
    return loadFromDirectoryRoot(path.basename(baseDataDir), baseDataDir);
  }

  const cwd = process.cwd();
  const dataItems = loadFromDirectoryRoot('data', path.join(cwd, 'data'));
  const ragItems = loadFromDirectoryRoot('rag', path.join(cwd, 'rag'));

  return [...dataItems, ...ragItems];
}
