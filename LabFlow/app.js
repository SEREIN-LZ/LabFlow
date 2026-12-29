/* LabFlow interface, local lab matching, history and print report.
   PDF text extraction and the model call live in LabFlow-server/server.mjs. */

const ICONS = {
  dna: `
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M9 3c0 5 6 5 6 9s-6 4-6 9"/>
      <path d="M15 3c0 5-6 5-6 9s6 4 6 9"/>
      <path d="M9.2 6.4h5.6M7.9 10.3h8.2M7.9 13.7h8.2M9.2 17.6h5.6"/>
    </svg>`,
  organoid: `
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="3.2"/>
      <circle cx="7.2" cy="8.9" r="2.1"/>
      <circle cx="17" cy="8.2" r="2.4"/>
      <circle cx="16.4" cy="16.4" r="2"/>
      <circle cx="8.4" cy="16" r="2.5"/>
    </svg>`,
  droplet: `
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 3.5c3.4 4 6 7 6 10.1A6 6 0 0 1 6 13.6c0-3.1 2.6-6.1 6-10.1Z"/>
      <path d="M9.2 14.2c.2 1.6 1.3 2.6 2.9 2.8"/>
    </svg>`,
  arrow: `
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M7 17 17 7M8 7h9v9"/>
    </svg>`,
  file: `
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M14 2H7a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7z"/>
      <path d="M14 2v5h5"/>
      <path d="M9 13h6M9 17h4"/>
    </svg>`,
  chevron: `
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="m6 9 6 6 6-6"/>
    </svg>`,
  swap: `
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M7 7h11l-3-3M17 17H6l3 3"/>
    </svg>`,
  alert: `
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M10.3 3.9 2.4 17.2A2 2 0 0 0 4.1 20h15.8a2 2 0 0 0 1.7-2.8L13.7 3.9a2 2 0 0 0-3.4 0Z"/>
      <path d="M12 9v4m0 4h.01"/>
    </svg>`
};

const PRINT_LOGO = `
  <svg class="pr-logo" viewBox="0 0 32 32" aria-hidden="true">
    <rect width="32" height="32" rx="9" fill="#0071e3"/>
    <path d="M11 8v11.5A2.5 2.5 0 0 0 13.5 22H22" fill="none" stroke="#ffffff" stroke-width="2.4" stroke-linecap="round"/>
    <circle cx="22.5" cy="10.5" r="2.5" fill="#ffffff"/>
  </svg>`;

const protocols = {
  crispr: {
    id: "crispr",
    title: "CRISPR-Cas9 敲除 HEK293T 细胞",
    cardTitleLines: ["CRISPR-Cas9", "敲除 HEK293T 细胞"],
    journal: "Nature Methods",
    year: "2024",
    duration: "13 天",
    durationDays: 13,
    feasibility: 92,
    equipment: ["CO₂ 培养箱", "生物安全柜", "PCR 仪", "凝胶成像仪"],
    status: "可直接执行",
    tone: "good",
    icon: "dna",
    steps: [
      {
        title: "接种 HEK293T 细胞",
        day: "Day 0",
        duration: "30 分钟",
        critical: false,
        summary: "将 HEK293T 细胞按 2.5 × 10⁵ / 孔接种于 6 孔板，使用含 10% FBS 的 DMEM，37°C、5% CO₂ 培养 24 小时。",
        details: [
          { label: "培养条件", value: "37°C · 5% CO₂" },
          { label: "目标融合度", value: "60–70%" },
          { label: "接种密度", value: "2.5 × 10⁵ / 孔" }
        ],
        source: "原文 p.4 · Fig. 1b",
        quote: "HEK293T cells were seeded at 2.5 × 10⁵ cells per well in 6-well plates and cultured overnight to reach 60–70% confluency."
      },
      {
        title: "配制转染复合物",
        day: "Day 1",
        duration: "20 分钟",
        critical: true,
        summary: "用 Opti-MEM 分别稀释 Lipofectamine 3000 与 Cas9/sgRNA 质粒，室温孵育 15 分钟后混合。",
        details: [
          { label: "质粒用量", value: "2.5 µg / 孔" },
          { label: "孵育时间", value: "15 分钟" },
          { label: "稀释体积", value: "150 µL / 孔" }
        ],
        source: "原文 p.4 · Methods",
        quote: "Plasmid and Lipofectamine 3000 were diluted separately in Opti-MEM and incubated for 15 min before mixing."
      },
      {
        title: "转染与换液",
        day: "Day 1",
        duration: "6 小时",
        critical: true,
        summary: "将复合物加入细胞，6 小时后更换为新鲜完全培养基，避免转染试剂长时间暴露。",
        details: [
          { label: "换液节点", value: "转染后 6 小时" },
          { label: "基础培养基", value: "高糖 DMEM" },
          { label: "血清浓度", value: "10% FBS" }
        ],
        source: "原文 p.5 · Methods",
        quote: "The transfection complex was replaced with fresh medium 6 h after addition."
      },
      {
        title: "嘌呤霉素筛选",
        day: "Day 2–4",
        duration: "48 小时",
        critical: true,
        summary: "转染 48 小时后加入 2 µg/mL 嘌呤霉素，每 24 小时换液一次，直至对照组细胞完全死亡。",
        details: [
          { label: "筛选浓度", value: "2 µg/mL" },
          { label: "持续时间", value: "48 小时" },
          { label: "换液频率", value: "每 24 小时" }
        ],
        source: "原文 p.5 · Methods",
        quote: "Puromycin selection was started 48 h post-transfection and continued for 48 h."
      },
      {
        title: "单克隆扩增",
        day: "Day 5–12",
        duration: "7 天",
        critical: false,
        summary: "采用有限稀释法将细胞接种至 96 孔板，挑取单克隆并逐步扩增至 24 孔板。",
        details: [
          { label: "稀释密度", value: "1 细胞 / 孔" },
          { label: "扩增周期", value: "7–10 天" },
          { label: "传代节点", value: "80% 融合度" }
        ],
        source: "原文 p.6 · Methods",
        quote: "Single clones were isolated by limiting dilution and expanded for 7–10 days."
      },
      {
        title: "基因组 DNA 提取",
        day: "Day 12",
        duration: "1 小时",
        critical: false,
        summary: "按试剂盒说明裂解细胞并提取基因组 DNA，测定浓度后取 200 ng 用于 PCR。",
        details: [
          { label: "模板用量", value: "200 ng" },
          { label: "洗脱体积", value: "50 µL" },
          { label: "质检标准", value: "A260/280 ≈ 1.8" }
        ],
        source: "原文 p.6 · Methods",
        quote: "Genomic DNA was extracted using a commercial kit according to the manufacturer's instructions."
      },
      {
        title: "靶位点 PCR 扩增",
        day: "Day 12",
        duration: "2 小时",
        critical: false,
        summary: "使用靶位点特异性引物扩增约 500 bp 片段，产物经 2% 琼脂糖凝胶电泳确认。",
        details: [
          { label: "产物长度", value: "约 500 bp" },
          { label: "退火温度", value: "58°C" },
          { label: "循环数", value: "32" }
        ],
        source: "原文 p.7 · Fig. 2a",
        quote: "Target loci were amplified with site-specific primers and resolved on a 2% agarose gel."
      },
      {
        title: "Sanger 测序验证",
        day: "Day 13",
        duration: "1 小时",
        critical: false,
        summary: "将 PCR 产物送 Sanger 测序，与野生型序列比对，确认移码或提前终止突变。",
        details: [
          { label: "测序方向", value: "双向" },
          { label: "判定标准", value: "移码 / 提前终止" },
          { label: "验证方式", value: "与 WT 序列比对" }
        ],
        source: "原文 p.7 · Methods",
        quote: "Sanger sequencing was performed in both directions to confirm frameshift mutations."
      }
    ],
    reagents: [
      { name: "DMEM（高糖）", detail: "500 mL · 在库", status: "in" },
      { name: "胎牛血清 FBS", detail: "500 mL · 在库", status: "in" },
      {
        name: "Lipofectamine 3000",
        detail: "库存不足",
        status: "sub",
        alternatives: ["Lipofectamine 2000"],
        suggestion: {
          title: "改用 Lipofectamine 2000",
          detail: "库存 1 盒 · 建议先做小规模效率验证"
        }
      },
      { name: "Opti-MEM", detail: "库存 6 瓶 · 在库", status: "in" },
      { name: "Cas9 表达质粒（PX458）", detail: "4 支 · −20°C", status: "in" },
      { name: "嘌呤霉素", detail: "0.5 mL · 在库", status: "in" },
      {
        name: "无内毒素质粒抽提试剂盒",
        detail: "库存 0 · 货期 2–3 天",
        status: "order",
        alternatives: ["质粒小提试剂盒", "Plasmid Mini Kit"]
      },
      { name: "基因组 DNA 提取试剂盒", detail: "2 盒 · 在库", status: "in" }
    ],
    cautions: [
      {
        text: "转染后 6 小时内必须换液，否则细胞毒性会显著升高。",
        source: "原文 p.5 · 方法部分"
      },
      {
        text: "嘌呤霉素筛选前先做浓度梯度杀伤曲线，避免筛选过强导致克隆丢失。",
        source: "原文 p.6 · 补充方法"
      }
    ]
  },

  organoid: {
    id: "organoid",
    title: "人源类器官定向分化",
    cardTitleLines: ["人源类器官", "定向分化"],
    journal: "Cell",
    year: "2024",
    duration: "21 天",
    durationDays: 21,
    feasibility: 78,
    equipment: ["CO₂ 培养箱", "生物安全柜", "倒置显微镜", "共聚焦显微镜"],
    status: "3 项待处理",
    tone: "warn",
    icon: "organoid",
    steps: [
      {
        title: "复苏并扩增干细胞",
        day: "Day 0–3",
        duration: "3 天",
        critical: false,
        summary: "将细胞复苏至 Matrigel 包被的 6 孔板，使用 mTeSR1 每日换液，扩增至 70–80% 融合。",
        details: [
          { label: "包被基质", value: "Matrigel" },
          { label: "培养基", value: "mTeSR1" },
          { label: "换液频率", value: "每日" }
        ],
        source: "原文 p.3 · Fig. 1a",
        quote: "Cells were expanded in mTeSR1 on Matrigel-coated plates and passaged every 3–4 days."
      },
      {
        title: "形成拟胚体",
        day: "Day 4",
        duration: "2 小时",
        critical: false,
        summary: "消化细胞后按 3 × 10³ / 孔接种于低吸附 96 孔板，离心聚集 24 小时形成拟胚体。",
        details: [
          { label: "细胞数", value: "3 × 10³ / 孔" },
          { label: "离心条件", value: "300 × g · 5 分钟" },
          { label: "培养时间", value: "24 小时" }
        ],
        source: "原文 p.4 · Fig. 1b",
        quote: "Cells were seeded at 3 × 10³ cells per well in low-attachment 96-well plates and centrifuged at 300 × g for 5 min."
      },
      {
        title: "Matrigel 包埋",
        day: "Day 5",
        duration: "1 小时",
        critical: true,
        summary: "将拟胚体重悬于 4°C 预冷的 Matrigel，点胶后 37°C 固化 30 分钟，再加入分化培养基。",
        details: [
          { label: "包埋温度", value: "4°C" },
          { label: "固化条件", value: "37°C · 30 分钟" },
          { label: "培养基体积", value: "200 µL / 孔" }
        ],
        source: "原文 p.5 · Fig. 2a",
        quote: "Embryoid bodies were embedded in cold Matrigel and polymerized at 37°C for 30 min."
      },
      {
        title: "基础培养基诱导分化",
        day: "Day 6–14",
        duration: "9 天",
        critical: false,
        summary: "使用含 B27、N2、bFGF 与 EGF 的 DMEM/F12 诱导分化，每 2 天换液一次。",
        details: [
          { label: "基础培养基", value: "DMEM/F12" },
          { label: "添加剂", value: "B27 + N2" },
          { label: "换液频率", value: "每 2 天" }
        ],
        source: "原文 p.5 · Methods",
        quote: "Differentiation was induced in DMEM/F12 supplemented with B27, N2 and basic growth factors."
      },
      {
        title: "成熟培养基维持",
        day: "Day 15–21",
        duration: "7 天",
        critical: false,
        summary: "更换为成熟培养基并添加 1% Matrigel，维持类器官三维结构至第 21 天。",
        details: [
          { label: "维持时间", value: "7 天" },
          { label: "基质添加", value: "1% Matrigel" },
          { label: "换液频率", value: "每 2 天" }
        ],
        source: "原文 p.6 · Methods",
        quote: "Organoids were maintained in maturation medium containing 1% Matrigel for 7 days."
      },
      {
        title: "形态与标志物检测",
        day: "Day 21",
        duration: "4 小时",
        critical: false,
        summary: "明场记录类器官形态，4% PFA 固定后进行 SOX2、PAX6 免疫荧光染色。",
        details: [
          { label: "固定液", value: "4% PFA" },
          { label: "标志物", value: "SOX2 / PAX6" },
          { label: "观察方式", value: "共聚焦显微" }
        ],
        source: "原文 p.7 · Fig. 4",
        quote: "Organoids were fixed in 4% PFA and stained for SOX2 and PAX6."
      }
    ],
    reagents: [
      { name: "mTeSR1 培养基", detail: "2 瓶 · 在库", status: "in" },
      {
        name: "Matrigel 基质胶",
        detail: "库存不足",
        status: "sub",
        alternatives: ["基底膜提取物 BME", "BME"],
        suggestion: {
          title: "改用基底膜提取物 BME",
          detail: "库存 2 支 · 需按批号验证成胶性能"
        }
      },
      { name: "ROCK 抑制剂 Y-27632", detail: "1 盒 · 在库", status: "in" },
      { name: "DMEM/F12", detail: "5 瓶 · 在库", status: "in" },
      { name: "B27 添加剂", detail: "3 支 · 在库", status: "in" },
      { name: "类器官回收液", detail: "库存 0 · 货期 3 天", status: "order" },
      { name: "4% 多聚甲醛", detail: "库存 0 · 需提前配制", status: "order" },
      { name: "SOX2 / PAX6 抗体", detail: "2 支 · 在库", status: "in" }
    ],
    cautions: [
      {
        text: "Matrigel 包埋全程保持 4°C，温度升高会提前聚合导致类器官分布不均。",
        source: "原文 p.5 · Fig. 2b"
      },
      {
        text: "换液时沿孔壁缓慢加入，避免扰动悬浮的类器官。",
        source: "原文 p.5 · 补充方法"
      },
      {
        text: "分化第 10 天检查囊泡结构；若形态异常，提前终止该批次。",
        source: "原文 p.7 · 补充 Fig. 4"
      }
    ]
  },

  scrnaseq: {
    id: "scrnaseq",
    title: "单细胞 RNA 测序文库制备",
    cardTitleLines: ["单细胞 RNA", "测序文库制备"],
    journal: "Science",
    year: "2023",
    duration: "2 天",
    durationDays: 2,
    feasibility: 64,
    equipment: ["PCR 仪", "Chromium X", "NovaSeq 6000"],
    status: "1 项仪器冲突",
    tone: "danger",
    icon: "droplet",
    steps: [
      {
        title: "组织解离与细胞计数",
        day: "Day 0",
        duration: "2 小时",
        critical: false,
        summary: "使用组织解离试剂盒获得单细胞悬液，经 40 µm 细胞筛过滤后计数。",
        details: [
          { label: "筛网孔径", value: "40 µm" },
          { label: "目标浓度", value: "1 × 10⁶ / mL" },
          { label: "保存温度", value: "4°C" }
        ],
        source: "原文 p.2 · Methods",
        quote: "Single-cell suspensions were filtered through a 40 µm strainer and counted before loading."
      },
      {
        title: "细胞活性与浓度调整",
        day: "Day 0",
        duration: "30 分钟",
        critical: true,
        summary: "台盼蓝染色检测活性，调整至 700–1,200 cells/µL，活性需高于 85%。",
        details: [
          { label: "细胞活性", value: "> 85%" },
          { label: "上样浓度", value: "700–1,200 cells/µL" },
          { label: "缓冲液", value: "PBS + 0.04% BSA" }
        ],
        source: "原文 p.3 · Fig. 1b",
        quote: "Cell viability was measured with trypan blue and only samples above 85% were processed."
      },
      {
        title: "微流控单细胞捕获",
        day: "Day 0",
        duration: "1.5 小时",
        critical: true,
        summary: "将细胞悬液、凝胶珠与油相加载至 Chromium X 芯片，完成单细胞包裹。",
        details: [
          { label: "仪器", value: "Chromium X" },
          { label: "芯片类型", value: "GEM-X" },
          { label: "目标回收", value: "10,000 细胞" }
        ],
        source: "原文 p.3 · Methods",
        quote: "Cells were loaded onto a Chromium X instrument targeting 10,000 cells per sample."
      },
      {
        title: "逆转录与文库扩增",
        day: "Day 0",
        duration: "4 小时",
        critical: false,
        summary: "按试剂盒流程完成 GEM 逆转录、cDNA 扩增与片段化。",
        details: [
          { label: "反应温度", value: "53°C" },
          { label: "扩增循环", value: "12" },
          { label: "产物长度", value: "约 400 bp" }
        ],
        source: "原文 p.4 · Methods",
        quote: "GEM reverse transcription and cDNA amplification were performed according to the manufacturer's protocol."
      },
      {
        title: "文库纯化与质控",
        day: "Day 0",
        duration: "1 小时",
        critical: false,
        summary: "使用磁珠完成双轮纯化，Qubit 定量，并用生物分析仪检查片段分布。",
        details: [
          { label: "纯化方式", value: "0.8× + 0.8× 磁珠" },
          { label: "定量方法", value: "Qubit" },
          { label: "质检标准", value: "约 400 bp 单峰" }
        ],
        source: "原文 p.4 · 补充方法",
        quote: "Libraries were purified with two rounds of SPRI beads and quantified with Qubit."
      },
      {
        title: "上机测序",
        day: "Day 1",
        duration: "8 小时",
        critical: false,
        summary: "文库稀释至 300 pM 并加入 1% PhiX，在 NovaSeq 平台完成双端测序。",
        details: [
          { label: "上机浓度", value: "300 pM" },
          { label: "测序平台", value: "NovaSeq 6000" },
          { label: "读长", value: "PE150" }
        ],
        source: "原文 p.5 · Methods",
        quote: "Libraries were sequenced on a NovaSeq 6000 platform with 150 bp paired-end reads."
      }
    ],
    reagents: [
      { name: "细胞筛（40 µm）", detail: "10 个 · 在库", status: "in" },
      { name: "台盼蓝染色液", detail: "1 瓶 · 在库", status: "in" },
      { name: "10x Genomics GEM-X 试剂盒", detail: "1 套 · 在库", status: "in" },
      { name: "Chromium X 芯片", detail: "2 张 · 在库", status: "in" },
      { name: "Nuclease-free water", detail: "4 瓶 · 在库", status: "in" },
      { name: "磁珠纯化试剂", detail: "2 盒 · 在库", status: "in" },
      { name: "文库接头（Adapter）", detail: "库存 0 · 合成周期 1 周", status: "order" },
      { name: "文库定量试剂盒", detail: "库存 0 · 货期 2 天", status: "order" }
    ],
    cautions: [
      {
        text: "细胞活性低于 85% 会显著提高双细胞率，建议重新解离或先做分选。",
        source: "原文 p.3 · 补充 Fig. 1"
      },
      {
        text: "Chromium X 最早可预约时间为周五 09:00，需提前完成试剂平衡。",
        source: "设备预约系统"
      }
    ]
  }
};

