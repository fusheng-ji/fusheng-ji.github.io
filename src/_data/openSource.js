import { readFileSync, existsSync } from "node:fs";
import { validateSnapshot } from "../../scripts/lib/contributions.mjs";
import { contributionView } from "../../scripts/lib/contribution-view.mjs";
import { contributionPresentation } from "../../scripts/lib/contribution-presentation.mjs";
import contributionDetails from "./openSourceDetails.js";

const featured = (repository, number, description) => ({ repository, number, description });

const repositorySummaries = {
  "sgl-project/sglang": "Native Ovis-Image serving, tensor- and sequence-parallel numerical consistency, and request-local cache recovery.",
  "Dao-AILab/flash-attention": "SM100 attention scheduling and NaN-safe KV-cache loads.",
  "modelscope/DiffSynth-Studio": "Memory-efficient tiled Qwen-Image VAE encoding and decoding for high-resolution generation.",
  "vllm-project/vllm-omni": "Wan VAE encoder parity, CFG-aware TeaCache isolation, and request-failure recovery for diffusion serving.",
  "hao-ai-lab/FastVideo": "Native MAGI-2 audio-video inference, Triton attention and layout optimizations, and GPU memory reclamation during training.",
  "xdit-project/xDiT": "Wan tensor-layout optimization, sequence-parallel numerical consistency, and distributed VAE coordination.",
  "RL-Align/RL-Kernel": "Bitwise MiniMax H3 video and image rollout, distributed Kimi K3.1 log-probability replay, shared Megatron/vLLM MoE arithmetic, and bounded-memory log-probability gradients.",
};

// Concise project descriptions grounded in the upstream README; contribution
// summaries above describe Wenbo's own work separately.
const repositoryIntros = {
  "sgl-project/sglang": {
    text: "An inference and serving framework for large language, vision-language, and diffusion models.",
    source: "https://github.com/sgl-project/sglang",
  },
  "Dao-AILab/flash-attention": {
    text: "GPU attention kernels that accelerate exact attention while reducing memory use.",
    source: "https://github.com/Dao-AILab/flash-attention",
  },
  "modelscope/DiffSynth-Studio": {
    text: "A diffusion model engine for image, video, and audio generation, with support for inference and training.",
    source: "https://github.com/modelscope/DiffSynth-Studio",
  },
  "vllm-project/vllm-omni": {
    text: "A serving framework for multimodal generation across text, images, audio, and video.",
    source: "https://github.com/vllm-project/vllm-omni",
  },
  "hao-ai-lab/FastVideo": {
    text: "An inference and post-training framework for accelerating video generation.",
    source: "https://github.com/hao-ai-lab/FastVideo",
  },
  "xdit-project/xDiT": {
    text: "A distributed inference engine that scales diffusion transformers across multiple GPUs.",
    source: "https://github.com/xdit-project/xDiT",
  },
  "RL-Align/RL-Kernel": {
    text: "RL post-training infrastructure with deterministic operators for consistent computation across training and rollout engines.",
    source: "https://github.com/RL-Align/RL-Kernel",
    role: "Core Maintainer",
  },
};

