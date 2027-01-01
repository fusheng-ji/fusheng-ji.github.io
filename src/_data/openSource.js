import { readFileSync, existsSync } from "node:fs";
import { validateSnapshot } from "../../scripts/lib/contributions.mjs";
import { contributionView } from "../../scripts/lib/contribution-view.mjs";
import { contributionPresentation } from "../../scripts/lib/contribution-presentation.mjs";
import contributionDetails from "./openSourceDetails.js";

const featured = (repository, number, description) => ({ repository, number, description });

// Visible outcomes, one or two plain sentences each: the problem or change, then
// the measured result. Test conditions and limits stay in openSourceDetails.js.
// Every PR listed here must also be in the selection below.
const highlight = (title, text, pullRequests = [], link = null) => ({ title, text, pullRequests, link });
const repositoryHighlights = {
  "RL-Align/RL-Kernel": [
    highlight("Zero-mismatch MiniMax H3 training.", "Led the CUDA implementation that runs training and rollout on the same sharded model. Log-probabilities stayed identical through 100 LoRA FlowGRPO steps on H100 and B200.",
      [], { label: "Report", url: "/#minimax-h3-zero-mismatch-report" }),
    highlight("Faster H3 rollout.", "Cut a 768p video rollout from 48.9 s to 25.0 s on four H100s, with byte-identical output.", [1064]),
    highlight("Kimi K3.1 at full size.", "Ran 10 LoRA updates of the 93-layer model on 32 B200s with 0 mismatched tokens out of 11.2 million. Rollout takes 1.19× the native time.",
      [1062], { label: "Cost report", url: "https://github.com/RL-Align/RL-Kernel/pull/1063" }),
    highlight("Leaner log-probability gradients.", "Reduced peak memory from 46.4 to 9.3 GiB and halved the time of the previous implementation in a 32K-token B200 test.", [495]),
  ],
  "verl-project/verl-omni": [
    highlight("Zero-mismatch H3 recipe.", "Contributed the example that trains MiniMax H3 with RL-Kernel, without changing verl-omni’s own code.", [1201]),
    highlight("Faster Wan training.", "Enabled matching cuDNN attention in the trainer and rollout. A DanceGRPO step takes 29% less time on B200 at the recipe’s video size.", [1234]),
    highlight("Wrong-prompt fix.", "With prompt caching on, H3 requests could reuse another prompt’s features. Each prompt now has its own cache entry.", [1233]),
  ],
  "Dao-AILab/flash-attention": [
    highlight("NaN-safe KV cache.", "Leftover values in unused cache slots could turn attention outputs into NaN on Blackwell GPUs. Loads now stop at the sequence length.", [2983]),
    highlight("Cache-friendly scheduling.", "Adapted a tile order that averages 1.04× faster over 180 B200 test shapes; 42 of them get slower.", [2976]),
  ],
  "hao-ai-lab/FastVideo": [
    highlight("Faster sparse attention.", "Fused the scatter and layout steps into one GPU kernel. Wan2.1-14B generates 1.155× faster on one B200, with identical frames.", [1900]),
    highlight("Faster quantization-aware training.", "New attention tiling cuts a Wan2.1-1.3B training step by 10.9% on two B200s, with identical gradients.", [1899]),
    highlight("Lower training memory.", "Freed 21 GiB that an unused text encoder kept allocated.", [2058]),
    highlight("MAGI-2 Preview.", "Native text- and image-to-video with stereo audio. Generates 10-second clips with the 540p preset on two B200s.", [2139, 2140]),
  ],
  "sgl-project/sglang": [
    highlight("Safe cache reuse.", "With TeaCache, a second Wan request could crash or hang. Repeated requests now match a fresh run bit for bit. Failed MiniMax H3 requests also return their cache slots.", [42422, 44806]),
    highlight("Consistent multi-GPU attention.", "In exact mode, attention split across GPUs now gives the same bits as the unsplit kernel.", [43242]),
    highlight("Ovis-Image 7B.", "Native serving through the OpenAI-compatible API, with tensor and sequence parallelism.", [52100, 52101]),
  ],
  "xdit-project/xDiT": [
    highlight("Wan slowdown fixed.", "Traced a 9% gap to stock Diffusers to one missing memory-layout call. The fix closes the gap and cuts two-GPU latency by 6–7%, with identical output.", [861]),
    highlight("Correct output at uneven sizes.", "Sequences that do not divide evenly across GPUs used to change the image. Tested Z-Image, Cosmos3, Qwen-Image, and LingBot-Video cases now match one GPU.", [851]),
    highlight("Parallel modes that work together.", "Data parallelism now combines with sequence parallelism and parallel VAE decoding in legacy pipelines.", [902]),
  ],
  "modelscope/DiffSynth-Studio": [
    highlight("Working VAE tiling for Qwen-Image.", "The tiled option was silently ignored. It now cuts decode memory from 8.5 to 2.4 GiB at 2048×2048, with no visible seams.", [1720]),
  ],
  "vllm-project/vllm-omni": [
    highlight("One bad request no longer stops the engine.", "Failed requests are cleaned up and later ones keep running.", [8450]),
    highlight("Correct Wan VAE encoding.", "The fused encoder now matches the standard one. Six failing precision tests pass.", [9321]),
    highlight("Separate guidance caches.", "Conditional and unconditional passes no longer share TeaCache state.", [8475]),
  ],
};

// Concise project descriptions grounded in the upstream README; contribution
// highlights above describe Wenbo's own work separately.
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
  "verl-project/verl-omni": {
    text: "An RL training framework for diffusion and omni-modal models.",
    source: "https://github.com/verl-project/verl-omni",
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
  featured("RL-Align/RL-Kernel", 1062, "Run 10 strict LoRA updates of the full Kimi K3.1 model on 32 B200s; all 11,226,003 compared tokens have bit-identical training and rollout log-probabilities."),
  featured("RL-Align/RL-Kernel", 495, "Implement memory-efficient CUDA log-probability backward: BF16 32768×151936 peak memory drops from 46.37 to 9.27 GiB and median time from 57.1 to 27.2 ms on B200 versus the previous backward."),
  featured("verl-project/verl-omni", 1201, "Add the MiniMax H3 LoRA FlowGRPO example that runs the actor and rollout on RL-Kernel; log-probabilities match at all 100 steps on H100 and B200."),
  featured("verl-project/verl-omni", 1234, "Allow cuDNN attention as a matched actor and rollout pair; a Wan2.1-1.3B DanceGRPO step takes 29% less time on two B200s at the recipe size."),
  featured("verl-project/verl-omni", 1233, "Key the MiniMax H3 prompt cache on token IDs; requests with another prompt's features fall from 57 of 64 to 0 of 64 in the FlowGRPO test."),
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
  if (configurationOnly) return { selection, contributionDetails, repositoryHighlights, repositoryIntros, repositoryMedia, seedSnapshot, cachePath };
  const snapshot = readSnapshot();
  const view = contributionPresentation(contributionView(snapshot, selection, repositoryHighlights), contributionDetails);
  return {
    selection, contributionDetails, repositoryHighlights, repositoryIntros, repositoryMedia, snapshot,
    ...view,
  };
}