const protocolOrder = ["crispr", "organoid", "scrnaseq"];

const EQUIPMENT_GROUPS = [
  {
    label: "培养与无菌",
    items: [
      "CO₂ 培养箱",
      "三气培养箱",
      "恒温培养箱",
      "生物安全柜",
      "超净工作台",
      "恒温摇床",
      "水浴锅",
      "金属浴"
    ]
  },
  {
    label: "离心与处理",
    items: [
      "台式离心机",
      "高速离心机",
      "超速离心机",
      "微量离心机",
      "涡旋混匀仪",
      "组织匀浆仪",
      "超声波破碎仪",
      "自动细胞计数仪"
    ]
  },
  {
    label: "分子与检测",
    items: [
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
      "质谱仪"
    ]
  },
  {
    label: "成像与病理",
    items: [
      "倒置显微镜",
      "正置显微镜",
      "荧光显微镜",
      "共聚焦显微镜",
      "活细胞成像仪",
      "高内涵成像系统",
      "超分辨显微镜",
      "石蜡切片机",
      "冷冻切片机"
    ]
  },
  {
    label: "通用与制备",
    items: [
      "高压灭菌锅",
      "制冰机",
      "纯水系统",
      "分析天平",
      "pH 计",
      "磁力搅拌器",
      "旋转蒸发仪",
      "冷冻干燥机",
      "层析系统",
      "移液工作站"
    ]
  },
  {
    label: "专业平台",
    items: [
      "Chromium X",
      "NovaSeq 6000",
      "测序仪",
      "液氮罐",
      "生物反应器",
      "微流控平台",
      "单细胞分选仪",
      "小动物活体成像系统"
    ]
  }
];

const EQUIPMENT_OPTIONS = EQUIPMENT_GROUPS.flatMap((group) => group.items);

const LAB_PROFILE_KEY = "labflow-lab-profile";
const HISTORY_KEY = "labflow-history";
const HISTORY_LIMIT = 12;
const ACTIVE_PROTOCOL_KEY = "labflow-active-protocol";
const LAB_STATUS_TEXT = { in: "在库", sub: "可替代", order: "需采购", unknown: "待确认" };
const LAB_STATUS_PENALTY = { in: 0, sub: 2, order: 5, unknown: 7 };
const UPLOADED_STATUS_PENALTY = { in: 0, sub: 1, order: 4, unknown: 3 };
const LAB_MAX_INVENTORY_ROWS = 500;
const MAX_DAYS = 365;