// Selection order expresses editorial priority within a repository. Sync only
// refreshes metadata; new PRs need a technical review before joining this list.
const selection = [
  featured("sgl-project/sglang", 52100, "Serve Ovis-Image 7B through the native pipeline; pass real-checkpoint HTTP tests on one B200 and match the pinned Diffusers trajectory bit-for-bit in the single-GPU exact tier."),
  featured("sgl-project/sglang", 52101, "Use FP32 TP reductions and preserve the attention kernel across shards; keep four-B200 Ovis-Image replay within single-GPU BF16 control error."),
  featured("sgl-project/sglang", 43242, "Correct head-shard-dependent SDPA reductions; restore bit-identical attention in tested exact-tier, two-B200 sequence-parallel cases."),
  featured("sgl-project/sglang", 44806, "Return reserved MiniMax H3 AdaLN cache slots on preparation errors; a normal request succeeds after an injected failure on a two-B200 server."),
  featured("sgl-project/sglang", 42422, "Isolate TeaCache by CFG branch and reset request state; reused Wan instances match fresh execution bit-for-bit on one and two B200s."),
  featured("Dao-AILab/flash-attention", 2983, "Bound TMA zero-fill by sequence length to prevent NaN contamination in SM100 KV-cache loads; 146 GPU regression cases pass."),
  featured("Dao-AILab/flash-attention", 2976, "Integrate co-authored CLC L2 swizzling with STATIC 2CTA compatibility; 1.039× geomean speedup over 180 B200 1CTA/CLC shapes."),
  featured("modelscope/DiffSynth-Studio", 1720, "Enable overlapping QwenImageVAE tiling: isolated 2048² BF16 encode/decode peaks fall from 7.77/8.53 to 2.15/2.43 GiB on one B200."),
  featured("vllm-project/vllm-omni", 9321, "Restore fused Wan VAE encoder parity with the unfused path for channels-last inputs; the B200 run passes all 449 tests, including six baseline failures."),
  featured("vllm-project/vllm-omni", 8475, "Separate conditional and unconditional TeaCache state through a shared CFG context, preventing cross-branch cache contamination."),
  featured("vllm-project/vllm-omni", 8450, "Isolate request failures and abort partially submitted batches while keeping a healthy inference engine available for subsequent requests."),
  featured("hao-ai-lab/FastVideo", 2139, "Port MAGI-2 Preview natively to FastVideo; generate 10 seconds of video with stereo audio at full weights on two B200s."),
  featured("hao-ai-lab/FastVideo", 2140, "Extend MAGI-2 to reference-image-conditioned video and audio; match the release on tested conditioning boundaries and run a full-weight 540p-preset sample on two B200s."),
  featured("hao-ai-lab/FastVideo", 1900, "Fuse VSA64 scatter and layout transforms in Triton: Wan2.1-14B 50-step inference runs 1.155×/1.145× faster on one/two B200s, with bitwise-equal outputs."),
  featured("hao-ai-lab/FastVideo", 1899, "Optimize SM100 Attn-QAT tiling; a fixed-batch Wan2.1-1.3B training step takes 10.9% less time on two B200s, preserving outputs and gradients bit-for-bit."),
  featured("hao-ai-lab/FastVideo", 2058, "Reclaim the negative-prompt encoder after encoding, releasing 21.16 GiB of allocated GPU memory in a Wan2.1-1.3B training run on DGX Spark."),
  featured("xdit-project/xDiT", 861, "Restore contiguous Wan patch embeddings: two-B200 Ulysses/Ring inference latency falls 6.3%/7.0% for Wan1.3B, with bit-identical outputs."),
  featured("xdit-project/xDiT", 851, "Track valid tokens through sequence-parallel padding and joint attention; recover reference outputs across tested diffusion models on an eight-B200 node."),
  featured("xdit-project/xDiT", 902, "Coordinate data-parallel prompt sharding, output-owner ranks, and parallel VAE decoding; validate combined parallel configurations on an eight-B200 node."),
  featured("RL-Align/RL-Kernel", 1064, "Enable QuACK GEMMs for MiniMax H3 on Hopper: median 768p rollout latency falls from 48.85 s to 25.00 s versus Triton on four H100s, with matching replay digests."),
  featured("RL-Align/RL-Kernel", 1072, "Run MiniMax H3 Image with deterministic FlashAttention 4; strict rollout and replay pass the end-to-end gates across Diffusers, SGLang, and vLLM-Omni on H100 and B200."),
  featured("RL-Align/RL-Kernel", 1080, "Bind Megatron training to the strict MoE layer shared with vLLM; H100 layer digests match across environments and Megatron/Miles routing replay passes."),
  featured("RL-Align/RL-Kernel", 1041, "Check full-checkpoint Kimi K3.1 selected-token log-probabilities across qualified layouts on 16 and 32 B200s against a streamed single-GPU reference."),
  featured("RL-Align/RL-Kernel", 495, "Implement memory-efficient CUDA log-probability backward: BF16 32768×151936 peak memory drops from 46.37 to 9.27 GiB on B200, trading throughput for memory."),
];

const cachePath = new URL("../../.cache/contributions.json", import.meta.url);
const seedSnapshot = JSON.parse(readFileSync(new URL("./open-source-snapshot.json", import.meta.url), "utf8"));
const repositoryMedia = JSON.parse(readFileSync(new URL("../../public/assets/open-source/manifest.json", import.meta.url), "utf8"));

function readSnapshot() {
  if (existsSync(cachePath)) {
    try {
      return validateSnapshot(JSON.parse(readFileSync(cachePath, "utf8")), selection);
    } catch (error) {
      console.warn(`Ignoring invalid contribution cache: ${error.message}`);
    }
  }
  return validateSnapshot(seedSnapshot, selection);
}

export default function ({ configurationOnly = false } = {}) {
  if (configurationOnly) return { selection, contributionDetails, repositorySummaries, repositoryIntros, repositoryMedia, seedSnapshot, cachePath };
  const snapshot = readSnapshot();
  const view = contributionPresentation(contributionView(snapshot, selection, repositorySummaries), contributionDetails);
  return {
    selection, contributionDetails, repositoryIntros, repositoryMedia, snapshot,
    ...view,
  };
}
