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
  category:
    | "互联网大厂"
    | "AI 独角兽"
    | "高频冲刺"
    | "芯片厂"
    | "智驾车企"
    | "手机硬件"
    | "C++ 专项"
    | "学员面经"
    | "国企研究院"
    | "其他名企";
  summary: string;
  questionIds: string[];
}

export const INTERVIEW_QUESTIONS: InterviewQuestion[] = [
  // === 腾讯 · AI Infra 校招 · 一二面 ===
  {
    id: "Q-001",
    title: "TensorRT-LLM、vLLM 与 SGLang 的源代码架构与设计哲学有什么本质区别？",
    companies: ["腾讯", "字节跳动", "阿里云", "足下科技"],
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
    companies: ["腾讯", "字节跳动", "阿里云", "米哈游", "足下科技"],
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
    companies: ["腾讯", "字节跳动", "飞腾"],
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
    companies: ["腾讯", "字节跳动", "小米"],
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
    companies: ["腾讯", "字节跳动", "智源研究院"],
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
    companies: ["MiniMax", "字节跳动", "腾讯", "小米", "小红书"],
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
    companies: ["MiniMax", "字节跳动", "华为"],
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
    companies: ["智谱 AI", "字节跳动", "清程极智"],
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
    companies: ["阶跃星辰", "字节跳动", "小米"],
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
    companies: ["高频冲刺", "字节跳动", "腾讯", "英伟达", "足下科技"],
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
    companies: ["高频冲刺", "字节跳动", "小米", "足下科技"],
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
    companies: ["高频冲刺", "字节跳动", "小米"],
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
    companies: ["高频冲刺", "腾讯", "足下科技"],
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
    companies: ["高频冲刺", "字节跳动", "米哈游", "足下科技", "飞腾"],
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
  },

  // === 芯片厂 · 英伟达 · AI Infra 校招 ===
  {
    id: "Q-033",
    title: "NVIDIA GPU 的 SIMT（单指令多线程）与 CPU SIMD 有何本质区别？如何缓解 Warp Divergence？",
    companies: ["英伟达", "芯片厂"],
    topics: ["CUDA / 算子", "芯片 / 硬件"],
    difficulty: "Core",
    hint: "对比共享单一 PC 与每线程独立 PC/寄存器，再解释硬件 Active Mask 如何把分支分化串行化。",
    tldr: "SIMT 让开发者用标量思维写代码却享受 32 宽向量吞吐；遇到 `if/else` 分支分化时，硬件通过 Active Mask 串行重放两条路径，最坏退化为 1/32 性能。",
    answerPoints: [
      "SIMT vs SIMD 核心差异：CPU AVX SIMD 共享 1 个 PC 和宽向量寄存器，必须显式写 intrinsics；GPU SIMT 由 32 个线程组成一个 Warp 锁步发射同一条指令，但每个线程拥有独立的寄存器与内存地址，支持写“标量风格”代码与独立的线程级条件分支。",
      "Warp Divergence 硬件代价：当同 Warp 内线程走向 `if` 和 `else` 两条分支时，硬件通过活跃掩码（Active Mask）先屏蔽不满足条件的线程跑完 `if`，再翻转掩码跑 `else`，最后重新收敛。双向分化直接腰斩性能，32 路分化性能跌至 1/32。",
      "工程消除策略：用三目条件选择（`select` / Predicated 指令）替换简单分支；在进 Kernel 前按条件重排/聚类数据（Data Reordering），或把条件判断粒度放大到整 Warp / Block 级别。"
    ],
    followUp: "Volta 架构引入 Independent Thread Scheduling 后，为什么同一 Warp 内的 `if/else` 性能惩罚依然存在？"
  },
  {
    id: "Q-034",
    title: "CUDA Kernel 的 Occupancy（占用率）受哪些硬件资源限制？为什么高 Occupancy 不一定带来最高性能？",
    companies: ["英伟达", "小米", "芯片厂"],
    topics: ["CUDA / 算子", "芯片 / 硬件"],
    difficulty: "Hard",
    hint: "列举每个 SM 的 Register File、Shared Memory 和 Block/Thread 上限，再权衡“延迟隐藏（TLP）vs 单线程指令/寄存器复用（ILP）”。",
    tldr: "Occupancy 由每线程寄存器数、每 Block Shared Memory 占用与 Block 大小共同瓶颈决定；对于 Compute-bound 算子，适当牺牲 Occupancy 换取更多寄存器用于 Tiling/ILP 反而更快。",
    answerPoints: [
      "三大硬件资源约束（以 A100 每 SM 最大 64 Warp 为例）：① 寄存器（每 SM 65536 个 32-bit 寄存器，若每线程用 128 个则全 SM 最多驻留 512 线程 = 16 Warp = 25% Occupancy）；② 共享内存（如 164KB SMEM 下每 Block 占 82KB 则最多驻留 2 个 Block）；③ Block 线程数配置（太小浪费最大 Block 槽位上限，太多易触及单块资源墙）。",
      "精准控制工具：用 `__launch_bounds__(maxThreadsPerBlock, minBlocksPerSM)` 提示编译器平衡寄存器分配，或编译期加 `-maxrregcount=N` 限流（但切忌压得太低触发 Local Memory 溢出）。",
      "为什么不盲目追求 100% Occupancy：Memory-bound 算子通常需要 >50% Occupancy 来切换 Warp 掩盖 400+ cycle HBM 延迟；而 GEMM 等 Compute-bound 算子往往只要 ~25%–50% Occupancy 把 Tensor Core 喂饱，多出来的寄存器全用于 8×8 累加器与双缓冲 ILP，收益远超盲目拉高占用率。"
    ],
    followUp: "如果发现某算子在降低 Occupancy 后速度反而变快 20%，底层发生了什么变化？"
  },
  {
    id: "Q-035",
    title: "GPU 中的 L1 Cache、Shared Memory 与 L2 Cache 在物理位置、访问延迟与适用策略上有何区别？",
    companies: ["英伟达", "小米", "足下科技"],
    topics: ["芯片 / 硬件", "CUDA / 算子"],
    difficulty: "Core",
    hint: "区分“SM 私有同一块片上 SRAM（可配置 L1/SMEM 比例）”与“全芯片所有 SM 共享的 L2 前端缓存”。",
    tldr: "L1 与 Shared Memory 共用 SM 内同一块高速 SRAM（~30 cycles），前者硬件自动管理后者显式编程控制；L2（40–72MB，~200 cycles）全 SM 共享，是跨 SM 数据复用与 HBM 的屏障。",
    answerPoints: [
      "作用域与延迟分层：L1/SMEM 是单 SM 私有（A100 共 192KB/SM，H100 228KB/SM，访问 ~30 cycles，总吞吐 ~19 TB/s/SM）；L2 由全部 SM 共享（V100 6MB → A100 40MB → H100 50MB → B200 持续放大，延迟 ~200 cycles，Cache Line 128B）。",
      "可编程配比实战：需要大 Tile 的 GEMM / FlashAttention 通过 `cudaFuncSetAttribute(..., PreferredSharedMemoryCarveout, 100)` 将片上 SRAM 优先让给 Shared Memory（A100 最高 164KB）；而存在大量不规则 Global 随机访存的 Kernel 则倾向增大 L1 Cache 比例。",
      "L2 驻留控制（Ampere+）：可用 `cudaAccessPolicyWindow` 将高频热点索引表或权重切片持久化固定在 40–50MB L2 中，避免被大流量流式张量冲刷踢出。"
    ],
    followUp: "Global Memory 的只读路径 `__ldg()` 走的是 L1 还是专门的 Texture/Read-Only Cache？"
  },
  {
    id: "Q-036",
    title: "NVIDIA GPU 上的指令级并行（ILP）是什么？如何结合独立累加器与 `cp.async` 在低 Occupancy 下压榨性能？",
    companies: ["英伟达", "芯片厂"],
    topics: ["CUDA / 算子", "芯片 / 硬件"],
    difficulty: "Hard",
    hint: "区别于切换多个 Warp 的 TLP（线程级并行），ILP 是在单线程/单 Warp 内部把无依赖的流水线指令并行塞满。",
    tldr: "ILP 利用 SM 内多个独立功能单元与指令多级流水线延迟，在单线程内用多个无依赖累加器和异步拷贝同时发射指令，是 TLP 的关键补充。",
    answerPoints: [
      "硬件基础与 Little's Law：SM 内部同时拥有 FP32、INT、Load/Store、Tensor Core 等独立硬件单元；且单条 FMA/MMA 指令有 ~4–8 个周期流水线延迟。若单个 Warp 只发 1 条指令就死等结果，算力利用率仅 1/8；必须在等待期间持续喂入 4–8 条无数据依赖的独立指令。",
      "典型低 ILP vs 高 ILP 写法：不要连续执行 `sum += data[i]`（强数据依赖链必须等上一拍完成）；改写为 4 个或 8 个独立累加器 `sum0..sum3` 并配合 `#pragma unroll` 展开循环，末尾再合并。",
      "与矢量加载及 `cp.async` 配合：每线程用 `float4` 一次发射 128-bit 请求或预先发射两步异步 `cp.async`，让访存请求在途的同时，Tensor Core/CUDA Core 继续执行当前块乘法，无需超高 Occupancy 即可打满带宽与算力。"
    ],
    followUp: "如果一个线程为了追求高 ILP 开太多独立累加器，最终会撞上什么硬件墙？"
  },
  {
    id: "Q-037",
    title: "在高性能 GEMM Kernel（如 CUTLASS）中，为什么单个线程常负责计算 8×8 子块？三级 Tiling 如何协同？",
    companies: ["英伟达", "寒武纪", "商汤"],
    topics: ["CUDA / 算子", "芯片 / 硬件"],
    difficulty: "Hard",
    hint: "算算 Arithmetic Intensity（8×8 计算 64 次 FMA 只读 16 个输入元素），并对照每线程 255 个寄存器上限。",
    tldr: "8×8 子块把单线程寄存器算术强度从 0.5 拉高到 4.0（4×4 太小复用不足，16×16 需 256+ 寄存器直接溢出），恰好卡在算术强度与寄存器容量甜点上。",
    answerPoints: [
      "数据复用与算术强度跃升：每轮 K 维迭代中，若线程只算 1×1 元素需读 2 个数做 1 次 FMA（复用比 0.5）；算 8×8 子块时，从 SMEM 加载 A 的 8 个数和 B 的 8 个数（外积 16 次 Load），却一口气执行 64 次 FMA，寄存器内算术强度暴涨 8 倍至 4.0。",
      "精准卡位寄存器甜点：8×8 累加器占 64 个 FP32 寄存器，加上 A/B 缓存与循环控制变量约 90–100 个寄存器；远低于单线程 255 物理上限且保留不错 Occupancy。若扩大到 16×16 则单累加器就爆 256 个，立刻引发 Local Memory Spill（降速百倍）。",
      "三级层次化 Tiling 协同（以 CUTLASS 为例）：ThreadblockTile（如 128×128×32）驻留 SMEM 复用 Global → WarpTile（如 64×64×32）在 Warp 间协同 → Thread/Instruction Tile（8×8 或 Tensor Core 16×8×8）在寄存器高速完成累加。"
    ],
    followUp: "如果在算 Thread Tile 8×8 时采用向量化 LDS.128 读取 Shared Memory，对寄存器布局和避免 Bank Conflict 有什么要求？"
  },
  {
    id: "Q-038",
    title: "CUDA 如何实现高性能并行前缀和（Prefix Sum / Scan）？Blelloch 两阶段与 CUB Decoupled Lookback 有何优势？",
    companies: ["英伟达"],
    topics: ["CUDA / 算子"],
    difficulty: "Hard",
    hint: "先画 Blelloch 的 Up-sweep Reduce + Down-sweep 分发树，再解释跨 Block 如何靠单 Kernel Lookback 免去多轮重启。",
    tldr: "Block 内用 Warp Shuffle (`__shfl_up_sync`) + Bank-free Blelloch 树实现 O(N) 工作量扫描；跨百万级元素大数组时，CUB 用 Decoupled Lookback 让单 Kernel 一遍过完成全局扫描。",
    answerPoints: [
      "Blelloch 双阶段算法（Work-efficient）：第一阶段 Up-sweep 自底向上按倍增步长归约求总和；第二阶段把根节点清零后自顶向下按左右交换规则 Down-sweep 分发前缀，总运算量 O(N)、深度 O(log N)，彻底避免朴素 Hillis-Steele 的 O(N log N) 冗余运算。",
      "Warp 级极致加速：Block 内按 32 线程 Warp 用 5 步 `__shfl_up_sync` 在寄存器零同步完成局部 Scan；各 Warp 尾部结果写入极小的 Shared Memory 数组（加 Padding 避开步长倍增引发的 Bank Conflict）二次扫描即可。",
      "大规模跨 Block 协同（CUB Decoupled Lookback）：传统方案需“各块局部 Scan → 扫描块和数组 → 回加偏移”三个 Kernel 读写两轮 HBM；CUB 让每个 Block 算完局部和后写状态标志到全局内存，后续 Block 向前动态轮询 Lookback 并叠加前驱结果，单 Kernel 访存量直降近半。"
    ],
    followUp: "为什么做 Warp 内 32 元素的 Prefix Sum 时选择 `__shfl_up_sync` 而不是规约常用的 `__shfl_down_sync`？"
  },

  // === 芯片厂 · 寒武纪 · AI Infra 实习 ===
  {
    id: "Q-039",
    title: "W8A8（INT8）与 W4A16 量化的具体工程流程是什么？两者对 Prefill 与 Decode 阶段有何不同收益？",
    companies: ["寒武纪", "芯片厂", "智谱 AI"],
    topics: ["模型量化", "推理引擎"],
    difficulty: "Core",
    hint: "对比 INT8 Tensor Core（算力翻倍）与 INT4 权重要缩（显存与 Decode 带宽砍至 1/4，算仍是 FP16）。",
    tldr: "W8A8 权激活双量化能直接调用 INT8 Tensor Core 把 Prefill 算力推到 FP16 的 2×；W4A16 仅压缩权重并实时反量化为 FP16 计算，主攻显存容量与 Decode 带宽墙。",
    answerPoints: [
      "W8A8（全 INT8）工程流程：权重离线按 Per-channel 算 Scale，激活需经 128–512 条校准数据或在线 Per-token 动态定标（通常配合 SmoothQuant 抑制通道离群值），推理时直接进 INT8 Tensor Core 矩阵乘 → INT32 累加 → Rescale 回 FP16。",
      "W4A16（纯权重量化）工程流程：以 `group_size=128` 分组计算 Scale 与 Zero-point，把 2 个 4-bit 整数紧缩打包进 1 个 INT8 存储；Decode 计算前将 INT4 Load 到寄存器，通过位运算快速 Unpack + Dequant 成 FP16 再进 FP16 Tensor Core 乘法。",
      "阶段加速分化：Prefill 属于 Compute-bound，W8A8 利用 2× INT8 峰值算力收益显著而 W4A16 无加速甚至略慢；Decode 属于重度 Memory-bound，W4A16 直接把权重读取流量砍成 1/4（7B 模型从 14GB 缩至 ~3.5GB），实测 Decode 加速可达 2–3×。"
    ],
    followUp: "在端侧无专用 INT8 Tensor Core 或小 Batch 场景下，W4A16 反量化那几条位运算指令为什么不会成为瓶颈？",
    relatedNoteSlug: "activation-vs-weight-quantization",
    relatedNoteTitle: "激活量化与权重量化的硬件瓶颈拆解"
  },
  {
    id: "Q-040",
    title: "面对大模型权重或激活中的极端离群点（Outlier），工业界有哪些经典量化治理方案？",
    companies: ["寒武纪", "智谱 AI", "字节跳动"],
    topics: ["模型量化", "芯片 / 硬件"],
    difficulty: "Hard",
    hint: "覆盖混合精度分解（LLM.int8）、细粒度分组（Per-group）、分布截断（Clipping/NF4）、难度迁移（SmoothQuant）以及正交旋转（Hadamard）。",
    tldr: "离群点会把量化 Scale 撑爆导致正常区间精度崩塌；工程上靠“拆出来保留 FP16（LLM.int8）、拆小分组隔离（Per-group）、等比平滑迁移（SmoothQuant）或哈达玛正交打散（QuIP#）”。",
    answerPoints: [
      "混合精度分离（LLM.int8()）：设定阈值（如 |x| ≥ 6.0），把占极少数的 Outlier 通道单独剥离保持 FP16 GEMM，其余 99.9% 正常通道走 INT8 GEMM 后结果相加；精度无损但异构拆拼调度开销高。",
      "分组隔离与截断校准：权重采用 `group_size=64/128` 的 Per-group 量化，即便某一组藏有极大权重也只污染该小组的 Scale；激活校准用 MSE/Percentile 找最优 Clipping 阈值截断极值保整体分布。",
      "非均匀与旋转压缩：QLoRA 针对正态分布权重提出分位点等概率的 NF4；前沿 FP4/INT4 方案（QuIP# / QuaRot / SpinQuant）进一步用随机或哈达玛（Hadamard）正交矩阵旋转权重与激活，在数学等价前提下把少数尖刺离群值均匀摊平到全通道。"
    ],
    followUp: "为什么哈达玛正交变换（Hadamard Transform）能压平 Outlier 且在推理时的在线开销很低？",
    relatedNoteSlug: "quantization-taxonomy",
    relatedNoteTitle: "大模型量化技术全景分类学"
  },
  {
    id: "Q-041",
    title: "请从访存、计算与调度三个维度，系统梳理 GPU / NPU 底层算子的核心优化手段。",
    companies: ["寒武纪", "理想汽车", "芯片厂"],
    topics: ["CUDA / 算子", "芯片 / 硬件"],
    difficulty: "Core",
    hint: "分别对应 Roofline 上的三类受限算子：Memory-bound、Compute-bound 与 Latency-bound。",
    tldr: "访存侧靠合并读写 + 向量化 + 片上 Tiling 压流量；计算侧靠 Tensor Core/Cube + 双缓冲 ILP 喂满流水线；调度侧靠算子融合 + Warp 原语减少同步与 Launch。",
    answerPoints: [
      "访存优化（破除 Memory-bound，常见提速 2–8×）：确保同 Warp 32 线程按连续地址 Coalesced 访存（128B 单事务）；使用 `float4` 128-bit 向量化指令将访存指令数降为 1/4；通过 Shared Memory / Local Buffer Tiling 实现一次加载、反复复用。",
      "算力优化（破除 Compute-bound，提速 10×+）：将矩阵算子对齐 Tensor Core / 昇腾 Cube 等专用矩阵指令原生 Tile 维度；用 Register Tiling 减少 SMEM 回读；搭配 `#pragma unroll` 展开循环与多路独立累加器提升单线程 ILP。",
      "调度优化（破除 Latency-bound）：垂直或横向融合相邻 Elementwise/Norm 算子砍掉中间 HBM 读写与 ~5μs Kernel Launch；用 `__shfl_sync` Warp 原语替代 Block 级 `__syncthreads()`；对长循环引入 `cp.async` / Double Buffering 实现计算搬运重叠。"
    ],
    followUp: "给一个全新陌生的算子，你如何用 Nsight Compute 第一眼判定当前首先该攻访存、算力还是调度？"
  },

  // === 智驾车企 · 理想 & 蔚来 · 异构部署与编译 ===
  {
    id: "Q-042",
    title: "CPU、GPU 与 NPU（车载/端侧 AI 加速芯片）在架构哲学、内存模型与优化重心上有何本质差异？",
    companies: ["理想汽车", "小鹏汽车", "小米"],
    topics: ["芯片 / 硬件", "端侧 / 编译"],
    difficulty: "Core",
    hint: "一句话定位：CPU 重单线程低延迟、GPU 重极高吞吐与大规模 SIMT、NPU 重确定性计算图下的极致 TOPS/W 能效比。",
    tldr: "CPU 用大缓存与乱序执行优化复杂控制流低延迟；GPU 用海量轻量线程掩盖访存拼绝对吞吐；NPU 砍掉复杂调度，靠软件显式 DMA 搬运与专用 Cube/Vector 追求车规级低功耗能效。",
    answerPoints: [
      "CPU（延迟与通用逻辑王者）：少数强核（4–128 核）、多级硬件自动一致性缓存、深流水线分支预测；优化重心在 AVX-512/NEON SIMD、Cache Line 友好布局、NUMA 绑核与 PGO/LTO，适合前/后处理及强分支控制流。",
      "GPU（大吞吐并行怪兽）：数千 CUDA Core + Tensor Core，靠极高内存带宽（2–3.35 TB/s HBM）与上万并发 Warp 零开销切换隐藏访存延迟；优化重心在 Occupancy、合并访存、Swizzle 与 Tensor Core 映射，适合大模型训练与大并发推理。",
      "NPU（能效比专家，常见 5–10 TOPS/W）：面向智驾车端与手机严苛 TDP 约束，剔除硬件 Cache 一致性等高功耗逻辑，改由编译器/程序员显式编排 MTE/DMA 搬运本地 SRAM，构建“Load → Cube 矩阵乘 / Vector 算子 → Store”确定性三级流水重叠。"
    ],
    followUp: "为什么同一套 Transformer 模型在 NVIDIA GPU 上跑得飞快，直接搬上车载 NPU 却可能因为某个 Reshape/Gather 算子掉回 CPU 导致整体耗时暴增？"
  },
  {
    id: "Q-043",
    title: "BatchNorm（批归一化）的核心作用是什么？深度网络训练出现梯度消失与梯度爆炸各有哪些常见解决思路？",
    companies: ["理想汽车", "蔚来汽车"],
    topics: ["系统架构", "分布式训练"],
    difficulty: "Core",
    hint: "对比激活函数（ReLU vs Sigmoid）、残差直通路径（1 + ∂F/∂x）、初始化与梯度裁剪 / Warmup。",
    tldr: "BatchNorm 对 Mini-batch 通道做零均值单位方差归一并缩放，稳住中间分布与梯度范数以允许更大学习率；梯度消失靠残差/Norm/ReLU，梯度爆炸靠 Clip/Warmup/L2。",
    answerPoints: [
      "BatchNorm 作用机理：对每个 Feature Channel 计算 batch 内均值方差归一化，再用可学习 γ、β 恢复表达力；核心收益是抑制 Internal Covariate Shift、降低权重初始化敏感度，并将激活稳在 [-2, 2] 安全区从而放大可用学习率（收敛提速数倍）。",
      "梯度消失（深层梯度指数衰减）解法：采用正区间导数恒为 1 的 ReLU / GELU 替代饱和 Sigmoid；引入残差连接（ResNet Skip Connection）确保反向导数含常数项 1；辅以 LayerNorm/RMSNorm（LLM 标配，摆脱 Batch Size 依赖）与 Kaiming/Xavier 方差守恒初始化。",
      "梯度爆炸（梯度指数膨胀 NaN）解法：全局梯度范数裁剪 `clip_grad_norm_(max_norm=1.0)`、训练初期 Learning Rate Warmup 防止随机权重产生剧烈步长，以及 FP32 累加与 Weight Decay 正则。"
    ],
    followUp: "为什么大语言模型（Transformer）普遍放弃 BatchNorm 而改用 LayerNorm / RMSNorm？"
  },
  {
    id: "Q-044",
    title: "请完整梳理 TensorRT 的模型编译优化流程，并对比 TensorRT 与 OpenVINO 的核心差异及选型场景。",
    companies: ["蔚来汽车", "智驾车企"],
    topics: ["端侧 / 编译", "推理引擎"],
    difficulty: "Core",
    hint: "串联 ONNX Parser → Network Builder（图融合/INT8 校准/Kernel Auto-tuning/显存生命周期复用）→ `.engine` 序列化运行时。",
    tldr: "TensorRT 通过层融合、INT8 熵校准、真机 Kernel Auto-tuning 与生命周期显存复用把 NVIDIA GPU 推理榨到极限；OpenVINO 则主攻 Intel x86 CPU/核显/边缘端部署。",
    answerPoints: [
      "TensorRT 编译与优化全链路：PyTorch 导出 ONNX 后经 Parser 构建内部 Network Definition，Builder 阶段核心执行五大优化——垂直/水平层融合（如 Conv+BN+ReLU 融成单 Kernel）、FP16/INT8 KL 散度校准、基于当前 GPU 型号实测 Auto-Tuning 最优 Kernel、张量生命周期分析复用 30–50% 显存，以及多分支 Multi-Stream 并发，最终序列化为 `.engine` 文件供 C++ Runtime 执行。",
      "TensorRT vs OpenVINO 核心对比：TensorRT 深度绑定 NVIDIA GPU，依赖 Tensor Core 与闭源核心算子实现最低 GPU 延迟（LLM 对应 TRT-LLM）；OpenVINO 面向 Intel CPU（利用 AVX-512 VNNI / AMX 与 Winograd 卷积）、iGPU 与无独显边缘盒子，开源灵活性更高。",
      "架构选型原则：纯 NVIDIA 云卡/车载 Orin 等追求极限性能首选 TensorRT（自定义算子写 TRT Plugin）；x86 CPU/边缘工控部署选 OpenVINO；需要一套代码无缝多端切换快速上线则以 ONNX Runtime 分别挂载两者的 Execution Provider。"
    ],
    followUp: "导出动态 Batch/动态分辨率 ONNX 给 TensorRT Build Engine 时，为什么必须显式配置 Optimization Profile（min/opt/max shape）？"
  },
  {
    id: "Q-045",
    title: "TVM 深度学习编译器的“计算与调度分离”如何实现？Relay 图优化与 TIR 算子调度（及 AutoTVM/Ansor）各自负责什么？",
    companies: ["蔚来汽车", "OPPO", "小米"],
    topics: ["端侧 / 编译", "系统架构"],
    difficulty: "Hard",
    hint: "对比高层 Relay/Relax（算子融合、布局转换）与底层 TIR（split/tile/bind/vectorize），再对比 Template 搜参 vs 自动 Sketch 搜索。",
    tldr: "TVM 用高级图 IR（Relay/Relax）做跨算子融合与布局变换，再下沉到低级循环 IR（TIR）靠调度原语把同一份数学计算映射到各种异构芯片的硬件存储层次。",
    answerPoints: [
      "计算与调度分离思想：同一算子（如 `C[i,j] = sum_k A[i,k]*B[k,j]`）数学描述完全硬件无关，而具体的循环分块（split/tile）、循环重排（reorder）、向量化（vectorize）、共享内存缓存（cache_read）与线程绑定（bind `blockIdx`/`threadIdx`）全拆到独立 Schedule 脚本里描述。",
      "两级优化分工：前端导入模型转 Relay/Relax 图 IR，执行算子融合、常量折叠、死代码消除、形状推断与布局转化（如 NCHW→NHWC）；随后下沉为 TIR 循环 IR，根据目标 `target` 参数（SM 数、SMEM 容量、寄存器数）应用调度原语生成 CUDA/LLVM/Metal 代码。",
      "Auto-Tuning 自动化演进：AutoTVM 依赖专家手写带可调旋钮的 Schedule Template，靠 XGBoost + 模拟退火找最优参数；Ansor（Auto-Scheduler）与 TVM Unity Meta-Schedule 彻底摆脱人工模板，依据计算图 DAG 自动生成 Sketch 演化搜索并在真机实测闭环淘汰模型预测误差。"
    ],
    followUp: "为什么说手写 CUTLASS / CUDA Kernel 上限依然往往高于 TVM Auto-Tuning？主要差距卡在哪些硬件新特性上？"
  },
  {
    id: "Q-046",
    title: "Linux 多进程通信（IPC）有哪些常用手段？深度学习训练框架与推理系统（DataLoader / DDP / vLLM）各自用了哪几种？",
    companies: ["蔚来汽车", "腾讯"],
    topics: ["C++ / 系统", "系统架构"],
    difficulty: "Core",
    hint: "列举 Pipe / FIFO / Shared Memory / mmap / Unix Socket / Signal，并一一对应 PyTorch 与 vLLM 多进程架构。",
    tldr: "大张量高吞吐首选共享内存（`/dev/shm` 或 CUDA IPC），控制信令常用 Unix Domain Socket / ZeroMQ，跨机多节点训练则走 NCCL P2P + IB RDMA 零拷贝。",
    answerPoints: [
      "经典 Linux IPC 谱系：匿名/命名管道（流式半双工，简单但有缓冲区限制）、共享内存（`shm` / `mmap`，无内核数据二次拷贝，速度最快但需配合信号量/锁同步）、消息队列、信号（异步轻量通知）及本地/网络 Socket（全双工通用控制面）。",
      "PyTorch 训练工程实战：`DataLoader(num_workers>0)` 的 Worker 进程把预处理好的 Tensor 放入 `/dev/shm` 共享内存并仅通过 Pipe 传递句柄指针，实现主进程零拷贝取数；多卡 DDP/多机训练由 NCCL 接管，机内走 NVLink/PCIe P2P (`cudaIpcMemHandle`)，机间走 InfiniBand GPUDirect RDMA。",
      "推理服务架构实战：vLLM V1 / SGLang 将前端 HTTP Tokenizer（Python GIL 隔离）、核心 Scheduler 与多卡 Worker 拆成独立进程，控制面指令流走高速 Unix Domain Socket / ZMQ，权重或局部张量交换直接挂共享内存。"
    ],
    followUp: "在容器（Docker / K8s）里运行 PyTorch DataLoader 时，为什么经常报错 `Bus error (core dumped)` 或 `/dev/shm` 不足？"
  },
  {
    id: "Q-047",
    title: "C++11 三种智能指针（`unique_ptr`、`shared_ptr`、`weak_ptr`）在 AI 推理引擎内存管理中分别有什么实战应用？",
    companies: ["蔚来汽车", "小米", "字节跳动"],
    topics: ["C++ / 系统", "推理引擎"],
    difficulty: "Core",
    hint: "把三者精准映射到：模型实例独占所有权（unique_ptr）、KV Block 多分支共享引用计数（shared_ptr）和 Prefix Cache 观察者（weak_ptr）。",
    tldr: "`unique_ptr` 零额外开销管理独占 Tensor/模型句柄，`shared_ptr` 管理 Beam Search/前缀共用的 KV Block 生命周期，`weak_ptr` 打破缓存池循环引用或失效检测。",
    answerPoints: [
      "`std::unique_ptr`（零开销独占所有权）：内部仅占 1 个裸指针大小（无自定义删除器时与裸指针同体积），禁拷贝仅允许 `std::move` 转移，适合模型工厂返回值、文件/CUDA Stream RAII 句柄以及单一请求的独享 Buffer。",
      "`std::shared_ptr`（原子引用计数共享）：内部带 Control Block 记录强/弱引用计数，天然契合 Beam Search 与请求前缀共享的场景——多个活跃 Sequence 共同指向同一个 KV Physical Block，只有最后一个引用销毁时才自动归还显存池；注意优先用 `std::make_shared` 合并对象与控制块内存分配。",
      "`std::weak_ptr`（非拥有型观察者）：用于 Prefix Cache 哈希索引或双向树节点父指针——不增加强引用计数从而打破环状引用泄漏；查询缓存命中时通过 `.lock()` 原子升级验证 Block 是否依然存活。"
    ],
    followUp: "为什么高并发推理引擎热点路径（如每微秒调度的 Block Pool）往往避免频繁拷贝 `std::shared_ptr` 而自己维护轻量非原子整型引用计数？",
    relatedNoteSlug: "vllm-prefix-cache",
    relatedNoteTitle: "vLLM Automatic Prefix Caching 与物理块复用"
  },

  // === 手机 + 硬件厂 · 小米 & OPPO ===
  {
    id: "Q-048",
    title: "FlashAttention v2 如何把显存占用与 HBM 访问量压低？为什么它无需保存巨大的 N×N 注意力分数矩阵？",
    companies: ["小米", "足下科技", "字节跳动", "飞腾"],
    topics: ["CUDA / 算子", "系统架构"],
    difficulty: "Hard",
    hint: "抓住两大支柱：片上 Shared Memory 分块 Tiling（Br × Bc）+ Online Softmax 动态追踪行最大值 m 与归一化分母 l。",
    tldr: "Standard Attention 必须将 N×N Scores 矩阵写回慢速 HBM 再读出；FlashAttention 把 Q、K、V 切成小块搬入 SMEM，并用 Online Softmax 一遍流式归约直出最终 Output，彻底消除 O(N²) HBM IO。",
    answerPoints: [
      "IO 瓶颈剖析：传统 PyTorch 实现把 `S = QK^T`、`P = softmax(S)`、`O = PV` 拆成多次独立 Kernel，每次都得把高达 O(N²) 的中间矩阵来回写进 2TB/s 的 HBM，长序列下 80%+ 时间全耗在搬运而非算力。",
      "Tiling + Online Softmax 融合等价推导：外层对 Q 分块 Br，内层依次拉取 K/V 分块 Bc 放进极快的 SMEM；每算完一块局部 `S_ij`，动态更新当前行最大值 m_new 并用缩放因子 exp(m_old - m_new) 修正历史分母 l 与局部输出 O_i，数学上与全局 Softmax 100% 等价。",
      "FlashAttention v2 关键工程升级：调整内外层循环顺序（Q 放外层减少对 HBM Output 的原子/反复写入）、减少非矩阵乘指令（如延迟做除以最终分母 `1/l` 到最末尾一次完成），进一步大幅拉升 Tensor Core 有效算力占比。"
    ],
    followUp: "在 FlashAttention 反向传播重算（Recomputation）时，为什么前向不用存完整 P 矩阵却仍能快速算回梯度？",
    relatedNoteSlug: "flash-attention-tiling",
    relatedNoteTitle: "FlashAttention 第一性原理与 Tiling 推导"
  },
  {
    id: "Q-049",
    title: "请推导 Ring AllReduce 的通信容量与延迟公式，并与 Tree AllReduce 对比各自的适用网络拓扑与消息大小。",
    companies: ["小米", "腾讯"],
    topics: ["集合通信", "分布式训练"],
    difficulty: "Hard",
    hint: "把 Ring 拆成 N-1 步 Reduce-Scatter + N-1 步 AllGather，套入 T = α·steps + bytes/BW 模型。",
    tldr: "Ring AllReduce 单卡总收发量收敛于 2M（理论带宽下界最优），但步数呈 O(N) 线性增长；Tree AllReduce 把步数压到 O(log N)，小消息或大集群下延迟优势高达数十倍。",
    answerPoints: [
      "Ring AllReduce 带宽最优证明：设 N 张卡各有大小为 M 的梯度，切成 N 份每份 M/N。Reduce-Scatter 阶段 N-1 步、AllGather 阶段 N-1 步，单卡累计发送量精准为 2·(N-1)/N · M，当 N 增大时逼近极值 2M，完全吃满环形链路带宽且与机器数无关。",
      "延迟瓶颈暴露：每次通信耗时 α + M/(N·BW)（α 为网络握手启动延迟），Ring 总步数为 2(N-1)，当卡数 N=256 且消息很小时，光是 510α 的串行握手延迟就能把计算卡死。",
      "Tree vs Ring 的 NCCL 自动调度：Double Binary Tree 将步骤数降到 2·log₂(N) 且通过双树互补解决单根带宽瓶颈。NCCL 在底层动态按消息阈值（如 <256KB 的小张量延迟敏感用 Tree，>256KB 大梯度带宽敏感用 Ring）与 NVLink/IB 物理拓扑自动切换。"
    ],
    followUp: "在单机 8 卡 NVLink 全互联环境下，为什么最新的 NCCL NVLS（NVSwitch Sharp）还能比传统 Ring 更快？",
    relatedNoteSlug: "nccl-ring-allreduce",
    relatedNoteTitle: "NCCL Ring-AllReduce 与集合通信带宽推导"
  },
  {
    id: "Q-050",
    title: "一个标准现代 Transformer（如 LLaMA/Qwen）层内包含哪些算子？它们的计算量与访存开销分布如何？",
    companies: ["小米", "字节跳动"],
    topics: ["系统架构", "CUDA / 算子"],
    difficulty: "Core",
    hint: "拆分 Attention（QKV 投影、RoPE、QK^T/Softmax/PV、O 投影）、MLP（SwiGLU Gate/Up/SiLU/Down）与 RMSNorm+Residual。",
    tldr: "大模型中 90%+ 的 FLOPs 都在 Attention 投影与 SwiGLU MLP 的 GEMM 矩阵乘里，而不到 10% 计算量的 RMSNorm/RoPE/Softmax 却常因访存受限拖慢推理延迟。",
    answerPoints: [
      "Attention 子层算子链：Pre-RMSNorm → Q/K/V 线性投影（常合并为 1 个大 QKV GEMM）→ Q/K 旋转位置编码 RoPE → `QK^T/sqrt(d)` + Causal Mask + Softmax + `P·V` → Output 线性投影 GEMM + Residual Add。",
      "SwiGLU MLP 子层算子链：Pre-RMSNorm → Gate 与 Up 两条并行的升维投影（常合并为一个 `2 × intermediate_size` GEMM）→ 逐元素 `SiLU(Gate) * Up` → Down 降维投影 GEMM + Residual Add；末端接 LM Head + Cross-Entropy / Sampling。",
      "Infra 优化分工规律：训练与长文 Prefill 时上述 GEMM 占 90%+ 总耗时，决定上限的是 Tensor Core；而 Decode 阶段与小 Batch 下，`RMSNorm`、`RoPE`、`Residual Add` 与 `SiLU` 这类 AI < 5 的轻算子占据了海量 Kernel Launch 与 HBM 读写次数，正是算子融合与 CUDA Graph 的核心主战场。"
    ],
    followUp: "把 Attention 的 Q/K/V 三个投影合并成一次大矩阵乘（Packed QKV GEMM）除了减少 Kernel 启动，还能提升什么硬件指标？"
  },
  {
    id: "Q-051",
    title: "Python 深拷贝与浅拷贝的底层机制是什么？深度学习工程中 NumPy / PyTorch 切片视图有哪些隐蔽坑点？",
    companies: ["小米"],
    topics: ["C++ / 系统"],
    difficulty: "Core",
    hint: "区分最外层引用复用（`copy.copy`）vs `memo` 字典递归克隆（`copy.deepcopy`），以及 Tensor `.view()` / slice 与 `.clone()` 的内存共享关系。",
    tldr: "浅拷贝仅克隆外层容器指针、共享内层可变对象，深拷贝通过 memo 字典防环递归拷贝全部层级；而在 NumPy/PyTorch 中普通切片连外层也是底层 Storage 共享视图，原地修改会静默污染原张量。",
    answerPoints: [
      "`copy.copy`（浅拷贝）与 `copy.deepcopy`（深拷贝）：`a[:]`、`list(a)`、`dict.copy()` 均为浅拷贝，只复制顶层容器地址而复用子对象引用；`deepcopy` 递归复制整棵对象图并内置 `memo` 字典记录 `id(obj)` 防止循环引用无限爆栈。",
      "不可变对象的特例陷阱：`int`/`str`/`tuple` 等不可变元素浅拷贝常直接复用引用；但若 `tuple` 内部嵌套了 `list`（如 `([1,2], 3)`），浅拷贝后修改内部列表依然会双向穿透。",
      "AI 框架高频内存陷阱：NumPy 切片 `b = arr[:10]` 与 PyTorch `.view()` / `.transpose()` / `.slice()` 全是零拷贝视图（共享底层 `data_ptr` / `Storage`），原地操作 `b += 1` 或 `inplace=True` 会直接篡改原 Tensor！仅在 `.reshape()` 跨步不连续时才隐式分配新内存，显式隔离必须调用 `.copy()` 或 `.clone()`。"
    ],
    followUp: "为什么 PyTorch 的 `.transpose()` 之后紧接 `.view()` 会直接报错？`.reshape()` 与 `.contiguous()` 底层做了什么？"
  },
  {
    id: "Q-052",
    title: "在神经网络训练与推理部署中，NCHW 与 NHWC 数据布局有何优劣？为什么推理引擎与移动端偏爱 NHWC？",
    companies: ["OPPO", "小米", "寒武纪"],
    topics: ["端侧 / 编译", "芯片 / 硬件"],
    difficulty: "Core",
    hint: "看哪个维度放在内存最内层（stride=1）：Channel 放最后时同一像素的多通道在内存紧挨着，天然契合 Tensor Core 归约与向量加载。",
    tldr: "NCHW 对 PyTorch/cuDNN 传统训练最友好且易表达广播；NHWC 把同一空间像素的 C 个通道连续存放，免去了 Im2col 重排开销，能直接匹配 Tensor Core、INT8 向量内积及移动端 SIMD 访存。",
    answerPoints: [
      "内存连续性本质差异：NCHW 按平面存储（同通道整张图连续）；NHWC 按像素存储（某位置 `(h, w)` 的全部 `0..C-1` 通道在物理内存中相邻排列）。",
      "Tensor Core 与端侧偏爱 NHWC 的原因：卷积计算每次是对同一像素点的全部输入通道 C 做点积规约。NHWC 让单次 `128-bit` 向量加载（如一次读 16 个 INT8 通道）恰好送进 Tensor Core MMA / ARM NEON / NPU Cube 累加，且无需频繁插入额外转置算子。",
      "工程调度建议：训练侧通常维持 Framework 默认 NCHW（启用 TF32/FP16 AMP 时 cuDNN 也常在内部自动转 NHWC）；TensorRT / TVM / TFLite 等部署引擎则在图优化阶段统一插入 `Layout Transform` 把骨干网络转成 NHWC 或 `NC/32HW32` 硬件友好格式。"
    ],
    followUp: "既然 NHWC 在 Tensor Core 上更高效，为什么早期框架不默认全部用 NHWC？现在 PyTorch 用 `channels_last` 需要注意什么坑？"
  },
  {
    id: "Q-053",
    title: "CUDA 编程中什么时候反而应该关闭/绕过 Shared Memory？如果某个特定 Shape 导致 SMEM 算错该如何排查？",
    companies: ["OPPO", "寒武纪"],
    topics: ["CUDA / 算子"],
    difficulty: "Hard",
    hint: "想想“零数据复用 + 极度稀疏冲突 + SMEM 挤爆 Occupancy”三种反作用场景，再用 `compute-sanitizer` 与分支同步规范排查 Bug。",
    tldr: "当数据只读一次毫无复用、访存极度随机导致严重 Bank Conflict、或 SMEM 挤垮 Occupancy 时应直走全局内存 L1/L2；特定 Shape 算错则按“索引越界 → 分支内 `__syncthreads()` 死锁 → `compute-sanitizer`”顺序精准定位。",
    answerPoints: [
      "何时果断放弃 Shared Memory：① 元素级（Elementwise）等数据复用率为 1 的算子，经 SMEM 反而多一次写/读/同步；② 高度不规则稀疏索引（如某些 Graph/Embedding Scatter），极易产生严重 Bank Conflict 串行化；③ 每 Block 申请过多 SMEM 导致 SM 只能驻留 1 个 Block，Occupancy 暴跌无法隐藏访存延迟，直接走 L2 Cache 反而更快。",
      "特定 Shape 出错的系统排查路径：首先核对非 2 的幂次或非 Tile 整数倍 Tail 边界下 Shared Memory 下标是否越界踩坏相邻变量；其次检查条件语句 `if (tid < N)` 内部是否误放了 `__syncthreads()` 引发隐蔽硬件死锁或跳过写入。",
      "工具与回归验证：立即用 `compute-sanitizer --tool memcheck / racecheck` 抓取越界与数据竞争（替代已退役的 cuda-memcheck）；并用禁用 SMEM 的朴素 Reference Kernel 与目标 Shape 做逐元素 `atol` 比对快速缩小范围。"
    ],
    followUp: "同一 Block 内某个条件分支如果只有部分线程满足，把 `__syncthreads()` 写在分支里一定会死锁吗？在 Volta+ 架构上表现有何不同？"
  },
  {
    id: "Q-054",
    title: "算子融合（Operator Fusion）的收益与代价边界是什么？哪些场景下强行融合反而会降低整体性能？",
    companies: ["OPPO", "清程极智", "上海 AI 实验室"],
    topics: ["CUDA / 算子", "端侧 / 编译"],
    difficulty: "Hard",
    hint: "融合的核心是省去中间张量的 HBM 读写与 Launch Overhead，但如果把两个需要不同资源/步长或寄存器爆表的算子硬焊在一起……",
    tldr: "连续 Memory-bound 算子、生产者-消费者及 GEMM + Epilogue 是黄金融合对象；但若融合导致寄存器/SMEM 暴涨挤垮 Occupancy、引发局部同步墙或破坏原有并行切分维度，则会适得其反。",
    answerPoints: [
      "黄金融合场景：① 连续多个低算术强度算子（如 Residual Add + RMSNorm / Bias + GeLU + Dropout），融合后中间张量全留在寄存器内消化，HBM 流量与 Kernel Launch 同步剧减；② GEMM + Epilogue 激活/缩放融合；③ 仅单一消费方使用的轻量前驱节点。",
      "典型负优化反例 1（资源爆炸与寄存器溢出）：强行把大状态算子焊入一个巨大 Kernel，导致单线程寄存器冲破物理上限引发 Local Memory Spill 或使 Occupancy 跌至极低，整体反而不如拆成两个清爽小 Kernel。",
      "典型负优化反例 2（同步墙与切分冲突）：例如前半段是纯计算（需小 Block 高并行）而后半段依赖跨行全局归约，或中间结果被图内多条分支同时高频复用（扇出 > 1）时，硬融不仅引入多余 `__syncthreads()` 等待，还可能被迫重复计算前置分支。"
    ],
    followUp: "如果在融合 `GEMM + RMSNorm` 时发现原本 GEMM 按 `(M, N)` 二维切块而 RMSNorm 需要整行 `N` 归约，工程上怎么处理这种并行粒度冲突？"
  },
  {
    id: "Q-055",
    title: "CUDA Stream 实现多流异步并发与传输-计算重叠（Overlap）的四个硬性前提是什么？为什么必须避开 Default Stream？",
    companies: ["OPPO", "蔚来汽车", "腾讯"],
    topics: ["CUDA / 算子", "C++ / 系统"],
    difficulty: "Core",
    hint: "回忆 Pinned Memory（锁页内存）、硬件独立 Copy/Compute Engine、无数据依赖以及 Legacy Default Stream 的全局隐式同步陷阱。",
    tldr: "要让不同 CUDA Stream 真正并行，必须同时满足“无数据依赖 + 使用 `cudaMallocHost` 锁页内存 + 避开 Legacy Default Stream 阻塞 + 硬件具备独立 DMA Copy Engine”。",
    answerPoints: [
      "前提 1（Host 端必须用 Pinned Memory）：`malloc` 申请的可分页内存在做 `cudaMemcpyAsync` 时，CUDA 驱动不得不在背后同步分配临时锁页缓冲并 CPU 拷贝一遍，导致异步调用退化成阻塞！只有 `cudaMallocHost` / `pin_memory()` 才能让 DMA 直接异步拉取。",
      "前提 2（坚决避开 Default Stream / Stream 0）：在默认 Legacy 模式下，任何投递到 Stream 0 的操作都会隐式卡住全设备所有其它非阻塞流（直到 Stream 0 前序任务完成）；多流并发务必显式创建 `cudaStreamCreateWithFlags(..., cudaStreamNonBlocking)`。",
      "前提 3 & 4（硬件引擎隔离与逻辑无依赖）：GPU 需具备独立的 Copy Engine（DMA）和 Compute Engine（SM），且不同 Stream 间绝不可读写同一片无保护内存，跨流依赖必须用轻量的 `cudaEventRecord` + `cudaStreamWaitEvent` 精确编排（绝不要用粗暴的全局 `cudaDeviceSynchronize`）。"
    ],
    followUp: "在 PyTorch 中如果写了 `tensor.to('cuda', non_blocking=True)` 但源 CPU Tensor 忘了加 `.pin_memory()`，实际执行会发生什么？"
  },

  // === C++ 专项 · 字节跳动 & 百度 ===
  {
    id: "Q-056",
    title: "C++ 结构体内存对齐（Alignment）的两大基本规则是什么？在 AI Infra / 推理系统结构体设计中如何防踩坑？",
    companies: ["字节跳动", "百度"],
    topics: ["C++ / 系统"],
    difficulty: "Core",
    hint: "记住“成员起始偏移 = min(自身大小, pack) 整数倍” + “总大小 = min(最大成员, pack) 整数倍”，以及按字节降序排列省空间。",
    tldr: "结构体对齐保证 CPU/GPU 单条指令对齐访存不跨 Cache Line 拆两回；按成员大小从大到小声明能消灭内部 Padding 气泡，多线程原子计数器必须 `alignas(64)` 防伪共享。",
    answerPoints: [
      "两大铁律（x86-64 默认 `#pragma pack(8)`）：① 成员对齐规则：每个成员的偏移地址必须是 `min(成员大小, pack 值)` 的整数倍；② 整体补齐规则：结构体最终 `sizeof` 必须是 `min(最大基本成员对齐值, pack 值)` 的整数倍（不足在尾部补 Padding）。",
      "零成本内存瘦身技巧：如 `{char a; double b; char c;}` 因中间填充占 24B，只需将字段重排为从大到小 `{double b; char a; char c;}` 即可瞬间压缩到 16B，在包含百万个 KV Block 元数据对象的调度器里能大幅降低 L1/L2 Cache Miss。",
      "并发与 SIMD 对齐实战：多核调度统计指标相邻原子变量若落在同一 64B Cache Line 会引发惨烈 Cache Bouncing，必须显式加上 `alignas(64)`；传递给 GPU `float4` 加载或 SIMD 指令的结构体也需用 `alignas(16)` / `alignas(32)` 保证基址对齐。"
    ],
    followUp: "如果一个包含 `uint64_t`（8 字节）的结构体在 Host 与不同对齐配置的 `#pragma pack(1)` 网络序列化协议共用时，直接用强转指针读取有什么安全隐患？"
  },
  {
    id: "Q-057",
    title: "x86-64 下函数调用完整压栈（Calling Convention）流程是怎样的？C++ 指针和引用在底层实现与语义上有何区别？",
    companies: ["字节跳动", "腾讯"],
    topics: ["C++ / 系统"],
    difficulty: "Core",
    hint: "先按 System V AMD64 ABI 顺出前 6 个参数寄存器（rdi..r9）+ call 压返回地址 + rbp/rsp 栈帧，再看引用在汇编里也是指针但受编译器非空/不可重绑定约束。",
    tldr: "x86-64 优先靠寄存器传参、多余压栈、靠 `call/ret` 配合 `rbp/rsp` 维护栈帧；引用在汇编实现层就是加了“必须初始化、永不为 null、不可改绑”语法契约的自动解引用指针。",
    answerPoints: [
      "x86-64 函数调用全流程（Caller → Callee）：调用方依次把前 6 个整型/指针参数装入 `rdi, rsi, rdx, rcx, r8, r9`（浮点进 `xmm0–xmm7`），超出部分从右往左压栈 → 执行 `call` 将下一条返回地址 RIP 压栈并跳转 → 被调方序言（Prologue）执行 `push rbp; mov rbp, rsp; sub rsp, N` 开辟局部变量栈帧 → 执行完毕在尾声（Epilogue）恢复 `rsp`/`rbp` 并 `ret` 弹回 RIP。",
      "指针 vs 引用本质差异：语义上指针可为空（`nullptr`）、可随时重新指向别的对象、支持算术偏移（`p+1`）和二级指针；引用则必须在定义时绑定有效对象、终身不可改绑、无二级引用且 `sizeof(ref)` 等于目标对象大小。",
      "性能与工程规范：汇编层大多数编译器把引用编译为受保护的指针，性能完全等价；函数入参大对象优先用 `const T&` 零拷贝传参，只读字符串优选 `std::string_view`，可选缺失语义用指针或 `std::optional`。"
    ],
    followUp: "什么是尾调用优化（Tail Call Optimization）？编译器满足什么条件时能把递归/末尾函数调用直接优化成 `jmp` 而不消耗新栈帧？"
  },
  {
    id: "Q-058",
    title: "Linux C/C++ 进程的虚拟内存空间如何划分？`new`/`delete` 与 `malloc`/`free` 有哪些本质区别？",
    companies: ["百度", "字节跳动"],
    topics: ["C++ / 系统"],
    difficulty: "Core",
    hint: "从低地址到高地址依次梳理 Text → Data → BSS → Heap（brk/mmap）→ 共享映射区 → Stack，再比较语言级构造/异常 vs C 库分配。",
    tldr: "虚拟地址自下而上依次是代码段、已初始化数据段、未初始化 BSS 段、向上增长的堆、mmap 映射区以及向下增长的栈；`new` 会自动算字节并触发构造/抛出 `bad_alloc`，`malloc` 仅返回裸内存块。",
    answerPoints: [
      "Linux x86-64 经典五段划分：Text 代码段（只读可执行，多进程共享）→ Data 段（已初始化非零全局/静态变量）→ BSS 段（未初始化或初始化为 0 的静态变量，不占 ELF 文件体积，加载时清零映射）→ Heap 堆区（小块 `brk()`、>=128KB 大块转 `mmap()`，向高地址增长）→ mmap 动态库/匿名大页区 → Stack 栈区（从高向低增长，移动 `RSP` 纳秒级分配，默认 ~8MB 上限）。",
      "`new` vs `malloc` 核心差异：`new` 是可重载的 C++ 运算符，自动计算类型字节、返回强类型指针、调用构造函数（`delete` 触发析构）且分配失败抛出 `std::bad_alloc`；`malloc` 只是 C 库函数，需手算大小、返回 `void*`、不调构造且失败返回 `NULL`。",
      "为什么推荐 `make_unique` / `make_shared`：现代 C++ 遵循 RAII 原则，绝不直接裸写 `new`/`delete`（否则中间抛异常必泄漏内存），且 `make_shared` 能把对象和引用计数 Control Block 合并为单次堆分配。"
    ],
    followUp: "为什么大块内存分配（如 `malloc` >= 128KB 或 PyTorch 缓冲池向 OS 申请大块内存）通常用 `mmap` 而不是一直扩展 `brk` 堆顶指针？"
  },
  {
    id: "Q-059",
    title: "`std::vector` 在底层内存里是如何布局的？在堆上 `new vector` 与栈上声明局部 `vector` 有何区别？",
    companies: ["百度", "腾讯"],
    topics: ["C++ / 系统"],
    difficulty: "Core",
    hint: "拆解 24 字节的 `_start / _finish / _end_of_storage` 三指针结构，分清“对象控制头位置”和“实际元素连续堆数组位置”。",
    tldr: "`std::vector` 控制头本质是 3 个指针（64 位占 24 字节），无论它在栈还是堆，内部元素数组永远分配在堆上的连续内存中；因此几乎永远不该 `new vector`。",
    answerPoints: [
      "经典三指针结构（64-bit 下 `sizeof(std::vector<T>) == 24`）：`_start` 指向首元素、`_finish` 指向末尾元素之后（`size = finish - start`）、`_end_of_storage` 指向分配空间尽头（`capacity = end - start`），借此保证 O(1) 随机访问与极高缓存命中率。",
      "扩容与迭代器失效代价：当尾部插入触发 `size == capacity` 时，需向堆申请 1.5× 或 2× 新连续内存、移动/拷贝全部旧元素（若类型带 `noexcept` move 构造则走移动，否则退化慢速拷贝！）并释放旧块，所有旧指针与迭代器全数失效。",
      "`vector<T> v` vs `new vector<T>`：两种写法的元素数据全部老老实实躺在堆里，唯一的差别只是 `new vector` 多此一举地把那 24 字节控制头也丢进了堆里造成两次指针跳转与泄漏风险。性能工程只需在栈或成员变量直接声明 `vector` 并用 `reserve()` + `emplace_back()`。"
    ],
    followUp: "为什么 GCC libstdc++ 的 `vector` 选择 2 倍扩容而 MSVC/Folly 选择 1.5 倍扩容？两者在内存复用上有何数学权衡？"
  },

  // === 学员面经 · 足下科技 & 清程极智 & 小红书 ===
  {
    id: "Q-060",
    title: "从零手写推理引擎做 INT8 权重量化时，为什么“每次 Forward 实时反量化”会慢到 0.4 tok/s？如何排查并打通百倍加速？",
    companies: ["足下科技", "百度"],
    topics: ["推理引擎", "模型量化"],
    difficulty: "Hard",
    hint: "算算每生成一个 Token 都要把 28 层 × 7 个 Linear 矩阵从 INT8 转 FP32 的额外耗时，再对比缓存反量化或融合 W8A16 Kernel。",
    tldr: "Naive 方案每生成 1 个 Token 就对全模型权重做近 200 次独立内核反量化，开销碾压 GEMM 本身；通过 FP16 持久化缓存或寄存器级融合反量化 + Tensor Core + CUDA Graph 即可打出上百倍加速。",
    answerPoints: [
      "实测性能瓶颈根因：初始 0.4 tok/s 时经过 `nsys` 剖析，发现每次 Forward 都触发独立 Kernel 对全量 INT8 权重做 `INT8 → FP32` 写入中间显存（如 28 层 × 7 个 Linear = 196 次反量化 Kernel/token），HBM 来回搬运与 Launch 开销远超矩阵乘自身。",
      "阶梯式优化突破：第一步将全模型反量化改为首次 Load 时 Persistent FP16 Weight Cache 并切换 `cublasGemmEx` FP16 Tensor Core（若显存吃紧则在生产级框架用 CUTLASS/Marlin 将 INT8/INT4 Unpack 融合进 GEMM 主循环寄存器里直接消费，绝不写回中间张量），吞吐直接从 0.4 飙升至 57.5 tok/s（~143×）。",
      "全栈协同放大（冲向 330×）：叠加 KV Cache INT8 压缩消除长序列 Decode 访存瓶颈，再用 CUDA Graph 录制单步生成静态图干掉 CPU 发射 Gap，最终推高至 132 tok/s。"
    ],
    followUp: "在真正生产级 W4A16 引擎（如 Marlin / AWQ Kernel）里，如何在不爆显存的前提下既保留 4-bit 存储节省又避免反量化写回 HBM？",
    relatedNoteSlug: "quantization-fundamentals",
    relatedNoteTitle: "大模型量化数学本质与反量化性能陷阱"
  },
  {
    id: "Q-061",
    title: "CUDA Kernel 中过多使用寄存器会导致什么后果？什么是 Register Spilling，如何诊断与修复？",
    companies: ["足下科技", "英伟达"],
    topics: ["CUDA / 算子", "芯片 / 硬件"],
    difficulty: "Hard",
    hint: "先算寄存器挤占 Occupancy，再解释超过单线程 255 物理上限时数据悄悄溢出到慢速 Local Memory（走 DRAM/L2）。",
    tldr: "寄存器用多先压低 SM Occupancy 削弱延迟隐藏；一旦突破每线程物理上限（如 255 个）就会发生 Register Spilling，把临时变量悄悄赶去慢上百倍的片外 DRAM（Local Memory）。",
    answerPoints: [
      "两阶段恶化规律：轻度超标时（例如每线程从 64 涨到 128 个），单 SM 物理寄存器总数不变导致能并发驻留的 Active Warp 减半，Occupancy 暴跌；重度超标时（单线程需要超过 255 个 32-bit 寄存器，或超出 `__launch_bounds__` 预算），编译器被迫生成 Spill Load/Store 指令。",
      "Register Spilling 为什么致命：尽管名字叫 “Local Memory”，它物理上根本不在 SM 片内，而是落在高延迟（数百周期）的全局 DRAM 上（仅受 L1/L2 轻微缓冲），性能极易断崖式下跌 10–100×。",
      "精准诊断工具链：编译时加 `-Xptxas -v` / `--ptxas-options=-v` 紧盯输出里的 `bytes spill stores, bytes spill loads`（理想必须为 0）；并在 Nsight Compute（`ncu`）的 Memory Chart 里核查是否出现异常 `Local Memory` 流量。修复靠缩小线程私有数组/累加器规模或将只读查找数组移至 Shared/Constant Memory。"
    ],
    followUp: "为什么有时在 CUDA 代码里声明了一个线程私有的局部数组 `float tmp[16]`，即便总寄存器没超 255 个，编译器也可能会直接把它踢进 Local Memory？"
  },
  {
    id: "Q-062",
    title: "RMSNorm 的数学公式是什么？它在 Roofline 上属于什么算子，手写高效 CUDA Kernel 要抓住哪些要点？",
    companies: ["足下科技", "清程极智"],
    topics: ["CUDA / 算子"],
    difficulty: "Core",
    hint: "对比 LayerNorm 省掉均值中心化，计算量极低（AI ~ 3 FLOP/B）属典型 Memory-bound，靠 128-bit 向量加载与 Warp Shuffle 归约压延迟。",
    tldr: "RMSNorm 省去均值计算仅按均方根缩放，属于重度 Memory-bound 算子（AI ≈ 3 FLOP/Byte）；写 Kernel 时每行由一个 Warp/Block 处理，靠 `float4` 向量化读取、FP32 平方和与 `__shfl_down_sync` 规约一次出结果。",
    answerPoints: [
      "公式与数值优势：`output_i = x_i / sqrt(mean(x²) + ε) · γ_i`。相比 LayerNorm 省掉减均值与偏置 β，归约趟数直接从两趟/多变量砍为单次求平方和（L2 范数），加速 ~15% 而精度无损（LLaMA/Qwen/DeepSeek 全系列采用）。",
      "Roofline 定位：每个输入元素仅做 1 次平方、1 次乘加和 1 次缩放（算术强度仅约 2–4 FLOP/Byte ≪ H100 拐点 295），属于极致的 Memory-bound 算子，核心指标不是算力而是打满 HBM 带宽！",
      "高效 CUDA 实现要点：一个 Block（或单个 Warp）包办一行 Hidden Dim（如 4096）；利用 `float4` / `__nv_bfloat162` 向量化把 `x` 一次性缓存进寄存器（避免二轮重读 HBM！），在 FP32 下完成 `__shfl_down_sync` + SMEM 跨 Warp 归约求出 `rsqrt`，再从寄存器直接乘缩放写回结果（工程上常与前置 Residual Add 融成单一 Kernel）。"
    ],
    followUp: "如果 Hidden Size 大到超过单个 Block 最大线程寄存器能缓存在片上的上限（如某些巨大特征维度），又该怎么在不二次读 HBM 的情况下实现？"
  },
  {
    id: "Q-063",
    title: "RoPE（旋转位置编码）的复数欧拉公式数学本质是什么？如何在 CUDA Kernel 中高效实现？",
    companies: ["清程极智", "小红书"],
    topics: ["系统架构", "CUDA / 算子"],
    difficulty: "Hard",
    hint: "用欧拉公式 `e^(iθ) = cosθ + i·sinθ` 解释向量两两配对旋转，说明内积为何天然仅依赖相对位置 `m - n`。",
    tldr: "RoPE 将特征维度两两配对看作复平面向量，按位置 m 乘以旋转因子 `e^(imθ_k)`，利用正交旋转使 QK 内积只依赖相对偏移 `m - n`；CUDA 实现由每线程配对读取 `(x_2k, x_2k+1)` 并查共享/常量 `cos/sin` 表一拍完成。",
    answerPoints: [
      "复数旋转与欧拉本质：将 Query/Key 的 `head_dim` 拆成 `d/2` 对二维子空间复数，乘以单位复数 `e^(imθ_k) = cos(mθ_k) + i·sin(mθ_k)`，即 `q'_2k = q_2k·cos - q_2k+1·sin`、`q'_2k+1 = q_2k·sin + q_2k+1·cos`，其中频率 `θ_k = base^(-2k/d)` 让低维刻画近邻高频、高维负责长程低频。",
      "为什么天然具备相对位置外推性：两个复数旋转后再求内积时，`Re[(q_m·e^(imθ)) · (k_n·e^(inθ))*] = Re[q_m·k_n* · e^(i(m-n)θ)]`，绝对位置 m 与 n 完美抵消只剩相对距离 `m - n`，这也是 NTK-aware 与 YaRN 长上下文扩展的数学根基。",
      "CUDA Kernel 实战优化：每个线程一次加载一对相邻元素（或 `float2`/`half2` 向量读取），预计算并复用按 `pos_id` 索引的全局/常量内存 `cos_cache` 与 `sin_cache`（避免每个线程在核内反复算昂贵的三角函数 `cosf/sinf`），并可与 QK 布局重排就地融合。"
    ],
    followUp: "LLaMA / HuggingFace 源码里的 `rotate_half`（前一半拼后一半）和原始论文相邻两两配对 `(2k, 2k+1)` 在数学和访存性能上有区别吗？"
  },
  {
    id: "Q-064",
    title: "为什么 CUDA 没有提供简单的跨 SM（Grid 级）全局同步指令？工程上需要跨 Block 同步时有哪些实现路径？",
    companies: ["清程极智"],
    topics: ["CUDA / 算子", "芯片 / 硬件"],
    difficulty: "Hard",
    hint: "从 SM 物理容量有限、多出来的 Block 在排队等调度（死锁陷阱）说起，再对比拆多 Kernel、Atomic+`__threadfence()` 与 Cooperative Groups。",
    tldr: "因为 GPU 物理 SM 数量有限，若已发射 Block 超过 SM 可容纳上限而强行在核内彼此死等就会永久死锁；工程上常用“拆分多 Kernel（天然全局栅栏）、全局原子计数器 + `__threadfence()` 或 Cooperative Groups”。",
    answerPoints: [
      "体系结构决定的死锁红线：`__syncthreads()` 之所以只能同步同一 Block，是因为一个 Block 一旦被调度上去便整块常驻在同一个 SM 上直到结束；而 Grid 中往往包含数千个 Block，受物理 SM 与资源上限约束硬件只能分批调度。如果 SM 上的 Block A 在等尚未被调度启动的 Block B 到达全局栅栏，B 永远上不了 SM，必然永久死锁。",
      "方案 1（拆分为两个 Kernel — 最通用）：Kernel 1 各 Block 算完局部结果写入 Global Memory，Kernel 结束本身就是天然免费的零风险硬件全局同步；紧接同一 Stream 启动的 Kernel 2 读取结果做最终合并。",
      "方案 2（Global Atomic + `__threadfence()` — 末班车模式）：每个 Block 算完先写 Global Memory，调用 `__threadfence()` 确保写入对全卡所有 SM 可见，再用 `atomicAdd(&done_cnt, 1)` 竞选——最后一个抵达（`old == gridDim.x - 1`）的“幸运 Block”接管全局最终收尾并清零计数。",
      "方案 3（Cooperative Groups `grid.sync()`）：CC ≥ 6.0 支持用 `cudaLaunchCooperativeKernel` 启动，硬件强制校验 Grid 总 Block 数不得超过全卡物理并行驻留上限，允许调用 `this_grid().sync()`，但对 Occupancy 和灵活性约束较强。"
    ],
    followUp: "在方案 2“末班车模式”中，如果忘了调用 `__threadfence()` 而只写了 `atomicAdd`，在高负载下会出现什么难以复现的并发 Bug？"
  },
  {
    id: "Q-065",
    title: "跳出局部“调调 Block Size / 向量化”的零散经验，请总结一套完整的 GPU 体系结构级算子优化方法论。",
    companies: ["清程极智", "英伟达"],
    topics: ["CUDA / 算子", "芯片 / 硬件"],
    difficulty: "System",
    hint: "以“空间维度（吃满片上带宽与计算单元）× 时间维度（打满流水线隐藏一切延迟）”为主轴，用 Roofline + `ncu` 闭环验证。",
    tldr: "先用 Roofline 判定卡在算力、HBM 带宽还是延迟；再围绕“空间维（合并/Swizzle/向量化/Occupancy）”和“时间维（ILP/双缓冲异步流水线/少同步）”逐级把硬件单元推向极限。",
    answerPoints: [
      "第零步：建立科学基线与瓶颈定性：绝不盲目写技巧！先计算算术强度比对 Roofline 硬件拐点，用 `nsys` 排查 CPU 发射空隙与通信同步，用 `ncu` 盯死 `Stall Reasons`（卡 Memory Throttle、Barrier 还是 Long Scoreboard 访存等待）。",
      "空间维度（榨干每一比特带宽与计算单元）：全局侧严守 128B Coalesced 合并访问与 `float4` 向量化；片上侧通过三级 Tiling 最大化数据复用并用 XOR Swizzle 清零 Bank Conflict；算力侧按硬件 Tensor Core / Warp Size 对齐分块并守住寄存器红线避免 Spilling。",
      "时间维度（全周期软件流水与零等待）：依靠适当 Occupancy 做 Warp 间 TLP 切换掩盖延迟，叠加循环展开与多累加器做单线程 ILP；最核心用 Double/Multi-Stage Buffering + `cp.async`/TMA 构建“DMA 搬运与 MMA 计算彻底重叠”的硬件流水线，并用 Warp Shuffle 剥离冗余 Block 同步。"
    ],
    followUp: "为什么说“在不了解 GPU 微架构存储与执行流水的情况下死磕算子优化，很容易南辕北辙”？请举一个真实反向优化案例。"
  },
  {
    id: "Q-066",
    title: "C++ 推理引擎日常工程优化 Checklist：从内存池、`shared_ptr` 开销、`std::string` SSO 到构造安全有哪些高频要点？",
    companies: ["小红书", "腾讯"],
    topics: ["C++ / 系统", "推理引擎"],
    difficulty: "Core",
    hint: "串讲 `CachingAllocator` 替代 `cudaMalloc`、`shared_ptr` 原子计数与伪共享、`std::string` SSO / `string_view` 以及 `explicit` 与 `emplace_back`。",
    tldr: "高频热点路径杜绝同步 `cudaMalloc`（改池化）、慎用 `shared_ptr` 拷贝（防原子计数与 Cache Line 竞争）、利用 SSO/`string_view` 消灭字符串堆拷贝，并严格遵守 `explicit`/`reserve`/`emplace_back` 习惯。",
    answerPoints: [
      "显存/内存池化复用（最立竿见影）：单次 `cudaMalloc` / `cudaFree` 往往触发驱动阻塞与隐式同步耗时高达 ~0.5ms；工程中必须仿照 PyTorch `CachingAllocator` 维护 LRU + 块分裂合并空闲池，热路径做到 O(1) 纳秒分配。",
      "智能指针隐形开销治理：`shared_ptr` 每次按值传参拷贝都要触发 `atomic_fetch_add`（约 20 cycles，慢于普通整数 10×），并发下多个线程修改同一控制块还会触发惨烈 Cache Line Bouncing；调度层首选 `const shared_ptr<T>&` 或独享 `unique_ptr`。",
      "字符串与 STL 零拷贝准则：理解 `std::string` 的 SSO（GCC ≤ 15B / Clang ≤ 22B 直接存栈上内联 buffer，避免堆分配，且 C++11 已禁止多线程有竞态的 COW），只读入参优选 C++17 `std::string_view`；单参数构造一律加 `explicit` 阻断意外隐式转换，已知长度先 `reserve()` 并优先 `emplace_back` 原地构造。"
    ],
    followUp: "为什么 `std::string_view` 在函数返回局部变量或者所指 `std::string` 发生扩容重分配时会引发悬垂指针崩溃？"
  },

  // === 国企研究院 · 上海 AI 实验室 & 智源研究院 ===
  {
    id: "Q-067",
    title: "深度学习编译器中的算子融合（Op Fusion）主要有哪些形态？TensorRT、XLA、torch.compile 与 TVM 的实现有何差异？",
    companies: ["上海 AI 实验室", "国企研究院", "OPPO"],
    topics: ["端侧 / 编译", "CUDA / 算子"],
    difficulty: "Hard",
    hint: "按“逐元素链 → Reduce+Elementwise → 复合 Pattern（Conv+BN+ReLU）→ Attention片上融合 → 计算通信重叠融合”五个层次分类。",
    tldr: "算子融合通过把中间张量留在寄存器或 SRAM 消除反复 HBM 读写；工业实现分化为静态 Pattern Matching（TRT/CUTLASS）、自动子图调度（XLA/TVM）与动态 JIT（nvFuser/Inductor）。",
    answerPoints: [
      "五大典型融合形态：① Element-wise 连续融合（ReLU+Add+Mul 合并为 1 读 1 写，常提速 3–5×）；② Elementwise+Reduce 融合（LayerNorm/RMSNorm）；③ 大粒度复合 Pattern（Conv+BN+ReLU 将 BN 吸收进权重，MatMul+Bias+SiLU Epilogue）；④ 片上 Tiling 融合（FlashAttention 消除 N² 分数表）；⑤ 计算-通信融合（GEMM 分块算完一块立刻触发该块 AllReduce）。",
      "编译器流派对比：TensorRT 走强规则静态图 Pattern 匹配；XLA 在 HLO 层自动探测局部融合闭环；`torch.compile`（TorchInductor）依赖 JIT 在运行期生成融合 Triton Kernel。",
      "TVM/Ansor 与手写库的取舍：TVM 自动搜索 Fusion+Tiling 组合覆盖冷门硬件；手写 cuDNN/CUTLASS 则靠专家级 Epilogue 模板把特定常用结构吃满到硬件峰值 90%+。"
    ],
    followUp: "为什么 `GEMM + AllReduce` 的细粒度流式融合比等整层 GEMM 跑完再发起通信更快？"
  },
  {
    id: "Q-068",
    title: "华为 MindSpore 框架相比 PyTorch 有哪些核心设计差异？图算融合（Graph-Kernel Fusion）与自动并行如何工作？",
    companies: ["上海 AI 实验室", "华为"],
    topics: ["系统架构", "端侧 / 编译"],
    difficulty: "Core",
    hint: "突出 MindSpore 对 Ascend 昇腾 Cube/Vector 单元的原生契合、多面体（Polyhedral）图算融合，以及声明式 `shard()` 自动并行。",
    tldr: "MindSpore 主打“全场景端边云统一 + 源码转静态图（PIJit）+ Polyhedral 自动图算融合 + 算子级自动并行切分”，深度释放昇腾硬件流水与拓扑互联潜力。",
    answerPoints: [
      "端边云全场景统一抽象：同一份模型 IR 向上对接 Ascend 910 万卡云端训练集群，向下通过 MindSpore Lite 裁切部署到 Atlas 边缘盒及手机端侧。",
      "图算融合（Graph-Kernel Fusion）：区别于死板手写规则，自动拆解复合算子并基于 Polyhedral（多面体）模型调度跨边界子图，针对昇腾 NPU 的 Cube 矩阵单元与 Vector 向量单元特性直接生成融合算子。",
      "声明式自动并行与动静统一：用户仅需在关键权重加注如 `shard(weight, (2, 4))`，编译器即在代价模型下沿计算图自动推演全局张量重分布（插入 AllGather/AlltoAll）；并通过 PIJit 兼顾 PyTorch 式动态调试与静态图整图下沉（Graph Sink）性能。"
    ],
    followUp: "相比手写 Megatron 3D 并行，全自动并行（Auto-Parallel）在超大集群实战中有哪些优势和局限？"
  },
  {
    id: "Q-069",
    title: "拿到一个性能未达标的 GPU Kernel，按 Memory-bound / Compute-bound / Latency-bound 如何走三步 Profile 调优闭环？",
    companies: ["上海 AI 实验室", "英伟达"],
    topics: ["CUDA / 算子", "芯片 / 硬件"],
    difficulty: "Core",
    hint: "紧盯 Nsight Compute 的两个 SOL（Speed of Light）核心百分比：Memory Throughput SOL% 与 Compute/SM SOL%。",
    tldr: "先看 SOL% 区分受限于带宽、算力还是发射并行度，再对症下药（合并/float4/SMEM 攻带宽，Tensor Core/ILP 攻算力，Occupancy/cp.async 攻延迟），每步改完重新 Profile 验证瓶颈转移。",
    answerPoints: [
      "Step 1（SOL 定性分流）：用 `ncu` 查看 Speed of Light——`Memory SOL%` 高（如 >70%）属 Memory-bound；`Compute SOL%` 高属 Compute-bound；两者双低往往卡在 Latency-bound（并发 Warp 太少、频繁 Barrier 等待或 CPU Kernel Launch 空洞）。",
      "Step 2（精准对症施治）：Memory-bound 重点打合并访存（128B 连续事务）、`float4` 向量化、SMEM 缓存消除重复读取并消灭 Bank Conflict；Compute-bound 改切 Tensor Core MMA、循环展开 `#pragma unroll` 提高 ILP 并消灭分支分化；Latency-bound 拉高 Active Warp、调优 Block Size 并用 `cp.async` 异步掩盖加载。",
      "Step 3（闭环防踩坑）：每改完一项必须重新跑 `ncu`，因为当带宽优化把 HBM 流量打下来后，原来看似 Memory-bound 的算子很可能立刻暴露出下一层的寄存器溢出或 Compute 瓶颈。"
    ],
    followUp: "如果在 `ncu` 里看到 Memory SOL% 和 Compute SOL% 都只有 20%，除了 `nsys` 找 CPU Gap 之外在核内还能看哪个关键图表？"
  },
  {
    id: "Q-070",
    title: "AI 推理引擎的三大底层设计要素（计算图 Logic IR、运行图 Physical Plan、内存管理）各自承担什么职责？",
    companies: ["智源研究院", "国企研究院"],
    topics: ["推理引擎", "系统架构"],
    difficulty: "System",
    hint: "把静态描述图、面向硬件的算子融合与 Stream 调度计划、以及基于 Liveness Analysis 的内存池复用串起来。",
    tldr: "计算图负责硬件无关的纯算子拓扑表达；运行图经融合、Layout 变换与 Kernel Auto-tuning 生成物理执行计划；内存管理器靠生命周期分析与 BFC/内存池复用把显存压低 2–5 倍。",
    answerPoints: [
      "1. 计算图（Logical Graph / IR）：由 ONNX / TorchScript 导入，节点即算子（MatMul/Softmax），边即携带 Shape/Dtype 的张量流；此阶段纯粹描述数学依赖，完全不关心硬件执行序与显存地址。",
      "2. 运行图（Execution Graph / Physical Plan）：编译器执行融合 Pass、布局优化（NCHW→NHWC）、算子实现选型（Auto-Tuning）、多设备图切分与 Multi-Stream 并行度编排后产出的物理执行蓝图（如 TensorRT `.engine`）。",
      "3. 内存规划与池化（Memory Management）：编译期对张量做活跃区间分析（Liveness Analysis），让生命周期不重叠的激活共享同一物理偏移（NP-hard 启发式 First-Fit/Best-Fit）及 ReLU 原地覆写（In-place）；运行期采用 BFC Allocator 内存池 + 128B/256B 对齐彻底消灭昂贵的 `cudaMalloc`。"
    ],
    followUp: "为什么大语言模型这种动态变长自回归推理很难像传统 CV 模型那样在编译期做完纯静态全局内存复用？"
  },
  {
    id: "Q-071",
    title: "请梳理 CUDA 并行规约（Reduce）从 Naive 到极致的四级优化演变过程。",
    companies: ["智源研究院", "英伟达"],
    topics: ["CUDA / 算子"],
    difficulty: "Core",
    hint: "按照“交错取模分支 → 连续折半消除低位分化 → 首次加载顺手归约砍半 Block → Warp Shuffle 零同步收尾”四级演进。",
    tldr: "Naive `tid % (2*s)` 引发严重 Warp 分化与 Bank Conflict；顺序折半聚焦活跃线程；首次加载即相加翻倍带宽效率；最后 32 线程用 `__shfl_down_sync` 彻底省去 SMEM 与 `__syncthreads()`。",
    answerPoints: [
      "Level 0 → Level 1（消灭交错分化与冲突）：Naive 版 `if (tid % (2*s) == 0)` 让每个 Warp 一半线程空转且步长倍增撞死 Bank Conflict；改为反向顺序折半 `for (s=blockDim.x/2; s>0; s>>=1) if (tid < s)`，活跃线程紧凑归拢，冲突与分支发散只在最后数轮出现。",
      "Level 2（加载即规约 First-Add During Load）：标准折半在首轮有一半加载完的线程直接空闲躺平！改为让每个线程在 Global Load 到 SMEM 时顺带读取 `a[i] + a[i + blockDim.x]`，瞬间把线程空闲率压低且所需 Block 数直接减半。",
      "Level 3（Warp 内寄存器级收尾）：当剩余步长 `s < 32` 时全部逻辑已收束至单个 Warp 内；先将最后 32 线程完全交给 `__shfl_down_sync` 寄存器直连完成 5 步移位累加，无需反复写入 Shared Memory 也不必调任何 `__syncthreads()`。"
    ],
    followUp: "在向量长度达到上亿级别需要多 Block 协同归约时，如何防止第二轮单 Block 收尾成为长尾瓶颈？"
  },
  {
    id: "Q-072",
    title: "FlashAttention v1 与 v2 在算法重排、循环调度与 Warp 分工上做了哪四项决定性升级？为什么能提速近一倍？",
    companies: ["智源研究院", "小米", "字节跳动"],
    topics: ["CUDA / 算子", "系统架构"],
    difficulty: "Hard",
    hint: "对比“KV 在外 vs Q 在外”、“频繁 rescale 标量 FLOPs”、“Block 内 Warp 分工 Split-K vs Split-Q”三个核心差异。",
    tldr: "FlashAttention v2 把外层循环改回 Q Block（最大化 SM 并行度与免去内层 HBM 原子更新）、把 Softmax 除分母延迟到最末减少 25% 非矩阵算力，并按 Q 切分 Warp 消除通信同步，将算力推向 A100 峰值的 73%。",
    answerPoints: [
      "升级 1（外层循环改写为 Q Block）：v1 外循环遍历 KV、内层读入 Q 并反复写回输出 $O$ 造成大量中间写回与长序列 Batch×Heads 较小时 SM 吃不满；v2 让每个 Threadblock 独享一个 Q Block 串行扫完所有 KV Block，SeqLen 维直接拉满 Grid 并发且输出在片上累加完只写回 HBM 一次。",
      "升级 2（延后 Rescale 压低非矩阵算力 ~25%）：因为 Tensor Core FP16 算力是 CUDA Core 标量算力的 16 倍，v2 改写 Online Softmax 递推式，不再每轮步内乘以缩放系数 `diag(l_old)⁻¹` 去还原，仅留分子累加并在大循环最末尾做一次除以最终 `logsumexp`，非 MMA 指令锐减。",
      "升级 3（Warp Split-Q 而非 Split-KV）：v1 让 Block 内 4 个 Warp 各自切不同 KV 块并在 SMEM 合并部分结果，通信同步重；v2 切分 Q 到各个 Warp 共享同一批加载好的 K/V（Split-Q），各 Warp 独立算出互不重叠的输出行，SMEM 互写通信归零（A100 性能从 ~125 TFLOPS 飙至 ~230 TFLOPS）。"
    ],
    followUp: "为什么 FlashAttention v2 的思路来到 Hopper H100 上还不够，需要 v3 引入 Warp Specialization 与 FP8 块级非相干处理？",
    relatedNoteSlug: "flash-attention-tiling",
    relatedNoteTitle: "FlashAttention v1/v2/v3 全演进剖析"
  },

  // === 其他名企 · 飞腾 & 虾皮 ===
  {
    id: "Q-073",
    title: "操作系统层面多进程与多线程的底层开销差异是什么？AI Infra 工程中数据加载、训推服务各自如何选型？",
    companies: ["飞腾", "其他名企", "腾讯"],
    topics: ["C++ / 系统", "系统架构"],
    difficulty: "Core",
    hint: "对比页表切换 + TLB Flush 成本、Python GIL 绕过诉求、模型显存多份拷贝问题与多卡 DDP 架构。",
    tldr: "进程隔离强但切换需刷页表与 TLB（ms 级），多线程共享地址空间切换极快（us 级）但怕竞态与崩溃牵连；AI Infra 里 DataLoader/多卡 DDP 选多进程（绕 GIL+隔离 GPU Context），高并发请求调度选多线程/协程（共享百 GB 权重）。",
    answerPoints: [
      "底层机制差异：多进程各自拥有独立虚拟地址空间，创建（~ms）与切换需切 CR3 页表及刷新 TLB 缓存，依赖 IPC 通信；多线程共享同进程堆/全局段与页表，仅切换寄存器和栈指针（~us），直接读写变量但极易踩死锁与 Data Race。",
      "训练链路选型（PyTorch DataLoader + DDP）：DataLoader 开启 `num_workers>0` 多进程做图片/语料解码与 Tokenize，彻底绕开 Python GIL 瓶颈，再靠 `/dev/shm` 共享内存零拷贝喂给主进程；多卡训练每卡绑定独立进程（`torchrun` 1 GPU = 1 Process）避免 GIL 锁死调度，卡间走 NCCL NVLink/RDMA。",
      "推理服务选型：在线 Serving 绝不复制多份几十 GB 的权重进多进程，通常每节点/TP 组用精简进程管理 GPU Context，内部靠多线程池或异步事件循环高并发处理上千条客户端请求并合入 Continuous Batching。"
    ],
    followUp: "既然线程切换这么快，为什么 vLLM V1 还是选择把 API Server、Core Scheduler 与 GPU Worker 拆到多个独立进程？"
  },
  {
    id: "Q-074",
    title: "面向特定矩阵尺寸（Skinny / 非标 Shape），定制 CUDA Kernel 如何从瓶颈剖析到超越 cuBLAS/cuDNN 官方库？",
    companies: ["飞腾", "寒武纪", "商汤"],
    topics: ["CUDA / 算子", "芯片 / 硬件"],
    difficulty: "Hard",
    hint: "解释官方库 heuristic 对奇异 Shape（如 Decode M=1~8 或超大 K）选择次优大 Tile 的短板，说明 Split-K、特化 Tile 搜索与 Epilogue 融合怎么反超。",
    tldr: "官方库基于通用启发式，遇到极端 M=1~8、小 N 或奇异比例 Shape 时常选错过大 Tile 导致大量 SM 空闲或填充浪费；针对特定 Shape 特化极小 BM Tile + Split-K + 寄存器缓存权重即可轻松反超。",
    answerPoints: [
      "官方库为什么会输：cuBLAS/cuDNN 内置上千个预编译 Kernel 用启发式路由，但在 Decode Batch=1~4（Skinny GEMM，M 极小而 K/N 上万）场景下，若仍选用 `128×128` 标准大 Tile，95% 的计算槽位在算无效 Zero-Padding 且极少 Block 根本喂不饱上百个 SM。",
      "超越策略 1（Shape 特化微块 + Split-K 并行）：针对目标固定 `(M, N, K)` 精细搜索小巧的 `{BM=16, BN=64, BK=64}` 组合防止槽位空转；当 Grid Block 数仍不足 SM 两倍时启用 Split-K，把 K 维拆给多个 Block 并发读权重后再轻量化归约。",
      "超越策略 2（消除框架胶水与融合 Epilogue）：在 `ncu` 盯紧 DRAM Throughput%（Memory-bound 目标 >70%）、Warp Stall Reasons 与 SOL 曲线，直接把反量化 Unpack、Bias、RoPE 或 SwiGLU 激活焊入定制 Kernel 的 Epilogue 阶段，一举省掉独立 Launch 与 HBM 往返。"
    ],
    followUp: "在 Decode Batch=1 矩阵-向量乘（GEMV）场景下，Split-K 如果开得太大，最后的跨 Block 归约会不会反过来拖慢总体时间？"
  },
  {
    id: "Q-075",
    title: "C/C++ 从源码到可执行文件经历哪四个阶段？AI Infra 引擎源码（如 TensorRT / vLLM）高频运用哪五大设计模式？",
    companies: ["飞腾", "其他名企", "百度"],
    topics: ["C++ / 系统", "系统架构"],
    difficulty: "Core",
    hint: "梳理 预处理(.i) → 编译(.s) → 汇编(.o) → 链接(ELF/可执行)，并把单例/工厂/观察者/策略/Builder 精准对号入座到推理框架。",
    tldr: "源码经“预处理 → 编译（O2/O3 主战场）→ 汇编 → 链接（静态 `.a` 嵌入 vs 动态 `.so` 延迟加载）”生成二进制；Infra 源码大量依靠单例、工厂、策略、观察者与 Builder 模式解耦硬件与算子。",
    answerPoints: [
      "C/C++ 构建四阶段流水线：预处理（宏展开、`#include` 展开、条件裁剪生成 `.i`）→ 编译（词法/语法/IR 优化 `-O2/-O3`/内联与指令调度生成汇编 `.s`）→ 汇编（转机器码并导出符号表 `.o`）→ 链接（符号解析、重定位，合并静态库 `.a` 或绑定动态库 `.so` 符号桩）。`undefined reference` 几乎全卡在链接阶段路径或库顺序错误。",
      "AI Infra 五大核心设计模式：① 单例（CUDA Context / 全局 Logger / Memory Pool）；② 工厂（依据硬件与 Shape 自动实例化 FlashAttention/PagedAttention/Triton 后端）；③ 策略模式（运行时无缝切换 MinMax/SmoothQuant 量化器或 FIFO/SJF 调度策略）；④ 观察者模式（训练 Loop Loss Spike 监控与 Early Stopping Hook）；⑤ Builder 模式（TensorRT Network 逐层构建图优化后一次性产出静态 Engine）。"
    ],
    followUp: "为什么 C++ 项目把两个相互依赖的静态库 `.a` 在 `g++` 命令行写反链接顺序时会报 `undefined reference`，而动态库 `.so` 一般不会？"
  },
  {
    id: "Q-076",
    title: "在企业级 RAG（检索增强生成）系统中，如何构建量化评估体系（检索指标 vs 生成指标与 LLM-as-Judge）？",
    companies: ["虾皮", "其他名企"],
    topics: ["系统架构"],
    difficulty: "Core",
    hint: "把链路拆成两段独立排障：Retriever 看 Recall@K / MRR / NDCG@K；Generator 看 Faithfulness（防幻觉）与 Answer Relevance；端到端用 RAGAS。",
    tldr: "RAG 必须分检索侧与生成侧单独归因：检索层盯死 Recall@K 与 MRR/NDCG@K 确切召回正确上下文；生成层靠 RAGAS 或 LLM-as-Judge 考核 Faithfulness（忠于证据不编造）与 Answer Relevance。",
    answerPoints: [
      "1. 检索侧（Retriever 指标）：`Recall@K`（前 K 条是否包含全部黄金证据，通常要求 >0.9）与 `Hit Rate` 决定上限；`MRR`（首个正确块排名的倒数）和 `NDCG@K` 考核排序精排质量；`Context Precision` 过滤干扰噪声密度。",
      "2. 生成侧（Generator 指标）：`Faithfulness`（回答每一句论断能否严密追溯至召回文档，直接对应幻觉率控制）；`Answer Relevance`（用生成答案逆推问题并测相似度，排查答非所问）；若有标准答案则叠加 `Correctness`。",
      "3. 自动化流水与无标注评测：工程上常集成 RAGAS 框架统一出分，或构建结构化 LLM-as-Judge Rubric（围绕“有据可依准确性 / 要点完整性 / 简洁无冗余”分项 1–5 打分并交叉验证防模型偏见）。"
    ],
    followUp: "如果发现 RAG 系统端到端效果差，怎么快速定位锅是在 Retriever 没召回到还是 LLM 没看懂上下文？"
  },
  {
    id: "Q-077",
    title: "如何针对性构造数据与设计训练策略，提升 RAG 生成模型的抗噪拒答与精准引用能力？",
    companies: ["虾皮"],
    topics: ["系统架构", "分布式训练"],
    difficulty: "Core",
    hint: "围绕四类构造样本（正常引用 / 混入干扰噪声 / 无答案拒答 / 多文档跨块综合）以及 Document Dropout 与 Loss Masking 技巧。",
    tldr: "通过刻意混入 30% 无关干扰块与无证据拒答样本，搭配 Document Dropout、引文标注 DPO 对齐以及只对 Answer 算 Loss（Loss Masking），防止模型“死记文档”而是学会依据上下文推理。",
    answerPoints: [
      "四象限训练语料配比：除了常规命中样本外，刻意合成三类强化样本——① 干扰噪声样本（插入无关 Chunk 强迫模型忽略噪点）；② 无证据拒答样本（文档不包含答案时输出“未找到相关信息”，根治瞎编）；③ 多文档跨段融合推理 + 强制标出 `[来源段号]` 引用格式。",
      "关键工程训练技巧：① `Negative Document Injection`（30% 概率掺入强干扰负文档）；② `Document Dropout`（随机丢弃部分证据防止数量依赖）；③ `Loss Masking`（严格只在 Assistant 答案输出段计算交叉熵 Loss，屏蔽 Instruction 与检索文档部分，防止模型去背文档本身）。",
      "偏好对齐进阶：用 DPO 构造“带精准出处引用且忠实原文”作为 Chosen、“无引用编造细节”作为 Rejected，进一步压缩线上的幻觉率。"
    ],
    followUp: "为什么在长上下文 RAG SFT 训练时，如果忘了对 `[文档上下文]` 部分做 Loss Masking 会导致严重负面效果？"
  },
  {
    id: "Q-078",
    title: "大模型训练中的样本 Packing（序列拼接）与多轮对话微调，在 Attention Mask、Position ID 与 Loss 计算上有何本质区别？",
    companies: ["虾皮", "字节跳动"],
    topics: ["系统架构", "分布式训练"],
    difficulty: "Core",
    hint: "样本 Packing 是为了填满 `max_seq_len` 消除 Padding 浪费（样本间必须严格隔断）；多轮对话则要求后轮看得见前轮但只在 Assistant 回复算 Loss。",
    tldr: "Packing 用 Block Diagonal Mask 与重置 Position ID 把多条独立短样本拼进同一条序列仅图吞吐（彼此绝不能交叉 Attention）；多轮对话则是单条连贯 Causal 序列，Position 连续递增且 User/System Token 全部 Mask 掉 Loss。",
    answerPoints: [
      "样本 Packing（计算效率导向）：预训练与短指令 SFT 中将多条毫无关系的短样本首尾拼成一条长序列（如凑够 4096/8192）消灭无效 Padding 算力浪费；必须配合 **Block Diagonal Attention Mask**（或 FlashAttention `cu_seqlens` varlen 接口）严格隔离样本 A 与样本 B 的 Attention，且每条样本起始的 `position_id` 必须重置从 `0` 开始。",
      "多轮对话训练（语义连贯导向）：`[System] → [User 1] → [Assistant 1] → [User 2] → [Assistant 2]` 是一条具备指代与追问关系的完整对话流；Attention 保持全序列标准 Causal 递增（后轮完全可读取前几轮上下文），Position ID 全程连续递增。",
      "Loss 计算掩码（标签 `-100`）：多轮对话微调中，仅对每一轮 `[Assistant]` 回复及结束符计算交叉熵 Loss，而 `[System]` 与所有 `[User]` 提问标签均设为 `-100` 屏蔽梯度，避免模型去浪费容量拟合用户侧随机输入格式。"
    ],
    followUp: "在使用 FlashAttention 的 `flash_attn_varlen_func` 做无 Padding Packing 时，为什么连显式物化二维 Block Diagonal Mask 矩阵都不需要了？"
  },
  {
    id: "Q-079",
    title: "请写出 KV Cache 显存占用的精确估算公式，并解释为何长序列推理场景下 Prefill 与 Decode 呈现截然相反的硬件特征。",
    companies: ["虾皮", "米哈游", "字节跳动"],
    topics: ["KV Cache", "推理引擎"],
    difficulty: "Core",
    hint: "记住核心乘积：`2 × n_layers × n_kv_heads × head_dim × seq_len × batch × dtype_bytes`，再用 GQA 对比系数与算术强度阐明特征。",
    tldr: "每 Token KV 显存 = `2 × 层数 × KV头数 × HeadDim × 字节数`（例如 LLaMA-2 7B 128K FP16 单并发就高达 ~64GB）；Prefill 一次喂入全序列属 Compute-bound，Decode 逐字读出全部历史 KV 做 GEMV 属极致 Memory-bound。",
    answerPoints: [
      "精确公式与量级体感：`KV_Bytes = 2(K&V) × n_layers × n_kv_heads × head_dim × seq_len × batch_size × bytes_per_elem`。以未开启 GQA 的 LLaMA-2 7B（32层 × 32头 × 128维 × FP16 2B）为例，单 Token 约 0.5MB，2048 长度占 ~1GB，拉长到 128K 仅单条并发即暴涨至 64GB（开启 8 倍 GQA 后可压回 8GB）。",
      "Prefill vs Decode 物理裂变：Prefill 一次性并算整段输入 `Q[S, d] × K^T`，是大矩阵乘 GEMM，Tensor Core 算力直接打满（Compute-bound）；进入 Decode 后每步仅产生 1 个新 Query Token，退化为 `GEMV` 向量-矩阵乘，不仅要读全套模型权重，还必须把随上下文线性膨胀的几十 GB KV Cache 从 HBM 全量扫一遍（Memory-bound）。",
      "协同治本路线：架构源头用 GQA / DeepSeek MLA 砍 KV 维度，显存池靠 PagedAttention 榨干碎片，容量墙靠 KV INT8/FP8 量化降半，调度层靠 Chunked Prefill + PD 分离隔离两阶段互相抢占。"
    ],
    followUp: "在长上下文高并发场景下，为什么有时模型权重只有 14GB，80GB 显卡跑几十并发还是爆了 OOM？",
    relatedNoteSlug: "kv-cache-paged-attention",
    relatedNoteTitle: "LLM 推理显存解剖学与 KV Cache 核算"
  },

  // === 互联网大厂 · 华为 · AI Infra 校招（分布式与训练专场）===
  {
    id: "Q-080",
    title: "LAMB 优化器是如何通过 Layer-wise Trust Ratio 解决“Adam 在超大 Batch（32K–64K）训练下不收敛”难题的？",
    companies: ["华为", "互联网大厂"],
    topics: ["分布式训练", "系统架构"],
    difficulty: "Hard",
    hint: "对比各层权重范数差异（如 Embedding ||w||≈100 vs 深层 ||w||≈0.1），写出信任比 `trust_ratio = ||w_t|| / ||r_t||` 对相对更新步幅的约束。",
    tldr: "大模型不同层权重尺度和梯度范数相差上百倍，直接放大 Batch 和 Learning Rate 会让某些层剧烈震荡或学不动；LAMB 对每层独立按 `||w|| / ||Adam_Update||` 缩放更新量，从而稳住 64K 超大 Batch 快速收敛。",
    answerPoints: [
      "为什么 Adam 撞上大 Batch 天花板（>4K 易发散）：为了维持吞吐加速（缩短壁钟时间），增大全局 Batch Size 必须同步放大 Learning Rate；但神经网络中浅层 Embedding 权重范数可能达 100 而深层 Norm/Linear 权重仅 0.1，统一全局学习率导致部分层相对更新比 `||Δw|| / ||w||` 瞬间失控崩溃。",
      "LAMB（Layer-wise Adaptive Moments）核心公式：先正常计算带有 Bias Correction 和 Weight Decay 的 Adam 方向向量 `r_t = m̂_t / (√v̂_t + ε) + λ·w_t`；随后在每一层按层统计参数 L2 范数 `φ(||w_t||)` 与更新向量范数 `||r_t||`，计算信任比 `trust_ratio = φ(||w_t||) / ||r_t||`，最终以 `w_{t+1} = w_t - lr · trust_ratio · r_t` 更新。",
      "工程里程碑与对比：LARS 是面向 CV 的 SGD 大 Batch 扩展，LAMB 则是面向 NLP/Transformer 的 Adam 扩展；借助 LAMB，BERT 预训练在 64K Batch Size 下从数天直接压缩至 76 分钟，且最终精度无损。"
    ],
    followUp: "如果某一层的权重 `w_t` 在初始化或训练中刚好全 0 或范数极大，直接算 `||w_t|| / ||r_t||` 会出现什么异常，LAMB 源码怎么做的安全保护？"
  },
  {
    id: "Q-081",
    title: "流水线并行（Pipeline Parallelism / 1F1B）中，每张卡的算力、参数与激活显存完全一致吗？为何 Stage 0 总是显存告急？",
    companies: ["华为", "MiniMax", "字节跳动"],
    topics: ["分布式训练"],
    difficulty: "Hard",
    hint: "从三方面拆解不对称性：首 Stage 的 Embedding、末 Stage 的超大词表 LM Head，以及 1F1B 稳态前 Stage k 必须攒着 `(P - 1 - k)` 份在途激活。",
    tldr: "PP 各卡资源极度不对称：末卡承担高算力词表 LM Head 易成木桶瓶颈，而首卡（Stage 0）在 1F1B 调度下必须攒着多达 `P` 个尚未完成反向的 Micro-batch 激活值导致显存压力最大。",
    answerPoints: [
      "参数与计算量不对称：即使按层数 `N/P` 均分，Stage 0 额外背负 `vocab_size × hidden_dim` 巨大 Embedding 参数（访存查表为主），而末 Stage（Stage P-1）背负同样巨大的 LM Head 矩阵乘与 Cross-Entropy（如 Qwen 152K 词表下末层算力与显存占比极重），最慢 Stage 直接决定全集群节奏形成额外流水气泡。",
      "激活显存严重前重后轻（核心考点）：在 1F1B（One Forward One Backward）调度达到稳态前，Stage 0 最早发射前向但必须等全部 Micro-batch 走完整个管道才收到第一个反向梯度；因此 Stage k 同时压在显存里的未释放激活高达约 `(P - k)` 份（Stage 0 吃最多，Stage P-1 算完即反传仅持 1 份）。",
      "工业界平衡解法：开启 Activation Checkpointing 将激活降至 O(1)（代价是 ~33% 重算）；采用 Interleaved 1F1B 切分虚拟 Stage 压缩气泡与峰值缓存；并在 Megatron 中对首尾 Stage 少分配 1–2 层 Transformer Block 做不均匀负载均衡（Uneven PP）。"
    ],
    followUp: "Zero-Bubble Pipeline Parallelism（零气泡流水并行）是通过拆分哪个反向梯度计算步骤来实现接近零气泡的？",
    relatedNoteSlug: "five-parallelism-strategies",
    relatedNoteTitle: "分布式训练五大并行策略与 1F1B 显存分析"
  },
  {
    id: "Q-082",
    title: "T5 与 GPT-2 代表的两种经典架构范式，在注意力机制、位置编码和生成流程上有何关键差异？",
    companies: ["华为"],
    topics: ["系统架构"],
    difficulty: "Core",
    hint: "对比 T5（Encoder-Decoder + 双向/Cross-Attention + 相对位置 Bias）vs GPT-2（Decoder-only + 纯 Causal + 绝对可学习位置编码）。",
    tldr: "T5 沿用 Encoder-Decoder（输入双向编码、输出经 Cross-Attention 解码，配相对位置 Bias）；GPT-2 是现代纯 Decoder-only 自回归范式鼻祖（全 Causal 掩码，配绝对可学习位置编码）。",
    answerPoints: [
      "架构与注意力流差异：T5 属于 Text-to-Text Encoder-Decoder，Encoder 侧采用无 Mask 双向自注意力提取全局语义，Decoder 侧包含 Causal Self-Attention 与面向 Encoder 输出的 Cross-Attention；GPT-2 完全移除 Encoder，统一为单栈 Causal Self-Attention 逐 Token 自回归预测。",
      "位置编码机制演进：GPT-2 使用绝对可学习位置嵌入（`pos_emb[t]`，严格锁死最大训练长度如 1024 无法外推）；T5 则改用注入到 Attention Score 里的分桶相对位置偏置（Relative Position Bias），赋予了更强的长度泛化能力（后续现代 LLM 再演进为 RoPE 旋转位置编码）。",
      "预训练目标与 Infra 命运：T5 使用 Span Corruption（遮盖随机片段还原，仅还原部分贡献损失）；GPT-2 采用全序列 Next-Token Prediction，监督密度更高且结构统一无 Cross-Attention 显存与通信割裂，最终胜出成为 LLM 时代主流底座。"
    ],
    followUp: "为什么说 T5 的 Cross-Attention KV Cache 体积固定在编码阶段后就不随生成长度增长，听起来更省显存却依然被现代大模型放弃？"
  },
  {
    id: "Q-083",
    title: "百亿/千亿参数大规模训练中，如何设计异步 Checkpoint（Async Save）与分布式 Resharding 以避免训练集群长时间停顿？",
    companies: ["华为", "阶跃星辰"],
    topics: ["分布式训练", "系统架构"],
    difficulty: "System",
    hint: "对比“70B FP32 权重 280GB 同步写 SSD 阻塞 90s”与“Pinned Memory 快速快照（秒级）+ 后台异步落盘 + 分片并行写 + 两阶段提交”。",
    tldr: "同步存盘会让上千张昂贵 H100 空等数分钟；异步机制靠极速拷贝 GPU 参数分片到 CPU Pinned Memory 后立刻恢复训练，后台线程并行写多文件并通过两阶段 Metadata 原子提交，配合 Torch DCP 支持跨并行度 Resharding 加载。",
    answerPoints: [
      "同步写盘代价估算：70B 模型加优化器全状态往往达数百 GB~1TB，即使按 NVMe 3GB/s / 网络存储 1GB/s 写盘也要阻塞整套千卡集群 90–300 秒，算力浪费极度惊人。",
      "三层加速容错设计：① 内存高速快照 + 异步落盘：训练停下只需几秒将权重分片经 PCIe/NVLink (~32GB/s) D2H 拷贝进 CPU Pinned Memory，GPU 立刻继续跑下一 Step，CPU 后台线程异步刷向远端对象存储；② 分布式分片并行写（ZeRO-3/FSDP 下 N 卡各写自己 1/N 分片，消除单节点主控 IO 瓶颈）。",
      "一致性与跨拓扑恢复（Torch DCP）：所有卡在同一全局 Step 做一致性 Snapshot 后先落数据块、最后写校验 Metadata 完成“两阶段原子提交”（损坏自动回退前一个）；使用 PyTorch Distributed Checkpoint（DTensor 元数据）可做到“64 卡保存、128 卡自动 Resharding 加载恢复”。"
    ],
    followUp: "如果在 CPU 后台线程异步往磁盘写上一版 Checkpoint 还没写完时，新的异步保存信号又来了，内存池容易发生什么事故？怎么防护？"
  },

  // === AI 独角兽 · 科大讯飞 & 商汤 ===
  {
    id: "Q-084",
    title: "NVIDIA Hopper（H100）GPU 在硬件和软件栈上对 FP8 低精度做了哪些专属加速优化？",
    companies: ["科大讯飞", "英伟达"],
    topics: ["芯片 / 硬件", "模型量化"],
    difficulty: "Hard",
    hint: "串讲第四代 Tensor Core 2× 算力、Transformer Engine 延迟缩放（Delayed Scaling）、专用格式转换硬件以及 TMA HBM→SMEM 顺带升精度。",
    tldr: "H100 依靠第四代 Tensor Core 提供近 2000 TFLOPS FP8 原生矩阵算力（2× 于 FP16），搭配 Transformer Engine 用历史步 `amax` 做 Delayed Scaling 免除实时全局同步，还能由 TMA 在搬运时零开销转码。",
    answerPoints: [
      "第四代 Tensor Core 原生爆发：H100 Tensor Core 原生支持 `FP8 × FP8 → FP16/FP32` 混合精度累加（单卡峰值约 1978 TFLOPS，整整是 BF16/FP16 989 TFLOPS 的 2 倍），且专门设置不挤占 CUDA/Tensor Core 的硬件 Format Conversion 单元。",
      "Transformer Engine 延迟缩放（Delayed Scaling）：由于 FP8 动态范围极窄，训练每层都需要 Per-tensor 实时 Scale Factor；若等当前步算出 `amax` 再量化会强插额外核间同步。TE 通过环形历史队列利用前几步的 `amax` 直接推导当前 Scale，让量化与计算完全零额外同步隐藏执行。",
      "与 TMA 硬件协同搬运减负：权重/激活以紧缩的 8-bit 存储在 HBM 中，带宽需求与容量直砍一半；H100 TMA 引擎将 Tile 搬进 Shared Memory 时可由硬件顺带完成格式对齐（或高速反量化），最大化有效内存带宽。"
    ],
    followUp: "在 H100 上做 FP8 训练时，Delayed Scaling 的 `amax_history_len` 设得过短或过长，遇到突变激活分别会出现什么后果？"
  },
  {
    id: "Q-085",
    title: "FP8 的 E4M3 与 E5M2 两种浮点格式具体位宽、Bias 与数值范围有何区别？训练和推理为何要混合选用？",
    companies: ["科大讯飞", "智谱 AI"],
    topics: ["模型量化", "芯片 / 硬件"],
    difficulty: "Core",
    hint: "背出核心参数表：E4M3（Bias=7，最大 448，无 Inf 留给有限值）vs E5M2（Bias=15，最大 57344，含 Inf/NaN）；对比高精度需求 vs 大动态范围需求。",
    tldr: "E4M3 尾数多（3bit/8 级精度）范围窄（max 448，甚至牺牲了 Inf 编码），专攻集中分布的前向权重与激活；E5M2 指数位宽跟 FP16 持平（max 57344），专攻跨度极宽、容不得下溢的反向梯度。",
    answerPoints: [
      "二进制解码与规格参数（严格遵循 `(-1)^s × 2^(exp - bias) × (1 + mantissa/2^m)`）：E4M3 为 `1s+4e+3m`（Bias=7，正最大 **448**，最小 subnormal `2⁻⁹≈0.00195`，仅有 NaN 而刻意取消 Inf 多换一组大数值）；E5M2 为 `1s+5e+2m`（Bias=15，正最大 **57344**，最小 subnormal `2⁻¹⁶≈1.5e-5`，保留完整 NaN 与 Inf）。",
      "前向用 E4M3 的原因：模型前向传递的权重与激活张量往往经过 Norm 与 Scale 平滑，分布相对紧密集中在零附近，非常敏感微小数值差，必须靠 E4M3 的 3-bit 尾数（8 档分辨刻度）保精度。",
      "反向用 E5M2 的原因：反向传播梯度常跨越好几个数量级且深浅层幅值差异巨大，比起精细尾数（方向对了通常即可），最怕小梯度直接归零下溢（Underflow）或突发极大梯度上溢成 NaN，因此必须由拥有 `~10^4.8` 动态跨度的 E5M2 兜底。"
    ],
    followUp: "为什么说 E5M2 转换为 FP16 在硬件电路上几乎不需要复杂舍入移位，而 FP8 推理部署时通常首选 E4M3 而不是 E5M2？",
    relatedNoteSlug: "quantization-fundamentals",
    relatedNoteTitle: "大模型低比特量化格式与浮点编码解析"
  },
  {
    id: "Q-086",
    title: "采用 FP8 量化 KV Cache 后显存具体节省多少？什么场景优先用 FP8 KV，什么时候得上 INT4 KV（KIVI）？",
    companies: ["科大讯飞", "字节跳动"],
    topics: ["KV Cache", "模型量化"],
    difficulty: "Core",
    hint: "对比 FP16(2B) → FP8(1B) 直接减半且几乎零精度掉点，vs 超长文本并发极端受限时上 Per-channel K / Per-token V 的 INT4。",
    tldr: "FP8（E4M3/E5M2）直接让 KV Cache 占用与 Decode 读取流量双双砍半（2B → 1B）且通常 PPL 波动极小、支持 H100 原生加速；若在 128K+ 长文高并发显存依然不够，则改用异构 INT4（K 按通道 / V 按 Token）再砍半。",
    answerPoints: [
      "精算节省量级：将式中的 `dtype_bytes` 从 FP16/BF16 的 `2 Bytes` 降为 FP8 的 `1 Byte`——以 70B（开启 GQA=8，80层 × 8 KV_heads × 128维）为例，单 Token KV Cache 从 ~320KB 降至 ~160KB；10 万并发总 Token 的 KV 显存直接从 32GB 砍半至 16GB。",
      "为什么工业界首选 FP8 KV（vLLM / TensorRT-LLM / SGLang 标配）：H100/Ada 拥有硬件级 FP8↔FP16 高速转换指令，开启静态校准 `kv_cache_dtype='fp8'` 通常带来近乎零的精度损失（<0.1% 波动），并发容量翻倍且 Decode 阶段搬运更快。",
      "何时进一步下探 INT4 KV：在超长多轮文档/Agent 上下文且硬件无原生 FP8（如 A100/消费卡）显存吃紧时，利用 Key 在特征通道维存在明显固定离群值的特性，采用 K Per-channel、V Per-token 非对称 INT4（KIVI 方案）把单卡并发推到极值。"
    ],
    followUp: "在 vLLM 中开启 `--kv-cache-dtype fp8` 后，为什么有时不校准直接用 Per-tensor scale=1.0 也能跑通，什么时候却必须跑真实缩放因子校准？",
    relatedNoteSlug: "kv-cache-quantization",
    relatedNoteTitle: "KV Cache 量化原理与 K/V 异构分布"
  },
  {
    id: "Q-087",
    title: "CUDA/C++ 中的 `#pragma unroll` 编译制导如何提升算子性能？在什么情况下过度展开反而会让 Kernel 变慢？",
    companies: ["商汤", "芯片厂"],
    topics: ["CUDA / 算子", "C++ / 系统"],
    difficulty: "Core",
    hint: "先讲消除循环跳转、暴露无依赖指令提高 ILP 与编译器静态调度；再讲寄存器暴涨、Occupancy 暴跌与指令缓存（I-Cache）Miss 副作用。",
    tldr: "`#pragma unroll` 通过展开固定次数循环消除分支计数器指令、让编译器看清跨步依赖并塞满多路独立流水（ILP）；但过度展开会撑爆每线程寄存器触发 Spilling 或胀大代码体积引发 I-Cache Miss。",
    answerPoints: [
      "四大直接加速原理：① 消灭循环维护指令（自增、比较与条件分支跳转，GPU 分支惩罚大）；② 显式暴露 ILP（展开后多条独立 Load/FMA 指令可同时交由调度器发往 LSU 与算力单元）；③ 编译期数组索引常量化（让原本落入 Local Memory 的定长小数组成功提升回寄存器 `Register Promotion`）；④ 支撑更佳的指令重排。",
      "精细控制写法：`#pragma unroll`（全展开，循环次数必须为编译期常量）、`#pragma unroll 4`（按因子部分展开取得平衡）、`#pragma unroll 1`（显式禁用避免爆寄存器）。通常最适合用在 GEMM 内层 K 维累加小循环。",
      "过度展开的三大反噬：① 寄存器需求量急剧膨胀，挤垮 SM Occupancy 甚至酿成百倍降速的 Register Spilling；② 机器码体积剧增，超出单 SM 有限的 L1 Instruction Cache 引起频繁 I-Cache Miss 停顿。"
    ],
    followUp: "为什么把循环变量 `for (int i = 0; i < 8; ++i) arr[i] += ...` 用 `#pragma unroll` 展开后，原本会掉去 Local Memory 的 `arr` 有机会奇迹般回到高速寄存器里？"
  },
  {
    id: "Q-088",
    title: "与 NVIDIA cuBLAS、开源模板库 CUTLASS 相比，手写 CUDA GEMM Kernel 的真实性能水位线与工程选型边界在哪？",
    companies: ["商汤", "摩尔线程"],
    topics: ["CUDA / 算子", "芯片 / 硬件"],
    difficulty: "Core",
    hint: "画出性能阶梯：cuBLAS（90–95% 峰值）> CUTLASS（85–93%）> 精品手写（75–90%）>> 朴素三重循环（<10%），然后定位各自“主战场”。",
    tldr: "标准大矩阵首选闭源极致调优的 cuBLAS（峰值 90–95%）；要深度定制 Epilogue 融合或混合量化布局选 CUTLASS（85–93%）；只有非标极窄 Shape、W4A16 特殊解包或结合 PagedAttention 时才值得手写 Kernel。",
    answerPoints: [
      "真实硬件利用率阶梯：Naive 朴素三层循环往往低于芯片 FP16 峰值 **10%**；认真做满三级 Tiling + Swizzle + Double Buffer 的优秀手写 CUDA Kernel 可达 **75–90%**；开源 C++ 模板库 CUTLASS 可达 **85–93%**；NVIDIA 官方黑盒 cuBLAS（涵盖各架构底层 SASS 指令级秘密微调与海量 Heuristic 变体）稳定站在 **90–95%** 天花板。",
      "CUTLASS 的不可替代价值：提供从 Threadblock/Warp Tile 到 Tensor Core MMA 的全分层可组合模板，工业界绝大多数高性能自定义 Epilogue 融合（如 GEMM+Bias+Residual+SiLU，以及 Marlin W4A16 融合反量化）全都长在 CUTLASS 之上。",
      "什么时候真正需要从零手写 Kernel：如极端瘦长型 Batch=1–4 Skinny GEMM 官方 Heuristic 失灵、非连续内存索引（如 FlashAttention/PagedAttention 离散查物理页表）以及国产非 NVIDIA 加速卡新硬件早期适配。"
    ],
    followUp: "为什么 cuBLAS 有时候能在同一个架构上比我们手写的同样满足无 Bank Conflict、双缓冲 PTX/CUDA 代码还要快出 5–8%？"
  },
  {
    id: "Q-089",
    title: "NVIDIA GPU 中的 Tensor Core（张量核心）是如何执行 `D = A × B + C` 的？从 Volta 到 Hopper 经历了哪些关键演进？",
    companies: ["商汤", "英伟达"],
    topics: ["芯片 / 硬件", "CUDA / 算子"],
    difficulty: "Hard",
    hint: "对比 CUDA Core 每周期做标量 FMA vs Tensor Core 以 Warp/Warpgroup 为协同单位在单周期吐出一整块小矩阵乘加，再梳理指令粒度（WMMA→MMA→WGMMA）。",
    tldr: "Tensor Core 抛弃单点标量思路，让同 Warp（或 Hopper 4 个 Warp 组成的 Warpgroup）协作从各自寄存器凑齐分块元素，硬件电路一拍算出整个 16×8×16 或 64×N×16 矩阵乘加，FP16 算力碾压 CUDA Core 十余倍。",
    answerPoints: [
      "执行本质（非单线程独立算）：一个线程自己调用不了 Tensor Core；它要求同 Warp 内 **32 个线程**各自按严格硬件映射（Fragment Layout）在寄存器持有输入小矩阵 `A` 和 `B` 的几个碎片元素，硬件电路跨线程协同在单个周期/极少拍数下完成 `D = A × B + C` 混合精度（如 FP16 乘配 FP32 累加防精度漂移）。",
      "四代硬件指令演进路径：Volta（第一代，仅 FP16 4×4×4，靠高层 `wmma` API）；Ampere（第三代，引入结构化 2:4 稀疏加速与 TF32/BF16/INT8，常用精细控制的 `mma.sync` 16×8×16 指令与 `ldmatrix` 高速装载）；Hopper（第四代，彻底进化为跨越 **4 个连续 Warp（128 线程 Warpgroup）** 的异步指令 **`wgmma`**，直接从 Shared Memory 吞吐更大矩阵块且支持原生 FP8）。",
      "与 CUDA 优化的联动效应：因为 Tensor Core 吞吐太大，周边非矩阵算子（Softmax、Norm）稍慢一点就会拉垮整层端到端延迟——这也是 FlashAttention v2 大幅削减非 MMA 计算与异步 TMA+WGMMA 流水线的直接动因。"
    ],
    followUp: "为什么使用 Tensor Core `wgmma`（Hopper）时，输入矩阵 A 可以直接从 Shared Memory 读而不必先写进寄存器，但输出累加器依然常留在寄存器里？"
  },
  {
    id: "Q-090",
    title: "DFlash（块扩散投机解码）与传统 EAGLE-3 等自回归草稿模型相比，为什么能用 O(1) 前向彻底打破起草串行瓶颈？",
    companies: ["商汤", "字节跳动"],
    topics: ["投机解码", "推理引擎"],
    difficulty: "Hard",
    hint: "对比 EAGLE-3 猜 8 个 Token 必须老实串行跑 8 次小前向 O(γ)，DFlash 借助离散掩码块扩散模型一次性把整块掩码位置并行填出来。",
    tldr: "传统投机解码“验证并行、起草依然串行”，猜 γ 步要跑 O(γ) 轮；DFlash 把轻量 Block Diffusion Draft 引入 LLM 隐藏特征条件注入中，一次前向 O(1) 并行生成整块 γ 个候选 Token，实现兼顾深表征与零串行延迟。",
    answerPoints: [
      "传统 EAGLE-3 困境：为了保高接受率，草稿头需要有语义表征能力；但若加深草稿层数，猜 8 个 Token 就要串行前向 8 次（时间复杂度 `O(γ)`），起草耗时立刻反噬加速比；若压缩成极浅 1 层，长程准确度又很快见顶。",
      "DFlash 核心破局（Parallel Block Diffusion）：利用离散掩码块扩散（Masked Block Diffusion）范式，把待猜测的 γ 个 `[MASK]` 位置同时喂入仅 5 层的轻量级双向 Draft Block，并结合目标大模型中层注入的 Hidden States 上下文条件，**单次前向（`O(1)`）直接并行吐出整块草稿 Token**。",
      "工程与数学无损性：虽然草稿模型是块扩散双向并行起草，但后续依然严格交给目标自回归大模型通过一次并行 Forward 执行无损投机采样校验（Verify），输出分布数学上与目标大模型完全 100% 等价。"
    ],
    followUp: "在 DFlash 推理阶段，Prefill 后首次生成与后续每轮 Verify 残余隐状态如何跨步骤复用为 Draft Model 的 KV 条件，从而免除重算上下文？",
    relatedNoteSlug: "dflash",
    relatedNoteTitle: "DFlash：基于块扩散的 O(1) 并行投机解码"
  },

  // === 芯片厂 · 沐曦 & 高频进阶冲刺 ===
  {
    id: "Q-091",
    title: "在 CUDA 执行模型中，“并行性（Parallelism）”与“并发性（Concurrency）”有什么本质区分？分别由什么硬件单元支撑？",
    companies: ["沐曦", "芯片厂"],
    topics: ["CUDA / 算子", "芯片 / 硬件"],
    difficulty: "Core",
    hint: "牢记一句话：并行性是**空间维度的同一瞬间齐步干**（SIMT / 多 SM）；并发性是**时间维度的跨单元任务重叠**（DMA+SM 多流 / Warp 切换隐藏延迟）。",
    tldr: "并行性是指多个计算单元在同一时钟周期物理齐头并进（如同 Warp 32 线程、全卡 108 个 SM）；并发性是指多个任务在时间轴上交错重叠（如独立 Copy Engine 搬运与 Compute Engine 计算走不同 Stream 并发）。",
    answerPoints: [
      "并行性（Parallelism · 空间齐步）：强调物理硬件同一瞬间多路执行——在 CUDA 内核表现为同 Warp 32 个线程锁步 SIMT 执行相同指令、SM 内多个 Warp Scheduler 并行发射（如 A100 每 SM 4 个 Scheduler），以及跨全卡上百个 SM 同时跑不同 Threadblock。",
      "并发性（Concurrency · 时间重叠）：强调多个流式或逻辑任务在时间线上交叉推进互不阻塞——典型如 Multi-Stream 下 Copy Engine（H2D/D2H DMA）与 Compute Engine（SM 计算）在独立硬件引擎上同时推进，或单个 SM 驻留多个 Warp 在访存等待间隙零开销切换（TLP）。",
      "工程联合调优视角：只拉高单个 Kernel 算力并行度（如纯填满 CUDA Core）仍会在 H2D/D2H 拷贝或跨机 NCCL 阶段空等；真正顶级的 AI Infra 必须把**核内大并行度**与**核间/流间异步并发重叠（Overlap）**同步吃满。"
    ],
    followUp: "如果在同一个 GPU 上启动了 4 个 CUDA Stream 各跑一个非常重、把全部 SM 占用率打满 100% 的大 GEMM Kernel，这 4 个 Stream 还会并发吗？"
  },
  {
    id: "Q-092",
    title: "C++11 Lambda 表达式的底层实现原理是什么？值捕获、引用捕获与初始化移动捕获 `[v = std::move(v)]` 有哪些常见悬垂陷阱？",
    companies: ["沐曦", "字节跳动"],
    topics: ["C++ / 系统"],
    difficulty: "Core",
    hint: "拆穿语法糖：编译器为每个 Lambda 自动生成匿名仿函数类（重载 `operator()`），捕获列表就是成员变量，默认 `const` 修饰（加 `mutable` 才可修改值捕获副本）。",
    tldr: "编译器把 Lambda 编译成带私有捕获成员和 `operator()` 的唯一匿名结构体；异步线程池投递任务时千万慎用 `[&]` 引用捕获或 `[this]`，推荐 C++14 `[v = std::move(v)]` 或 `shared_from_this` 防止悬垂野指针崩溃。",
    answerPoints: [
      "编译器翻译本质：Lambda 并非魔法，编译期会被拆成一个匿名局部类，捕获的变量变成该类的私有数据成员，函数体成为 `operator()(...) const`（之所以默认不能修改值捕获变量是因为 `operator()` 带 `const`，加 `mutable` 即移除此限制）。",
      "零拷贝右值捕获 `[v = std::move(v)]`（C++14 广义捕获）：大对象（如包含数万元素的 `std::vector` 任务包或不可拷贝的 `std::unique_ptr`）绝不能按值 `[v]` 傻傻深拷贝，应当用初始化捕获原地移入闭包成员实现零拷贝转移所有权。",
      "异步 Infra 高发致命陷阱：往线程池、定时器或 CUDA Stream Callback 投递异步 Lambda 时，绝对禁用 `[&]` 隐式引用捕获（原栈帧函数一旦返回，局部变量立刻销毁导致线程里变成野引用崩溃！），类成员异步回调捕获 `this` 时也应改为捕获 `weak_ptr` / `shared_from_this()` 保活。"
    ],
    followUp: "为什么没有任何捕获列表 `[]` 的无状态 Lambda 能够直接隐式转换成普通 C 函数指针（例如传给 `cudaLaunchHostFunc` 回调），而有捕获变量的却不行？"
  },
  {
    id: "Q-093",
    title: "Megatron 张量并行（TP）中，为什么 MLP 与 Attention 的第一层按列切分（Column Parallel）、第二层按行切分（Row Parallel）？",
    companies: ["沐曦", "小米", "MiniMax"],
    topics: ["分布式训练", "集合通信"],
    difficulty: "Core",
    hint: "画出 `Y = GeLU(X·A) · B` 的矩阵维度拆解图：若 `A` 按列切、`B` 按行切，中间激活无需通信直接各自做完 GeLU 后喂给 `B`，整个大块只需末尾 1 次 AllReduce！",
    tldr: "“先列切后行切”能把中间非线性激活（GeLU/SiLU/Softmax）完全本地化在各卡内部，让两层连续线性投影合并到只需要末尾 1 次 AllReduce 求和，通信量直接砍半！",
    answerPoints: [
      "MLP 经典列切+行切配合：把输入 `X` 复制给各卡，第一层权重 `A` 按列切分 `[A_1 | A_2]`，各卡独立算完 `Y_i = X·A_i` 后，由于 `GeLU` / `SiLU` 是逐元素操作，可直接在本地独立激活无需跨卡同步！接着第二层 `B` 按行切分 `[B_1; B_2]`，每卡刚好用局部激活与分块 `B_i` 相乘得到部分和 `Z_i`，最后只需在出口做 **1 次 AllReduce** 相加还原完整 `Z = Z_1 + Z_2`。",
      "Attention 的同类同构设计：Q/K/V 投影按 Attention Head 维度等价于**列切分**，每张卡分管 `H/N` 个独立完整的 Head 本地算完 Softmax 注意力，再紧接 Output 投影按**行切分**汇聚并做 1 次 AllReduce。",
      "反向传播优雅对称：前向是入口恒等复制、出口 AllReduce；反向传播的共轭恰好是入口各自接收完整梯度、出口回传到第一层前做一次 AllReduce 合并梯度，每 Transformer 层前向 2 次、反向 2 次通信完美最小化。"
    ],
    followUp: "如果硬把两层都按列切分（或者先按行再按列），中间会多出哪些不必要的集合通信以及对非线性激活带来什么破坏？",
    relatedNoteSlug: "five-parallelism-strategies",
    relatedNoteTitle: "Megatron-LM 行列张量切分通信推导"
  },
  {
    id: "Q-094",
    title: "投机解码（Speculative Decoding）如何靠拒绝采样在数学上严格保证输出分布与目标大模型 100% 无损一致？",
    companies: ["沐曦", "阿里云", "字节跳动"],
    topics: ["投机解码", "推理引擎"],
    difficulty: "Hard",
    hint: "写出接受概率 `min(1, p(x)/q(x))` 与拒绝后的残差修正分布 `norm(max(0, p(x) - q(x)))`，证明最终边缘概率 `P(X=x) === p(x)`。",
    tldr: "当草稿分布 `q(x)` 偏高时按 `p(x)/q(x)` 概率截断多余部分，并把被拒绝的概率质量精确重分配给目标分布溢出端 `max(0, p(x) - q(x))`；总概率积分完美对齐 `p(x)`，实现任意温度下的严格无损采样。",
    answerPoints: [
      "标准 Greedy 解码与 Random Sampling 差异：Greedy（Temp=0）直接比对 `argmax(p)` 是否相等；真正有难度的在于含随机温度采样（Temp>0）时如何防止高概率偏移破坏大模型原始多样性。",
      "两步严格无损数学构造：设草稿输出分布 `q(x)`、目标模型输出 `p(x)`。首先草稿吐出候选 Token `x ~ q`，以概率 `α = min(1, p(x)/q(x))` 接受该 Token；若不幸落入拒绝（概率 `1 - ∑ min(p(y), q(y))`），则从残差分布 `p'(x) = max(0, p(x) - q(x)) / Z` 中重新抽取 1 个正确 Token。",
      "等价性闭环证明：对于任意词 `x`，如果 `p(x) ≤ q(x)`，它只能通过“第一步抽中且被接受”产生，概率为 `q(x)·(p(x)/q(x)) = p(x)`；如果 `p(x) > q(x)`，通过第一步必被接受产生 `q(x)` 再加上被拒重抽补回 `p(x)-q(x)`，合计仍精准等于 `p(x)`！"
    ],
    followUp: "在并行校验多个草稿 Token 时，如果第 3 个 Token 被拒绝了并用残差重抽出了修正词，第 4 个草稿还能接着复用吗？为什么？",
    relatedNoteSlug: "speculative-decoding-math",
    relatedNoteTitle: "投机解码拒绝采样无损性严格数学证明"
  },
  {
    id: "Q-095",
    title: "Continuous Batching（Iteration-level Scheduling）相比早期 Static Batching 如何彻底消灭算力空转与长尾等待？",
    companies: ["沐曦", "米哈游", "阿里云"],
    topics: ["推理引擎", "KV Cache"],
    difficulty: "Core",
    hint: "画一条时间轴对比 Request-level（等最慢 EOS + 巨大 Padding）vs Iteration-level（每生成 1 步 Token 就即时剔除已完成、塞入新请求）。",
    tldr: "Static Batching 必须等全批里生成最长的一条吐出 EOS 才整批下车（短请求白白陪跑 Padding）；Continuous Batching 把调度粒度缩细到每一步 Iteration，完成即退、新来即插，结合 Ragged/PagedBatching 直接榨干吞吐。",
    answerPoints: [
      "Static Batching 两大痛点：① 气泡空跑浪费：Batch 内 4 条请求分别生成 20、50、100、500 个 Token，前 3 条算完后槽位空占着等第 4 条跑完才一起释放；② 后到请求干瞪眼：新到达的短请求只能堵在队列外等这一批全部收尾。",
      "Orca / vLLM 连续批处理核心革新：将调度权从 Request 级精细拆进每轮前向迭代（Iteration-level）。只要当前步某条 Sequence 吐出 `<EOS>` 或撞上限，调度器在下一步前立刻踢出它并从 Waiting 队列动态塞入新请求！",
      "与 PagedAttention & FlashAttention `varlen` 协同：不同请求的 KV 长度千差万别，若在 Batch 里拼直角矩阵又会引入大量 Padding；vLLM 靠非连续块索引与 `flash_attn_varlen` 在一维 Ragged 张量直接拼接有效 Token 计算，实现真正零浪费合批。"
    ],
    followUp: "在开启 Continuous Batching 时，如果突然塞进一条 16K 超长输入的新请求去做 Prefill，正在一起 Decode 的那些短请求为什么会突然卡顿一下？怎么解？",
    relatedNoteSlug: "vllm-continuous-batching",
    relatedNoteTitle: "vLLM Continuous Batching 调度核心机制"
  },
  {
    id: "Q-096",
    title: "参考 nano-vLLM / vLLM 源码，如何利用物理块前缀哈希（Block Prefix Hashing）与 LRU 驱逐表实现零开销 Prefix Caching？",
    companies: ["沐曦", "字节跳动"],
    topics: ["KV Cache", "推理引擎"],
    difficulty: "Hard",
    hint: "解释“块哈希必须链式依赖上一块哈希 + 满块才可入池缓存 + `ref_count == 0` 的空闲块延迟清理保留在 LRU 池等待命中复活”。",
    tldr: "每个完整物理块用 `hash(上一块哈希, 本块 16 个 Token ID)` 算出全局唯一指纹存入全局哈希表；请求结束后 KV 块只归零引用计数而不抹除显存数据，仅当显存真紧张时才按 LRU 淘汰未命中块。",
    answerPoints: [
      "链式抗碰撞块指纹设计：由于注意力因果依赖前面所有历史文本，第 k 个块（包含固定 16 个 Token）即使文本相同，只要前面第 k-1 块不同则 KV 完全不同！因此指纹必须链式计算：`hash_k = hash(hash_{k-1}, token_ids[k*16 : (k+1)*16])`，且仅满块参与哈希复用来确保确定性。",
      "零拷贝复活机制（Free List 即 Cache 池）：当一个请求的某个物理块引用计数降为 0 时，不立即擦除内容，而是挂进双向链表组成的空闲队列 `free_block_queue` 尾部并保持其在 `hash_to_block` 映射中存活。",
      "命中 vs 真实驱逐：下一条带着相同 System Prompt 或多轮历史的新请求进来查表瞬间 Cache Hit，只需重新把块从空闲池摘出来并 `ref_count++` 直接零耗时跳过 Prefill！只有当全新未命中需要新物理块且池满时，才从 LRU 队头真正剥夺旧块并覆写内容。"
    ],
    followUp: "为什么基于定长 Block（如 16 Token）的哈希前缀复用比 SGLang RadixAttention 基数树实现简单，但在哪些非整块前缀边界上有微小浪费？",
    relatedNoteSlug: "vllm-nano-vllm-hash",
    relatedNoteTitle: "nano-vLLM Block Hash 与 Prefix Caching 源码拆解"
  },

  // === 高频进阶冲刺卷 · 前沿推理与编译调度 ===
  {
    id: "Q-097",
    title: "DSpark（Semi-AR 置信度感知投机解码）是如何突破固定步长阻塞、进一步平衡起草长度与接受率的？",
    companies: ["综合面经冲刺", "字节跳动"],
    topics: ["投机解码", "推理引擎"],
    difficulty: "Hard",
    hint: "对比一刀切死固定 Block Size 导致高确定段浪费、低确定段瞎猜的短板，引入基于 Token Entropy / 置信度阈值的半自回归动态截断与自适应调度。",
    tldr: "固定块大小起草遇到简单代码/模板词嫌猜太短、遇到复杂推理转折词又整块白猜；DSpark 通过半自回归（Semi-AR）迭代配合逐位置置信度门控动态收口与调度，实现高接受长度与更低无效验证算力浪费。",
    answerPoints: [
      "固定长度起草的天生矛盾：实际生成序列的难度高度不均匀——格式模板/常见词组可以一口气稳猜 16+ Token，而逻辑分岔点可能连第 2 个都猜不准；固定猜长块会导致验证算力浪费与无用 KV 计算。",
      "置信度感知动态调度（Confidence-aware Scheduling）：利用草稿头输出的概率/熵特征实时评估当前步长各位置置信度；高确定性顺畅区自动延展甚至跨块少步快跑，一旦检测到置信度陡降立刻提前触发 Verification 并行核验及时止损。",
      "Semi-AR 半自回归协同：兼顾块级内部高并行度与块间自回归条件更新，使高并发 Batch 下 Draft-Verify 整体平均有效步长（Mean Accepted Tokens）进一步推高，同时减少冗余候选校验开销。"
    ],
    followUp: "当并发 Batch Size 很大时，Batch 内不同请求在同一轮置信度截断长度不一致，推理引擎怎么对齐 Verify 矩阵尺寸？",
    relatedNoteSlug: "dspark",
    relatedNoteTitle: "DSpark：半自回归与置信度感知投机解码"
  },
  {
    id: "Q-098",
    title: "Medusa 多头并行起草与 Tree Attention（树状注意力掩码）如何用一次前向同时验证多条候选词组合？",
    companies: ["综合面经冲刺", "腾讯"],
    topics: ["投机解码", "系统架构"],
    difficulty: "Hard",
    hint: "拆解两步：Top-1 主干后挂 K 个轻量 MLP Head 一次猜未来 K 个位置多候选 → 按笛卡尔路径剪枝拼成树，构造上三角形非对称 Causal Tree Mask 一次并发过 Verify。",
    tldr: "Medusa 在主干顶层微调多个轻量 Medusa Heads 并行产出未来各位置 Top-k 候选，再用稀疏树结构合并公共前缀并构造特定 Tree Attention Mask，让目标大模型仅用单次 Forward 就同步验证几十条分支路径。",
    answerPoints: [
      "多头并行免额外独立草稿模型：直接在目标 LLM 最后一个隐藏层后面并列挂载 `k` 个轻量残差 MLP Head，分别并行预测 `t+2, t+3, ..., t+k+1` 位置的多候选概率分布，省去维护独立小模型的权重管理成本。",
      "Cartesian 爆炸剪枝与树状构造：若 4 个头各取 Top-3 会有 `3⁴=81` 条路线，Medusa 通过离线校准各头准确度筛选高命中期望稀疏子树（通常压至 ~60 个节点），将多条树枝压扁拼成一维序列喂给大模型。",
      "Tree Attention Mask 核心巧思：普通 Causal Mask 是一条线性链，树状掩码则精准控制树中节点 `j` 只能 Attend 到它在树里的祖先节点与共享历史前缀，彻底隔离同层兄弟分支互看，单次前向验证全部树路并结合 Typical Acceptance 筛选最长有效前缀。"
    ],
    followUp: "为什么随着草稿分支数量增大，Medusa 的目标大模型 Verify 阶段算术强度会变化，什么时候树太大反而会让整体解码变慢？",
    relatedNoteSlug: "medusa-tree-attention",
    relatedNoteTitle: "Medusa 多头并行预测与 Tree Attention 掩码"
  },
  {
    id: "Q-099",
    title: "DeepSeek 提出的 MLA（Multi-head Latent Attention）是如何借助低秩潜向量压缩与矩阵吸收把 KV Cache 砍掉 90%+ 的？",
    companies: ["综合面经冲刺", "字节跳动", "阿里云"],
    topics: ["KV Cache", "系统架构"],
    difficulty: "System",
    hint: "区分压缩缓存 `c_KV`（极小潜向量）与推理期矩阵吸收公式 `W_UK` 并入 `W_Q`、`W_UV` 并入 `W_O`，以及为什么 RoPE 维度必须单独解耦（Decoupled RoPE）。",
    tldr: "MLA 把所有注意力头的 K、V 先压缩投射进一个共享低维潜向量 `c_KV`（仅存这一小串！）代替庞大完整 K/V 缓存；推理时巧妙利用矩阵结合律将上投影矩阵“吸收”进 Q 和 O 权重中，全程无需解压缩还原完整 KV！",
    answerPoints: [
      "低秩联合压缩源头降维：不再各自保存 `n_heads × d_head` 的庞大 K/V，而是先乘降维矩阵压缩为单一共享低维潜向量 `c_KV ∈ R^(d_c)`（例如 DeepSeek-V2/V3 中 `d_c = 512`，相当于每 Token 仅存极小压缩向量，KV Cache 直降 ~93% 比 MQA 还能保留强表征）。",
      "Inference 杀手锏——权重吸收（Matrix Absorption）：若推理时每步先把 `c_KV` 乘 `W_UK` 还原成所有头的 K，虽然省了显存却又增加了巨大 HBM 读取和计算；利用 `(q·W_Q)·(c_KV·W_UK)^T = q·(W_Q·W_UK^T)·c_KV^T`，在推理初始化直接离线把上投影 `W_UK` 合并吸收到 Query 权重、把 `W_UV` 合并吸收到 Output 权重，Decode 阶段直接在压缩低维空间算完 Attention！",
      "Decoupled RoPE 的必然妥协：因为位置编码 RoPE 的旋转矩阵依赖于位置 m，一旦夹在 `W_Q` 与 `W_UK^T` 中间就会破坏矩阵乘结合律导致无法合并吸收！因此 MLA 专门切分出一小段极窄的不参与压缩的独立键向量 `k_R` 单独做 RoPE 并拼在 `c_KV` 旁。"
    ],
    followUp: "做矩阵吸收把 `W_UK` 融进 `W_Q` 后，Query 每个头的维度瞬间从 `head_dim` 膨大成 `d_c = 512`，这对 Prefill 阶段反而有什么计算代价？vLLM/SGLang 怎么处理？"
  },
  {
    id: "Q-100",
    title: "什么是大模型服务的 Prefill-Decode（PD）分离架构？它解决了什么根本冲突，跨节点传输 KV Cache 有哪些工程优化？",
    companies: ["综合面经冲刺", "字节跳动", "阿里云"],
    topics: ["推理引擎", "系统架构"],
    difficulty: "System",
    hint: "分析 Prefill（Compute-bound，易抢占卡死 TTFT/ITL）与 Decode（Memory-bound，需要大 Batch 低 TPOT 与异构算力配比）的资源错配矛盾。",
    tldr: "把 Prefill 与 Decode 拆到两组物理节点独立弹性扩缩，彻底根除长文 Prefill 对在线 Decode 打字流畅度（ITL）的抢占毛刺，并允许双方按“计算卡 vs 大显存带宽卡”精准异构配比；关键难点在于亚秒级跨节点 KV Cache RDMA 零拷贝直传。",
    answerPoints: [
      "为什么不能混部在一起：Prefill 重算力（追求单请求快出首字 TTFT）、Decode 重显存容量与带宽（追求多并发高 Batch 稳住 TPOT）。混在同一卡跑时哪怕开 Chunked Prefill，突发几条 32K 长输入依然会剧烈推高共卡 Decode 用户的 ITL P99 抖动，且两者所需的并行策略（Prefill 偏 DP/TP，Decode 偏大 EP/大 Batch TP）也截然不同。",
      "PD 分离系统红利（DistServe / Mooncake）：Prefill 集群与 Decode 集群各自独立弹性扩缩容，甚至可以 Prefill 用高 FLOPS 算力卡、Decode 用高带宽大显存卡；Prefill 算完首字后立即把全层历史 KV Cache 移交给 Decode 节点接力。",
      "核心工程痛点与优化：跨机发送几百 MB~数 GB KV Cache 若经由 CPU TCP 转发必定超时卡死！工业界靠三招解决——① GPUDirect RDMA（Mooncake Transfer Engine 等）实现 GPU HBM 到远端 GPU HBM 绕开 CPU 零拷贝直传；② 结合 Prefix Caching 全局池提前跳过已存前缀块只发增量 Delta KV；③ Layer-wise 逐层流水异步发送（Prefill 算完第 1 层 KV 就立刻异步发给 Decode 节点，与后续层计算重叠隐藏）。"
    ],
    followUp: "在 MoE 超大模型（如 DeepSeek-R1 671B）线上部署 PD 分离时，为什么 Decode 实例往往不得不采用比 Prefill 大得多的跨机专家并行（EP=32/64）？"
  },
  {
    id: "Q-101",
    title: "PyTorch 2.x `torch.compile`（TorchDynamo + AOTAutograd + TorchInductor）完整编译链是如何自动提速的？什么情况下容易 Graph Break？",
    companies: ["综合面经冲刺", "小米"],
    topics: ["端侧 / 编译", "CUDA / 算子"],
    difficulty: "Hard",
    hint: "区分前端拦截 Python 字节码抓 FX 图（Dynamo）→ 提前生成前反向计算图（AOTAutograd）→ 后端自动生成融合 Triton Kernel 与 CUDAGraph Wrapper（Inductor）。",
    tldr: "`torch.compile` 在 Python Frame 求值期用 Dynamo 安全捕获 FX 子图，交由 AOTAutograd 提前展开反向图做统一显存与算子调度，再由 Inductor 吐出高度融合的 Triton GPU 内核；遇到动态控制流或 `.item()` 同步打印会触发 Graph Break 退回慢速解释。",
    answerPoints: [
      "三大核心组件流水线：① TorchDynamo（PEP 523 Frame Evaluation Hook 在运行时拦截 CPython 字节码提取连续无副作用 PyTorch FX 图，遇到不懂的 Python 语法安全断点回退普通解释并靠 Guard 检查缓存后续输入）；② AOTAutograd（提前追踪并物化前向 + 反向联合计算图，做统一 Activation 重算决定与无用中间变量剪枝）；③ TorchInductor（将整图算子降维为 Loop-level IR 自动融合生成高效 Triton Kernel，并在 `reduce-overhead` 模式下自动套上 CUDA Graph）。",
      "为什么经常比 Eager 模式快：自动把十几条分散的 Norm / RoPE / SiLU / Residual Eager 算子焊成 1–2 个 Triton Kernel，砍掉大量中间 HBM 读写与 CPU Launch 延迟。",
      "常见性能杀手 Graph Break：图内夹杂 `.item()` / `.numpy()` 强制设备同步、基于 Tensor 动态数值写 Python `if x.sum() > 0:` 分支、非标准第三方 C++ 扩展未注册 FakeTensor Meta 推导、或者频繁变化输入 Shape 触发不断重编译（Recompilation）。"
    ],
    followUp: "如何用 `TORCH_LOGS=\"graph_breaks,recompiles\"` 排查模型编译后性能不升反降的问题？如何用 Dynamic Shapes 避免每次换序列长度就重编译？"
  },
  {
    id: "Q-102",
    title: "C++ 高并发推理调度器中实现无锁环形队列（Lock-free Ring Buffer）时，为什么必须精确使用 `memory_order_acquire` 与 `release`？",
    companies: ["综合面经冲刺", "字节跳动", "腾讯"],
    topics: ["C++ / 系统", "推理引擎"],
    difficulty: "Hard",
    hint: "对比编译器/CPU 乱序执行（Store-Store / Load-Load Reordering），解释为何“写入槽位 payload”与“递增 `tail` 原子指针”不能用 `relaxed` 否则消费者读到半成品脏数据。",
    tldr: "就算单核不加锁原子递增下标是原子的，CPU 与编译器仍可能把“先写队列数据、后公布 tail 下标”乱序调换；用 `release` 写下标配 `acquire` 读下标能建立跨线程 Happens-Before 同步屏障，在保证正确性的同时避免全局 `seq_cst` 高昂栅栏惩罚。",
    answerPoints: [
      "单靠 `memory_order_relaxed` 的致命竞态：在 SPSC（单生产者单消费者）无锁环形队列里，生产者通常先往 `buf[idx]` 写入 Request 数据，再执行 `tail.store(next_idx)` 通知消费者；若使用 `relaxed`，现代弱内存序 CPU（如 ARM64 智驾/服务端芯片）及编译器完全可能重排指令导致 `tail` 先更新而 `buf[idx]` 还没写入完成，消费者立刻读到垃圾脏数据！",
      "Acquire-Release 配对黄金契约：生产者公布新数据时对 `tail` 用 **`std::memory_order_release`**（保证该原子写之前的所有普通内存读写绝不越过此屏障延后发布）；消费者读取 `tail` 用 **`std::memory_order_acquire`**（保证看到新 `tail` 后，后续读取 `buf[idx]` 绝不提前乱序偷跑），两者精准配对构建跨线程 Happens-Before 因果顺序。",
      "附加性能优化细节：环形队列的 `head_` 与 `tail_` 分属消费者和生产者高频修改，必须分别用 **`alignas(64)`** 隔离到不同 CPU Cache Line 上（否则触发惨烈 False Sharing），并预先缓存局部 `cached_head/tail` 减少跨核 L1 Cache 嗅探流量。"
    ],
    followUp: "相比默认的 `memory_order_seq_cst`（顺序一致性），Acquire-Release 在 x86-64 与 ARM64 CPU 上分别能省去什么底层汇编开销？"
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
  },
  {
    id: "nvidia-campus",
    company: "英伟达",
    role: "AI Infra 校招",
    round: "完整真题",
    category: "芯片厂",
    summary: "硬核 GPU 体系结构专场：SIMT 执行模型、Occupancy 与寄存器权衡、L1/L2 缓存、ILP、GEMM 8×8 分块及前缀和。",
    questionIds: ["Q-033", "Q-034", "Q-035", "Q-036", "Q-037", "Q-038", "Q-026"]
  },
  {
    id: "cambricon-intern",
    company: "寒武纪",
    role: "AI Infra 实习",
    round: "算子与量化面",
    category: "芯片厂",
    summary: "聚焦 W8A8 vs W4A16 量化流程与吞吐瓶颈、激活/权重 Outlier 治理，以及访存/算力/调度三层算子优化方法。",
    questionIds: ["Q-039", "Q-040", "Q-041", "Q-037"]
  },
  {
    id: "ideal-cloud-intern-1",
    company: "理想汽车",
    role: "云 AI Infra 实习",
    round: "一面真题",
    category: "智驾车企",
    summary: "覆盖深度学习归一化与梯度稳定原理、CUDA 算子底层优化，以及 CPU / GPU / NPU 异构硬件设计哲学对比。",
    questionIds: ["Q-043", "Q-041", "Q-042"]
  },
  {
    id: "nio-intern-123",
    company: "蔚来汽车",
    role: "AI Infra 实习",
    round: "一二三面汇总",
    category: "智驾车企",
    summary: "深挖 TensorRT vs OpenVINO 部署、TVM 图优化与 TIR 调度、Linux 多进程 IPC 与 C++ 智能指针工程实战。",
    questionIds: ["Q-044", "Q-045", "Q-046", "Q-047"]
  },
  {
    id: "xiaomi-intern-12",
    company: "小米",
    role: "AI Infra 实习",
    round: "一二面真题",
    category: "手机硬件",
    summary: "贯穿 FlashAttention Tiling、Ring vs Tree AllReduce、Transformer 算子构成、Double Buffer 与 C++/Python 底层内存模型。",
    questionIds: ["Q-048", "Q-049", "Q-050", "Q-017", "Q-023", "Q-028", "Q-035", "Q-047", "Q-051"]
  },
  {
    id: "oppo-intern-2",
    company: "OPPO",
    role: "AI Infra 实习",
    round: "二面真题",
    category: "手机硬件",
    summary: "聚焦 NHWC vs NCHW 布局、Shared Memory 关闭决策与越界排查、算子融合边界、CUDA Stream 异步并发及 TVM。",
    questionIds: ["Q-052", "Q-053", "Q-054", "Q-055", "Q-045"]
  },
  {
    id: "bytedance-cpp-1",
    company: "字节跳动",
    role: "C++ 基础专项",
    round: "一面真题",
    category: "C++ 专项",
    summary: "AI Infra 必过关 C++ 底层内功：vtable 虚表机制、结构体对齐规则、x86-64 函数压栈、进程内存区与 vector 布局。",
    questionIds: ["Q-003", "Q-056", "Q-057", "Q-058", "Q-059"]
  },
  {
    id: "zuxia-hpc-intern",
    company: "足下科技",
    role: "HPC / AI 芯片实习",
    round: "一二面实战面经",
    category: "学员面经",
    summary: "真实项目深挖：INT8 反量化 143× 加速排查、Register Spilling、RMSNorm Roofline、国产卡适配及 nsys/ncu 调优。",
    questionIds: ["Q-060", "Q-061", "Q-062", "Q-026", "Q-027", "Q-029", "Q-032", "Q-048"]
  },
  {
    id: "qingcheng-kernel-2",
    company: "清程极智",
    role: "Triton 算子与国产卡适配",
    round: "二面深度面经",
    category: "学员面经",
    summary: "架构师深度技术拷问：RoPE 复数旋转 CUDA 实现、算子融合同步、跨 SM 全局同步方案与时空维 GPU 优化框架。",
    questionIds: ["Q-063", "Q-054", "Q-064", "Q-065", "Q-066", "Q-022"]
  },
  {
    id: "shanghai-ailab-intern-2",
    company: "上海 AI 实验室",
    role: "AI Infra 实习",
    round: "二面真题",
    category: "国企研究院",
    summary: "深度考察五大算子融合形态与编译器实现、华为 MindSpore 图算融合，以及基于 SOL 指标的系统性 Kernel 调优闭环。",
    questionIds: ["Q-067", "Q-068", "Q-069", "Q-054"]
  },
  {
    id: "baai-infra-2",
    company: "智源研究院",
    role: "AI Infra",
    round: "二面真题",
    category: "国企研究院",
    summary: "聚焦推理引擎逻辑图/运行图/BFC 内存规划三要素、CUDA Reduce 四级优化链路以及 FlashAttention v1 到 v2 的四大革新。",
    questionIds: ["Q-070", "Q-071", "Q-072", "Q-008"]
  },
  {
    id: "phytium-campus-2",
    company: "飞腾",
    role: "AI Infra 校招",
    round: "二面真题",
    category: "其他名企",
    summary: "贯穿多进程与多线程 AI 工程选型、面向特定 Shape 超越 cuBLAS 的调优思路、C++ 编译链接流程及五大系统设计模式。",
    questionIds: ["Q-073", "Q-074", "Q-075", "Q-003", "Q-032", "Q-048"]
  },
  {
    id: "shopee-intern",
    company: "虾皮",
    role: "大模型与 RAG Infra 实习",
    round: "完整真题",
    category: "其他名企",
    summary: "围绕工业级 RAG 分层评估与 RAGAS、文档噪声/Loss Masking 训练策略、Packing vs 多轮对话、以及 KV Cache 公式推导。",
    questionIds: ["Q-076", "Q-077", "Q-078", "Q-079"]
  },
  {
    id: "huawei-infra",
    company: "华为",
    role: "AI Infra 校招",
    round: "分布式与训练专场",
    category: "互联网大厂",
    summary: "深挖 LAMB 大 Batch 信任比、Pipeline 并行各 Stage 显存不对称分析、T5 vs GPT-2 范式，以及万卡异步 Checkpoint 容错。",
    questionIds: ["Q-080", "Q-081", "Q-082", "Q-083", "Q-018"]
  },
  {
    id: "iflytek-campus",
    company: "科大讯飞",
    role: "飞星 AI Infra 校招",
    round: "FP8 专项面",
    category: "AI 独角兽",
    summary: "硬核 Hopper FP8 专题：H100 Transformer Engine 与 Delayed Scaling、E4M3 vs E5M2 精度范围解码及 FP8 KV Cache 核算。",
    questionIds: ["Q-084", "Q-085", "Q-086"]
  },
  {
    id: "sensetime-1",
    company: "商汤",
    role: "AI Infra",
    round: "一面真题",
    category: "AI 独角兽",
    summary: "拆解 `#pragma unroll` 权衡、cuBLAS vs CUTLASS vs 手写 Kernel 能力边界、Tensor Core MMA 原理以及 DFlash 块扩散投机解码。",
    questionIds: ["Q-087", "Q-088", "Q-089", "Q-090", "Q-037"]
  },
  {
    id: "metax-intern-1",
    company: "沐曦",
    role: "AI Infra 实习",
    round: "一面真题",
    category: "芯片厂",
    summary: "涵盖 CUDA 并行性 vs 并发性、C++ Lambda 仿函数与 move 捕获、TP 行列切分搭配、投机解码无损证明与连续批调度。",
    questionIds: ["Q-091", "Q-092", "Q-093", "Q-094", "Q-095", "Q-096"]
  },
  {
    id: "comprehensive-sprint-2",
    company: "综合面经冲刺",
    role: "AI Infra 进阶高频卷",
    round: "二期冲刺版",
    category: "高频冲刺",
    summary: "压轴高频深挖题库：DSpark 置信调度、Medusa 树注意力、DeepSeek MLA 矩阵吸收、PD 分离、`torch.compile` 与无锁队列。",
    questionIds: ["Q-097", "Q-098", "Q-099", "Q-100", "Q-101", "Q-102"]
  }
];

export const ALL_INTERVIEW_TOPICS = Array.from(
  new Set(INTERVIEW_QUESTIONS.flatMap((q) => q.topics))
);

export const ALL_INTERVIEW_COMPANIES = Array.from(
  new Set(INTERVIEW_QUESTIONS.flatMap((q) => q.companies))
);