const REAGENT_ALIASES = {
  "DMEM（高糖）": ["DMEM", "高糖 DMEM", "高糖DMEM"],
  "胎牛血清 FBS": ["FBS", "胎牛血清"],
  "Cas9 表达质粒（PX458）": ["Cas9 质粒", "PX458", "Cas9 表达质粒"],
  "基因组 DNA 提取试剂盒": ["DNA 提取试剂盒"],
  "10x Genomics GEM-X 试剂盒": ["10x Genomics 试剂盒", "GEM-X 试剂盒"],
  "细胞筛（40 µm）": ["细胞筛", "40 µm 细胞筛"],
  "SOX2 / PAX6 抗体": ["SOX2 抗体", "PAX6 抗体", "SOX2/PAX6"],
  "mTeSR1 培养基": ["mTeSR1"],
  "Matrigel 基质胶": ["Matrigel", "基质胶"],
  "4% 多聚甲醛": ["PFA", "多聚甲醛"],
  "Nuclease-free water": ["无核酸酶水", "DEPC 水"],
  "文库接头（Adapter）": ["Adapter", "文库接头"],
  "ROCK 抑制剂 Y-27632": ["Y-27632", "ROCK inhibitor"],
  "DMEM/F12": ["DMEM F12"],
  "青霉素-链霉素-谷氨酰胺": ["双抗", "Pen-Strep", "penicillin-streptomycin"]
};

const REAGENT_SYNONYMS = {
  "胎牛血清": ["FBS", "fetal bovine serum"],
  "牛血清白蛋白": ["BSA", "bovine serum albumin"],
  "磷酸盐缓冲液": ["PBS"],
  "二甲基亚砜": ["DMSO"],
  "乙二胺四乙酸": ["EDTA"],
  "异丙醇": ["IPA"],
  "无水乙醇": ["ethanol"],
  "多聚甲醛": ["PFA", "paraformaldehyde"],
  "无核酸酶水": ["nuclease-free water", "DEPC water"],
  "青霉素链霉素谷氨酰胺": ["双抗", "Pen-Strep", "penicillin-streptomycin"],
  "fetalbovineserum": ["FBS", "胎牛血清"],
  "bovineserumalbumin": ["BSA"],
  "phosphatebufferedsaline": ["PBS"],
  "dimethylsulfoxide": ["DMSO"],
  "paraformaldehyde": ["PFA"],
  "penicillinstreptomycinglutamine": ["双抗", "Pen-Strep", "penstrep"],
  "penicillinstreptomycin": ["双抗", "Pen-Strep", "penstrep"],
  "嘌呤霉素": ["Puromycin"],
  "氨苄青霉素": ["ampicillin"],
  "卡那霉素": ["kanamycin"],
  "胰蛋白酶": ["trypsin"],
  "遗传霉素": ["G418", "geneticin"],
  "潮霉素": ["hygromycin"],
  "杀稻瘟菌素": ["blasticidin"],
  "十二烷基硫酸钠": ["SDS"],
  "三羟甲基氨基甲烷": ["Tris"]
};

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

const workspaceView = $("#workspace");
const protocolView = $("#protocol");
const recentGrid = $("#recentGrid");
const fileInput = $("#fileInput");
const dropzone = $("#dropzone");
const dropSub = $(".drop-sub", dropzone);
const uploadCard = $(".upload-card");
const processingOverlay = $("#processing");
const processingCard = $(".processing-card");
const processingTitle = $("#processingTitle");
const processingFile = $("#processingFile");
const processingBar = $("#processingBar");
const processingStage = $("#processingStage");
const processingError = $("#processingError");
const processingErrorMessage = $("#processingErrorMessage");
const processingRetry = $("#processingRetry");
const processingClose = $("#processingClose");

const sampleLabel = $("#sampleLabel");
const resultNoteText = $("#resultNoteText");
const historySection = $("#historySection");
const historyGrid = $("#historyGrid");
const clearHistoryButton = $("#clearHistoryButton");
const labOverlay = $("#labOverlay");
const labDrawer = $("#labDrawer");
const labClose = $("#labClose");
const labCancel = $("#labCancel");
const labSave = $("#labSave");
const labLinkDot = $("#labLinkDot");
const labInventoryTitle = $("#labInventoryTitle");
const inventoryUploadButton = $("#inventoryUploadButton");
const inventoryFileInput = $("#inventoryFileInput");
const inventoryMeta = $("#inventoryMeta");
const inventoryMetaName = $("#inventoryMetaName");
const inventoryMetaCount = $("#inventoryMetaCount");
const removeInventory = $("#removeInventory");
const inventoryPreview = $("#inventoryPreview");
const inventoryError = $("#inventoryError");
const equipmentGrid = $("#equipmentGrid");
const equipmentCount = $("#equipmentCount");
const maxDaysInput = $("#maxDays");
const labNotesInput = $("#labNotes");
const clearLabProfileButton = $("#clearLabProfile");
const downloadInventoryTemplateButton = $("#downloadInventoryTemplate");
const labContext = $("#labContext");
const labContextItems = $("#labContextItems");
const labContextEdit = $("#labContextEdit");
const labNotePanel = $("#labNotePanel");
const labNoteText = $("#labNoteText");

const uploadedProtocols = new Map();

let historyRecords = [];
let activeProtocolId = "crispr";
let currentView = "workspace";
let processing = false;
let dropSubTimer = null;
let lastFocusedElement = null;
let labProfile = null;
let labLastFocus = null;
let draftInventory = [];
let draftInventoryFileName = "";
let draftEquipment = [];
let draftMaxDays = null;
let draftNotes = "";

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function normalizeName(value) {
  return String(value ?? "")
    .toLowerCase()
    .replace(/[（(][^）)]*[）)]/g, "")
    .replace(/[™®©]/g, "")
    .replace(/[\s\u3000]/g, "")
    .replace(/[·・._\-/\\，,。:：]/g, "")
    .replace(/[^\p{L}\p{N}]/gu, "");
}

function cloneInventoryItem(item) {
  if (!item) return null;
  return {
    name: String(item.name ?? "").trim(),
    status: ["in", "sub", "order", "unknown"].includes(item.status) ? item.status : "unknown",
    detail: String(item.detail ?? ""),
    suggestion: item.suggestion && item.suggestion.title
      ? {
          title: String(item.suggestion.title),
          detail: String(item.suggestion.detail ?? "")
        }
      : null
  };
}

function normalizeInventoryProfile(raw) {
  if (!raw || typeof raw !== "object") return null;

  const inventory = Array.isArray(raw.inventory)
    ? raw.inventory.map(cloneInventoryItem).filter(Boolean)
    : [];

  const availableEquipment = Array.isArray(raw.availableEquipment)
    ? raw.availableEquipment.filter((name) => EQUIPMENT_OPTIONS.includes(name))
    : [];

  const maxDaysNumber = Number(raw.maxDays);
  const maxDays = raw.maxDays !== null && raw.maxDays !== "" && Number.isFinite(maxDaysNumber) && maxDaysNumber > 0
    ? Math.min(MAX_DAYS, Math.round(maxDaysNumber))
    : null;

  return {
    inventory,
    inventoryFileName: typeof raw.inventoryFileName === "string" ? raw.inventoryFileName : "",
    availableEquipment,
    maxDays,
    notes: typeof raw.notes === "string" ? raw.notes : ""
  };
}

function loadLabProfile() {
  try {
    const raw = localStorage.getItem(LAB_PROFILE_KEY);
    if (!raw) return null;
    return normalizeInventoryProfile(JSON.parse(raw));
  } catch {
    return null;
  }
}

function persistLabProfile() {
  try {
    if (labProfile) {
      localStorage.setItem(LAB_PROFILE_KEY, JSON.stringify(labProfile));
    } else {
      localStorage.removeItem(LAB_PROFILE_KEY);
    }
  } catch {
    /* Storage can be unavailable for local files in some browsers. */
  }
}

function updateLabLinkState() {
  if (labLinkDot) labLinkDot.hidden = !labProfile;
  $$(".header-link[data-lab-trigger]").forEach((button) => {
    button.title = labProfile ? "实验室条件（已配置）" : "实验室条件";
  });
}

function stripReagentDescriptors(value) {
  let text = String(value ?? "").replace(/^\d+(?:\.\d+)?%/, "");

  for (const token of [
    "高糖",
    "低糖",
    "无糖",
    "表达",
    "highglucose",
    "lowglucose",
    "glucose",
    "expression"
  ]) {
    text = text.split(token).join("");
  }

  for (const suffix of [
    "transfectionreagent",
    "cellculturemedium",
    "培养基",
    "试剂盒",
    "缓冲液",
    "solution",
    "medium",
    "reagent",
    "antibody",
    "buffer",
    "cells",
    "cell",
    "plasmid",
    "matrix",
    "supplement",
    "染料",
    "添加剂",
    "溶液",
    "抗体",
    "细胞",
    "试剂",
    "质粒",
    "kit"
  ]) {
    if (text.endsWith(suffix)) {
      text = text.slice(0, -suffix.length);
    }
  }

  return text;
}

function nameVariants(value) {
  const raw = String(value ?? "");
  const variants = new Set();

  function add(variant) {
    if (!variant) return;
    variants.add(variant);
    const stripped = stripReagentDescriptors(variant);
    if (stripped) variants.add(stripped);
  }

  const candidates = [raw];
  const noPercent = raw.replace(/^\s*\d+(?:\.\d+)?\s*%\s*/, "");
  if (noPercent !== raw) candidates.push(noPercent);

  for (const candidate of candidates) {
    add(normalizeName(candidate));
    const withParenthesesContent = candidate.replace(/[（(]/g, "").replace(/[）)]/g, "");
    add(normalizeName(withParenthesesContent));

    for (const match of candidate.matchAll(/[（(]([^）)]+)[）)]/g)) {
      const inner = normalizeName(match[1]);
      if (inner.length >= 3) add(inner);
    }
  }

  for (const alias of REAGENT_ALIASES[raw] || []) add(normalizeName(alias));

  for (const variant of Array.from(variants)) {
    for (const synonym of REAGENT_SYNONYMS[variant] || []) {
      add(normalizeName(synonym));
    }
  }

  return variants;
}

function inventoryItemMatches(targetName, candidateName) {
  const target = nameVariants(targetName);
  const candidate = nameVariants(candidateName);

  for (const variant of target) {
    if (candidate.has(variant)) return true;
  }
  return false;
}

function findLabInventoryItem(name) {
  if (!labProfile) return null;
  return labProfile.inventory.find((item) => inventoryItemMatches(name, item.name)) || null;
}

function findLabAlternativeItem(reagent) {
  if (!labProfile || !Array.isArray(reagent.alternatives)) return null;

  for (const alternative of reagent.alternatives) {
    const item = labProfile.inventory.find(
      (candidate) => candidate.status === "in" && inventoryItemMatches(alternative, candidate.name)
    );
    if (item) return item;
  }

  return null;
}

function getBaseProtocol(id) {
  return protocols[id] || uploadedProtocols.get(id) || protocols.crispr;
}

