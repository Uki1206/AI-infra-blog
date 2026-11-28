export type InterviewDifficulty = "Core" | "Hard" | "System";

export interface InterviewQuestion {
  id: string;
  title: string;
  companies: string[];
  topics: string[];
  difficulty: InterviewDifficulty;
  hint: string;
  tldr: string;
  answerPoints: string[];
  followUp: string;
  relatedNoteSlug?: string;
  relatedNoteTitle?: string;
}

export interface InterviewSession {
  id: string;
  company: string;
  role: string;
  round: string;
  category: "互联网大厂" | "AI 独角兽" | "高频冲刺";
  summary: string;
  questionIds: string[];
}

export const INTERVIEW_QUESTIONS: InterviewQuestion[] = [
  // === 腾讯 · AI Infra 校招 · 一二面 ===
  {
    id: "Q-001",
    title: "TensorRT-LLM、vLLM 与 SGLang 的源代码架构与设计哲学有什么本质区别？",
    companies: ["腾讯", "字节跳动", "阿里云"],
    topics: ["推理引擎", "系统架构"],
    difficulty: "System",
    hint: "从“编译期图优化 vs 动态调度可扩展性 vs 前缀树/结构化调度”三个流派切入对比。",
    tldr: "TRT-LLM 靠静态编译期大核融合压榨极限性能，vLLM 以 Python 调度 + PagedAttention 赢在通用与生态，SGLang 用 RadixAttention 与零开销调度器专攻复杂前缀复用。",
    answerPoints: [
      "TensorRT-LLM（编译优化流）：模型先经 Python Builder 编译为静态 TensorRT Engine，核心算子（如整层 Transformer）高度融合但部分闭源；运行时几乎全 C++（Batch Manager + GPT Session），单卡峰值极限高，但对动态 Shape 与新模型二开不够灵活。",
      "vLLM（通用模块化流）：FastAPI → AsyncLLMEngine → Scheduler / BlockManager → ModelRunner / Worker 分层清晰；以 PagedAttention 将 KV Cache 切成固定 Block（默认 16 Token），Python 主导调度逻辑、新模型只需实现 forward()，生态最广。",
      "SGLang（调度创新流）：前端提供结构化生成 DSL，后端用 RadixAttention（基数树）在 O(1) 级别实现多轮对话 / Few-shot / Agent 的 KV 前缀自动复用，配合 Zero-Overhead CPU 调度把 Python 调度延迟隐藏在 GPU 执行周期内。"
    ],
    followUp: "如果团队要上线一个魔改 Attention 的新模型且需要高前缀命中率，你会怎么选型？为什么？",
    relatedNoteSlug: "vllm-paged-attention",
    relatedNoteTitle: "vLLM 核心技术：PagedAttention 原理"
  },
  {
    id: "Q-002",
    title: "vLLM 中 PagedAttention 如何借鉴操作系统虚拟内存解决 KV Cache 碎片问题？",
    companies: ["腾讯", "字节跳动", "阿里云", "米哈游"],
    topics: ["推理引擎", "KV Cache"],
    difficulty: "Core",
    hint: "对比传统按 max_seq_len 连续预留带来的内部/外部碎片，画出逻辑 Block → 物理 Block Table 映射。",
    tldr: "把 KV Cache 切分成固定大小的物理块，通过 Block Table 间接寻址，彻底消除预留浪费并将显存利用率从 20%–40% 提升到 95% 以上。",
    answerPoints: [
      "痛点根源：早期框架按 max_seq_len 预分配连续显存，导致“内部碎片”（实际只生成 100 token 却占着 2048 槽位）、“外部碎片”（不同长度释放留下无法拼装的空洞）和 Beam Search 预留浪费。",
      "分页映射机制：vLLM 将逻辑 KV 序列切分为固定大小（如 16 tokens）的 Logical Block，GPU 显存池预先分配为统一 Physical Block；每个请求维护一张轻量 Block Table 记录逻辑块到离散物理块的映射。",
      "Copy-on-Write 副产品：多条并行采样（Beam Search）或共享 System Prompt 的请求，只需把逻辑块指向同一物理块并增加引用计数 ref_count；仅当某分支修改尾部块时才触发写时复制分配新块。"
    ],
    followUp: "PagedAttention 的间接寻址会对 Attention Kernel 访存带来什么额外开销？vLLM 如何缓解？",
    relatedNoteSlug: "kv-cache-paged-attention",
    relatedNoteTitle: "LLM 推理显存解剖学：KV Cache 与 PagedAttention"
  },
  {
    id: "Q-003",
    title: "C++ 虚函数的底层调用机制与性能开销是什么？热循环中该如何优化？",
    companies: ["腾讯"],
    topics: ["C++ / 系统"],
    difficulty: "Core",
    hint: "从对象内存里的 vptr → vtable 两次指针解引用、指令缓存 miss，以及编译器内联受阻三个层面作答。",
    tldr: "虚函数在 Cache 命中时仅多 2–3ns 间接跳转，但真正致命的是它会阻止编译器内联（Inlining）与后续矢量/常量折叠优化。",
    answerPoints: [
      "调用路径差异：普通函数在编译期确定静态地址，直接执行 call 指令；虚函数需先读对象首部的虚指针 vptr，再查虚表 vtable 找到目标函数地址做间接跳转（indirect call），容易打断 CPU 分支预测与 I-Cache 局部性。",
      "隐性性能杀手：间接调用会让编译器在未知具体子类时无法做函数内联，进而连带丢失循环展开、死代码消除和寄存器分配等跨函数优化。",
      "工程消除手段：在确定无进一步派生时加上 final 关键字触发去虚拟化（Devirtualization），或在推理引擎算子分发等性能关键路径改用 CRTP 静态多态 / std::variant。"
    ],
    followUp: "多重菱形继承下虚继承（virtual inheritance）是如何通过 vbptr 解决二义性的？"
  },
  {
    id: "Q-004",
    title: "C++ 编译期计算（constexpr / if constexpr / consteval）在 CUDA 与高性能计算中有哪些实战价值？",
    companies: ["腾讯"],
    topics: ["C++ / 系统", "CUDA / 算子"],
    difficulty: "Core",
    hint: "想想 CUTLASS / FlashAttention 模板里为什么把 TileSize、HeadDim、GPU 架构分支全塞进编译期。",
    tldr: "把运行期分支判断与查找表算力前移到编译期完成，既消除热路径分支预测开销，又允许编译器按静态 Tile 尺寸精准分配寄存器。",
    answerPoints: [
      "演进脉络：C++11 仅支持单条 return 语句；C++14 放开循环与局部变量；C++17 引入杀手级特性 `if constexpr` 实现编译期条件裁剪；C++20 引入 `consteval` 强制编译期求值并支持 constexpr 容器。",
      "CUDA Kernel 实战价值 1（零开销模板特化）：用 `if constexpr (HEAD_DIM == 128)` 或架构宏让未选中的分支根本不参与编译，避免在设备端生成冗余指令或额外占用寄存器。",
      "CUDA Kernel 实战价值 2（静态资源确定）：在编译期算好 Shared Memory 偏移、Swizzle 掩码及三角函数查找表，让内层循环全走寄存器常量折叠。"
    ],
    followUp: "在 CUDA 里为什么 `if constexpr` 比普通运行期 `if` 更能降低 Register Spill 风险？"
  },

  // === 腾讯 · AI Infra 实习 · 一二面 ===
  {
    id: "Q-005",
    title: "介绍一下 MPI 集合通信原语与 SPMD 模型，它们分别对应大模型并行训练的哪些场景？",
    companies: ["腾讯", "字节跳动"],
    topics: ["分布式训练", "集合通信"],
    difficulty: "Core",
    hint: "把 Send/Recv、Bcast、Reduce、AllReduce、AllGather、ReduceScatter、AlltoAll 逐一映射到 DP / TP / PP / MoE。",
    tldr: "MPI 定义了 SPMD（单程序多数据）标准通信语义，而 GPU 场景下由 NCCL 接管实现，不同并行策略本质上就是在组合不同的集合通信原语。",
    answerPoints: [
      "SPMD 编程模型：所有 GPU 进程执行同一份代码，靠全局编号 rank 和进程总数 size 分流职责；GPU 集群中 NVIDIA NCCL 提供对齐 MPI 语义但走 NVLink / RDMA 零拷贝的高速实现。",
      "核心原语与大模型并行映射：DP 梯度同步 → AllReduce；TP 层内切分聚合 → AllReduce / AllGather / ReduceScatter；PP 跨阶段激活/梯度传递 → 点对点 Send/Recv；MoE 专家路由分发 → 全交换 AlltoAll。",
      "带宽复杂度直觉：Ring-AllReduce 单卡通信量为 2·(P-1)/P · S（与卡数几乎无关）；而 MoE AlltoAll 通信量为 O(P·n) 且极易受热门专家流量倾斜影响。"
    ],
    followUp: "为什么 Megatron-SP（序列并行）要把原本一次 AllReduce 拆成 ReduceScatter + AllGather？",
    relatedNoteSlug: "nccl-ring-allreduce",
    relatedNoteTitle: "分布式集合通信基石：NCCL Ring-AllReduce 推演"
  },
  {
    id: "Q-006",
    title: "C++ 多线程常见并发问题有哪些？CPU 线程与 CUDA GPU 线程在调度机制上有何本质差异？",
    companies: ["腾讯"],
    topics: ["C++ / 系统", "CUDA / 算子"],
    difficulty: "Core",
    hint: "CPU 线程靠栈切换实现并发，CUDA 线程靠硬件 Warp Scheduler 在 SM 寄存器堆间零开销切换。",
    tldr: "CPU 多线程是重量级（MB 级栈、操作系统微秒级切换）的并发；CUDA 线程是极轻量（状态全在寄存器、硬件单周期切 Warp）的真并行延迟隐藏机制。",
    answerPoints: [
      "C++ 并发五大经典问题：数据竞争（用 mutex / atomic / TLS 解决）、死锁（统一加锁顺序或 `std::scoped_lock`）、伪共享（不同线程写同一 64B Cache Line，用 `alignas(64)` 对齐隔离）、优先级反转与线程爆炸（线程池复用）。",
      "CPU vs CUDA 线程重量级差异：CPU 线程数受核数限制（几十到几百），每个拥有独立 MB 级调用栈，上下文切换涉及内核态保存/恢复寄存器；CUDA 同时驻留数万到上百万线程，状态完全固化在 SM 的大型寄存器堆（Register File）里。",
      "调度目的不同：CPU 线程通过时间片轮转追求交互响应；CUDA 以 32 线程为一个 Warp，一旦当前 Warp 等待全局显存（400+ cycles），Warp Scheduler 在 1 个周期内零开销切换到另一个就绪 Warp 执行计算，从而隐藏访存延迟。"
    ],
    followUp: "同一个 Cache Line 的伪共享（False Sharing）在 GPU Shared Memory 里对应什么类似现象？"
  },
  {
    id: "Q-007",
    title: "什么是 C++ POD 类型（平凡性与标准布局）？它在 CUDA 与跨语言系统编程中有何特殊意义？",
    companies: ["腾讯"],
    topics: ["C++ / 系统", "CUDA / 算子"],
    difficulty: "Core",
    hint: "想想 Host 与 Device 之间拷贝结构体、或者放入 `__constant__` 内存时对内存布局的要求。",
    tldr: "POD（Plain Old Data）保证对象内存连续且无虚表/复杂构造逻辑，因此可以安全地 `memcpy`、按二进制跨 Host/Device 传参并与 C ABI 兼容。",
    answerPoints: [
      "两大核心要求：Trivial（平凡性：无自定义构造/析构/拷贝函数、无虚函数，内存可按位零初始化）+ Standard-Layout（标准布局：所有非静态成员同访问权限、无虚基类、仅单一类含非静态成员，布局与 C struct 完全一致）。",
      "现代 C++ 替代写法：C++20 废弃了单一的 `std::is_pod`，工程上推荐拆开用 `std::is_trivially_copyable_v<T>` 和 `std::is_standard_layout_v<T>` 做 `static_assert` 静态约束。",
      "CUDA / 推理系统实战：向 CUDA Kernel 传递超参数结构体、往 `__constant__` 常量内存拷贝配置，或与 Python/C ABI 零拷贝共享结构体时，必须满足可平凡复制，否则指针/vptr 跨设备直接崩溃。"
    ],
    followUp: "如果结构体里包含一个 `std::vector` 成员，还能直接传给 CUDA Kernel 吗？应该怎么改？"
  },
  {
    id: "Q-008",
    title: "请完整讲清楚 CUDA Warp Shuffle 原语、5 步 Warp Reduce 以及 SM 资源的协同关系。",
    companies: ["腾讯", "字节跳动"],
    topics: ["CUDA / 算子"],
    difficulty: "Hard",
    hint: "比较寄存器直连的 `__shfl_down_sync` 与 Shared Memory 规约在周期数和同步指令上的差异。",
    tldr: "Warp Shuffle 让同 Warp 内 32 个线程在 1–2 个周期内直接互读寄存器，无需 Shared Memory、无 Bank Conflict、也不用 `__syncthreads()`。",
    answerPoints: [
      "三大核心 Shuffle 指令：`__shfl_sync`（广播任意 lane 值）、`__shfl_down_sync`（向下偏移汇总，做 Sum/Max Reduce 最常用）、`__shfl_xor_sync`（蝴蝶网络异或交换，做 AllReduce 常用）。",
      "相比 Shared Memory 的压倒性优势：直接走寄存器通道（1–2 cycles vs SMEM ~28 cycles）、零额外片上存储占用、不存在 Bank Conflict，且同 Warp 硬件隐式同步无需整块 `__syncthreads()`。",
      "5 步 Warp Reduce 与 SM 占用率：32 个线程按 stride = 16 → 8 → 4 → 2 → 1 五轮 `__shfl_down_sync` 即可完成规约；在 SM 上（如 H100 有 132 个 SM），每个 Block 消耗的 Register 与 Shared Memory 决定了单 SM 能同时驻留多少个 Active Warp（Occupancy）。"
    ],
    followUp: "如果国产 GPU 的一个 Warp 是 64 或 128 线程，你的 Warp Reduce 代码要怎么防坑？"
  },

  // === 字节跳动 · 豆包 AI Infra 实习 · 二面 ===
  {
    id: "Q-009",
    title: "Qwen2 的模型结构相比 Qwen1 做了哪些核心改进？这些改动如何影响推理系统？",
    companies: ["字节跳动", "阿里云"],
    topics: ["系统架构", "KV Cache"],
    difficulty: "Core",
    hint: "聚焦 GQA 对 KV Cache 的压缩倍率和 YaRN 对长上下文的外推机制。",
    tldr: "Qwen2 最大的 Infra 级升级是用 GQA 替代 MHA（KV Cache 直降数倍）以及通过 YaRN 实现 32K/128K 长上下文，直接拉高了推理并发上限。",
    answerPoints: [
      "标准现代 Decoder-only 四件套：Attention（GQA）、FFN（SwiGLU）、位置编码（RoPE）、归一化（Pre-RMSNorm，省去均值中心化节省 ~15% 归一化开销）。",
      "核心改进 1（GQA 替代 MHA）：如 Qwen2-72B 用 64 个 Query Head 共享 8 个 KV Head，直接将 KV Cache 显存和 Decode 阶段读取量压低至原来的 1/8。",
      "核心改进 2（上下文与词表扩展）：借助 YaRN 对 RoPE 不同频率分量做分频缩放，将上下文外推到 32K–128K；词表扩至 ~152K 提升代码与多语言压缩率；并衍生出激活参数仅 ~14B 的 Qwen2-MoE。"
    ],
    followUp: "同样是压缩 KV Cache，GQA 和 DeepSeek 的 MLA 在计算逻辑上有什么本质不同？"
  },
  {
    id: "Q-010",
    title: "为什么 Decoder-only 能够淘汰 Encoder-Decoder 成为大语言模型绝对主流架构？",
    companies: ["字节跳动"],
    topics: ["系统架构", "KV Cache"],
    difficulty: "Core",
    hint: "从训练信号密度（Next-Token Prediction）、Scaling Law 简洁度、KV Cache 增量复用三个视角回答。",
    tldr: "每个 Token 都贡献训练信号、单一堆叠结构 Scaling Law 最稳、且因果掩码天然契合 KV Cache 增量推理与 PagedAttention 工程栈。",
    answerPoints: [
      "训练信号密度高：Next-Token Prediction 下长度为 N 的序列贡献 N-1 个监督梯度；而 Encoder-Decoder 的 Encoder 输入端不计算 loss，同等算力与语料下信号利用率更低。",
      "工程与 Scaling 极简统一：单一 Decoder Block 堆叠，无需调优 Encoder/Decoder 参数配比；更重要的是训练、并行切分（TP/PP）、量化与推理引擎（vLLM/SGLang）只需围绕一种对称结构做极限优化。",
      "推理增量友好：因果注意力保证了历史 Token 的 K/V 不受未来 Token 影响，每步 Decode 只需算 1 个新 Token 并直接复用缓存；Encoder-Decoder 则无法在编码前流式增量输出。"
    ],
    followUp: "在哪些特定任务上 Encoder-Decoder 的双向注意力依然有理论优势？"
  },
  {
    id: "Q-011",
    title: "大模型训练与推理优化的全景技术栈分别有哪些？两者的核心硬件瓶颈有何差异？",
    companies: ["字节跳动", "米哈游"],
    topics: ["推理引擎", "分布式训练", "模型量化"],
    difficulty: "System",
    hint: "先定性：训练瓶颈在显存容量与集群通信，推理 Decode 瓶颈在 HBM 显存带宽与首/尾延迟。",
    tldr: "训练侧围绕“装得下、通信快、不炸梯度”（3D 并行 + ZeRO + FlashAttention + Overlap）；推理侧围绕“少搬数据、塞满 Batch、降串行延迟”（量化 + PagedAttention + 连续批 + 投机解码 + PD 分离）。",
    answerPoints: [
      "训练优化核心手段：混合精度（BF16 前反向 + FP32 Master Weight）、ZeRO-1/2/3 分片消除冗余、3D 并行（TP/PP/DP）、Activation Checkpointing（重算换显存）、FlashAttention 降低 O(N²) 激活显存，以及通信-计算 Overlap。",
      "推理优化核心手段：W4A16/FP8 量化直接砍低 Decode 阶段的权重 HBM 读取量；PagedAttention + Prefix Caching 榨干 KV 显存；Continuous Batching 消除请求等待气泡；投机解码打破自回归串行瓶颈；PD 分离解除 Prefill 与 Decode 的算力/带宽互相绑架。",
      "第一性原理总结：Decode 阶段算术强度往往小于 1 FLOP/Byte，属于重度 Memory-bound，因此减少单步显存读写（量化、GQA/MLA）与摊薄读取成本（大 Batching）是最直接的杠杆。"
    ],
    followUp: "为什么把 Prefill 和 Decode 混在同一张卡同一个 Batch 里跑会相互拖累？"
  },
  {
    id: "Q-012",
    title: "为什么模型在做完 SFT（有监督微调）之后，通常还需要 RLHF / 强化学习阶段？",
    companies: ["字节跳动"],
    topics: ["系统架构"],
    difficulty: "Core",
    hint: "对比“模仿学习的最大似然（背范文）”与“偏好对比奖励（老师批改作文）”。",
    tldr: "SFT 教会模型遵循指令格式与基础表达（学下限），而 RLHF/DPO 通过正负偏好对比信号塑造判断好坏的品味与推理边界（拉上限）。",
    answerPoints: [
      "SFT 的本质局限：SFT 优化的是交叉熵最大似然，平等地拟合标注数据里的所有合理答案，缺乏“回答 A 明显比回答 B 更好或更安全”的负样本抑制信号。",
      "暴露偏差与行为边界：SFT 容易让模型在边界问题上出现幻觉（顺着训练分布硬编），而 RLHF 引入 Reward Model 或可验证奖励（RLVR），能显式惩罚胡说八道并强化长链推理的正确路径。",
      "Infra 视角挑战：在线 RLHF（PPO/GRPO）在系统层需要同时协调 Actor、Critic、Reference、Reward 四个模型角色的显存复用与权重同步，对调度框架要求极高。"
    ],
    followUp: "RLHF 阶段（如 GRPO）里推理 Rollout 生成往往占 70% 以上耗时，Infra 侧如何加速 Rollout？"
  },

  // === 字节跳动 · 大模型推理校招 ===
  {
    id: "Q-013",
    title: "权重量化、激活值量化与 KV Cache 量化分别针对推理系统的什么瓶颈？各自最常用什么量化粒度？",
    companies: ["字节跳动", "智谱 AI"],
    topics: ["模型量化", "KV Cache"],
    difficulty: "Hard",
    hint: "把三者分别对应到：Decode 权重读取带宽、Prefill Tensor Core 计算吞吐、长文本高并发显存容量。",
    tldr: "权重量化（Per-group / Per-channel）缓解 Decode 带宽墙；激活量化（Per-token）解锁 INT8/FP8 矩阵乘翻倍算力；KV 量化（Per-channel K / Per-token V）打破长上下文显存天花板。",
    answerPoints: [
      "权重量化（如 W4A16）：权重静态固定易于分析，INT4 必须配合 Per-group（如 group_size=128）才能保住精度；收益是模型体积与 Decode 单步 HBM 读入量直接降为 1/4。",
      "激活值量化（如 W8A8 / FP8）：激活随输入动态变化且存在极端离群通道（Outlier），通常采用 Per-token 动态量化，与 Per-channel 权重配对后可直接调用 INT8 / FP8 Tensor Core 将 Prefill 算力翻倍。",
      "KV Cache 量化（FP8 / INT4）：随着上下文拉长至 32K–128K，KV Cache 迅速反超模型权重成为最大显存消耗；采用 FP8（几乎无损）或 K Per-channel / V Per-token（KIVI 策略）可将显存占用再砍半以上，大幅抬高并发上限。"
    ],
    followUp: "为什么 INT4 权重量化如果直接用 Per-tensor 或 Per-channel 往往精度崩盘，非要用 Per-group 不可？",
    relatedNoteSlug: "kv-cache-quantization",
    relatedNoteTitle: "KV Cache 量化原理与 K/V 异构分布"
  },

  // === 阿里云 · AI Infra · 二面 ===
  {
    id: "Q-014",
    title: "DeepSeek-MTP（Multi-Token Prediction）是用在训练阶段还是推理阶段？具体工作过程是什么？",
    companies: ["阿里云", "字节跳动"],
    topics: ["投机解码", "系统架构"],
    difficulty: "Hard",
    hint: "区分它“训练时作为多步预测稠密监督信号”和“推理时零成本化身 Draft Head”的双重身份。",
    tldr: "MTP 是原生用在训练阶段提升表征密度与数据效率的结构，但推理时它的额外预测头可以无缝拿来充当投机解码的 Draft Head。",
    answerPoints: [
      "训练阶段主作用：在标准 Next-Token Prediction 主干之上，串联或挂载 D 个轻量预测模块（共享主干 Embedding 与 LM Head），在位置 t 同时预测 t+1, t+2 ... t+D，各步交叉熵加权求和，迫使模型隐状态提前规划未来多步语义。",
      "推理阶段副产品（零成本投机解码）：推理时既可以直接丢弃 MTP 模块只用主模型正常生成（0 额外部署开销），也可以保留第 1 个 MTP 模块作为轻量 Draft Head，连续吐出候选 Token 后交给主模型单步并行验证。",
      "工程对比优势：相比训练完大模型再外挂微调 EAGLE 草稿模型，MTP 与主模型端到端联合训练，特征对齐更原生、接入推理框架（vLLM / SGLang）也更统一。"
    ],
    followUp: "MTP 的串联预测头与 DFlash 块扩散并行起草相比，各自有什么优缺点？",
    relatedNoteSlug: "speculative-decoding-overview",
    relatedNoteTitle: "投机解码全局理解与演进路线"
  },
  {
    id: "Q-015",
    title: "vLLM 在高并发在线 Serving 中集成了哪些核心系统级优化？请按请求生命周期串讲。",
    companies: ["阿里云", "腾讯", "米哈游"],
    topics: ["推理引擎", "KV Cache"],
    difficulty: "Core",
    hint: "按“前缀命中 → 调度入队 → Prefill 分块 → 显存分配 → Decode 加速”五个环节串起来。",
    tldr: "请求进来先查 Prefix Caching，调度器用 Continuous Batching + Chunked Prefill 混批，显存交给 PagedAttention 分页，Decode 靠 CUDA Graph + 量化/投机解码压低延迟。",
    answerPoints: [
      "1. 前缀复用（Prefix Caching）：基于物理块哈希自动识别共享的 System Prompt 或历史对话前缀，命中块直接跳过 Prefill 重算，大幅压低首字延迟 TTFT。",
      "2. 调度混批（Continuous Batching + Chunked Prefill）：Iteration 级细粒度调度使完成请求立刻退出不等待长尾；超长 Prompt 被切分进固定 Token 预算的 Chunk，防止阻塞正在 Decode 的短请求（避免 ITL 抖动）。",
      "3. 显存与执行后端（PagedAttention + CUDA Graph + 量化/TP）：离散物理块消除碎片；固定 Batch 桶预捕获 CUDA Graph 干掉每步 Python Kernel Launch 开销；配合 FP8/AWQ 与多卡 Tensor Parallel 吃满单机吞吐。"
    ],
    followUp: "Chunked Prefill 的 Token Budget 设得过大或过小分别会造成什么后果？",
    relatedNoteSlug: "vllm-chunked-prefill",
    relatedNoteTitle: "Chunked Prefill 原理与调度权衡"
  },
  {
    id: "Q-016",
    title: "什么是交叉熵（Cross-Entropy）与二元交叉熵？在数值实现（如 Softmax + CrossEntropy 融合）时要注意什么？",
    companies: ["阿里云"],
    topics: ["C++ / 系统", "CUDA / 算子"],
    difficulty: "Core",
    hint: "从信息论编码长度和 Safe Softmax（减去 max 防 exp 上溢）两个层面回答。",
    tldr: "交叉熵衡量用预测分布 q 编码真实分布 p 的平均比特代价；在 CUDA/Triton 实现时必须与 Log-Softmax 融合并减去最大值 m 防 FP16/BF16 上溢。",
    answerPoints: [
      "信息论与数学本质：H(p,q) = -∑ p(x)log q(x)；当分类标签为 one-hot 时退化为负对数似然 -log(q_y)；二分类（Logistic 回归）即 BCE，其关于 logits 的梯度形式极其优雅：∂L/∂z = p - y。",
      "算子融合工程要点：单独算 `softmax(logits)` 再取 `log` 会先做一次全词表指数并把大张量写回 HBM，极易因指数爆炸产生 NaN 或概率下溢为 0 导致 log(0) = -inf。",
      "工业界标准实现：采用 Online/Safe LogSumExp 技巧，在寄存器中先求行最大值 m，计算 `z_y - m - log(∑ exp(z_i - m))`，既保证绝对数值稳定，又把跨 HBM 读写次数降到最低。"
    ],
    followUp: "在大词表（如 Qwen 152K）场景下，如何进一步切分 Cross-Entropy 来避免物化 [B×S, 152K] FP32 显存？"
  },

  // === MiniMax · AI Infra 实习 · 二面 ===
  {
    id: "Q-017",
    title: "大模型分布式训练中 DP、TP、PP 的切分维度与通信特点有何区别？实际如何组合？",
    companies: ["MiniMax", "字节跳动", "腾讯"],
    topics: ["分布式训练", "集合通信"],
    difficulty: "Core",
    hint: "记住黄金法则：机内高带宽 NVLink 走 TP，跨机中等通信走 PP，最外层扩展规模走 DP/ZeRO。",
    tldr: "TP 按张量通道切分（通信最密，锁死单机 NVLink 内）；PP 按模型层切分（仅传激活值但有流水气泡）；DP 按数据样本切分（梯度 AllReduce 同步）。",
    answerPoints: [
      "数据并行（DP / DDP）：每卡复制完整模型、均分样本；反向传播后做梯度 AllReduce（Bucket + Overlap）。通信量正比于参数量，但单卡装不下大模型。",
      "张量并行（TP）：将单层矩阵乘（Attention QKV/O 与 MLP Up/Gate/Down）按列/行切到多卡，每层前向和反向各需两次 AllReduce（开启 SP 后为 ReduceScatter + AllGather）。通信极其频繁，必须放在机内 900GB/s NVLink 域内。",
      "流水线并行（PP）：不同连续层放在不同节点，Micro-batch 接力前传/反传；跨机只需点对点 Send/Recv 激活值，通信量极小但存在 Pipeline Bubble（用 1F1B / Interleaved 1F1B 压缩气泡）。"
    ],
    followUp: "Megatron 中 MLP 的第一层为什么按列切（Column Parallel）、第二层按行切（Row Parallel）？",
    relatedNoteSlug: "five-parallelism-strategies",
    relatedNoteTitle: "分布式训练：五大并行策略全景"
  },
  {
    id: "Q-018",
    title: "DeepSpeed ZeRO-1、ZeRO-2、ZeRO-3 的显存切分边界与通信开销对比是什么？",
    companies: ["MiniMax", "字节跳动"],
    topics: ["分布式训练", "集合通信"],
    difficulty: "Core",
    hint: "按“优化器状态 (4x/8x) → +梯度 → +模型参数”逐级切分，算清楚每步多了哪些 AllGather。",
    tldr: "ZeRO-1 切优化器状态、ZeRO-2 再切梯度（两者通信量与标准 DDP 完全持平！）、ZeRO-3 连模型参数也切掉（代价是多 1.5× 通信）。",
    answerPoints: [
      "为什么需要 ZeRO：混合精度训练中，除了 FP16 权重和梯度，Adam 优化器还持有 FP32 参数副本、一阶动量 m 和二阶动量 v，占了整卡静态显存的 75%（每参数 12 字节）！传统 DDP 每卡都重复存了一份。",
      "ZeRO-1（切分 Optimizer States）：通信量不变（将 DDP 的 AllReduce 拆成 ReduceScatter + 更新后再 AllGather 参数），单卡静态显存直接降约 4 倍。",
      "ZeRO-2（切分 Optimizer + Gradients）：反向算完一层梯度就立刻 ReduceScatter 并释放非本地部分，通信量仍与 DDP 一致（2Φ），显存再腰斩。",
      "ZeRO-3 / FSDP（切分 Optimizer + Gradients + Parameters）：显存按卡数 N 线性缩减；代价是前向和反向计算每层前都必须临时 AllGather 收集该层参数（用完即丢），总通信量从 2Φ 涨至 3Φ（增加 1.5×），需要通过预取（Prefetch）隐藏通信。"
    ],
    followUp: "为什么 ZeRO-1 和 ZeRO-2 几乎“免费”省了数倍显存却没有增加通信总量？"
  },
  {
    id: "Q-019",
    title: "如何精确估算训练一个 70B 模型的单卡静态显存占用？",
    companies: ["MiniMax", "智谱 AI"],
    topics: ["分布式训练", "系统架构"],
    difficulty: "Core",
    hint: "按混合精度（BF16 参数 2B + BF16 梯度 2B + Adam FP32 主副本/m/v 共 12B = 16 bytes/param）心算。",
    tldr: "标准混合精度 Adam 训练每十亿参数需约 16 GB 静态显存，70B 模型光静态状态就达 1120 GB，必须依靠 ZeRO-3 / 3D 并行切分到多机多卡。",
    answerPoints: [
      "每参数字节账本（BF16 混合精度 + AdamW）：参数 Weights = 2B；梯度 Gradients = 2B；Adam 优化器状态（FP32 Master Weight 4B + 一阶动量 m 4B + 二阶动量 v 4B）= 12B；合计 16 Bytes/param。",
      "70B 静态总量核算：70B × 16B ≈ 1120 GB（Weights 140GB + Grads 140GB + Optimizer 840GB）。即便用 8 卡 80GB H100（总显存 640GB），仅靠纯 ZeRO-3 仍放不下。",
      "动态显存与工程解法：还需叠加 Activation 激活值（随 Batch 与 SeqLen 膨胀），通常需 16+ 卡配合 ZeRO-3/FSDP 或 TP×PP×DP，再开启 Activation Checkpointing 将激活压低一个数量级。"
    ],
    followUp: "如果改用纯推理（无梯度和优化器），70B 模型至少需要几张 80GB H100？如果量化到 INT4 呢？"
  },
  {
    id: "Q-020",
    title: "LoRA 微调的原理是什么？为什么矩阵 A 用随机初始化而矩阵 B 必须全零初始化？",
    companies: ["MiniMax"],
    topics: ["系统架构", "模型量化"],
    difficulty: "Core",
    hint: "算一算初始前向输出 W' = W + BA 以及第一轮反向梯度 ∂L/∂A 和 ∂L/∂B。",
    tldr: "LoRA 假设权重微调增量具有低内在秩（W' = W + BA），让 A 高斯/Kaiming 初始化、B 零初始化能保证第 0 步无损等价于原模型，同时不阻塞梯度回传。",
    answerPoints: [
      "低秩旁路压缩：冻结原权重 W ∈ R^(d×k)，仅训练低秩旁路 ΔW = BA（B ∈ R^(d×r), A ∈ R^(r×k), r ≪ min(d,k)），可训练参数与优化器显存直降百倍，且部署时可合并回 W 实现零推理延迟。",
      "为什么 B=0、A 随机：初始时 BA = 0，保证微调第一步输出与预训练模型 100% 一致（不破坏已有强表征起点）。",
      "为什么不能 A、B 全零：若 A 和 B 同时为 0，反向传播时 ∂L/∂A = B^T·g = 0 且 ∂L/∂B = g·A^T = 0，梯度彻底锁死无法训练；而只要 A 非零，B 就能收到有效梯度并打破对称性。"
    ],
    followUp: "多租户 Serving 场景（如 S-LoRA / Punica）如何在同一张卡上同时服务几百个不同的 LoRA 适配器？"
  },

  // === 智谱 AI · AI Infra 实习 · 一面 ===
  {
    id: "Q-021",
    title: "MinMax、Percentile、KL 散度（Entropy）与 MSE 等量化校准（Calibration）算法有何差异？",
    companies: ["智谱 AI"],
    topics: ["模型量化"],
    difficulty: "Core",
    hint: "围绕“极端离群值（Outlier）对 Scale 浪费与截断误差的权衡”来展开。",
    tldr: "MinMax 绝不截断但极易被单个 Outlier 毁掉全部分辨率；Percentile 靠截断长尾保主体；KL 散度与 MSE 则通过直方图或 L2 误差全局搜索最佳截断阈值。",
    answerPoints: [
      "MinMax 校准：直接取全局 [min, max]，公式最简但极度脆弱——只要 0.1% 的激活值为 100 而 99.9% 都在 [0, 10]，INT8 的 256 个刻度里就有 230 个被白白浪费，主体精度暴跌 10 倍。",
      "Percentile 校准：取 99.9%–99.999% 分位数作为截断边界（Clip），牺牲极少数离群点换取主体区间满分辨率，是 LLM 激活统计的常用基线。",
      "KL 散度（TensorRT 默认）与 MSE：收集激活直方图（如 2048 bins），遍历不同截断阈值并搜索使量化前后分布 KL 散度最小或均方误差 |x - dequant(quant(x))|² 最小的动态范围；MSE 通常比 KL 更贴合大模型权重/激活保真。"
    ],
    followUp: "如果在 LLM 里直接用 Percentile 截断掉那 0.1% 很大的激活值，为什么有时模型还是会崩？"
  },
  {
    id: "Q-022",
    title: "请详细对比 SmoothQuant、AWQ 与 GPTQ 的核心原理、量化粒度与工程流程。",
    companies: ["智谱 AI", "字节跳动"],
    topics: ["模型量化"],
    difficulty: "Hard",
    hint: "记住一句话区分：SmoothQuant 转移难度（W8A8）、AWQ 保护显著通道（W4A16）、GPTQ 二阶 Hessian 逐列补偿（W4A16）。",
    tldr: "SmoothQuant 通过数学等价缩放把激活离群难度平滑转移给权重实现 W8A8；AWQ 靠激活幅值找出 1% 显著权重通道做等价放大保护；GPTQ 则利用 Hessian 逆矩阵逐列补偿量化误差。",
    answerPoints: [
      "SmoothQuant（W8A8）：针对激活按通道存在 100× 离群值问题，插入等价缩放矩阵 Y = (X·diag(s)⁻¹)(diag(s)·W)，其中 s_j = max|X_j|^α / max|W_j|^(1-α)，将激活难度平滑转嫁给权重，做到权重 Per-channel + 激活 Per-token 量化。",
      "AWQ（W4A16）：用少量校准数据统计激活幅值，识别出对应大激活的 ~1%“显著权重通道”（Salient Channels）；在不保留 FP16 混合矩阵的前提下，对这些通道乘以最佳缩放因子 s（>1）来减小相对舍入误差，再对权重做 Per-group（g=128）量化。",
      "GPTQ（W4A16）：基于二阶 Hessian 矩阵 H = X^T X 衡量权重敏感度，按列依次量化并实时将本列量化误差 δ 通过 H⁻¹ 分摊补偿到后面尚未量化的列（OBS 理论），无需反向传播梯度。"
    ],
    followUp: "为什么 AWQ 通常比 GPTQ 在跨领域泛化集上不容易“过拟合校准集”？",
    relatedNoteSlug: "smoothquant-vs-awq",
    relatedNoteTitle: "SmoothQuant 与 AWQ 的等价缩放对比"
  },

  // === 阶跃星辰 · AI Infra 实习 · 面试 ===
  {
    id: "Q-023",
    title: "什么是序列并行（Megatron-SP vs DeepSpeed-Ulysses）？它们的通信模式和显存收益如何？",
    companies: ["阶跃星辰", "字节跳动"],
    topics: ["分布式训练", "集合通信"],
    difficulty: "Hard",
    hint: "对比标准 TP 里 LayerNorm/Dropout 的冗余激活显存，以及 SP 拆解 AllReduce 与 Ulysses 切 Head 的差异。",
    tldr: "Megatron-SP 在 TP 域外按序列切分消除 LayerNorm/Dropout 激活冗余（总通信量不变）；Ulysses 则在 Attention 内用 All-to-All 切分 Head 以支撑超长上下文。",
    answerPoints: [
      "Megatron-SP 动机：标准 TP 下 Attention 和 FFN 做了参数切分，但中间的 LayerNorm、Dropout 与残差连接每张卡仍保存完整 [B, S, H] 激活，显存浪费严重。",
      "Megatron-SP 实现与通信等价性：将非 TP 区域沿序列维 S 均分到 TP 组各卡，把原本层间的 2 次 AllReduce 拆成进 TP 前的 AllGather 和出 TP 后的 ReduceScatter；通信总量完全不变（1 AllGather + 1 ReduceScatter = 1 AllReduce），却直接省下 (TP-1)/TP 的激活显存。",
      "DeepSpeed-Ulysses（长上下文 CP 路线）：在 Attention 前用 All-to-All 从“序列切分”转置为“Attention Head 切分”，每卡算完本地部分 Head 的完整长序列 Attention 后再 All-to-All 转置回来；通信量随序列和卡数扩展更友好（但并行度受限于 KV Head 数）。"
    ],
    followUp: "当并发做 Ring-Attention（CP）与 Ulysses 时，如何避免多维并行通信竞争同一条物理 NVLink/IB 链路？"
  },
  {
    id: "Q-024",
    title: "在千卡/万卡级大模型训练中，如何保障训练稳定性与硬件容错？",
    companies: ["阶跃星辰", "MiniMax"],
    topics: ["分布式训练", "系统架构"],
    difficulty: "System",
    hint: "分“数值稳定性（防 Loss Spike）”和“集群工程容错（慢节点、掉卡快速恢复）”两层作答。",
    tldr: "数值层面靠 FP32 规约累加、梯度裁剪与 Loss Spike 回滚；工程层面靠异步 Checkpoint、健康探针剔除慢节点/坏卡，以及自动热备重启。",
    answerPoints: [
      "数值稳定性五件套：全局梯度范数裁剪（max_norm=1.0）、Reduction 算子（LayerNorm 方差 / Softmax 求和）强制 FP32 累加防长序列下溢、Warmup + Cosine 学习率调度、Embedding 层豁免 Weight Decay，以及监控 Loss 均值 3σ 尖刺（自动 Bad Data Skip 或回滚降 LR）。",
      "集群容错与降本核心：万卡集群每天大概率发生 GPU ECC 错、IB 掉线或光模块故障；必须将 Checkpoint 改为异步内存快照落盘（先写 CPU/NVMe 异步刷远端对象存储，避免阻塞训练卡几分钟）。",
      "慢节点（Straggler）定位：由于同步训练遵循木桶效应，需实时采集 NCCL 集合通信时间差与每步 Step Time 分布，通过自动化巡检踢掉降频/PCIe 降速卡并拉起热备节点（Elastic Training）。"
    ],
    followUp: "如果训练跑到一半发现 Loss 突然震荡上升（Spike），你的排查顺序是什么？"
  },

  // === 米哈游 · AI Infra 实习 · 二面 ===
  {
    id: "Q-025",
    title: "评估大模型推理系统时，TTFT、TPOT、ITL 与 Throughput 分别对应什么体验与硬件优化方向？",
    companies: ["米哈游", "字节跳动", "腾讯"],
    topics: ["推理引擎", "系统架构"],
    difficulty: "Core",
    hint: "写出总延迟公式 `TTFT + TPOT × (N - 1)`，区分对话短输出 vs 长文本生成对两个指标的敏感度。",
    tldr: "TTFT 决定首字响应速度（受 Prefill 算力与 Prefix 命中率支配）；TPOT/ITL 决定吐字流畅度（受 Decode 显存带宽与调度抖动支配）。",
    answerPoints: [
      "TTFT（Time to First Token）：从请求到达至吐出首个 Token 的延迟，由调度排队 + Prefill 计算决定；优化手段是 Prefix Caching、Chunked Prefill 防饥饿、FlashAttention 与 Prefill 侧 FP8/W8A8 算力加速。",
      "TPOT（Time Per Output Token）与 ITL（Inter-Token Latency）：TPOT 是平均每输出 Token 延迟，ITL 关注 P99 相邻字间隔（决定流式打字是否卡顿）；优化手段是 W4A16/FP8 降低读取带宽、PD 分离消除 Prefill 抢占抖动与 CUDA Graph。",
      "吞吐（Throughput / QPS）与 SLA 权衡：大 Batch 能极大拉高系统总 tokens/s，但会推高单请求 TPOT；生产部署必须在满足 SLA（如 TTFT < 500ms, TPOT < 50ms）的包络线内寻找最大 Batch 并发。"
    ],
    followUp: "在长输入（32K Prompt）短输出（50 Tokens）的 RAG 场景里，为什么单纯做 W4A16 权重量化收益不大？"
  },

  // === 高频面试题（冲刺版 · CUDA / GPU / 硬件架构）===
  {
    id: "Q-026",
    title: "CUDA Shared Memory 的 Bank Conflict 是如何产生的？除了 Padding 还有哪些工业界解法？",
    companies: ["高频冲刺", "字节跳动", "腾讯"],
    topics: ["CUDA / 算子"],
    difficulty: "Hard",
    hint: "记住“同 Warp 访问同一 Bank 的不同地址才算冲突”，然后展开 Padding、XOR Swizzle 与转置布局。",
    tldr: "当同一 Warp 内多个线程同时访问同一个 Memory Bank 的不同地址时会串行化；工业界首选零空间浪费的 XOR Swizzle（CUTLASS 标配），而非单纯 Padding。",
    answerPoints: [
      "冲突触发条件：Shared Memory 被划分为 32 个宽度 4 Bytes 的 Bank；若 Warp 内多线程访问同一个地址触发硬件 Broadcast（无冲突），只有访问“同 Bank 不同地址”（例如按列步长 32 访问 32×32 矩阵）才会触发 32-way Bank Conflict。",
      "方案 1（Padding 填充）：把 `float sA[32][32]` 改成 `sA[32][33]`，错开列步长；实现最简单，但浪费 Shared Memory 容量且可能破坏 128-bit 向量化对齐。",
      "方案 2（XOR Swizzle 零开销重映射）：利用按位异或重新计算物理列索引 `col' = col ^ row`，使同一列的不同行落入完全不同的 Bank，零额外片上显存开销，是 CUTLASS 与 FlashAttention 的工业标准。",
      "方案 3（转置存储布局）：在 Global → SMEM 写入时顺带调整布局，保证后续算子读取沿 stride=1 连续行进行。"
    ],
    followUp: "用 `float4`（16 字节）向量化读写 Shared Memory 时，Bank Conflict 的判断周期（32 线程 vs 半 Warp）有什么变化？"
  },
  {
    id: "Q-027",
    title: "SGEMM 中的 Double Buffer（双缓冲）是如何隐藏访存延迟的？请讲清硬件调度与代码流水线。",
    companies: ["高频冲刺", "字节跳动"],
    topics: ["CUDA / 算子"],
    difficulty: "Hard",
    hint: "画出时间线：`[Load 0] → [Load 1 + Compute 0] → [Load 2 + Compute 1]`，让 LSU 与 FMA/Tensor Core 并行。",
    tldr: "在 Shared Memory 中开辟两份缓冲区，通过 Prologue 预取 + 主循环“算当前块同时异步拉下一块”实现 Load 与 Compute 重叠，消除计算单元空等。",
    answerPoints: [
      "标准 Tiled SGEMM 瓶颈：每次迭代必须串行完成 `Global→SMEM Load (~400 cycles) → __syncthreads() → Compute (~100 cycles) → __syncthreads()`，导致 FMA/Tensor Core 算完就等 LSU，LSU 拉数据时算力闲置。",
      "Double Buffer 流水线：在 SMEM 开辟 `sA[2][BM][BK]` 和 `sB[2][BK][BN]`；循环前先发射 Prologue 预取第 0 块并同步；主循环第 k 步先把第 k+1 块的 Global Load 发射到另一个缓冲区（异步不阻塞寄存器计算），紧接着立刻用第 k 块算 FMA/MMA，末尾只需 1 次同步切 Buffer。",
      "Ampere / Hopper 硬件演进：配合 Ampere `cp.async` 绕过寄存器直接异步写入 SMEM，以及 Hopper TMA，寄存器得以全部留给累加器而不被搬运临时变量占满。"
    ],
    followUp: "为什么 Double Buffer 虽然隐藏了延迟，但有时开得过大（比如开成 4-stage Pipeline）反而导致性能下降？"
  },
  {
    id: "Q-028",
    title: "对比传统 Global Load、`cp.async`（Ampere）与 `TMA`（Hopper）三代数据搬运机制的演进。",
    companies: ["高频冲刺", "字节跳动"],
    topics: ["CUDA / 算子"],
    difficulty: "Hard",
    hint: "核心看“是否经过寄存器中转”以及“地址计算与边界检查由谁完成”。",
    tldr: "传统 Load 需经寄存器中转极耗资源；Ampere `cp.async` 实现 Global→SMEM 异步直通；Hopper TMA 更进一步由硬件描述符接管 2D/3D 边界检查与自动 Swizzle。",
    answerPoints: [
      "传统路径（LDG + STS）：必须先从 Global 读入线程寄存器，再从寄存器写进 SMEM；不仅占用宝贵寄存器，且需要所有线程参与地址计算与越界判断。",
      "Ampere `cp.async`：硬件直接把数据从 Global/L2 异步搬进 Shared Memory，完全绕过寄存器堆（Zero Register Pressure），天然支持多级软件流水线（Software Pipelining）。",
      "Hopper TMA（Tensor Memory Accelerator）：硬件级异步张量拷贝引擎，只需单个线程发射 1 条携带 TensorMap 描述符的指令，即可自动搬运整个 2D/3D Tile，硬件顺带完成边界零填充（OOB Zero-fill）与 Bank-Conflict-Free Swizzle 重排，释放其他 Warp 专注 WGMMA 计算。"
    ],
    followUp: "FlashAttention-3 是如何结合 TMA 与 Warp Specialization 把流水线利用率推到 75% 以上的？",
    relatedNoteSlug: "flash-attention-tiling",
    relatedNoteTitle: "FlashAttention 第一性原理与 FA3 流水线"
  },
  {
    id: "Q-029",
    title: "国产 GPU 适配（如沐曦 / 燧原 / 昇腾等）时，底层硬件差异会带来哪些必须处理的工程细节？",
    companies: ["高频冲刺", "腾讯"],
    topics: ["CUDA / 算子", "系统架构"],
    difficulty: "System",
    hint: "别只答“宏替换”，从 Warp Size、SMEM 容量、Warp 原语支持与 Tensor Core Tile 尺寸切入。",
    tldr: "除了用兼容层复用大部分元素级算子，必须把 Warp Size 参数化、运行期查询 SM 数量，并针对各家 SMEM 容量、矩阵加速指令与 Shuffle 原语做自适应分块。",
    answerPoints: [
      "Warp Size 不可硬编码为 32：部分国产加速卡的硬件线程束宽度为 64 或 128；需在 `compat.cuh` 中抽象 `WARP_SIZE`，动态调整 `__shfl_down_sync` 规约轮数（5 轮变 6/7 轮）及 SMEM 规约数组大小。",
      "Launch Config 运行期动态探测：不能写死 A100/H100 的 SM 数目或 L1/SMEM 配比，必须通过运行时查询设备属性动态计算 Grid Size 与最优 Tile Size。",
      "深层硬件差异适配：检查片上 SMEM 容量上限（可能更小导致原有 128×128 Tile 溢出）、BLAS 底层库映射（如 `cublas` → `macablas`）、Warp Ballot/Popc 缺失时的 SMEM 替代实现，以及矩阵计算单元（Tensor Core / Cube）原生指令尺寸重写。"
    ],
    followUp: "如果目标卡的 Shared Memory 每 SM 只有 64KB 而 FlashAttention 原有 Tile 需要 96KB，你会怎么改写 Kernel？"
  },
  {
    id: "Q-030",
    title: "如何用 Roofline 模型判断算子是 Memory-bound 还是 Compute-bound？为什么 LLM Decode 几乎永远是 Memory-bound？",
    companies: ["高频冲刺", "字节跳动", "腾讯"],
    topics: ["CUDA / 算子", "推理引擎"],
    difficulty: "Core",
    hint: "先算硬件拐点（Ridge Point = Peak FLOPS / HBM Bandwidth），再算 Decode 阶段 Batch=1 时的算术强度。",
    tldr: "算术强度低于芯片拐点（如 H100 约 295 FLOP/Byte）即为 Memory-bound；Decode 每生成 1 个 Token 都要读入整套模型权重却只做 ~2N 次乘加，算术强度仅 ~1 FLOP/Byte。",
    answerPoints: [
      "Roofline 判定公式：芯片拐点 Ridge Point = 峰值算力 / 显存带宽（例如 H100 FP16 989 TFLOPS / 3.35 TB/s ≈ 295 FLOP/Byte）。若算子的 Arithmetic Intensity（FLOPs / Bytes）< 拐点，则受限于访存带宽。",
      "Prefill vs Decode 的本质分裂：Prefill 阶段一次处理 S 个序列 Token，权重每读 1 次复用 S 次，算术强度高（Compute-bound）；Decode 阶段每步只能算 1 个新 Token，在 Batch=1、BF16 下每读 2 字节权重仅做 2 次 FLOP（1 FLOP/Byte ≪ 295），99% 时间卡在等 HBM。",
      "工程推论：提升 Decode 速度必须围绕减少访存字节数（W4A16/FP8 量化、GQA/MLA）或靠 Continuous Batching / 投机解码把多份计算摊薄在同一次权重读取里。"
    ],
    followUp: "在 H100 上把 Batch Size 开到多大，Decode 阶段的线性层才可能从 Memory-bound 跨入 Compute-bound？",
    relatedNoteSlug: "flash-attention-tiling",
    relatedNoteTitle: "从 HBM 带宽墙到 FlashAttention Tiling"
  },
  {
    id: "Q-031",
    title: "为什么小算子启动开销（Kernel Launch Overhead）在推理 Decode 阶段会变得不可忽视？CUDA Graph 如何解决？",
    companies: ["高频冲刺", "阿里云", "字节跳动"],
    topics: ["CUDA / 算子", "推理引擎"],
    difficulty: "Core",
    hint: "比较 PyTorch/CUDA Driver 发射一个算子的 CPU 耗时（~5–15μs）与 Decode 小算子的 GPU 实际执行时间。",
    tldr: "小 Batch Decode 时 GPU 算一个 LayerNorm/RoPE 只需 2μs，CPU 发指令却要 10μs 导致 GPU 严重饥饿；CUDA Graph 将整张计算图静态录制成单个图节点一次性下发，彻底消除 CPU 瓶颈。",
    answerPoints: [
      "Launch Bound 根因：Python 层调度 + PyTorch Dispatcher + CUDA Driver 提交任务给 GPU 队列约消耗 5–15μs/算子；当模型有几十层、每层十余个小算子且 Decode 单算子跑得极快时，CPU 来不及喂给 GPU，Nsight 里会出现大量空白 Gap。",
      "CUDA Graph 原理：Warmup 阶段在特定 CUDA Stream 上捕获（Capture）所有 Kernel 启动依赖与内存地址拓扑，后续每步直接调用 `cudaGraphLaunch` 一次提交整张静态执行图，CPU 开销降至微秒级。",
      "工程限制与解法：图内所有张量显存地址与尺寸必须静态固定；推理引擎（vLLM/SGLang）通常按 Batch Size 预设固定桶（Buckets：1, 2, 4, 8, 16, 32...），将请求 Pad 到最近桶位后走对应预捕获 Graph。"
    ],
    followUp: "既然 CUDA Graph 要求静态地址，那 PagedAttention 里每次动态增长的 Block Table 怎么兼容 CUDA Graph？",
    relatedNoteSlug: "vllm-attention-cuda-graph",
    relatedNoteTitle: "vLLM Attention 后端与 CUDA Graph 优化"
  },
  {
    id: "Q-032",
    title: "如果一个开源模型接入推理框架后吞吐或延迟远不达标，你完整的排查 Profiling 路径是什么？",
    companies: ["高频冲刺", "字节跳动", "米哈游"],
    topics: ["推理引擎", "CUDA / 算子"],
    difficulty: "System",
    hint: "遵循“先看宏观瓶颈（CPU调度/GPU利用率/TTFT vs TPOT）→ 再抓 Nsight Systems Timeline → 最后 Nsight Compute 看单个热点算子”。",
    tldr: "先用吞吐/延迟拆解定位卡在调度、通信还是算子；再用 `nsys` 看全局 Timeline 找 CPU Gap 或 NCCL 等待；最后对热点 Kernel 上 `ncu` 看 Roofline 与 SM 利用率。",
    answerPoints: [
      "第一步：宏观指标与负载画像：先区分是 TTFT 慢（Prefill 算力/未命中 Prefix Cache）还是 TPOT 慢（Decode 带宽/Batch 没凑起来），确认显存池是否充足（KV Cache 空间太小会导致频繁 Preemption 重算）。",
      "第二步：Nsight Systems（`nsys`）看系统时间线：检查是否存在明显的 GPU 空洞（CPU Python 调度阻塞或未开启 CUDA Graph）、多余的 Host-Device 同步（`.item()` / `.cpu()`），以及多卡 NCCL AllReduce 是否占过高比例。",
      "第三步：Nsight Compute（`ncu`）剖热点算子：检查是否误退化到了未优化的 PyTorch eager Attention（未走 FlashAttention/FlashInfer），核对算子的 Compute vs Memory 吞吐百分比、Bank Conflict 与 Occupancy。"
    ],
    followUp: "在 `nsys` 里怎么一眼认出代码里有人不小心写了 `tensor.cpu()` 或 `torch.cuda.synchronize()`？"
  }
];

