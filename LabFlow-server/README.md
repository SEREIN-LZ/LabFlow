# LabFlow-server

LabFlow 的本地模型代理与静态站点服务。这个目录不在前端站点 `LabFlow/` 中，`.env` 不会暴露给浏览器。

## 启动

先完成 `.env` 配置，然后运行：

```bash
node server.mjs
```

或双击 `start-labflow.cmd`。默认打开：

```text
http://127.0.0.1:4174/
```

## 模型配置

1. 在智谱开放平台创建 API Key：<https://bigmodel.cn/usercenter/proj-mgmt/apikeys>
2. 双击 `open-env.cmd`，或直接用记事本打开 `.env`
3. 把 Key 填到 `ZAI_API_KEY=` 后面，保存
4. 双击 `check-key.cmd`，或运行 `node check-key.mjs`

当前配置：

- 主模型：`glm-4.7-flash`（免费文本模型）
- 备用：`glm-4.5-flash`、`glm-4-flash-250414`
- 当主模型 429/5xx 时，服务会自动尝试备用模型

## 真实解析链路

```text
PDF 上传 → 本地 pdftotext 提取文本 → GLM 结构化抽取 → 前端本地匹配库存/设备 → SOP 页面
```

- `POST /api/parse` 接收 PDF 二进制
- 需要系统安装 Poppler 的 `pdftotext` 命令；当前机器已安装
- 支持文本层 PDF；扫描版 PDF 暂时不支持 OCR
- 浏览器会把解析结果保存在本地 `localStorage`（最多 12 条），供“最近解析”重新打开；LabFlow-server 本身不保存论文或解析结果

## 安全

不要提交 `.env`，不要把 Key 发到对话、截图或前端代码里。后续接入的本地服务会从 `.env` 读取 Key，浏览器只调用本地接口。