function getEffectiveProtocol(id) {
  const base = getBaseProtocol(id);
  if (!labProfile) return base;

  const hasInventory = labProfile.inventory.length > 0;
  let reagents = base.reagents;
  let unknownReagents = [];

  if (hasInventory) {
    reagents = base.reagents.map((reagent) => {
      const direct = findLabInventoryItem(reagent.name);
      const alternative = findLabAlternativeItem(reagent);

      let source = direct;
      let usedAlternative = false;

      const directUsable = direct && (direct.status === "in" || direct.status === "sub");
      const directNeedsAlternative = direct && direct.status === "sub" && !direct.suggestion && alternative;

      if ((!directUsable || directNeedsAlternative) && alternative) {
        source = alternative;
        usedAlternative = true;
      }

      if (!source) {
        unknownReagents.push(reagent.name);
        return {
          ...reagent,
          status: "unknown",
          detail: "库存表中未找到",
          suggestion: null
        };
      }

      if (usedAlternative) {
        return {
          ...reagent,
          status: "sub",
          detail: source.detail || "库存中有可用替代",
          suggestion: {
            title: `改用 ${source.name}`,
            detail: source.detail || "使用库存中的替代试剂"
          }
        };
      }

      return {
        ...reagent,
        status: source.status,
        detail: source.detail || "库存表中已登记",
        suggestion: source.suggestion ? { ...source.suggestion } : null
      };
    });
  }

  const equipmentTracked = labProfile.availableEquipment.length > 0;
  const missingEquipment = equipmentTracked
    ? base.equipment.filter((name) => !labProfile.availableEquipment.includes(name))
    : [];

  const timeConflict = Boolean(
    labProfile.maxDays && base.durationDays > labProfile.maxDays
  );

  let feasibility = base.feasibility;

  if (hasInventory) {
    const basePenalty = base.origin === "uploaded"
      ? 0
      : base.reagents.reduce(
          (sum, reagent) => sum + (LAB_STATUS_PENALTY[reagent.status] ?? 0),
          0
        );
    const penaltyTable = base.origin === "uploaded"
      ? UPLOADED_STATUS_PENALTY
      : LAB_STATUS_PENALTY;
    const labPenalty = reagents.reduce(
      (sum, reagent) => sum + (penaltyTable[reagent.status] ?? 0),
      0
    );
    feasibility += basePenalty - labPenalty;
  }

  feasibility -= missingEquipment.length * 10;
  if (timeConflict) feasibility -= 14;
  feasibility = Math.max(10, Math.min(99, Math.round(feasibility)));

  const cautions = base.cautions.map((caution) => ({ ...caution }));

  if (hasInventory && unknownReagents.length) {
    const preview = unknownReagents.slice(0, 5).join("、");
    const more = unknownReagents.length > 5 ? " 等" : "";
    cautions.push({
      text: `库存表中未找到 ${unknownReagents.length} 项试剂：${preview}${more}。建议先确认库存或补充替代方案。`,
      source: "实验室条件"
    });
  }

  if (missingEquipment.length) {
    const preview = missingEquipment.slice(0, 4).join("、");
    const more = missingEquipment.length > 4 ? " 等" : "";
    cautions.push({
      text: `实验室设备清单中未包含 ${missingEquipment.length} 项设备：${preview}${more}。相关步骤需要提前预约或调整。`,
      source: "实验室条件"
    });
  }

  if (timeConflict) {
    cautions.push({
      text: `实验周期约 ${base.durationDays} 天，超过设置的 ${labProfile.maxDays} 天上限。`,
      source: "实验室条件"
    });
  }

  let status = base.status;
  let tone = base.tone;

  if (missingEquipment.length) {
    status = `缺少 ${missingEquipment.length} 项设备`;
    tone = "danger";
  } else if (timeConflict) {
    status = "周期超出上限";
    tone = "danger";
  } else if (hasInventory && unknownReagents.length) {
    status = `${unknownReagents.length} 项试剂待确认`;
    tone = "warn";
  }

  return {
    ...base,
    feasibility,
    reagents,
    cautions,
    status,
    tone,
    lab: {
      hasInventory,
      inventoryCount: labProfile.inventory.length,
      inventoryFileName: labProfile.inventoryFileName,
      availableEquipment: [...labProfile.availableEquipment],
      missingEquipment,
      timeConflict,
      unknownReagents,
      maxDays: labProfile.maxDays,
      notes: labProfile.notes
    }
  };
}

function renderLabContext(protocol) {
  if (!labContext) return;

  if (!labProfile) {
    if (protocol.origin === "uploaded") {
      labContext.hidden = false;
      labContextItems.innerHTML = '<span class="lab-context-item">尚未配置库存与设备</span>';
      if (labContextEdit) labContextEdit.textContent = "去配置";
      return;
    }

    labContext.hidden = true;
    labContextItems.innerHTML = "";
    return;
  }

  if (!protocol.lab) {
    labContext.hidden = true;
    labContextItems.innerHTML = "";
    return;
  }

  const parts = [];
  parts.push(
    protocol.lab.hasInventory
      ? `库存表 ${protocol.lab.inventoryCount} 项`
      : protocol.origin === "uploaded" ? "未配置库存" : "示例库存"
  );

  if (protocol.lab.missingEquipment.length) {
    parts.push(`缺少 ${protocol.lab.missingEquipment.length} 项设备`);
  } else if (protocol.lab.availableEquipment.length) {
    parts.push(`设备 ${protocol.lab.availableEquipment.length} 项可用`);
  } else {
    parts.push("未登记设备");
  }

  if (protocol.lab.unknownReagents.length) {
    parts.push(`${protocol.lab.unknownReagents.length} 项试剂待确认`);
  }

  if (protocol.lab.maxDays) parts.push(`${protocol.lab.maxDays} 天内`);
  if (protocol.lab.notes) parts.push("含补充限制");

  labContextItems.innerHTML = parts.map((text, index) => (
    `${index > 0 ? '<span class="lab-context-sep" aria-hidden="true"></span>' : ""}<span class="lab-context-item">${escapeHtml(text)}</span>`
  )).join("");
  if (labContextEdit) labContextEdit.textContent = "调整";
  labContext.hidden = false;
}

function renderLabNote(protocol) {
  if (!labNotePanel) return;
  const notes = protocol.lab?.notes?.trim() || "";
  labNotePanel.hidden = !notes;
  labNoteText.textContent = notes;
}

function cloneInventoryItems(items) {
  return Array.isArray(items) ? items.map(cloneInventoryItem).filter(Boolean) : [];
}

function updateEquipmentCount() {
  if (!equipmentCount) return;
  equipmentCount.textContent = `已选 ${draftEquipment.length} / ${EQUIPMENT_OPTIONS.length}`;
}

function filterEquipmentOptions() {
  if (!equipmentGrid) return;

  const query = ($("#equipmentSearch")?.value || "").trim().toLowerCase();
  let visibleCount = 0;

  $$("[data-equipment-group]", equipmentGrid).forEach((group) => {
    let groupVisible = 0;
    $$("[data-equipment-item]", group).forEach((item) => {
      const matches = !query || item.dataset.equipmentName.includes(query);
      item.hidden = !matches;
      if (matches) groupVisible += 1;
    });
    group.hidden = groupVisible === 0;
    visibleCount += groupVisible;
  });

  const empty = $("#equipmentEmpty");
  if (empty) empty.hidden = visibleCount > 0;
}

function renderEquipmentOptions() {
  if (!equipmentGrid) return;

  equipmentGrid.innerHTML = EQUIPMENT_GROUPS.map((group) => `
    <section class="equipment-group" data-equipment-group>
      <h4>${escapeHtml(group.label)}</h4>
      <div class="equipment-group-grid">
        ${group.items.map((name) => {
          const checked = draftEquipment.includes(name);
          return `
            <label class="equipment-option" data-equipment-item data-equipment-name="${escapeHtml(name.toLowerCase())}">
              <input type="checkbox" value="${escapeHtml(name)}" data-equipment-option${checked ? " checked" : ""}>
              <span class="equipment-chip">
                <span class="equipment-check" aria-hidden="true">
                  <svg viewBox="0 0 24 24"><path d="m5 13 4 4L19 7"/></svg>
                </span>
                ${escapeHtml(name)}
              </span>
            </label>
          `;
        }).join("")}
      </div>
    </section>
  `).join("");

  filterEquipmentOptions();
  updateEquipmentCount();
}

function setAllEquipment(checked) {
  draftEquipment = checked ? [...EQUIPMENT_OPTIONS] : [];
  renderEquipmentOptions();
}

function inventoryStatusMarkup(status) {
  return `
    <span class="status-label status-${status}">
      <i aria-hidden="true"></i>
      ${LAB_STATUS_TEXT[status] || LAB_STATUS_TEXT.unknown}
    </span>
  `;
}

function renderInventoryPreview() {
  if (!inventoryPreview) return;

  if (!draftInventory.length) {
    inventoryPreview.innerHTML = `
      <div class="inventory-empty">
        尚未上传库存表，方案将使用示例库存。
      </div>
    `;
  } else {
    inventoryPreview.innerHTML = `
      <ul class="inventory-list">
        ${draftInventory.map((item) => {
          const detailParts = [item.detail].filter(Boolean);
          if (item.suggestion) {
            detailParts.push(`替代：${item.suggestion.title.replace(/^改用\s*/, "")}`);
          }
          return `
            <li class="inventory-row">
              <div>
                <span class="inventory-row-name">${escapeHtml(item.name)}</span>
                ${detailParts.length ? `<span class="inventory-row-detail">${escapeHtml(detailParts.join(" · "))}</span>` : ""}
              </div>
              ${inventoryStatusMarkup(item.status)}
            </li>
          `;
        }).join("")}
      </ul>
    `;
  }

  const hasInventory = draftInventory.length > 0;
  if (inventoryMeta) inventoryMeta.hidden = !hasInventory;
  if (inventoryMetaName) inventoryMetaName.textContent = draftInventoryFileName || "已载入库存表";
  if (inventoryMetaCount) inventoryMetaCount.textContent = hasInventory ? `${draftInventory.length} 项` : "";
}

function setInventoryError(message) {
  if (!inventoryError) return;
  inventoryError.textContent = message || "";
  inventoryError.hidden = !message;
}

function initializeLabDraft() {
  draftInventory = cloneInventoryItems(labProfile?.inventory);
  draftInventoryFileName = labProfile?.inventoryFileName || "";
  draftEquipment = labProfile
    ? [...labProfile.availableEquipment]
    : [];
  draftMaxDays = labProfile?.maxDays ?? null;
  draftNotes = labProfile?.notes || "";

  if (maxDaysInput) maxDaysInput.value = draftMaxDays ?? "";
  if (labNotesInput) labNotesInput.value = draftNotes;
  if (clearLabProfileButton) clearLabProfileButton.hidden = !labProfile;

  const equipmentSearch = $("#equipmentSearch");
  if (equipmentSearch) equipmentSearch.value = "";

  setInventoryError("");
  renderEquipmentOptions();
  renderInventoryPreview();
}

function openLabDrawer() {
  if (!labOverlay || !labOverlay.hidden) return;
  if (!processing) {
    labLastFocus = document.activeElement;
  }

  initializeLabDraft();
  labOverlay.hidden = false;

  document.body.style.overflow = "hidden";
  document.querySelector(".site-header")?.setAttribute("inert", "");
  document.querySelector("main")?.setAttribute("inert", "");

  window.requestAnimationFrame(() => labDrawer?.focus({ preventScroll: true }));
}

function closeLabDrawer() {
  if (!labOverlay || labOverlay.hidden) return;

  labOverlay.hidden = true;
  document.body.style.overflow = "";
  document.querySelector(".site-header")?.removeAttribute("inert");
  document.querySelector("main")?.removeAttribute("inert");

  if (labLastFocus && document.contains(labLastFocus)) {
    labLastFocus.focus({ preventScroll: true });
  }
  labLastFocus = null;
}

