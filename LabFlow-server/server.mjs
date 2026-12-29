import http from "node:http";
import fs from "node:fs";
import fsp from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";
import { loadEnvFile } from "node:process";

const execFileAsync = promisify(execFile);
const HERE = path.dirname(fileURLToPath(import.meta.url));

try {
  loadEnvFile(path.join(HERE, ".env"));
} catch {
  // The server can still serve the UI; /api/parse will explain the missing key.
}

const PORT = Number(process.env.PORT || 4174);
const HOST = process.env.HOST || "127.0.0.1";
const STATIC_ROOT = path.resolve(HERE, "..", "LabFlow");
const MAX_UPLOAD_BYTES = 30 * 1024 * 1024;
const MAX_MODEL_CHARS = 180000;
const API_KEY = (process.env.ZAI_API_KEY || "").trim();
const BASE_URL = (process.env.BIGMODEL_BASE_URL || "https://open.bigmodel.cn/api/paas/v4/").replace(/\/?$/, "/");
const TEXT_MODEL = process.env.BIGMODEL_TEXT_MODEL || "glm-4.7-flash";
const FALLBACK_MODELS = (process.env.BIGMODEL_FALLBACK_MODELS || "glm-4.5-flash,glm-4-flash-250414")
  .split(",")
  .map((name) => name.trim())
  .filter(Boolean);
const MODEL_CANDIDATES = [...new Set([TEXT_MODEL, ...FALLBACK_MODELS])];

const EQUIPMENT_OPTIONS = [
  "CO₂ 培养箱",
  "三气培养箱",
  "恒温培养箱",
  "生物安全柜",
  "超净工作台",
  "恒温摇床",
  "水浴锅",
  "金属浴",
  "台式离心机",
  "高速离心机",
  "超速离心机",
  "微量离心机",
  "涡旋混匀仪",
  "组织匀浆仪",
  "超声波破碎仪",
  "自动细胞计数仪",
  "PCR 仪",
  "荧光定量 PCR 仪",
  "核酸提取仪",
  "电泳仪",
  "凝胶成像仪",
  "酶标仪",
  "化学发光成像仪",
  "微量分光光度计",
  "生物分析仪",
  "流式细胞仪",
  "质谱仪",
  "倒置显微镜",
  "正置显微镜",
  "荧光显微镜",
  "共聚焦显微镜",
  "活细胞成像仪",
  "高内涵成像系统",
  "超分辨显微镜",
  "石蜡切片机",
  "冷冻切片机",
  "高压灭菌锅",
  "制冰机",
  "纯水系统",
  "分析天平",
  "pH 计",
  "磁力搅拌器",
  "旋转蒸发仪",
  "冷冻干燥机",
  "层析系统",
  "移液工作站",
  "Chromium X",
  "NovaSeq 6000",
  "测序仪",
  "液氮罐",
  "生物反应器",
  "微流控平台",
  "单细胞分选仪",
  "小动物活体成像系统"
];

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".txt": "text/plain; charset=utf-8",
  ".pdf": "application/pdf",
  ".xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ".csv": "text/csv; charset=utf-8"
};

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(body),
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff"
  });
  res.end(body);
}

function sendError(res, status, message) {
  sendJson(res, status, { error: message });
}

function readRawBody(req, limit) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;

    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > limit) {
        reject(new HttpError(413, `PDF 超过 ${Math.round(limit / 1024 / 1024)} MB 限制。`));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });

    req.on("end", () => resolve(Buffer.concat(chunks)));
    req.on("error", reject);
  });
}

function cleanText(value, fallback = "") {
  return typeof value === "string" ? value.trim() : value == null ? fallback : String(value).trim();
}

