export default [
  {
    id: "minimax-h3-zero-mismatch-report",
    title: "verl-omni × RL-Kernel: Zero Train-Rollout Mismatch on MiniMax H3",
    outlet: "verl Blog",
    date: "Dec 25, 2026",
    published: "2026-12-25",
    byline: "RL-Kernel Team",
    url: "https://verl-project.github.io/posts/2026-12-25-rl-kernel-zero-mismatch-minimax-h3/",
    media: {
      src: "/assets/site-media/minimax-h3-report-cover.svg",
      width: 1200,
      height: 630,
      alt: "Matching training and rollout bit patterns illustrate zero mismatches over 100 MiniMax H3 training steps on H100 and B200.",
    },
    summary: "RL-Kernel uses the same sharded MiniMax H3 model for training and rollout in verl-omni. The two paths agreed bit for bit through 100 LoRA FlowGRPO steps on both Nvidia Hopper and Blackwell GPUs.",
    results: [
      "In each 100-step run, the trainer and rollout had zero log-probability gap. Their velocity predictions and transition means matched bit for bit at every stochastic denoising step.",
      "End-to-end median step time was within 3% of the stock recipe. Peak memory per GPU increased by 13.1 GiB on H100 and 11.8 GiB on B200.",
    ],
    contribution: {
      text: "I led the MiniMax H3 CUDA implementation and training–rollout consistency work, including distributed execution, the vLLM-Omni rollout binding, the verl-omni integration, and end-to-end validation.",
      creditUrl: "https://rl-align.github.io/RL-Kernel/blog/2026-12-23-rl-kernel-verl-omni-h3-zero-mismatch/#core-contributors-minimax-h3",
    },
  },
];
