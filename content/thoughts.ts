export type ThoughtCategory =
  | "Kernel"
  | "Inference"
  | "Distributed"
  | "Hardware"
  | "Paper";

export interface ThoughtItem {
  id: string;
  date: string;
  category: ThoughtCategory;
  title: string;
  content: string;
  snippet?: string;
}

export const THOUGHTS: ThoughtItem[] = [
  {
    id: "t-01",
    date: "2026-11-24",
    category: "Inference",
    title: "Prefill 与 Decode 的本质矛盾不是算力，而是算术强度分裂",
    content:
      "在同一个连续批处理（Continuous Batching）队列里，Prefill 处于高 Arithmetic Intensity 的 Compute-bound 区间，而 Decode 几乎完全受限于 HBM 带宽。把两者强行塞进同一批张量核心，本质上是在让 989 TFLOPS 的 Tensor Core 干着内存搬运工的活。PD 分离（Disaggregated Prefill-Decode）之所以成为大集群标配，正是为了解除这两种硬件瓶颈的互相绑架。",
    snippet: "I_decode ≈ 2 · batch / sizeof(dtype) FLOP/Byte",
  },
  {
    id: "t-02",
    date: "2026-11-18",
    category: "Kernel",
    title: "写 Triton Kernel 时最容易忽略的 L2 Cache Swizzling",
    content:
      "做矩阵分块（Tiling）时，如果按简单的行主序把 Program ID 映射到输出块 (pid_m, pid_n)，相邻的 SM 会同时冲向同一条 B 矩阵的列而导致 L2 命中率雪崩。按 GROUP_SIZE_M 做二维 Swizzle 重排之后，同一波并发线程块共享的权重片能在 L2 Cache 里复用到极致，实测矩阵乘可以白捡 12%–18% 的吞吐。",
    snippet: "pid_m = group_id * GROUP_M + (pid % group_size)",
  },
  {
    id: "t-03",
    date: "2026-11-11",
    category: "Hardware",
    title: "Blackwell 的 FP4 与微缩放（Microscaling）改变的是权重的搬运经济学",
    content:
      "很多人盯着 NVFP4 的 2x 峰值算力提升，但真正救命的是它把权重体积再砍一半。当模型权重从 BF16 压缩到 FP4（带每 16 个元素的 E4M3 Scale），Decode 阶段单步读取整模型的时间直接降到四分之一——即便 Tensor Core 算力不变，单卡吞吐上限也会被显存带宽红利推高一大截。",
  },
  {
    id: "t-04",
    date: "2026-11-04",
    category: "Distributed",
    title: "为什么 All-to-All 在 MoE 场景比 AllReduce 更考验拓扑感知",
    content:
      "AllReduce 是规整的 Ring 或 Tree 规约，流量均匀可控；而 MoE 的 Token Dispatch 是高度倾斜的 All-to-All。一旦出现少数热门专家（Hot Experts），机内 NVLink 与跨机 InfiniBand 的带宽落差（900 GB/s vs 50 GB/s）会立刻把尾部延迟拉爆。DeepEP 这种针对 NVLink/RDMA 分层设计的双路径通信核，才是 MoE 扩展性的核心护城河。",
    snippet: "NVLink 4.0 (900 GB/s) >> NDR IB (50 GB/s/NIC)",
  },
  {
    id: "t-05",
    date: "2026-10-27",
    category: "Paper",
    title: "重读 FlashAttention-3：异步 TMA 与 WGMMA 流水线的精妙之处",
    content:
      "Hopper 架构引入了 TMA（Tensor Memory Accelerator）和异步 WGMMA，使得数据搬运和矩阵乘不再强绑定在同一个 Warp 的寄存器周期里。FA3 用 Producer-Consumer Warp Specialization，让一部分 Warp 专职喂数据、另一部分专职做 MMA 与 Softmax，把过去串行的指数计算彻底藏进了下一个 Tile 的矩阵乘阴影里。",
  },
  {
    id: "t-06",
    date: "2026-10-19",
    category: "Inference",
    title: "Prefix Caching 的命中率瓶颈往往不在算法，而在 Prompt 工程",
    content:
      "SGLang 的 RadixAttention 可以把共享前缀的 KV Cache 复用做到 O(1) 检索，但工程落地时经常发现命中率惨不忍睹——原因只是上游业务把动态时间戳或 user_id 拼在了 System Prompt 最开头。把变量统一后置、保持前缀字节级稳定，往往比调任何推理参数都管用。",
  },
  {
    id: "t-07",
    date: "2026-10-08",
    category: "Kernel",
    title: "CUDA Graph 捕获不是银弹：动态 Shape 下的 Padding 权衡",
    content:
      "开 CUDA Graph 能干掉每步 Decode 几十微秒的 Python/Driver Launch Overhead，但代价是输入张量地址与尺寸必须静态化。工程里最稳妥的做法是按 2 的幂次或固定桶（Buckets: 1, 2, 4, 8, 16, 32...）预捕获一组 Graph，用不到 5% 的 Pad 算力浪费换取完全确定性的尾延迟。",
  },
];