function cellText(value) {
  return String(value ?? "").replace(/\s+/g, " ").trim();
}

function normalizeHeaderCell(value) {
  return cellText(value).toLowerCase().replace(/[\s:：]/g, "");
}

function deriveInventoryStatus(statusRaw, detailRaw, substituteRaw) {
  const status = cellText(statusRaw).toLowerCase();

  if (status) {
    if (/替代|substitut|alternative|swap/.test(status)) return "sub";
    if (/采购|缺|不足|无库存|没有|需购|purchase|order|outofstock|unavailable/.test(status)) return "order";
    if (/在库|充足|有库存|可用|instock|available|^有$|^yes$/.test(status)) return "in";
    return "unknown";
  }

  if (cellText(substituteRaw)) return "sub";

  const detail = cellText(detailRaw).toLowerCase();
  if (/不足|缺货|无库存|需采购|采购|outofstock/.test(detail)) return "order";
  if (detail) return "in";
  return "unknown";
}

function parseInventoryRows(rows) {
  const cleanedRows = rows
    .map((row) => (Array.isArray(row) ? row.map(cellText) : [cellText(row)]))
    .filter((row) => row.some(Boolean));

  if (!cleanedRows.length) return [];

  function columnIndex(headers, patterns, exclude) {
    return headers.findIndex((header) => {
      if (exclude && exclude.test(header)) return false;
      return patterns.some((pattern) => pattern.test(header));
    });
  }

  let headerIndex = -1;
  let nameCol = -1;
  let statusCol = -1;
  let detailCol = -1;
  let substituteCol = -1;
  let substituteDetailCol = -1;

  for (let index = 0; index < Math.min(8, cleanedRows.length); index += 1) {
    const row = cleanedRows[index];
    const nonEmpty = row.filter(Boolean);
    const hasName = row.some((cell) => /(试剂名称|耗材名称|reagentname|itemname|^名称$|^name$|^reagent$|^item$|试剂|耗材|reagent|item)/i.test(cell));
    const hasStatus = row.some((cell) => /(库存状态|状态|status|availability)/i.test(cell));
    const hasDetail = row.some((cell) => /(库存说明|库存|规格|数量|说明|detail|quantity|qty|note|备注)/i.test(cell));

    if (hasName && (hasStatus || (hasDetail && nonEmpty.length >= 2))) {
      headerIndex = index;
      break;
    }
  }

  const headers = headerIndex >= 0 ? cleanedRows[headerIndex].map(normalizeHeaderCell) : [];
  const dataStart = headerIndex >= 0 ? headerIndex + 1 : 0;

  if (headerIndex >= 0) {
    nameCol = columnIndex(
      headers,
      [/^(试剂名称|耗材名称|名称|name|reagentname|itemname|reagent|item)$/, /(试剂名称|耗材名称|reagentname|itemname|名称|name|reagent|item)/]
    );
    statusCol = columnIndex(headers, [/(库存状态|状态|status|availability)/]);
    substituteDetailCol = columnIndex(headers, [/(替代说明|替代详情|substitutedetail|substitutenote|subdetail)/]);
    substituteCol = columnIndex(headers, [/(替代建议|替代试剂|替代方案|substitute|alternative)/]);
    detailCol = columnIndex(
      headers,
      [/(库存说明|库存量|库存|规格|数量|说明|备注|detail|quantity|qty|note)/],
      /替代/
    );
  } else {
    nameCol = 0;
    statusCol = 1;
    detailCol = 2;
    substituteCol = 3;
    substituteDetailCol = 4;
  }

  if (nameCol < 0) nameCol = 0;

  const items = [];
  const seen = new Set();

  for (const row of cleanedRows.slice(dataStart)) {
    const name = cellText(row[nameCol]);
    if (!name) continue;
    if (/^(试剂名称|耗材名称|名称|reagent|reagentname|itemname|name)$/i.test(name)) continue;
    if (/^(合计|总计|total)$/i.test(name)) continue;

    const key = normalizeName(name);
    if (!key || seen.has(key)) continue;
    seen.add(key);

    const detail = cellText(detailCol >= 0 ? row[detailCol] : "");
    const substitute = cellText(substituteCol >= 0 ? row[substituteCol] : "");
    const substituteDetail = cellText(substituteDetailCol >= 0 ? row[substituteDetailCol] : "");
    const status = deriveInventoryStatus(statusCol >= 0 ? row[statusCol] : "", detail, substitute);

    items.push({
      name,
      status,
      detail,
      suggestion: substitute
        ? {
            title: /^改用/.test(substitute) ? substitute : `改用 ${substitute}`,
            detail: substituteDetail || "使用库存中的替代试剂"
          }
        : null
    });
  }

  return items;
}

async function readInventoryFile(file) {
  if (!file) return;

  try {
    if (!/\.(xlsx|xls|csv|tsv|txt)$/i.test(file.name)) {
      throw new Error("仅支持 XLSX、CSV 或 TSV 库存表。");
    }
    if (file.size > 10 * 1024 * 1024) {
      throw new Error("文件较大，请控制在 10 MB 以内。");
    }
    if (!window.XLSX) {
      throw new Error("本地表格解析组件未加载，请刷新页面后重试。");
    }

    let workbook;
    if (/\.(xlsx|xls)$/i.test(file.name)) {
      workbook = window.XLSX.read(await file.arrayBuffer(), { type: "array" });
    } else {
      workbook = window.XLSX.read(await file.text(), { type: "string" });
    }

    const sheetName = workbook.SheetNames[0];
    if (!sheetName) throw new Error("文件中没有可读取的工作表。");

    const sheet = workbook.Sheets[sheetName];
    const rows = window.XLSX.utils.sheet_to_json(sheet, { header: 1, defval: "" });
    const items = parseInventoryRows(rows);

    if (!items.length) {
      throw new Error("没有识别到有效试剂行，请下载模板对照表头与格式。");
    }
    if (items.length > LAB_MAX_INVENTORY_ROWS) {
      throw new Error(`库存条目超过 ${LAB_MAX_INVENTORY_ROWS} 行，请精简后再上传。`);
    }

    draftInventory = items;
    draftInventoryFileName = file.name;
    setInventoryError("");
    renderInventoryPreview();
  } catch (error) {
    setInventoryError(error?.message || "库存表解析失败，请检查文件格式。");
  }
}

function downloadInventoryTemplate() {
  const rows = [
    ["试剂名称", "状态", "库存说明", "替代建议", "替代说明"],
    ["DMEM（高糖）", "在库", "500 mL · 在库", "", ""],
    ["Lipofectamine 3000", "可替代", "库存不足", "改用 Lipofectamine 2000", "库存 1 盒 · 建议先做小规模验证"],
    ["无内毒素质粒抽提试剂盒", "需采购", "库存 0 · 货期 2–3 天", "", ""]
  ];

  if (window.XLSX) {
    const sheet = window.XLSX.utils.aoa_to_sheet(rows);
    sheet["!cols"] = [{ wch: 30 }, { wch: 12 }, { wch: 34 }, { wch: 30 }, { wch: 34 }];

    const notesSheet = window.XLSX.utils.aoa_to_sheet([
      ["字段", "说明"],
      ["状态", "填写：在库 / 可替代 / 需采购 / 待确认"],
      ["库存说明", "例如规格、数量、货期"],
      ["替代建议", "填写替代试剂名称，可留空"],
      ["替代说明", "填写库存与验证建议，可留空"]
    ]);
    notesSheet["!cols"] = [{ wch: 18 }, { wch: 52 }];

    const workbook = window.XLSX.utils.book_new();
    window.XLSX.utils.book_append_sheet(workbook, sheet, "库存");
    window.XLSX.utils.book_append_sheet(workbook, notesSheet, "填写说明");
    window.XLSX.writeFile(workbook, "LabFlow-库存模板.xlsx");
    return;
  }

  const escapeCsv = (value) => `"${String(value).replaceAll('"', '""')}"`;
  const csv = "\uFEFF" + rows.map((row) => row.map(escapeCsv).join(",")).join("\r\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = "LabFlow-库存模板.csv";
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

function applyLabProfileToCurrentView() {
  updateLabLinkState();
  renderRecent();
  renderHistory();

  if (currentView === "protocol") {
    renderProtocol(activeProtocolId, { navigate: false });
  }
}

function saveLabDrawer() {
  let maxDays = null;

  if (maxDaysInput && maxDaysInput.value.trim() !== "") {
    const value = Number(maxDaysInput.value);
    if (!Number.isFinite(value) || value < 1) {
      maxDaysInput.reportValidity();
      return;
    }
    maxDays = Math.min(MAX_DAYS, Math.round(value));
  }

  const selectedEquipment = $$("[data-equipment-option]", equipmentGrid)
    .filter((input) => input.checked)
    .map((input) => input.value);

  labProfile = normalizeInventoryProfile({
    inventory: draftInventory,
    inventoryFileName: draftInventoryFileName,
    availableEquipment: selectedEquipment,
    maxDays,
    notes: (labNotesInput?.value || "").trim()
  });

  persistLabProfile();
  closeLabDrawer();
  applyLabProfileToCurrentView();
}

function clearLabProfile() {
  if (!labProfile) return;
  if (!window.confirm("清除实验室条件并恢复示例库存？")) return;

  labProfile = null;
  persistLabProfile();
  closeLabDrawer();
  applyLabProfileToCurrentView();
}

function setView(view, { focus = true, updateHash = true } = {}) {
  const target = view === "protocol" ? protocolView : workspaceView;
  currentView = view;

  workspaceView.hidden = view !== "workspace";
  protocolView.hidden = view !== "protocol";

  if (updateHash) {
    try {
      const nextUrl = view === "protocol" ? "#plan" : window.location.pathname;
      window.history.replaceState(null, "", nextUrl);
    } catch {
      /* The prototype also works without URL state. */
    }
  }

  document.title = view === "protocol"
    ? "LabFlow — 实验方案"
    : "LabFlow — 从论文到实验台";

  window.scrollTo({ top: 0, behavior: "auto" });

  if (focus) {
    window.requestAnimationFrame(() => {
      const heading = $("h1", target);
      heading?.focus({ preventScroll: true });
    });
  }
}

function formatHistoryDate(value) {
  const date = value ? new Date(value) : null;
  if (!date || Number.isNaN(date.getTime())) return "已解析";

  const now = new Date();
  const options = {
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false
  };

  if (date.getFullYear() !== now.getFullYear()) {
    options.year = "numeric";
  }

  return new Intl.DateTimeFormat("zh-CN", options).format(date);
}

function protocolCardMarkup(protocol, { history = false } = {}) {
  const titleMarkup = history
    ? escapeHtml(protocol.title)
    : (protocol.cardTitleLines || [protocol.title])
        .map((line) => escapeHtml(line))
        .join("<br>");

  const topLabel = [protocol.journal, protocol.year].filter(Boolean).join(" · ") || "PDF 解析";
  const metaTail = history ? formatHistoryDate(protocol.createdAt) : protocol.duration;
  const actionAttribute = history
    ? `data-history="${escapeHtml(protocol.id)}"`
    : `data-sample="${escapeHtml(protocol.id)}"`;
  const actionLabel = history
    ? `打开历史方案：${escapeHtml(protocol.title)}`
    : `打开示例方案：${escapeHtml(protocol.title)}`;

  return `
    <button class="paper-card" type="button" ${actionAttribute} aria-label="${actionLabel}">
      <span class="card-art" aria-hidden="true">${ICONS[protocol.icon] || ICONS.file}</span>
      <span class="card-top">
        <span class="journal">${escapeHtml(topLabel)}</span>
        <span class="card-arrow">${ICONS.arrow}</span>
      </span>
      <span class="card-title">${titleMarkup}</span>
      <span class="card-meta">
        ${protocol.steps.length} 个步骤
        <i aria-hidden="true"></i>
        ${escapeHtml(metaTail || "")}
      </span>
      <span class="card-foot">
        <span class="status-chip tone-${protocol.tone}">
          <span class="status-dot" aria-hidden="true"></span>
          ${escapeHtml(protocol.status)}
        </span>
        <span class="card-score">可行性 <strong>${protocol.feasibility}</strong></span>
      </span>
    </button>
  `;
}

function loadHistoryRecords() {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];

    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    return parsed
      .filter((item) => item && typeof item === "object" && item.id && Array.isArray(item.steps) && item.steps.length)
      .slice(0, HISTORY_LIMIT);
  } catch {
    return [];
  }
}