function toNumber(value, fallback) {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

function parseDurationDays(duration, fallback = 1) {
  const text = cleanText(duration);
  if (!text) return fallback;

  const dayMatch = text.match(/(\d+(?:\.\d+)?)\s*(?:天|days?|d\b)/i);
  if (dayMatch) return Math.max(0.25, Number(dayMatch[1]));

  const weekMatch = text.match(/(\d+(?:\.\d+)?)\s*(?:周|weeks?|w\b)/i);
  if (weekMatch) return Math.max(0.25, Number(weekMatch[1]) * 7);

  const hourMatch = text.match(/(\d+(?:\.\d+)?)\s*(?:小时|h\b|hrs?|hours?)/i);
  if (hourMatch) return Math.max(0.25, Number(hourMatch[1]) / 24);

  const minuteMatch = text.match(/(\d+(?:\.\d+)?)\s*(?:分钟|min\b|mins?|minutes?)/i);
  if (minuteMatch) return Math.max(0.25, Number(minuteMatch[1]) / 1440);

  return fallback;
}

function stripPageNoise(page) {
  return page
    .replace(/\r/g, "")
    .split("\n")
    .map((line) => line.replace(/[ \t]+/g, " ").trimEnd())
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function buildModelText(rawText) {
  const pages = rawText.split("\f").map(stripPageNoise);
  const marked = pages
    .map((page, index) => `[[PAGE ${index + 1}]]\n${page}`)
    .join("\n\n")
    .trim();

  if (marked.length <= MAX_MODEL_CHARS) {
    return { text: marked, pageCount: pages.length, originalChars: marked.length, truncated: false };
  }

  const methodsMatch = /(?:^|\n)[^\n]{0,80}(?:Materials?\s+and\s+Methods?|Methods?\s+and\s+Materials?|Experimental\s+Procedures?|STAR\s+Methods?|Methods?)\b[^\n]{0,80}(?:\n|$)/i.exec(marked);
  const head = marked.slice(0, 24000);
  if (methodsMatch && methodsMatch.index > head.length) {
    const remaining = Math.max(1000, MAX_MODEL_CHARS - head.length - 80);
    const body = marked.slice(methodsMatch.index, methodsMatch.index + remaining);
    return {
      text: `${head}\n\n[... 中间部分已省略 ...]\n\n${body}`,
      pageCount: pages.length,
      originalChars: marked.length,
      truncated: true
    };
  }

  return {
    text: marked.slice(0, MAX_MODEL_CHARS),
    pageCount: pages.length,
    originalChars: marked.length,
    truncated: true
  };
}

async function extractPdfText(buffer) {
  const tempDir = await fsp.mkdtemp(path.join(os.tmpdir(), "labflow-"));
  const pdfPath = path.join(tempDir, "paper.pdf");

  try {
    await fsp.writeFile(pdfPath, buffer);

    let stdout;
    try {
      const result = await execFileAsync(
        process.env.PDFTOTEXT_PATH || "pdftotext",
        ["-layout", "-enc", "UTF-8", pdfPath, "-"],
        {
          maxBuffer: 64 * 1024 * 1024,
          timeout: 90000,
          windowsHide: true,
          encoding: "utf8"
        }
      );
      stdout = result.stdout;
    } catch (error) {
      if (error?.code === "ENOENT") {
        throw new HttpError(503, "服务器没有找到 pdftotext，请先安装 Poppler 并确保它在 PATH 中。");
      }
      const detail = cleanText(error?.stderr || error?.message).slice(0, 500);
      if (detail) console.warn(`pdftotext failed: ${detail}`);
      throw new HttpError(422, "PDF 文本提取失败，请确认文件完整且为文本层 PDF。");
    }

    if (!stdout || !stdout.trim()) {
      throw new HttpError(422, "没有提取到论文文本。这可能是扫描版 PDF，当前文本模式暂不支持 OCR。");
    }

    return buildModelText(stdout);
  } finally {
    await fsp.rm(tempDir, { recursive: true, force: true }).catch(() => {});
  }
}

const SYSTEM_PROMPT = `你是一位严谨的生物医学实验方案编辑。你只根据用户提供的论文文本提取实验流程，不得补造原文中不存在的步骤、参数、试剂或设备。你只输出一个 JSON 对象，不输出解释、Markdown 或代码块。`;

function buildUserPrompt(paperText) {
  return `以下是一篇论文的文本，页码用 [[PAGE n]] 标记：

<paper>
${paperText}
</paper>

请先根据论文标题和摘要判断论文的核心实验目标，再提取实现该目标的一条端到端主流程。如果 Methods 包含多个相互独立的子方案，选择与论文核心结论最相关、从材料准备到结果验证的完整流程，不要只提取其中一个孤立的子步骤。如果没有单独的 Methods 章节，就从全文里的实验操作描述中提取。找不到时返回空 steps，不要编造。

只输出如下结构的 JSON 对象，字段必须齐全：

{
  "title": "中文实验方案名，简洁，不要写成论文标题",
  "paperTitle": "论文原始标题",
  "journal": "期刊名；无法判断则留空",
  "year": "年份；无法判断则留空",
  "duration": "中文实验周期，例如 3 天、6 小时",
  "durationDays": 3,
  "feasibility": 88,
  "equipment": ["从下面设备清单里选择的设备名"],
  "steps": [
    {
      "title": "中文步骤名，20 字以内",
      "day": "例如 Day 0 或 第 1 天",
      "duration": "例如 30 分钟",
      "critical": false,
      "summary": "中文操作摘要，1-2 句，必须可执行",
      "details": [
        {"label": "关键参数名", "value": "具体值"},
        {"label": "关键参数名", "value": "具体值"}
      ],
      "source": "原文 p.4 · Methods",
      "quote": "从论文文本中逐字摘录的英文原句；找不到就留空"
    }
  ],
  "reagents": [
    {"name": "试剂或耗材名", "detail": "浓度/用量/货号等原文信息"}
  ],
  "cautions": [
    {"text": "中文注意事项", "source": "原文 p.5 · Methods"}
  ]
}

要求：
- 4 到 10 个步骤；每个步骤 2 到 3 个 details。
- quote 必须是下面 <paper> 中真实出现的英文原句，不能翻译或改写；定位不到就留空。
- 没有明确页码时，source 可以写“原文 Methods”。
- reagents 提取 5 到 12 项，name 保留论文中的常见写法，不要编造。
- cautions 提取 1 到 4 条，focus 在失败风险、关键条件、操作顺序。
- equipment 只能从下面的清单中选择；没有就返回 []：
${JSON.stringify(EQUIPMENT_OPTIONS)}
- feasibility 是只根据论文方法本身（不考虑实验室库存）的 0-100 分评估；方法完整、步骤清晰时高分。
- durationDays 用数字，不能确定时按 duration 估算。
- 只输出 JSON。`;
}

function normalizeProtocol(raw, model = TEXT_MODEL) {
  const source = raw && typeof raw === "object" ? raw : {};
  const stepsSource = Array.isArray(source.steps) ? source.steps : [];

  const steps = stepsSource
    .slice(0, 14)
    .map((step, index) => {
      const details = Array.isArray(step?.details)
        ? step.details
            .map((detail) => ({
              label: cleanText(detail?.label),
              value: cleanText(detail?.value)
            }))
            .filter((detail) => detail.label && detail.value)
            .slice(0, 4)
        : [];

      const quote = cleanText(step?.quote);
      const source = cleanText(step?.source) || (quote ? "原文 Methods" : "");

      return {
        title: cleanText(step?.title) || `步骤 ${index + 1}`,
        day: cleanText(step?.day) || `步骤 ${index + 1}`,
        duration: cleanText(step?.duration),
        critical: step?.critical === true || step?.critical === "true",
        summary: cleanText(step?.summary) || cleanText(step?.description),
        details,
        source,
        quote
      };
    })
    .filter((step) => step.title || step.summary);

  if (!steps.length) {
    throw new HttpError(422, "模型没有在论文中识别出实验步骤。请换一篇 Methods 更完整、文本层的 PDF，或稍后重试。");
  }

  const reagents = Array.isArray(source.reagents)
    ? source.reagents
        .map((reagent) => {
          const name = cleanText(reagent?.name);
          if (!name) return null;
          return {
            name,
            status: "unknown",
            detail: cleanText(reagent?.detail) || "论文中未注明用量",
            suggestion: null
          };
        })
        .filter(Boolean)
        .slice(0, 20)
    : [];

  const cautions = Array.isArray(source.cautions)
    ? source.cautions
        .map((caution) => ({
          text: cleanText(caution?.text),
          source: cleanText(caution?.source) || "原文 Methods"
        }))
        .filter((caution) => caution.text)
        .slice(0, 6)
    : [];

  if (!cautions.length) {
    cautions.push({
      text: "该方案由模型从论文文本中提取，关键参数请回到原文核实后再执行。",
      source: "安全提示"
    });
  }

  const allowedEquipment = new Set(EQUIPMENT_OPTIONS);
  const equipment = Array.isArray(source.equipment)
    ? [...new Set(source.equipment.map(cleanText).filter((name) => allowedEquipment.has(name)))].slice(0, 12)
    : [];

  const duration = cleanText(source.duration) || "未注明";
  const durationDays = Math.max(
    0.25,
    toNumber(source.durationDays, parseDurationDays(duration, 1))
  );
  const feasibility = Math.max(0, Math.min(99, Math.round(toNumber(source.feasibility, 85))));

  return {
    id: `uploaded-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    origin: "uploaded",
    model,
    title: cleanText(source.title) || cleanText(source.paperTitle) || "文献实验方案",
    paperTitle: cleanText(source.paperTitle),
    journal: cleanText(source.journal),
    year: cleanText(source.year),
    duration,
    durationDays,
    feasibility,
    icon: "dna",
    status: "PDF 解析",
    tone: "good",
    equipment,
    steps,
    reagents,
    cautions
  };
}

function extractJson(text) {
  let candidate = cleanText(text);
  candidate = candidate
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  const first = candidate.indexOf("{");
  const last = candidate.lastIndexOf("}");
  if (first !== -1 && last > first) {
    candidate = candidate.slice(first, last + 1);
  }

  return JSON.parse(candidate);
}

function modelSupportsThinking(model) {
  return /^glm-(4\.[5-9]|5)/.test(model) || /^glm-4\.1\d/.test(model);
}

async function callModel(paperText) {
  if (!API_KEY) {
    throw new HttpError(503, "尚未配置智谱 API Key。请填写 LabFlow-server/.env 中的 ZAI_API_KEY，然后重启服务。");
  }

  const failures = [];

  for (const model of MODEL_CANDIDATES) {
    try {
      const payload = {
        model,
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: buildUserPrompt(paperText) }
        ],
        temperature: 0.1,
        top_p: 0.9,
        max_tokens: 8192,
        stream: false,
        do_sample: false
      };

      if (modelSupportsThinking(model)) {
        payload.thinking = { type: "disabled" };
      }

      const response = await fetch(`${BASE_URL}chat/completions`, {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${API_KEY}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(180000)
      });

      const text = await response.text();

      if (response.status === 429 || response.status >= 500) {
        failures.push(`${model}: HTTP ${response.status}`);
        console.warn(`Model ${model} unavailable: HTTP ${response.status}`);
        continue;
      }

      let data;
      try {
        data = JSON.parse(text);
      } catch {
        throw new HttpError(502, "模型服务返回了无法解析的响应。");
      }

      if (!response.ok) {
        const message = cleanText(data?.error?.message) || `模型服务调用失败（HTTP ${response.status}）。`;
        throw new HttpError(502, message);
      }

      const content = data?.choices?.[0]?.message?.content;
      const contentText = Array.isArray(content)
        ? content.map((item) => item?.text || "").join("")
        : content;

      if (!contentText) {
        throw new HttpError(502, "模型没有返回内容，可能触发了长度限制或内容安全策略。请重试。");
      }

      let parsed;
      try {
        parsed = extractJson(contentText);
      } catch {
        throw new HttpError(502, "模型返回的内容不是合法 JSON，请重试或换一篇论文。");
      }

      return {
        protocol: normalizeProtocol(parsed, model),
        usage: data?.usage || null,
        model
      };
    } catch (error) {
      if (error instanceof HttpError) throw error;
      failures.push(`${model}: ${cleanText(error?.message).slice(0, 160)}`);
    }
  }

  const suffix = failures.length ? `（${failures.join("；")}）` : "";
  throw new HttpError(503, `免费模型当前都在限流或暂时不可用，请稍后重试。${suffix}`);
}

async function handleParse(req, res) {
  const startedAt = Date.now();
  const contentType = cleanText(req.headers["content-type"]).toLowerCase();
  if (!contentType.startsWith("application/pdf")) {
    throw new HttpError(415, "请上传 PDF 文件。");
  }

  const pdfBuffer = await readRawBody(req, MAX_UPLOAD_BYTES);
  if (!pdfBuffer.length) {
    throw new HttpError(400, "没有收到 PDF 内容。");
  }

  const extracted = await extractPdfText(pdfBuffer);
  const result = await callModel(extracted.text);
  const protocol = result.protocol;

  console.log(
    `[parse] ${(pdfBuffer.length / 1024 / 1024).toFixed(1)} MB, ${extracted.pageCount} pages, `
    + `${result.model}, ${protocol.steps.length} steps, ${((Date.now() - startedAt) / 1000).toFixed(1)}s`
  );

  sendJson(res, 200, {
    protocol,
    meta: {
      pages: extracted.pageCount,
      chars: extracted.text.length,
      originalChars: extracted.originalChars,
      truncated: extracted.truncated,
      model: result.model,
      usage: result.usage
    }
  });
}

async function serveStatic(req, res) {
  const url = new URL(req.url, `http://${req.headers.host || "127.0.0.1"}`);
  let pathname;
  try {
    pathname = decodeURIComponent(url.pathname);
  } catch {
    sendError(res, 400, "请求路径无效。");
    return;
  }

  if (pathname === "/") pathname = "/index.html";
  const target = path.resolve(STATIC_ROOT, `.${pathname}`);

  if (!target.startsWith(STATIC_ROOT + path.sep)) {
    sendError(res, 403, "禁止访问。");
    return;
  }

  try {
    const stat = await fsp.stat(target);
    if (!stat.isFile()) {
      sendError(res, 404, "没有找到文件。");
      return;
    }

    const ext = path.extname(target).toLowerCase();
    res.writeHead(200, {
      "Content-Type": MIME[ext] || "application/octet-stream",
      "Content-Length": stat.size,
      "Cache-Control": "no-cache",
      "X-Content-Type-Options": "nosniff"
    });
    fs.createReadStream(target).pipe(res);
  } catch {
    sendError(res, 404, "没有找到文件。");
  }
}

const server = http.createServer(async (req, res) => {
  try {
    const pathname = new URL(req.url, `http://${req.headers.host || "127.0.0.1"}`).pathname;

    if (pathname === "/api/health" && req.method === "GET") {
      sendJson(res, 200, {
        ok: true,
        modelReady: Boolean(API_KEY),
        model: TEXT_MODEL,
        fallbackModels: FALLBACK_MODELS,
        textExtraction: "pdftotext"
      });
      return;
    }

    if (pathname === "/api/parse" && req.method === "POST") {
      await handleParse(req, res);
      return;
    }

    if (pathname.startsWith("/api/")) {
      sendError(res, 404, "API 不存在。");
      return;
    }

    if (req.method !== "GET" && req.method !== "HEAD") {
      sendError(res, 405, "只支持 GET 和 POST。");
      return;
    }

    await serveStatic(req, res);
  } catch (error) {
    const status = error instanceof HttpError ? error.status : 500;
    const message = error instanceof HttpError
      ? error.message
      : "服务器处理失败，请稍后重试。";

    if (!(error instanceof HttpError)) {
      console.error(error);
    }

    if (!res.headersSent) {
      sendError(res, status, message);
    } else {
      res.end();
    }
  }
});

server.listen(PORT, HOST, () => {
  const displayHost = HOST === "0.0.0.0" || HOST === "::" ? "127.0.0.1" : HOST;
  console.log(`LabFlow server: http://${displayHost}:${PORT}`);
  console.log(`Model: ${TEXT_MODEL}`);
  console.log(`API Key: ${API_KEY ? "configured" : "missing"}`);
});
