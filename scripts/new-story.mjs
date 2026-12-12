import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const storyId = process.argv[2];
if (!storyId) {
  console.error('Cách dùng: npm run new:story <STORY_ID>');
  process.exit(1);
}

const storyDir = path.join(ROOT, '.ai', 'stories', storyId);
mkdirSync(storyDir, { recursive: true });

const storyFile = path.join(storyDir, 'story.md');
if (!existsSync(storyFile)) {
  writeFileSync(
    storyFile,
    `# Story ${storyId}\n\n## Mục tiêu\n- ...\n\n## Phạm vi tab / shared\n- Tab:\n- Shared:\n\n## Acceptance Criteria\n- [ ] npm run lint pass (0 warning)\n- [ ] npm run test pass\n- [ ] npm run build:embed pass\n- [ ] npm run gate:story ${storyId} pass\n`,
    'utf8'
  );
  console.log(`Đã tạo .ai/stories/${storyId}/story.md`);
} else {
  console.log(`Story ${storyId} đã tồn tại tại .ai/stories/${storyId}/story.md`);
}
