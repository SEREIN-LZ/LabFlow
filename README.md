# LabFlow

**从论文，到实验台。**

LabFlow 是一个把生物医学论文方法转化为可执行实验方案的网页工具，支持本地运行与在线使用。上传论文 PDF 后，它会把文献中的实验参数整理成 SOP，并对照实验室库存、设备与实验周期条件给出本地化建议、风险提示和时间轴。

**线上地址：** <https://labflow.poteto.best> · **产品介绍页：** <https://labflow.poteto.best/about.html>

![LabFlow 首页](LabFlow/screenshots/final-home.png)

## 核心能力

- 上传 PDF，调用免费模型抽取实验方案
- 步骤、参数与原文引句逐项溯源
- 上传 XLSX / CSV / TSV 实验室库存表，或在浏览器内编辑设备、周期与补充限制
- 本地匹配库存、替代方案、设备冲突与周期超限
- 保留最近 12 条本地解析历史，刷新不丢失
- 导出独立的 A4 报告，包含完整步骤、试剂表、注意事项、实验室条件与执行前检查清单

导出报告示例：[labflow-report-sample.pdf](LabFlow/screenshots/labflow-report-sample.pdf)

## 目录结构

```text
.
├── LabFlow/          # 前端页面、样式、脚本、vendor 与截图
├── LabFlow-server/   # 本地 Node 服务：静态站点 + PDF 解析 + 模型代理
└── LICENSE
```

## 快速开始

环境要求：

- Node.js 18+
- Poppler 的 `pdftotext` 命令（用于文本层 PDF 提取）

启动：

```bash
cd LabFlow-server
node server.mjs
```

Windows 也可以直接双击 `LabFlow-server/start-labflow.cmd`。默认地址：

```text
http://127.0.0.1:4174/
```

## 部署

仓库包含 `Dockerfile`、`poteto.json` 与 `.dockerignore`，可直接用于 Poteto Dockerfile 构建。镜像会安装 Poppler（提供 `pdftotext`）并在容器内启动 `LabFlow-server`；运行环境需要设置 `ZAI_API_KEY`，并允许出站访问智谱 API。

当前线上版本使用 Poteto 南京区域（`region: nanjing`），固定地址为 <https://labflow.poteto.best>。`poteto.json` 配置了 `/api/health` 健康检查和 `outbound_network: web`。

## 配置模型

1. 在智谱开放平台创建 API Key：<https://bigmodel.cn/usercenter/proj-mgmt/apikeys>
2. 复制 `LabFlow-server/.env.example` 为 `LabFlow-server/.env`
3. 填写 `ZAI_API_KEY=`
4. 运行 `node LabFlow-server/check-key.mjs` 验证连接

当前主模型为 `glm-4.7-flash`，备用模型为 `glm-4.5-flash` 与 `glm-4-flash-250414`。主模型限流或不可用时，服务会自动切换。

## 实现状态

真实 PDF 文本层解析已经接通，但项目仍处于早期版本，不代表生产级精度。模型可能漏掉实验细节或误读单位；所有模型输出都会提示回到原文核实，执行前必须人工复核。

- 扫描版 PDF 暂不支持 OCR
- 实验流程图与图表暂未接入视觉模型
- 解析历史仅保存在当前浏览器，不跨设备同步
- 论文文本会发送给模型服务；库存、设备、周期与备注不会上传

## 更多文档

- [LabFlow 产品介绍页](LabFlow/about.html)
- [LabFlow 前端说明](LabFlow/README.md)
- [LabFlow-server 说明](LabFlow-server/README.md)

## 安全

不要提交 `.env`，不要把 API Key 写进前端代码、截图或 Issue。
