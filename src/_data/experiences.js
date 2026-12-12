// Mentor profiles are linked directly; titles and affiliations are omitted to avoid ongoing upkeep.
export default [
  {
    id: "minimax-h3-cuda",
    title: "Bitwise Training–Rollout Consistency for Multimodal Models",
    date: "Dec 2026 - Now",
    type: "Core Maintainer · RL-Kernel",
    area: "",
    logos: [
      {
        src: "/assets/open-source/rl-kernel-horizontal.webp",
        width: 540,
        height: 169,
        alt: "RL-Kernel logo",
      },
    ],
    contributions: [
      "Led development of RL-Kernel’s MiniMax H3 CUDA stack, achieving bitwise rollout–recompute agreement and zero log-probability gap over 100 LoRA FlowGRPO steps on NVIDIA Hopper and Blackwell GPUs.",
    ],
  },
  {
    id: "robot-world-model",
    title: "Video World Model for Robot Dexterous Manipulation",
    date: "Apr 2026 - Now",
    type: "Research Internship",
    area: "embodied",
    logos: [
      {
        src: "/assets/institution_logo/Agile_Robots_logo.svg",
        width: 1024,
        height: 168,
        alt: "Agile Robots SE logo",
      },
    ],
    contributions: [
      "Developing a cross-embodiment video generation method that translates egocentric human demonstrations into robot-domain videos for downstream policy learning.",
    ],
    mentors: [
      {
        people: [
          {
            name: "Mahdi Mustapha Hamad",
            url: "https://scholar.google.com/citations?user=snIHZzcAAAAJ&hl=en",
          },
        ],
      },
    ],
  },
  {
    id: "human-motion-video-diffusion",
    title: "Human Motion Video Diffusion",
    date: "March 2026 - Now",
    type: "Master's Thesis",
    area: "generation",
    logos: [
      {
        src: "/assets/institution_logo/visual_computing_lab.svg",
        width: 1708,
        height: 468,
        alt: "TUM Visual Computing Lab logo",
      },
    ],
    contributions: [
      "Developing a camera-controlled video diffusion model for controllable synthesis of human motion and scene interactions across changing viewpoints.",
    ],
    mentors: [
      {
        people: [
          {
            name: "Yu Chi",
            url: "https://ychgoaround.github.io/",
          },
          {
            name: "Jiapeng Tang",
            url: "https://tangjiapeng.github.io/",
          },
          {
            name: "Matthias Nießner",
            url: "https://niessnerlab.org/members/matthias_niessner/profile.html",
          },
        ],
      },
    ],
  },
  {
    id: "human-head-avatar-animation",
    title: "Human Head Avatar Animation",
    date: "April 2025 - March 2026",
    type: "Research Internship",
    area: "generation",
    logos: [
      {
        src: "/assets/institution_logo/tum-visual-computing-trimmed.png",
        width: 1625,
        height: 352,
        alt: "TUM Visual Computing Lab logo",
      },
      {
        src: "/assets/institution_logo/toyota-europe.svg",
        width: 1100,
        height: 181,
        alt: "Toyota Motor Europe NV/SA logo",
      },
      {
        src: "/assets/institution_logo/woven-by-toyota.png",
        width: 480,
        height: 68,
        alt: "Woven by Toyota logo",
      },
    ],
    contributions: [
      'Led the development of <a href="#vids-publication">ViDS</a>, an identity-preserving video diffusion method for long-form portrait animation.',
      "ViDS ranked first on 8 of 13 VFHQ metrics, improving reenactment quality and identity preservation.",
    ],
    mentors: [
      {
        people: [
          {
            name: "Jiapeng Tang",
            url: "https://tangjiapeng.github.io/",
          },
          {
            name: "Matthias Nießner",
            url: "https://niessnerlab.org/members/matthias_niessner/profile.html",
          },
        ],
      },
    ],
  },
  {
    id: "dense-point-tracking",
    title: "Efficient Dense Point Tracking in Videos",
    date: "Aug 2024 - April 2025",
    type: "Research Internship",
    area: "perception",
    logos: [
      {
        src: "/assets/institution_logo/imfusion.png",
        width: 1340,
        height: 183,
        alt: "ImFusion logo",
      },
      {
        src: "/assets/institution_logo/tum_camp.png",
        width: 774,
        height: 435,
        alt: "TUM CAMP logo",
      },
    ],
    contributions: [
      'Implemented <a href="https://arxiv.org/abs/2504.09904">LiteTracker</a>’s online inference and EMA-flow initialization, and conducted low-latency tracking experiments.',
      "LiteTracker remained competitive on STIR and SuPer while running ~7× faster than its predecessor and 2× faster than prior state of the art.",
    ],
    mentors: [
      {
        people: [
          {
            name: "Mert Asim Karaoglu",
            url: "https://scholar.google.de/citations?hl=en&user=j2REtlAAAAAJ",
          },
        ],
      },
      {
        people: [
          {
            name: "Benjamin Busam",
            url: "https://www.asg.ed.tum.de/pf/team/benjamin-busam/",
          },
          {
            name: "Nassir Navab",
            url: "https://www.professoren.tum.de/en/navab-nassir",
          },
        ],
      },
      {
        people: [
          {
            name: "Alexander Ladikos",
            url: "https://scholar.google.de/citations?user=0fUQE3EAAAAJ&hl=en",
          },
        ],
      },
    ],
  },
  {
    id: "scene-decomposition",
    title: "3D Scene Decomposition",
    date: "Feb 2024 - Aug 2025",
    type: "Guided Research",
    area: "representation",
    logos: [
      {
        src: "/assets/institution_logo/oxford.png",
        width: 1180,
        height: 339,
        alt: "University of Oxford logo",
      },
      {
        src: "/assets/institution_logo/tum-di-lab.webp",
        width: 400,
        height: 100,
        alt: "TUM DI Lab logo",
      },
    ],
    contributions: [
      'Designed and evaluated <a href="https://openaccess.thecvf.com/content/ICCV2025W/E2E3D/html/Xia_CSG-Fusion_Consistent_Sparse-View_Gaussian_Splatting_via_Matching-based_Fusion_ICCVW_2025_paper.html">CSG-Fusion</a>; received Best Paper at ICCV Workshop E2E3D.',
      "Improved ScanNet++ PSNR by 2.8&nbsp;dB over Splatt3R at 90% overlap with ~124K fewer Gaussians, and demonstrated zero-shot generalization on DTU.",
    ],
    mentors: [
      {
        people: [
          {
            name: "Daniel Cremers",
            url: "https://cvg.cit.tum.de/members/cremers",
          },
          {
            name: "Yan Xia",
            url: "https://yan-xia.github.io/",
          },
        ],
      },
      {
        people: [
          {
            name: "Chuanxia Zheng",
            url: "https://chuanxiaz.com/",
          },
        ],
      },
    ],
  },
  {
    id: "large-scale-reconstruction",
    title: "Large Scale 3D Scene Reconstruction",
    date: "July 2023 - Sep 2023",
    type: "Research Assistant",
    area: "representation",
    logos: [
      {
        src: "/assets/institution_logo/zju.png",
        width: 1096,
        height: 316,
        alt: "Zhejiang University logo",
      },
    ],
    contributions: [
      "Contributed to the development and experimental evaluation of a large-scale 3D scene reconstruction pipeline.",
    ],
    mentors: [
      {
        people: [
          {
            name: "Yiyi Liao",
            url: "https://yiyiliao.github.io/",
          },
        ],
      },
    ],
  },
];
