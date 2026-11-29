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
    id: "stage-01-hardware-kernel",
    order: 1,
    code: "Stage 01",
    phase: "底层基座",
    title: "GPU 体系结构与算子编程",
    subtitle: "一切性能优化的起点：先理解 SM/Warp、HBM 与 SRAM 带宽墙、Roofline 模型，再写 CUDA / Triton 与 FlashAttention。",
    prerequisites: [],
    matchTopics: ["Kernel & CUDA"],
    subtopics: [
      { title: "GPU 存储层次与 Roofline 性能模型" },
      { title: "CUDA / Triton 算子编程与 GEMM Tiling" },
      { title: "FlashAttention 分块融合与 Online Softmax", noteSlugs: ["flash-attention-tiling"] },
    ],
  },
  {
    id: "stage-02-runtime-compiler",
    order: 2,
    code: "Stage 02",
    phase: "框架编译",
    title: "PyTorch 运行时与 AI 编译器",
    subtitle: "理解深度学习框架如何把 Python 代码变成 GPU Kernel：显存分配器、Autograd 构图与 TorchInductor / MLIR 图编译。",
    prerequisites: ["Stage 01"],
    matchSlugs: [],
    subtopics: [
      { title: "PyTorch Caching Allocator 与显存碎片治理" },
      { title: "torch.compile / TorchInductor 算子融合原理" },
      { title: "TVM / MLIR / XLA 编译栈与图优化" },
    ],
  },
  {
    id: "stage-03-comm-interconnect",
    order: 3,
    code: "Stage 03",
    phase: "多卡互联",
    title: "高速互联与 NCCL 集合通信",
    subtitle: "跨出单卡边界的必修课：NVLink / InfiniBand 拓扑、Ring/Tree AllReduce 带宽建模与计算通信重叠（Overlap）。",
    prerequisites: ["Stage 01"],
    matchSlugs: ["nccl-ring-allreduce"],
    subtopics: [
      { title: "NVLink / PCIe / InfiniBand / RoCE 网络拓扑" },
      { title: "NCCL Ring-AllReduce 带宽与拓扑推演", noteSlugs: ["nccl-ring-allreduce"] },
      { title: "GPUDirect RDMA 与异步通信隐藏（Overlap）" },
    ],
  },
  {
    id: "stage-04-distributed-training",
    order: 4,
    code: "Stage 04",
    phase: "训练系统",
    title: "大规模分布式训练系统",
    subtitle: "在理解框架与通信之后，组合 3D/5D 并行策略、MoE 路由与显存重计算，驾驭百卡至万卡集群训练。",
    prerequisites: ["Stage 02", "Stage 03"],
    matchSlugs: ["five-parallelism-strategies"],
    subtopics: [
      { title: "DP / ZeRO / FSDP / TP / PP / SP / CP 五大并行", noteSlugs: ["five-parallelism-strategies"] },
      { title: "MoE Expert Parallel 与 All-to-All 负载均衡" },
      { title: "混合精度训练、Activation Checkpointing 与容错" },
    ],
  },
  {
    id: "stage-05-quantization",
    order: 5,
    code: "Stage 05",
    phase: "压缩优化",
    title: "模型压缩与低比特量化",
    subtitle: "迈向高性价比推理的第一步：突破 Decode 显存容量与带宽墙，覆盖 PTQ/QAT、激活离群值迁移与 KV Cache 低比特量化。",
    prerequisites: ["Stage 01", "Stage 02"],
    matchTopics: ["Quantization"],
    subtopics: [
      { title: "量化基础原理与 PTQ/QAT 谱系", noteSlugs: ["quantization-fundamentals", "quantization-taxonomy"] },
      { title: "激活离群值剖析与 SmoothQuant / AWQ", noteSlugs: ["activation-vs-weight-quantization", "smoothquant-vs-awq"] },
      { title: "KV Cache 低比特异构量化（FP8 / KIVI）", noteSlugs: ["kv-cache-quantization"] },
      { title: "模型剪枝、知识蒸馏与 1.58-bit 原生低比特" },
    ],
  },
  {
    id: "stage-06-inference-engine",
    order: 6,
    code: "Stage 06",
    phase: "推理引擎",
    title: "LLM 推理引擎与服务调度",
    subtitle: "吃透现代高吞吐 Serving 引擎：分页显存管理、连续批处理、前缀缓存、分块预填充、Piecewise CUDA Graph 与 PD 分离。",
    prerequisites: ["Stage 01", "Stage 05"],
    matchTopics: ["Inference Engine"],
    subtopics: [
      { title: "KV Cache 显存解剖与 PagedAttention", noteSlugs: ["kv-cache-paged-attention", "vllm-paged-attention", "vllm-nano-vllm"] },
      { title: "Continuous Batching 与 Chunked Prefill", noteSlugs: ["vllm-continuous-batching", "vllm-chunked-prefill"] },
      { title: "Prefix Cache 链式 Hash 与 CUDA Graph", noteSlugs: ["vllm-prefix-cache", "vllm-nano-vllm-hash", "vllm-attention-cuda-graph"] },
      { title: "Prefill-Decode 分离架构（DistServe / Mooncake）" },
    ],
  },
  {
    id: "stage-07-speculative-decoding",
    order: 7,
    code: "Stage 07",
    phase: "前沿加速",
    title: "投机解码与前沿推理范式",
    subtitle: "在推理引擎之上进一步击穿自回归逐词延迟天花板：无损拒绝采样、Tree Attention、特征融合与块扩散并行起草。",
    prerequisites: ["Stage 06"],
    matchTopics: ["Speculative Decoding"],
    subtopics: [
      { title: "Draft-Verify 范式与拒绝采样数学证明", noteSlugs: ["speculative-decoding-overview", "speculative-decoding-math"] },
      { title: "Medusa Tree Attention 与 EAGLE-3 特征融合", noteSlugs: ["medusa-tree-attention", "eagle"] },
      { title: "并行起草前沿：P-EAGLE / DFlash / DSpark", noteSlugs: ["p-eagle", "dflash", "dspark"] },
    ],
  },
  {
    id: "stage-08-rl-cluster-ops",
    order: 8,
    code: "Stage 08",
    phase: "工程闭环",
    title: "后训练协同与生产集群工程",
    subtitle: "AI Infra 的最终生产闭环：训推一体 RLHF/GRPO 引擎、算力调度与容灾自愈、Nsight Profiling 与线上 SLO 压测。",
    prerequisites: ["Stage 04", "Stage 06"],
    matchSlugs: [],
    subtopics: [
      { title: "RLHF / GRPO 训推一体架构（veRL / OpenRLHF）" },
      { title: "Kubernetes / Slurm GPU 集群调度与故障自愈" },
      { title: "端到端 Profiling（Nsight）与线上 SLO 治理" },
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
