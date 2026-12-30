# LabFlow

**从论文，到实验台。**

LabFlow 是一个把生物医学论文方法转化为可执行实验方案的本地网页工具。上传论文后，工具会提取实验参数、生成 SOP，并对照实验室库存、设备与周期条件给出本地化建议和时间轴。

最终选定的视觉方向为 **C · 纸感 Paper**：白底、细线、方形圆角与黑色主按钮，蓝色只用于重点信息、链接与状态。页面顶部的风格切换器已按定稿要求移除。

## 打开方式

真实解析需要本地 Node 服务（同时提供页面与 `/api/parse`）：

```bash
cd LabFlow-server
node server.mjs
```

或双击 `LabFlow-server/start-labflow.cmd`。默认地址：

```text
http://127.0.0.1:4174/
```

首次使用前，在 `LabFlow-server/.env` 填写智谱 API Key，详见 [LabFlow-server/README.md](../LabFlow-server/README.md)。

只打开 [index.html](index.html) 仍可以查看示例方案，但真实上传不会工作。

最终界面：[首页](screenshots/final-home.png) · [方案页](screenshots/final-result.png) · [真实 PDF 解析结果](screenshots/real-upload-result-final.png) · [本地解析历史](screenshots/home-history.png) · [移动端](screenshots/final-mobile.png)

产品介绍页：[about.html](about.html)

打印/PDF 文档：[示例报告](screenshots/labflow-report-sample.pdf) · [第 1 页](screenshots/print-report-page1.png) · [第 2 页](screenshots/print-report-page2.png) · [第 3 页](screenshots/print-report-page3.png)

实验室条件入口：[桌面抽屉](screenshots/final-lab-drawer.png) · [设备目录](screenshots/final-lab-equipment.png) · [条件应用后的方案](screenshots/final-lab-applied.png) · [设备与周期限制示例](screenshots/final-lab-conditions.png) · [移动端抽屉](screenshots/final-mobile-drawer.png)

三套方向的存档对比：[首页对比](screenshots/style-comparison.png) · [方案页对比](screenshots/style-comparison-result.png)

## 已实现的交互

- 首页：拖拽/选择 PDF、真实解析历史、示例方案
- 真实解析：PDF 上传 → 本地 `pdftotext` 提取文本 → 智谱免费模型结构化抽取 → SOP
- 历史记录：解析完成后保存到浏览器本地，最多 12 条，可重新打开、刷新后保留，也可清空
- 导出：生成独立的 A4 报告排版，包含来源论文、关键指标、完整步骤与原文引句、试剂表、注意事项、实验室条件与执行前检查清单
- 解析容错：主模型限流时自动切换到备用免费模型；扫描版 PDF、损坏文件和无 Key 都有明确错误提示
- 方案页：可行性评分、库存匹配、关键风险指标
- SOP：执行步骤、时间轴、步骤折叠展开
- 参数溯源：每一步可以展开原文引句
- 实验室条件：上传 XLSX / CSV / TSV 试剂库存表，或在浏览器内直接编辑可用设备、实验周期上限与补充限制
- 设备库：54 项设备，分为培养与无菌、离心与处理、分子与检测、成像与病理、通用与制备、专业平台 6 类；支持搜索、全选与清空
- 条件语义：勾选实验室实际可用设备后，缺少必需设备会在方案中标记；未选择任何设备时跳过设备冲突判断
- 库存替代：按上传的实际库存重新匹配在库、可替代、待采购与待确认，并自动生成替代建议
- 条件应用：缺少设备、周期超限、未在库存表中找到的试剂会直接进入方案风险提示与可行性评分
- 风险标记：关键步骤标签与注意事项
- 三套示例方案：CRISPR 敲除、类器官分化、单细胞 RNA 测序
- 响应式：桌面与移动端均有适配

## 关于模型

- 当前主模型是智谱 `glm-4.7-flash`（免费文本模型），备用 `glm-4.5-flash` 与 `glm-4-flash-250414`；主模型 429/5xx 时会自动切换。
- 论文文本通过本地 `pdftotext` 提取，PDF 原文不会发给模型；发送给模型的是文本内容。库存、设备、周期与备注在浏览器本地匹配，不上传。
- 模型只负责实验方案抽取，不直接决定库存状态；库存状态来自上传的本地库存表。
- 当前推理使用的是文本层；扫描件暂不支持 OCR，复杂图表与流程图也尚未接入视觉模型。
- 如果需要完全离线，可以把论文解析改成“PDF.js + 规则/关键词抽取 + SOP 模板匹配”，但泛化能力和准确率会下降。

### 可选的免费外部模型

- **智谱 BigModel**：模型概览列出 GLM-4.7-Flash、GLM-4.5-Flash、GLM-4-Flash-250414 为免费文本模型，另提供多模态免费模型。
  - https://docs.bigmodel.cn/cn/guide/start/model-overview.md
  - https://docs.bigmodel.cn/cn/guide/develop/openai/introduction.md
- **OpenRouter**：提供免费模型集合，但会有账号级限流和模型供给变化。
  - https://openrouter.ai/collections/free-models
- **Google AI Studio / Gemini API**：提供免费层，具体模型、配额和地区可用性以官方控制台为准。
  - https://ai.google.dev/gemini-api/docs/rate-limits

免费额度可能调整或限流；免费层的数据使用条款需要自行确认，未发表数据、敏感信息不要随意发送。API Key 应放在服务端环境变量中，不要写进前端代码。

## 当前边界

真实 PDF 文本层解析已经接通，但仍是 **本地原型**，不代表生产级精度。模型可能漏掉实验细节或误读单位；所有模型输出都标为“PDF 解析”并提示回到原文核实，执行前必须人工复核。示例方案仍来自内置数据，用于演示完整视觉与库存匹配效果。

解析历史保存在当前浏览器（localStorage，最多 12 条），不会同步到其他设备，也不会上传到 LabFlow-server。清理浏览器站点数据后，历史记录会消失。

## 后续可接

1. **图表与流程图**：接入支持 Base64 的视觉模型，识别流程图、剂量反应图和仪器设置。
2. **OCR**：为扫描版 PDF 接入 OCR。
3. **跨设备历史**：把解析历史保存到可选的云端账户，并支持搜索与筛选。
4. **安全与合规**：对接 SDS、危化品与生物安全规则，在生成阶段拦截高风险操作。
5. **多篇论文对比**：同一方法的参数差异、步骤差异和版本合并。

## 可继续创新

- 多篇论文的同一方法差异对比与自动合并
- 失败模式库：根据 SOP 主动提示常见失败原因与排查顺序
- 实验日志回填：比较计划与实际时长，形成偏差复盘
- 试剂效期、成本估算与采购计划
- 设备预约冲突检测与替代时段建议