export const INTERVIEW_SESSIONS: InterviewSession[] = [
  {
    id: "tencent-campus-1-2",
    company: "腾讯",
    role: "AI Infra 校招",
    round: "一二面真题",
    category: "互联网大厂",
    summary: "深度考察 TRT-LLM / vLLM / SGLang 源码架构、PagedAttention 原理以及底层 C++ 性能工程。",
    questionIds: ["Q-001", "Q-002", "Q-003", "Q-004"]
  },
  {
    id: "tencent-intern-1-2",
    company: "腾讯",
    role: "AI Infra 实习",
    round: "一二面真题",
    category: "互联网大厂",
    summary: "聚焦集合通信 MPI/NCCL 原语、CPU vs GPU 线程调度模型、POD 内存布局及 CUDA Warp Shuffle 规约。",
    questionIds: ["Q-005", "Q-006", "Q-007", "Q-008"]
  },
  {
    id: "bytedance-doubao-2",
    company: "字节跳动",
    role: "豆包 AI Infra 实习",
    round: "二面真题",
    category: "互联网大厂",
    summary: "围绕 Qwen2 架构演进（GQA/YaRN）、Decoder-only 主流原因、全栈训推优化以及 SFT vs RLHF 展开。",
    questionIds: ["Q-009", "Q-010", "Q-011", "Q-012"]
  },
  {
    id: "bytedance-infer-campus",
    company: "字节跳动",
    role: "大模型推理校招",
    round: "面试 1",
    category: "互联网大厂",
    summary: "重点考察大模型推理加速全景，以及权重量化、激活量化与 KV Cache 量化的瓶颈与粒度选型。",
    questionIds: ["Q-011", "Q-013", "Q-002", "Q-030"]
  },
  {
    id: "aliyun-infra-2",
    company: "阿里云",
    role: "AI Infra",
    round: "二面真题",
    category: "互联网大厂",
    summary: "涵盖 DeepSeek-MTP 训推机制、vLLM 完整优化栈以及交叉熵数值融合细节。",
    questionIds: ["Q-014", "Q-015", "Q-016", "Q-001"]
  },
  {
    id: "minimax-intern-2",
    company: "MiniMax",
    role: "AI Infra 实习",
    round: "二面真题",
    category: "AI 独角兽",
    summary: "硬核分布式训练专场：DP/TP/PP 组合、ZeRO-1/2/3 通信与显存边界、70B 显存估算与 LoRA 初始化。",
    questionIds: ["Q-017", "Q-018", "Q-019", "Q-020"]
  },
  {
    id: "zhipu-intern-1",
    company: "智谱 AI",
    role: "AI Infra 实习",
    round: "一面真题",
    category: "AI 独角兽",
    summary: "量化算法深挖：MinMax vs Percentile vs KL/MSE 校准、SmoothQuant 等价缩放、AWQ 与 GPTQ 对比。",
    questionIds: ["Q-021", "Q-022", "Q-013"]
  },
  {
    id: "stepfun-intern",
    company: "阶跃星辰",
    role: "AI Infra 实习",
    round: "完整面经",
    category: "AI 独角兽",
    summary: "超大规模训练核心：Megatron-SP 与 Ulysses 序列并行通信切分、千卡集群稳定性与慢节点容错。",
    questionIds: ["Q-023", "Q-024", "Q-018"]
  },
  {
    id: "mihoyo-intern-2",
    company: "米哈游",
    role: "AI Infra 实习",
    round: "二面真题",
    category: "AI 独角兽",
    summary: "推理 SLA 指标体系（TTFT/TPOT/ITL）、三层推理优化体系与在线服务 Profiling 排查路径。",
    questionIds: ["Q-025", "Q-015", "Q-032"]
  },
  {
    id: "high-freq-sprint",
    company: "高频冲刺",
    role: "CUDA 与硬件冲刺版",
    round: "核心必背",
    category: "高频冲刺",
    summary: "精选冲刺高频原题：Bank Conflict XOR Swizzle、SGEMM 双缓冲、cp.async/TMA、国产 GPU 适配与 Roofline。",
    questionIds: ["Q-026", "Q-027", "Q-028", "Q-029", "Q-030", "Q-031", "Q-032"]
  }
];

export const ALL_INTERVIEW_TOPICS = Array.from(
  new Set(INTERVIEW_QUESTIONS.flatMap((q) => q.topics))
);

export const ALL_INTERVIEW_COMPANIES = Array.from(
  new Set(INTERVIEW_QUESTIONS.flatMap((q) => q.companies))
);