function persistHistoryRecords() {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(historyRecords));
  } catch {
    historyRecords = historyRecords.slice(0, 5);
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(historyRecords));
    } catch {
      /* Keep the current session usable even if local storage is full. */
    }
  }
}

function renderHistory() {
  if (!historySection || !historyGrid) return;

  if (!historyRecords.length) {
    historySection.hidden = true;
    historyGrid.innerHTML = "";
    return;
  }

  historySection.hidden = false;
  historyGrid.innerHTML = historyRecords.map((record) => {
    if (!uploadedProtocols.has(record.id)) {
      uploadedProtocols.set(record.id, record);
    }
    return protocolCardMarkup(getEffectiveProtocol(record.id), { history: true });
  }).join("");
}

function saveProtocolToHistory(protocol) {
  const record = {
    ...protocol,
    createdAt: protocol.createdAt || new Date().toISOString()
  };

  uploadedProtocols.set(record.id, record);
  historyRecords = [
    record,
    ...historyRecords.filter((item) => item.id !== record.id)
  ].slice(0, HISTORY_LIMIT);

  persistHistoryRecords();
  renderHistory();
}

function rememberActiveProtocol(id) {
  try {
    sessionStorage.setItem(ACTIVE_PROTOCOL_KEY, id);
  } catch {
    /* sessionStorage can be unavailable in some local contexts */
  }
}

function openHistoryProtocol(id) {
  if (!uploadedProtocols.has(id)) return;
  activeProtocolId = id;
  rememberActiveProtocol(id);
  renderProtocol(id);
}

function clearHistoryRecords() {
  if (!historyRecords.length) return;
  if (!window.confirm("清空本地历史解析记录？")) return;

  historyRecords = [];
  uploadedProtocols.clear();
  activeProtocolId = "crispr";
  try {
    localStorage.removeItem(HISTORY_KEY);
    sessionStorage.removeItem(ACTIVE_PROTOCOL_KEY);
  } catch {
    /* no-op */
  }
  renderHistory();
}

function renderRecent() {
  const sectionNote = $("#recentNote");
  if (sectionNote) {
    sectionNote.textContent = labProfile ? "实验室条件已应用" : "示例数据";
  }

  recentGrid.innerHTML = protocolOrder.map((id) => (
    protocolCardMarkup(getEffectiveProtocol(id))
  )).join("");
}

function renderSteps(protocol) {
  const steps = $("#steps");

  steps.innerHTML = protocol.steps.map((step, index) => {
    const isOpen = index === 0;
    const number = String(index + 1).padStart(2, "0");
    const details = Array.isArray(step.details) ? step.details : [];
    const summary = step.summary || "";

    const detailsMarkup = details.length
      ? `<div class="step-details">
          ${details.map((detail) => `
            <div class="step-detail">
              <span>${escapeHtml(detail.label)}</span>
              <strong>${escapeHtml(detail.value)}</strong>
            </div>
          `).join("")}
        </div>`
      : "";

    const sourceMarkup = step.source
      ? `<span class="source-label">${ICONS.file}${escapeHtml(step.source)}</span>`
      : "";

    const sourceRowMarkup = step.source || step.quote
      ? `<div class="step-source">
          ${sourceMarkup}
          ${step.quote ? '<button class="quote-toggle" type="button" aria-expanded="false">查看原文</button>' : ""}
        </div>`
      : "";

    const quoteMarkup = step.quote
      ? `<blockquote class="quote" hidden>“${escapeHtml(step.quote)}”</blockquote>`
      : "";

    return `
      <li class="step${isOpen ? " is-open" : ""}">
        <div class="step-rail" aria-hidden="true">
          <span class="step-index">${number}</span>
          <span class="step-line"></span>
        </div>
        <div class="step-body">
          <button
            class="step-head"
            type="button"
            aria-expanded="${isOpen}"
            aria-controls="step-content-${index}"
            id="step-head-${index}"
          >
            <span>
              <span class="step-head-title">${escapeHtml(step.title)}</span>
              <span class="step-meta">
                ${step.day ? `<span>${escapeHtml(step.day)}</span>` : ""}
                ${step.duration ? `<span>${escapeHtml(step.duration)}</span>` : ""}
                ${step.critical ? '<span class="critical-tag"><i aria-hidden="true"></i>关键步骤</span>' : ""}
              </span>
            </span>
            <span class="step-chevron" aria-hidden="true">${ICONS.chevron}</span>
          </button>
          <div
            class="step-content"
            id="step-content-${index}"
            role="region"
            aria-labelledby="step-head-${index}"
            ${isOpen ? "" : "hidden"}
          >
            ${summary ? `<p class="step-summary">${escapeHtml(summary)}</p>` : ""}
            ${detailsMarkup}
            ${sourceRowMarkup}
            ${quoteMarkup}
          </div>
        </div>
      </li>
    `;
  }).join("");
}

function renderReagents(protocol) {
  $("#reagents").innerHTML = protocol.reagents.map((reagent) => `
    <li class="reagent">
      <div class="reagent-main">
        <div>
          <span class="reagent-name">${escapeHtml(reagent.name)}</span>
          <span class="reagent-detail">${escapeHtml(reagent.detail)}</span>
        </div>
        <span class="status-label status-${reagent.status}">
          <i aria-hidden="true"></i>
          ${LAB_STATUS_TEXT[reagent.status] || LAB_STATUS_TEXT.unknown}
        </span>
      </div>
      ${reagent.suggestion ? `
        <div class="substitution">
          <span class="sub-icon" aria-hidden="true">${ICONS.swap}</span>
          <div>
            <div class="sub-title">${escapeHtml(reagent.suggestion.title)}</div>
            <div class="sub-detail">${escapeHtml(reagent.suggestion.detail)}</div>
          </div>
        </div>
      ` : ""}
    </li>
  `).join("");
}

function renderCautions(protocol) {
  $("#cautions").innerHTML = protocol.cautions.map((caution) => `
    <div class="caution">
      <span class="caution-icon" aria-hidden="true">${ICONS.alert}</span>
      <div>
        <p class="caution-text">${escapeHtml(caution.text)}</p>
        <span class="caution-source">${escapeHtml(caution.source)}</span>
      </div>
    </div>
  `).join("");
}

function renderProtocol(id, { navigate = true } = {}) {
  const protocol = getEffectiveProtocol(id) || protocols.crispr;
  activeProtocolId = protocol.id;

  const uploaded = protocol.origin === "uploaded";
  const titleElement = $("#protocolTitle");
  titleElement.textContent = protocol.title;
  titleElement.title = protocol.paperTitle || protocol.title;

  if (sampleLabel) sampleLabel.textContent = uploaded ? "PDF 解析" : "示例方案";
  if (resultNoteText) {
    resultNoteText.textContent = uploaded
      ? "模型解析结果仅供参考，关键参数请回到原文核实后再执行。"
      : "参数已标注原文出处，执行前请结合实验室安全规范与设备条件复核。";
  }

  const metaParts = [];
  if (protocol.journal) metaParts.push(protocol.journal);
  if (protocol.year) metaParts.push(protocol.year);
  metaParts.push(`${protocol.steps.length} 个步骤`);
  if (protocol.duration) metaParts.push(`实验周期 ${protocol.duration}`);

  $("#protocolMeta").innerHTML = metaParts.map((part, index) => (
    `${index > 0 ? '<span class="meta-sep" aria-hidden="true"></span>' : ""}<span>${escapeHtml(part)}</span>`
  )).join("");

  const inStock = protocol.reagents.filter((item) => item.status === "in").length;
  const substituable = protocol.reagents.filter((item) => item.status === "sub").length;
  const toOrder = protocol.reagents.filter((item) => item.status === "order").length;
  const unknown = protocol.reagents.filter((item) => item.status === "unknown").length;
  const inventoryNote = [
    substituable ? `${substituable} 项可替代` : "",
    toOrder ? `${toOrder} 项需采购` : "",
    unknown ? `${unknown} 项待确认` : ""
  ].filter(Boolean).join(" · ") || "全部试剂在库";
  const criticalSteps = protocol.steps.filter((step) => step.critical).length;

  $("#metrics").innerHTML = `
    <div class="metric">
      <span class="metric-label">可行性</span>
      <div class="metric-value">${protocol.feasibility}<span>/100</span></div>
      <div class="metric-bar" aria-hidden="true"><span style="width: ${protocol.feasibility}%"></span></div>
    </div>
    <div class="metric">
      <span class="metric-label">库存匹配</span>
      <div class="metric-value">${inStock}<span>/ ${protocol.reagents.length}</span></div>
      <div class="metric-note">${inventoryNote}</div>
    </div>
    <div class="metric">
      <span class="metric-label">关键风险</span>
      <div class="metric-value">${protocol.cautions.length}<span>项</span></div>
      <div class="metric-note">${criticalSteps} 个关键步骤已标记</div>
    </div>
  `;

  const stepCount = protocol.steps.length;
  const pendingItems = substituable + toOrder + unknown;
  $("#stepCount").textContent = `${stepCount} 个步骤`;
  $("#reagentCount").textContent = pendingItems ? `${pendingItems} 项需处理` : "库存充足";

  renderSteps(protocol);
  renderReagents(protocol);
  renderCautions(protocol);
  renderLabContext(protocol);
  renderLabNote(protocol);

  if (navigate) setView("protocol", { focus: false });
}

function formatPrintDate() {
  return new Intl.DateTimeFormat("zh-CN", {
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false
  }).format(new Date());
}

