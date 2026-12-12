import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const SRC = path.join(ROOT, 'src');

const runCmd = (cmd) => {
  execSync(cmd, { cwd: ROOT, stdio: 'inherit' });
};

const walkFiles = (dir, out = []) => {
  if (!existsSync(dir)) return out;
  for (const entry of readdirSync(dir)) {
    const full = path.join(dir, entry);
    const st = statSync(full);
    if (st.isDirectory()) {
      walkFiles(full, out);
    } else if (/\.(js|jsx)$/.test(entry)) {
      out.push(full);
    }
  }
  return out;
};

/**
 * Gate G4: Kiểm tra cấu trúc thư mục & quy tắc import (N8, T1, T3, T4):
 * - Mọi folder con của src/app/tabs/ phải có index.jsx
 * - src/components/** cấm import @/app/** hoặc ../app/**
 * - src/app/tabs/<A>/** cấm import tab khác hoặc @/app/tabs/**
 * - Cấm deep-import vào internal của src/components/business/<name>/*
 * - Cấm import axios ngoài src/services/gateway.js (trừ file test & vendor.js)
 */
const runGateG4 = () => {
  const violations = [];

  // 1. Mọi folder con của src/app/tabs/ phải có index.jsx
  const tabsDir = path.join(SRC, 'app', 'tabs');
  if (existsSync(tabsDir)) {
    for (const entry of readdirSync(tabsDir)) {
      const full = path.join(tabsDir, entry);
      if (statSync(full).isDirectory()) {
        const publicApi = path.join(full, 'index.jsx');
        if (!existsSync(publicApi)) {
          violations.push(`Tab folder thiếu public API index.jsx: src/app/tabs/${entry}`);
        }
      }
    }
  }

  // 2. Quét import toàn bộ src/
  const files = walkFiles(SRC);
  const importRegex = /(?:import|export)\s+(?:[\s\S]*?\s+from\s+)?['"]([^'"]+)['"]/g;

  for (const file of files) {
    const rel = path.relative(ROOT, file).replace(/\\/g, '/');
    const content = readFileSync(file, 'utf8');
    const isTest = /\.test\.(js|jsx)$/.test(rel);

    let match;
    while ((match = importRegex.exec(content)) !== null) {
      const spec = match[1];

      // T3: src/components/** cấm import src/app/**
      if (rel.startsWith('src/components/') && /^(@\/app|@app|\.\.\/.*app\/)/.test(spec)) {
        violations.push(`[T3] ${rel} cấm import "${spec}"`);
      }

      // T1/N8: src/app/tabs/<tab>/** cấm import tab khác
      if (/^src\/app\/tabs\/[^/]+\//.test(rel)) {
        if (/^(@\/app\/tabs|@app\/tabs|\.\.\/[^/]+\/|\.\.\/index)/.test(spec)) {
          violations.push(`[T1/N8] ${rel} cấm import tab khác "${spec}"`);
        }
      }

      // T4: cấm deep-import vào internal của components/business/<name>/*
      if (/^(@\/|@)components\/business\/[^/]+\/.+/.test(spec)) {
        violations.push(`[T4] ${rel} cấm deep-import "${spec}"`);
      }

      // N1: cấm import axios ngoài gateway.js, vendor.js, và file test
      if (
        spec === 'axios' &&
        !isTest &&
        rel !== 'src/services/gateway.js' &&
        rel !== 'src/vendor.js'
      ) {
        violations.push(`[N1] ${rel} cấm import axios trực tiếp; phải dùng callService()`);
      }
    }
  }

  if (violations.length > 0) {
    throw new Error(`Gate G4 thất bại:\n- ${violations.join('\n- ')}`);
  }
};

const storyId = process.argv[2] || null;
const report = {
  storyId,
  timestamp: new Date().toISOString(),
  gates: {},
};

const steps = [
  { id: 'G0', name: 'ESLint (max-warnings 0)', fn: () => runCmd('npm run lint') },
  {
    id: 'G1',
    name: 'Build LOCAL + EMBED',
    fn: () => {
      runCmd('npm run build');
      runCmd('npm run build:embed');
    },
  },
  { id: 'G2', name: 'Unit tests (Vitest)', fn: () => runCmd('npm run test') },
  { id: 'G4', name: 'Structure & N8 import guard', fn: runGateG4 },
];

let failed = false;
for (const step of steps) {
  console.log(`\n=== Running ${step.id}: ${step.name} ===`);
  try {
    step.fn();
    report.gates[step.id] = { status: 'PASS' };
    console.log(`[PASS] ${step.id}`);
  } catch (err) {
    failed = true;
    report.gates[step.id] = { status: 'FAIL', error: err instanceof Error ? err.message : String(err) };
    console.error(`[FAIL] ${step.id}:`, report.gates[step.id].error);
    break;
  }
}

if (storyId) {
  const storyDir = path.join(ROOT, '.ai', 'stories', storyId);
  mkdirSync(storyDir, { recursive: true });
  writeFileSync(path.join(storyDir, 'gates.json'), `${JSON.stringify(report, null, 2)}\n`, 'utf8');
  console.log(`\nSaved gate report to .ai/stories/${storyId}/gates.json`);
}

if (failed) {
  process.exit(1);
}
