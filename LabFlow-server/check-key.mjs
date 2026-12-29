import { loadEnvFile } from "node:process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));

try {
  loadEnvFile(path.join(here, ".env"));
} catch {
  console.error("未找到 LabFlow-server/.env，请先复制 .env.example 并填写 ZAI_API_KEY。");
  process.exit(1);
}

const apiKey = (process.env.ZAI_API_KEY || "").trim();

if (!apiKey) {
  console.error("还没有填写 ZAI_API_KEY。");
  console.error("请打开 LabFlow-server/.env，把智谱 API Key 填到 ZAI_API_KEY= 后面，再运行本脚本。");
  process.exit(1);
}

const baseUrl = (process.env.BIGMODEL_BASE_URL || "https://open.bigmodel.cn/api/paas/v4/").replace(/\/?$/, "/");
const model = process.env.BIGMODEL_TEXT_MODEL || "glm-4.7-flash";

try {
  const response = await fetch(`${baseUrl}chat/completions`, {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${apiKey}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: "system", content: "你是一个连接测试助手。" },
        { role: "user", content: "请只回复：连接成功" }
      ],
      temperature: 0.1,
      max_tokens: 32,
      stream: false,
      thinking: { type: "disabled" }
    }),
    signal: AbortSignal.timeout(60000)
  });

  const text = await response.text();

  if (!response.ok) {
    console.error(`调用失败：HTTP ${response.status}`);
    console.error(text.slice(0, 1500));
    process.exit(1);
  }

  let data;
  try {
    data = JSON.parse(text);
  } catch {
    console.error("接口返回了非 JSON 内容：");
    console.error(text.slice(0, 1500));
    process.exit(1);
  }

  const content = data?.choices?.[0]?.message?.content;
  console.log("API 已连通。模型回复：");
  console.log(typeof content === "string" ? content : JSON.stringify(content));
  console.log(`模型：${model}`);
} catch (error) {
  console.error("请求没有完成：", error?.message || error);
  process.exit(1);
}