function buildPrintReport() {
  const printReport = $("#printReport");
  if (!printReport) return;

  const protocol = getEffectiveProtocol(activeProtocolId) || protocols.crispr;
  const uploaded = protocol.origin === "uploaded";
  const sourceType = uploaded ? "PDF 解析" : "示例方案";
  const steps = Array.isArray(protocol.steps) ? protocol.steps : [];
  const reagents = Array.isArray(protocol.reagents) ? protocol.reagents : [];
  const cautions = Array.isArray(protocol.cautions) ? protocol.cautions : [];

  const inStock = reagents.filter((item) => item.status === "in").length;
  const substituable = reagents.filter((item) => item.status === "sub").length;
  const toOrder = reagents.filter((item) => item.status === "order").length;
  const unknown = reagents.filter((item) => item.status === "unknown").length;
  const criticalSteps = steps.filter((step) => step.critical).length;
  const inventoryNote = [
    substituable ? `${substituable} 项可替代` : "",
    toOrder ? `${toOrder} 项需采购` : "",
    unknown ? `${unknown} 项待确认` : ""
  ].filter(Boolean).join(" · ") || "全部试剂在库";

  const metaParts = [];
  if (protocol.journal) metaParts.push(protocol.journal);
  if (protocol.year) metaParts.push(protocol.year);
  metaParts.push(`${steps.length} 个步骤`);
  if (protocol.duration) metaParts.push(`实验周期 ${protocol.duration}`);
  const metaMarkup = metaParts
    .map((part) => `<span>${escapeHtml(part)}</span>`)
    .join("");

  const paperTitleMarkup = uploaded && protocol.paperTitle
    ? `<p class="pr-paper-title">${escapeHtml(protocol.paperTitle)}</p>`
    : "";

  const modelLabel = uploaded
    ? `解析模型 ${escapeHtml(protocol.model || "GLM")}`
    : "内置示例方案";

  const conditionItems = [];
  if (protocol.lab) {
    conditionItems.push(
      protocol.lab.hasInventory
        ? `库存表 ${protocol.lab.inventoryCount} 项`
        : (uploaded ? "未配置库存" : "示例库存")
    );

    if (protocol.lab.missingEquipment.length) {
      conditionItems.push(`缺少 ${protocol.lab.missingEquipment.length} 项设备`);
    } else if (protocol.lab.availableEquipment.length) {
      conditionItems.push(`设备 ${protocol.lab.availableEquipment.length} 项可用`);
    } else {
      conditionItems.push("未登记设备");
    }

    if (protocol.lab.maxDays) conditionItems.push(`周期上限 ${protocol.lab.maxDays} 天`);
    if (protocol.lab.notes) conditionItems.push("含补充限制");
  } else if (uploaded) {
    conditionItems.push("尚未配置库存与设备");
  } else {
    conditionItems.push("示例库存", "未配置设备");
  }

  const conditionsMarkup = conditionItems.length
    ? `<div class="pr-conditions">
        <span class="pr-conditions-label">实验室条件</span>
        ${conditionItems.map((item) => `<span class="pr-conditions-item">${escapeHtml(item)}</span>`).join("")}
      </div>`
    : "";

  const stepMarkup = steps.map((step, index) => {
    const details = Array.isArray(step.details) ? step.details : [];
    const metaBits = [];
    if (step.day) metaBits.push(`<span>${escapeHtml(step.day)}</span>`);
    if (step.duration) metaBits.push(`<span>${escapeHtml(step.duration)}</span>`);
    if (step.critical) metaBits.push('<span class="pr-critical">关键步骤</span>');

    const detailsMarkup = details.length
      ? `<div class="pr-details">
          ${details.map((detail) => `
            <div class="pr-detail">
              <span class="pr-detail-label">${escapeHtml(detail.label || "")}</span>
              <span class="pr-detail-value">${escapeHtml(detail.value || "")}</span>
            </div>`).join("")}
        </div>`
      : "";

    return `
      <li class="pr-step">
        <span class="pr-step-index">${String(index + 1).padStart(2, "0")}</span>
        <div>
          <div class="pr-step-head">
            <h3 class="pr-step-title">${escapeHtml(step.title || "")}</h3>
            ${metaBits.length ? `<span class="pr-step-meta">${metaBits.join("")}</span>` : ""}
          </div>
          ${step.summary ? `<p class="pr-step-summary">${escapeHtml(step.summary)}</p>` : ""}
          ${detailsMarkup}
          ${step.source ? `<div class="pr-step-source">来源：${escapeHtml(step.source)}</div>` : ""}
          ${step.quote ? `<blockquote class="pr-quote">“${escapeHtml(step.quote)}”</blockquote>` : ""}
        </div>
      </li>`;
  }).join("");

  const reagentMarkup = reagents.length
    ? reagents.map((reagent) => {
        const suggestion = reagent.suggestion;
        return `
          <tr>
            <td><span class="pr-reagent-name">${escapeHtml(reagent.name || "")}</span></td>
            <td>
              <span class="pr-status status-${reagent.status || "unknown"}">
                <span class="pr-status-dot" aria-hidden="true"></span>
                ${escapeHtml(LAB_STATUS_TEXT[reagent.status] || reagent.status || "待确认")}
              </span>
            </td>
            <td>
              <span class="pr-reagent-detail">${escapeHtml(reagent.detail || "未标注")}</span>
            </td>
            <td>
              ${suggestion
                ? `<span class="pr-sub-title">${escapeHtml(suggestion.title || "")}</span><span class="pr-sub-detail">${escapeHtml(suggestion.detail || "")}</span>`
                : "—"}
            </td>
          </tr>`;
      }).join("")
    : `<tr><td colspan="4" class="pr-empty">未提取到试剂与耗材信息。</td></tr>`;

  const cautionMarkup = cautions.length
    ? cautions.map((caution) => `
        <li class="pr-caution">
          <span class="pr-caution-icon" aria-hidden="true">${ICONS.alert}</span>
          <div>
            <p class="pr-caution-text">${escapeHtml(caution.text || "")}</p>
            ${caution.source ? `<span class="pr-caution-source">${escapeHtml(caution.source)}</span>` : ""}
          </div>
        </li>`).join("")
    : `<li class="pr-empty">未提取到关键注意事项。</li>`;

  const notesMarkup = protocol.lab?.notes
    ? `<section class="pr-section">
        <div class="pr-section-head">
          <h2 class="pr-section-title"><span class="pr-section-no">04</span>实验室补充条件</h2>
        </div>
        <p class="pr-note">${escapeHtml(protocol.lab.notes)}</p>
      </section>`
    : "";

  const checklistItems = [];
  if (protocol.lab?.hasInventory) {
    const pending = substituable + toOrder + unknown;
    checklistItems.push(
      pending
        ? `确认 ${reagents.length} 项试剂中 ${inStock} 项在库、${pending} 项需处理`
        : `确认 ${reagents.length} 项试剂均已备齐`
    );
  } else {
    checklistItems.push("确认试剂库存与替代方案");
  }

  if (protocol.lab?.missingEquipment?.length) {
    checklistItems.push(`确认 ${protocol.lab.missingEquipment.length} 项缺失设备的替代安排`);
  } else if (protocol.lab?.availableEquipment?.length) {
    checklistItems.push(`确认 ${protocol.lab.availableEquipment.length} 项设备的可用时段`);
  } else {
    checklistItems.push("确认所需设备与耗材");
  }

  checklistItems.push(
    criticalSteps
      ? `重点核对 ${criticalSteps} 个关键步骤的参数`
      : "重点核对关键步骤的参数"
  );
  checklistItems.push(`阅读并确认 ${cautions.length} 项注意事项`);
  if (protocol.lab?.notes) checklistItems.push("确认实验室补充条件均已满足");
  checklistItems.push(uploaded ? "回到原文核对模型提取结果" : "回到原始文献核对示例参数");

  const checklistMarkup = `
    <section class="pr-section">
      <div class="pr-section-head">
        <h2 class="pr-section-title"><span class="pr-section-no">${protocol.lab?.notes ? "05" : "04"}</span>执行前确认</h2>
        <span class="pr-section-count">建议逐项核对</span>
      </div>
      <ul class="pr-checklist">
        ${checklistItems.map((item) => `
          <li><span class="pr-check-box" aria-hidden="true"></span><span>${escapeHtml(item)}</span></li>
        `).join("")}
      </ul>
    </section>`;

  const footerNote = uploaded
    ? "模型解析结果 · 执行前请回到原文核实"
    : "示例方案 · 仅用于演示";

  printReport.innerHTML = `
    <header class="pr-head">
      <div class="pr-brand">
        ${PRINT_LOGO}
        <span class="pr-brand-name">LabFlow</span>
        <span class="pr-brand-divider" aria-hidden="true"></span>
        <span class="pr-brand-sub">实验方案文档</span>
      </div>
      <div class="pr-generated">
        <span>生成于 <strong>${escapeHtml(formatPrintDate())}</strong></span>
        <span>${modelLabel}</span>
      </div>
    </header>

    <div class="pr-title-block">
      <div class="pr-kicker">实验方案 · ${sourceType}</div>
      <h1 class="pr-title">${escapeHtml(protocol.title || "")}</h1>
      ${paperTitleMarkup}
      <div class="pr-meta">${metaMarkup}</div>
    </div>

    <div class="pr-metrics">
      <div class="pr-metric">
        <span class="pr-metric-label">可行性</span>
        <span class="pr-metric-value">${protocol.feasibility}<small>/100</small></span>
        <span class="pr-metric-bar" aria-hidden="true"><span style="width: ${Math.max(0, Math.min(100, Number(protocol.feasibility) || 0))}%"></span></span>
        <span class="pr-metric-note">${labProfile ? "方法 + 实验室条件" : (uploaded ? "仅方法评估" : "示例方案评估")}</span>
      </div>
      <div class="pr-metric">
        <span class="pr-metric-label">库存匹配</span>
        <span class="pr-metric-value">${inStock}<small>/ ${reagents.length}</small></span>
        <span class="pr-metric-note">${escapeHtml(inventoryNote)}</span>
      </div>
      <div class="pr-metric">
        <span class="pr-metric-label">关键风险</span>
        <span class="pr-metric-value">${cautions.length}<small>项</small></span>
        <span class="pr-metric-note">${criticalSteps} 个关键步骤已标记</span>
      </div>
    </div>

    ${conditionsMarkup}

    <section class="pr-section">
      <div class="pr-section-head">
        <h2 class="pr-section-title"><span class="pr-section-no">01</span>执行流程</h2>
        <span class="pr-section-count">${steps.length} 个步骤</span>
      </div>
      <ul class="pr-steps">${stepMarkup}</ul>
    </section>

    <section class="pr-section">
      <div class="pr-section-head">
        <h2 class="pr-section-title"><span class="pr-section-no">02</span>试剂与耗材</h2>
        <span class="pr-section-count">${inStock}/${reagents.length} 项在库</span>
      </div>
      <table class="pr-table">
        <thead>
          <tr>
            <th style="width: 31%">试剂 / 耗材</th>
            <th style="width: 12%">状态</th>
            <th style="width: 29%">库存说明</th>
            <th style="width: 28%">替代建议</th>
          </tr>
        </thead>
        <tbody>${reagentMarkup}</tbody>
      </table>
    </section>

    <section class="pr-section">
      <div class="pr-section-head">
        <h2 class="pr-section-title"><span class="pr-section-no">03</span>关键注意事项</h2>
        <span class="pr-section-count">${cautions.length} 项</span>
      </div>
      <ul class="pr-cautions">${cautionMarkup}</ul>
    </section>

    ${notesMarkup}

    ${checklistMarkup}

    <footer class="pr-footer">
      <span>LabFlow · 从论文到实验台</span>
      <span>${footerNote}</span>
    </footer>
  `;
}

