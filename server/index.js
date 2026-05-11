import { createReadStream, existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { imageTypes } from '../shared/catalog.js';
import {
  addDesigns,
  addIpCharacter,
  addProductImage,
  createPoll,
  designs,
  getDashboardStats,
  ipCharacters,
  normalizeStatus,
  polls,
  replaceDesign,
  submitVote,
  updateDesign
} from './data/mockData.js';
import { generateProductImage } from './services/imageService.js';
import { generateProductDesigns, identifyIpFromImage } from './services/llmService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const publicDir = path.join(rootDir, 'public');
const port = Number(process.env.PORT ?? 8787);

const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml'
};

function sendJson(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(data));
}

async function readJson(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const raw = Buffer.concat(chunks).toString('utf8');
  return raw ? JSON.parse(raw) : {};
}

function notFound(res) {
  sendJson(res, 404, { message: '未找到资源' });
}

async function handleApi(req, res, url) {
  const method = req.method ?? 'GET';
  const pathname = url.pathname;

  if (method === 'GET' && pathname === '/api/health') return sendJson(res, 200, { ok: true, mode: process.env.NODE_ENV ?? 'development' });
  if (method === 'GET' && pathname === '/api/catalog') return sendJson(res, 200, { imageTypes });
  if (method === 'GET' && pathname === '/api/dashboard') return sendJson(res, 200, getDashboardStats());
  if (method === 'GET' && pathname === '/api/ips') return sendJson(res, 200, ipCharacters);

  if (method === 'POST' && pathname === '/api/ips/identify') {
    const body = await readJson(req);
    return sendJson(res, 200, identifyIpFromImage(body.name ?? '新 IP'));
  }

  if (method === 'POST' && pathname === '/api/ips') {
    const body = await readJson(req);
    if (!body.name || !body.imageUrl) return sendJson(res, 400, { message: 'IP 名称和图片不能为空' });
    return sendJson(res, 201, addIpCharacter(body));
  }

  if (method === 'GET' && pathname === '/api/designs') {
    const ipId = url.searchParams.get('ipId');
    const category = url.searchParams.get('category');
    const status = url.searchParams.get('status');
    return sendJson(res, 200, designs.filter((design) => (!ipId || design.ipId === ipId) && (!category || design.category === category) && (!status || design.status === status)));
  }

  if (method === 'POST' && pathname === '/api/designs/generate') {
    const input = await readJson(req);
    const ip = ipCharacters.find((item) => item.id === input.ipId);
    if (!ip) return sendJson(res, 404, { message: '未找到 IP' });
    return sendJson(res, 201, addDesigns(generateProductDesigns(ip, input)));
  }

  const designImageMatch = pathname.match(/^\/api\/designs\/([^/]+)\/images$/);
  if (method === 'POST' && designImageMatch) {
    const design = designs.find((item) => item.id === designImageMatch[1]);
    if (!design) return sendJson(res, 404, { message: '未找到方案' });
    const body = await readJson(req);
    if (!imageTypes.includes(body.imageType)) return sendJson(res, 400, { message: '无效图片类型' });
    const image = await generateProductImage(design, body.imageType);
    return sendJson(res, 201, addProductImage(design.id, body.imageType, image.url, image.prompt));
  }

  const regenerateMatch = pathname.match(/^\/api\/designs\/([^/]+)\/regenerate$/);
  if (method === 'POST' && regenerateMatch) {
    const current = designs.find((design) => design.id === regenerateMatch[1]);
    if (!current) return sendJson(res, 404, { message: '未找到方案' });
    const ip = ipCharacters.find((item) => item.id === current.ipId);
    if (!ip) return sendJson(res, 404, { message: '未找到 IP' });
    const [generated] = generateProductDesigns(ip, { ipId: current.ipId, category: current.category, targetAudience: current.targetAudience, style: current.style, extraRequirements: '基于当前方案重新生成一个差异化版本' });
    return sendJson(res, 200, replaceDesign(current.id, { ...current, ...generated, id: current.id, images: current.images, status: '待筛选', createdAt: current.createdAt, updatedAt: new Date().toISOString() }));
  }

  const designMatch = pathname.match(/^\/api\/designs\/([^/]+)$/);
  if (method === 'PATCH' && designMatch) {
    const body = await readJson(req);
    if (body.status && !normalizeStatus(body.status)) return sendJson(res, 400, { message: '无效状态' });
    const updated = updateDesign(designMatch[1], body);
    return updated ? sendJson(res, 200, updated) : sendJson(res, 404, { message: '未找到方案' });
  }

  if (method === 'GET' && pathname === '/api/polls') return sendJson(res, 200, polls);

  if (method === 'POST' && pathname === '/api/polls') {
    const body = await readJson(req);
    if (!body.title || !body.designIds?.length) return sendJson(res, 400, { message: '投票标题和方案不能为空' });
    return sendJson(res, 201, createPoll(body.title, body.designIds));
  }

  const voteMatch = pathname.match(/^\/api\/polls\/([^/]+)\/vote$/);
  if (method === 'POST' && voteMatch) {
    const body = await readJson(req);
    const poll = submitVote(voteMatch[1], body);
    return poll ? sendJson(res, 200, poll) : sendJson(res, 404, { message: '未找到投票或方案' });
  }

  return notFound(res);
}

function sendStatic(res, filePath) {
  const extension = path.extname(filePath);
  res.writeHead(200, { 'Content-Type': mimeTypes[extension] ?? 'application/octet-stream' });
  createReadStream(filePath).pipe(res);
}

async function handleStatic(_req, res, url) {
  const safePath = path.normalize(decodeURIComponent(url.pathname)).replace(/^\/+/, '');
  const baseDir = safePath.startsWith('shared/') ? rootDir : publicDir;
  const requestedPath = path.join(baseDir, safePath.startsWith('shared/') ? safePath : safePath || 'index.html');
  const resolvedPath = existsSync(requestedPath) && !requestedPath.endsWith(path.sep) ? requestedPath : path.join(publicDir, 'index.html');
  if (!resolvedPath.startsWith(rootDir)) return notFound(res);
  sendStatic(res, resolvedPath);
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', `http://${req.headers.host ?? 'localhost'}`);
  try {
    if (url.pathname.startsWith('/api/')) await handleApi(req, res, url);
    else await handleStatic(req, res, url);
  } catch (error) {
    sendJson(res, 500, { message: error instanceof Error ? error.message : '服务端错误' });
  }
});

await readFile(path.join(publicDir, 'index.html'), 'utf8');
server.listen(port, () => console.log(`AI IP 衍生品设计平台已启动：http://localhost:${port}`));
