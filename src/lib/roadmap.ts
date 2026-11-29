import type { NoteMeta, NoteTopic } from "@/lib/notes";

export interface RoadmapSubtopic {
  title: string;
  noteSlugs?: string[];
}

export interface RoadmapStageDef {
  id: string;
  order: number;
  code: string;
  phase: string;
  title: string;
  subtitle: string;
  prerequisites: string[];
  matchTopics?: NoteTopic[];
  matchSlugs?: string[];
  subtopics: RoadmapSubtopic[];
}

export interface RoadmapStageWithNotes extends RoadmapStageDef {
  notes: NoteMeta[];
  coveredSubtopics: number;
}

export const AI_INFRA_ROADMAP: RoadmapStageDef[] = [
  {
    id: "stage-01-transformer-llm",
    order: 1,
    code: "Stage 01",
    phase: "模型架构",
    title: "Transformer 与现代 LLM 架构（含 MoE）",
    subtitle: "推理工程师的第一课：彻底吃透 Self-Attention、GQA/MLA、RoPE、SwiGLU、自回归 Prefill/Decode 账本，以及现代 MoE 稀疏专家路由结构。",
    prerequisites: [],
    matchSlugs: [],
    subtopics: [
      { title: "Self-Attention 与 GQA / MLA 注意力演进" },
      { title: "RoPE 位置编码、RMSNorm 与 SwiGLU FFN" },
      { title: "自回归推理（Prefill vs Decode）算力与显存账本" },
      { title: "MoE 稀疏专家架构与 Top-K Router 路由机制" },
    ],
  },
  {
    id: "stage-02-gpu-comm",
    order: 2,
    code: "Stage 02",
    phase: "硬件互联",
    title: "GPU 硬件体系与集群集合通信",
    subtitle: "懂硬件才能做真优化：理解 SM/Tensor Core、HBM vs SRAM 带宽墙、Roofline 模型，以及多卡 NVLink/RDMA 拓扑与 NCCL 集合通信原语。",
    prerequisites: ["Stage 01"],
    matchSlugs: ["nccl-ring-allreduce"],
    subtopics: [
      { title: "NVIDIA GPU 架构演进（Volta → Hopper → Blackwell）" },
      { title: "存储层次（HBM / L2 / SRAM）与 Roofline 性能建模" },
      { title: "NVLink / InfiniBand 拓扑与 NCCL Ring-AllReduce", noteSlugs: ["nccl-ring-allreduce"] },
    ],
  },
  {
    id: "stage-03-cuda-kernels",
    order: 3,
    code: "Stage 03",
    phase: "算子编程",
    title: "CUDA / Triton 编程与核心算子优化",
    subtitle: "打通底层计算加速：从 CUDA 线程/内存模型、Warp 访存合并、GEMM/Online Softmax 融合，到 FlashAttention 分块与 Triton 算子开发。",
    prerequisites: ["Stage 02"],
    matchTopics: ["Kernel & CUDA"],
    subtopics: [
      { title: "CUDA 编程与内存模型、Warp 执行与 Occupancy" },
      { title: "经典算子优化：Reduce / GEMM Tiling / Online Softmax" },
      { title: "FlashAttention 分块融合与存储层次推演", noteSlugs: ["flash-attention-tiling"] },
      { title: "Triton 算子开发与内核算子融合" },
    ],
  },
  {
    id: "stage-04-inference-engine",
    order: 4,
    code: "Stage 04",
    phase: "推理引擎",
    title: "LLM 推理引擎核心（vLLM / SGLang）",
    subtitle: "吃透现代高吞吐推理引擎：KV Cache 分页显存、Continuous Batching、Prefix Cache 与 RadixAttention、Chunked Prefill 及 Piecewise CUDA Graph。",
    prerequisites: ["Stage 01", "Stage 03"],
    matchTopics: ["Inference Engine"],
    subtopics: [
      { title: "KV Cache 显存解剖、PagedAttention 与 nano-vLLM", noteSlugs: ["kv-cache-paged-attention", "vllm-paged-attention", "vllm-nano-vllm"] },
      { title: "Continuous Batching 与 Chunked Prefill 统一调度", noteSlugs: ["vllm-continuous-batching", "vllm-chunked-prefill"] },
      { title: "Prefix Cache 链式 Hash 与 RadixAttention", noteSlugs: ["vllm-prefix-cache", "vllm-nano-vllm-hash"] },
      { title: "Attention 后端与 Piecewise CUDA Graph 优化", noteSlugs: ["vllm-attention-cuda-graph"] },
    ],
  },
  {
    id: "stage-05-quantization",
    order: 5,
    code: "Stage 05",
    phase: "低比特量化",
    title: "模型量化与 KV Cache 压缩",
    subtitle: "击穿 Decode 显存容量与访存带宽瓶颈：PTQ/QAT 谱系、激活离群值迁移（SmoothQuant）、显著通道保护（AWQ）、KV 异构量化及 FP8/NVFP4。",
    prerequisites: ["Stage 01", "Stage 03"],
    matchTopics: ["Quantization"],
    subtopics: [
      { title: "量化基础原理与 PTQ / QAT / 粒度谱系", noteSlugs: ["quantization-fundamentals", "quantization-taxonomy"] },
      { title: "激活离群值剖析与 SmoothQuant / AWQ 对比", noteSlugs: ["activation-vs-weight-quantization", "smoothquant-vs-awq"] },
      { title: "KV Cache 低比特异构量化（FP8 / KIVI）", noteSlugs: ["kv-cache-quantization"] },
      { title: "前沿低比特格式：FP8、NVFP4 / MXFP4 与硬件适配" },
    ],
  },
  {
    id: "stage-06-speculative-decoding",
    order: 6,
    code: "Stage 06",
    phase: "解码加速",
    title: "投机解码与前沿并行起草",
    subtitle: "在推理引擎之上突破自回归逐词延迟极限：无损拒绝采样、Tree Attention、EAGLE-3、P-EAGLE、DFlash 块扩散、DSpark 与 MTP。",
    prerequisites: ["Stage 04"],
    matchTopics: ["Speculative Decoding"],
    subtopics: [
      { title: "Draft-Verify 范式与拒绝采样无损证明", noteSlugs: ["speculative-decoding-overview", "speculative-decoding-math"] },
      { title: "Medusa Tree Attention 与 EAGLE-3 特征融合", noteSlugs: ["medusa-tree-attention", "eagle"] },
      { title: "并行起草前沿：P-EAGLE / DFlash / DSpark", noteSlugs: ["p-eagle", "dflash", "dspark"] },
      { title: "MTP（多 Token 预测）与高并发收益边界" },
    ],
  },
  {
    id: "stage-07-distributed-moe-serving",
    order: 7,
    code: "Stage 07",
    phase: "分布式与 MoE",
    title: "分布式推理、MoE EP 与 PD 分离架构",
    subtitle: "驾驭超大参数与 MoE 模型的集群推理：多维并行推理切分、MoE Expert Parallel 与 DeepEP All-to-All 负载均衡，以及 Prefill-Decode 分离。",
    prerequisites: ["Stage 02", "Stage 04"],
    matchSlugs: ["five-parallelism-strategies"],
    subtopics: [
      { title: "并行策略全景：TP / DP / PP / SP / CP 推理切分选型", noteSlugs: ["five-parallelism-strategies"] },
      { title: "MoE 推理核心：Expert Parallel、DeepEP All-to-All 与负载均衡" },
      { title: "Prefill-Decode（PD）分离架构（DistServe / Mooncake）" },
    ],
  },
  {
    id: "stage-08-benchmark-production",
    order: 8,
    code: "Stage 08",
    phase: "压测生产",
    title: "性能分析、Benchmark 与生产部署",
    subtitle: "推理工程的最终闭环：建立 TTFT / TPOT / Goodput 指标体系，用 Nsight / Profiler 定位瓶颈，落地多机 Prefix-Aware 路由与 SLO 治理。",
    prerequisites: ["Stage 04", "Stage 07"],
    matchSlugs: [],
    subtopics: [
      { title: "推理核心指标（TTFT / TPOT / ITL / Goodput）与压测" },
      { title: "Nsight Systems / PyTorch Profiler 端到端瓶颈剖析" },
      { title: "多机推理路由（Prefix-Aware）、弹性扩缩容与 SLO 治理" },
    ],
  },
];

export function getRoadmapWithNotes(allNotes: NoteMeta[]): RoadmapStageWithNotes[] {
  const noteBySlug = new Map(allNotes.map((n) => [n.slug, n]));

  return AI_INFRA_ROADMAP.map((stage) => {
    const matched = new Map<string, NoteMeta>();

    if (stage.matchTopics?.length) {
      for (const note of allNotes) {
        if (stage.matchTopics.includes(note.topic)) {
          matched.set(note.slug, note);
        }
      }
    }

    if (stage.matchSlugs?.length) {
      for (const slug of stage.matchSlugs) {
        const found = noteBySlug.get(slug);
        if (found) matched.set(found.slug, found);
      }
    }

    const coveredSubtopics = stage.subtopics.filter((sub) =>
      Boolean(sub.noteSlugs?.some((slug) => noteBySlug.has(slug)))
    ).length;

    return {
      ...stage,
      notes: Array.from(matched.values()),
      coveredSubtopics,
    };
  });
}