function toggleStep(stepElement) {
  const stepList = $$(".step", $("#steps"));
  const willOpen = !stepElement.classList.contains("is-open");

  stepList.forEach((item) => {
    const shouldOpen = willOpen && item === stepElement;
    item.classList.toggle("is-open", shouldOpen);

    const head = $(".step-head", item);
    const content = $(".step-content", item);
    head?.setAttribute("aria-expanded", String(shouldOpen));
    if (content) content.hidden = !shouldOpen;
  });
}

function toggleQuote(button) {
  const content = button.closest(".step-content");
  const quote = $(".quote", content);
  if (!quote) return;

  const willShow = quote.hidden;
  quote.hidden = !willShow;
  button.setAttribute("aria-expanded", String(willShow));
  button.textContent = willShow ? "收起原文" : "查看原文";
}

function showInputError() {
  window.clearTimeout(dropSubTimer);
  dropzone.classList.remove("is-error");
  void dropzone.offsetWidth;
  dropzone.classList.add("is-error");
  dropSub.textContent = "请选择 PDF 文件";

  dropSubTimer = window.setTimeout(() => {
    dropzone.classList.remove("is-error");
    dropSub.textContent = "或点击选择文件";
  }, 2100);
}

function prepareProcessingOverlay({ title, file, stage, progress }) {
  processingCard.classList.remove("is-error");
  processingTitle.textContent = title;
  processingFile.textContent = file;
  processingStage.textContent = stage;
  processingBar.style.width = `${progress}%`;
  processingErrorMessage.textContent = "";
  processingError.hidden = true;
  processingOverlay.hidden = false;
  document.body.style.overflow = "hidden";
}

function closeProcessingOverlay({ restoreFocus = true } = {}) {
  processingOverlay.hidden = true;
  processingCard.classList.remove("is-error");
  processingError.hidden = true;
  processingErrorMessage.textContent = "";
  document.body.style.overflow = "";

  if (restoreFocus && lastFocusedElement && document.contains(lastFocusedElement)) {
    lastFocusedElement.focus({ preventScroll: true });
  }
  lastFocusedElement = null;
}

function showProcessingError(message) {
  processing = false;
  processingCard.classList.add("is-error");
  processingTitle.textContent = "解析失败";
  processingErrorMessage.textContent = message || "解析失败，请重试。";
  processingError.hidden = false;
  window.requestAnimationFrame(() => processingClose?.focus({ preventScroll: true }));
}

function sleep(ms) {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

async function runProcessing(fileLabel, protocolId) {
  if (processing) return;
  processing = true;
  lastFocusedElement = document.activeElement;

  const target = protocols[protocolId] || protocols.crispr;
  prepareProcessingOverlay({
    title: "正在解析论文",
    file: fileLabel,
    stage: "读取文献结构",
    progress: 10
  });

  await sleep(380);
  processingStage.textContent = "提取实验参数";
  processingBar.style.width = "40%";

  await sleep(430);
  processingStage.textContent = "匹配实验室库存";
  processingBar.style.width = "72%";

  await sleep(430);
  processingStage.textContent = "生成执行方案";
  processingBar.style.width = "100%";

  await sleep(420);

  renderProtocol(target.id);
  closeProcessingOverlay({ restoreFocus: false });
  processing = false;

  window.requestAnimationFrame(() => {
    $("#protocolTitle")?.focus({ preventScroll: true });
  });
}

function uploadErrorMessage(error, response) {
  if (error instanceof TypeError) {
    return "无法连接本地解析服务。请确认已运行 LabFlow-server/server.mjs，并从 http://127.0.0.1:4174 打开页面。";
  }
  if (response?.status === 404) {
    return "本地解析服务没有响应。请确认页面由 LabFlow-server 提供，而不是普通静态服务器。";
  }
  return error?.message || "解析失败，请稍后重试。";
}

async function analyzePdf(file) {
  if (processing) return;
  processing = true;
  lastFocusedElement = document.activeElement;

  prepareProcessingOverlay({
    title: "正在解析论文",
    file: file.name,
    stage: "读取论文结构",
    progress: 12
  });

  let response = null;

  try {
    await sleep(220);
    processingStage.textContent = "提取文本并解析实验参数";
    processingBar.style.width = "55%";

    response = await fetch("/api/parse", {
      method: "POST",
      headers: { "Content-Type": "application/pdf" },
      body: file
    });

    const contentType = response.headers.get("content-type") || "";
    const data = contentType.includes("application/json")
      ? await response.json().catch(() => null)
      : null;

    if (!response.ok) {
      throw new Error(data?.error || `模型解析失败（HTTP ${response.status}）。`);
    }

    if (!data?.protocol || !Array.isArray(data.protocol.steps) || !data.protocol.steps.length) {
      throw new Error("模型返回的方案结构不完整，请重试。");
    }

    processingStage.textContent = "生成执行方案";
    processingBar.style.width = "90%";
    await sleep(200);

    saveProtocolToHistory(data.protocol);
    activeProtocolId = data.protocol.id;
    rememberActiveProtocol(activeProtocolId);
    renderProtocol(data.protocol.id);
    processingBar.style.width = "100%";
    await sleep(220);

    closeProcessingOverlay({ restoreFocus: false });
    processing = false;

    window.requestAnimationFrame(() => {
      $("#protocolTitle")?.focus({ preventScroll: true });
    });
  } catch (error) {
    showProcessingError(uploadErrorMessage(error, response));
  }
}

function handleFile(file) {
  if (!file) return;

  const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
  if (!isPdf) {
    showInputError();
    return;
  }

  analyzePdf(file);
}

function openSample(protocolId) {
  const protocol = protocols[protocolId] || protocols.crispr;
  activeProtocolId = protocol.id;
  rememberActiveProtocol(protocol.id);
  runProcessing(`${protocol.journal} · ${protocol.year}`, protocol.id);
}

function init() {
  const initialView = window.location.hash === "#plan" ? "protocol" : "workspace";

  labProfile = loadLabProfile();
  historyRecords = loadHistoryRecords();
  historyRecords.forEach((record) => uploadedProtocols.set(record.id, record));

  if (initialView === "protocol") {
    try {
      const lastActive = sessionStorage.getItem(ACTIVE_PROTOCOL_KEY);
      if (lastActive && (protocols[lastActive] || uploadedProtocols.has(lastActive))) {
        activeProtocolId = lastActive;
      }
    } catch {
      /* no-op */
    }
  }

  renderRecent();
  renderHistory();
  renderProtocol(activeProtocolId, { navigate: false });
  setView(initialView, { focus: false });
  updateLabLinkState();

  $$("[data-lab-trigger]").forEach((button) => {
    button.addEventListener("click", openLabDrawer);
  });

  labClose?.addEventListener("click", closeLabDrawer);
  labCancel?.addEventListener("click", closeLabDrawer);
  labOverlay?.addEventListener("click", (event) => {
    if (event.target === labOverlay) closeLabDrawer();
  });

  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;

    if (labOverlay && !labOverlay.hidden) {
      closeLabDrawer();
      return;
    }

    if (processingOverlay && !processingOverlay.hidden && processingCard.classList.contains("is-error")) {
      closeProcessingOverlay();
    }
  });

  processingClose?.addEventListener("click", () => closeProcessingOverlay());
  processingRetry?.addEventListener("click", () => {
    closeProcessingOverlay();
    fileInput.click();
  });

  window.addEventListener("hashchange", () => {
    const nextView = window.location.hash === "#plan" ? "protocol" : "workspace";
    if (nextView === "protocol" && currentView !== "protocol") {
      renderProtocol(activeProtocolId, { navigate: false });
    }
    if (nextView !== currentView) {
      setView(nextView, { focus: false, updateHash: false });
    }
  });

  inventoryUploadButton?.addEventListener("click", () => inventoryFileInput?.click());

  inventoryFileInput?.addEventListener("change", async () => {
    const file = inventoryFileInput.files?.[0];
    if (file) await readInventoryFile(file);
    inventoryFileInput.value = "";
  });

  removeInventory?.addEventListener("click", () => {
    draftInventory = [];
    draftInventoryFileName = "";
    setInventoryError("");
    renderInventoryPreview();
  });

  downloadInventoryTemplateButton?.addEventListener("click", downloadInventoryTemplate);

  equipmentGrid?.addEventListener("change", (event) => {
    const input = event.target.closest("[data-equipment-option]");
    if (!input) return;

    if (input.checked) {
      if (!draftEquipment.includes(input.value)) draftEquipment.push(input.value);
    } else {
      draftEquipment = draftEquipment.filter((name) => name !== input.value);
    }
    updateEquipmentCount();
  });

  $("#equipmentSearch")?.addEventListener("input", filterEquipmentOptions);
  $("#selectAllEquipment")?.addEventListener("click", () => setAllEquipment(true));
  $("#clearEquipment")?.addEventListener("click", () => setAllEquipment(false));

  labSave?.addEventListener("click", saveLabDrawer);
  clearLabProfileButton?.addEventListener("click", clearLabProfile);
  clearHistoryButton?.addEventListener("click", clearHistoryRecords);

  $$("[data-upload-trigger]").forEach((button) => {
    button.addEventListener("click", () => fileInput.click());
  });

  fileInput.addEventListener("change", () => {
    const file = fileInput.files?.[0];
    if (file) handleFile(file);
    fileInput.value = "";
  });

  document.addEventListener("click", (event) => {
    const sampleButton = event.target.closest("[data-sample]");
    if (sampleButton) {
      openSample(sampleButton.dataset.sample);
      return;
    }

    const historyButton = event.target.closest("[data-history]");
    if (historyButton) openHistoryProtocol(historyButton.dataset.history);
  });

  $$("[data-home]").forEach((button) => {
    button.addEventListener("click", () => setView("workspace"));
  });

  $$("[data-export]").forEach((button) => {
    button.addEventListener("click", () => {
      buildPrintReport();
      window.print();
    });
  });

  window.addEventListener("beforeprint", buildPrintReport);

  $("#steps").addEventListener("click", (event) => {
    const quoteButton = event.target.closest(".quote-toggle");
    if (quoteButton) {
      toggleQuote(quoteButton);
      return;
    }

    const stepHead = event.target.closest(".step-head");
    if (stepHead) {
      const step = stepHead.closest(".step");
      if (step) toggleStep(step);
    }
  });

  ["dragenter", "dragover"].forEach((eventName) => {
    uploadCard.addEventListener(eventName, (event) => {
      event.preventDefault();
      event.stopPropagation();
      dropzone.classList.add("is-dragging");
    });
  });

  uploadCard.addEventListener("dragleave", (event) => {
    if (event.relatedTarget && uploadCard.contains(event.relatedTarget)) return;
    dropzone.classList.remove("is-dragging");
  });

  uploadCard.addEventListener("drop", (event) => {
    event.preventDefault();
    event.stopPropagation();
    dropzone.classList.remove("is-dragging");
    const file = event.dataTransfer?.files?.[0];
    handleFile(file);
  });

  document.addEventListener("dragover", (event) => event.preventDefault());
  document.addEventListener("drop", (event) => event.preventDefault());

}

init();
