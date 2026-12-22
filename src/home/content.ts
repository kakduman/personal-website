// src/home/content.ts
//
// The homepage copy. Koray approved this wording on 2026-11-25; render every
// string verbatim and do not reword, shorten or add to it without asking him.

export interface ApprovedLink {
  /** Passed to registerProjectButtonClick (Project Explorer badge). */
  badgeId: string;
  label: string;
  href: string;
}

export interface ApprovedProject {
  id: string;
  title: string;
  date: string;
  /** One plain sentence saying what it is. */
  blurb: string;
  /** The rest of the description. */
  body: string;
  /** A last sentence of the description that contains an ordinary inline link. */
  bodyCredit?: { before: string; link: { label: string; href: string }; after: string };
  links: ApprovedLink[];
  /** Only the four featured projects have a screenshot. */
  image?: { src: string; width: number; height: number; alt: string };
}

export interface ApprovedExperience {
  title: string;
  company: string;
  duration: string;
  detail?: string;
}

export const person = {
  name: 'Koray Akduman',
  role: 'Software Engineer',
  photo: '/assets/selfie.png',
  photoAlt: 'Koray Akduman',
  linkedin: 'https://www.linkedin.com/in/korayakduman/',
  github: 'https://github.com/kakduman',
};

// One paragraph, concatenated in order, then the easter-egg line as a second.
// Only the Birdflop sentence differs from the original site.
export const about = {
  heading: 'About Me',
  beforeBirdflopLink:
    "Hi, I'm Koray. I'm a software engineer at Roblox on the Observability + AI team. I also run ",
  birdflopLink: { label: 'Birdflop', href: 'https://www.birdflop.com/' },
  afterBirdflopLink:
    ', a 501(c)(3) nonprofit that gets people curious about computers through affordable server hosting and, more recently, CS Room, a free coding classroom that runs in the browser. I graduated from Yale with a B.S. in computer science and a passion for machine learning and open-source software. I also love mulling cider and ',
  zeugmaLinked: 'over the best zeugmas',
  afterZeugma: '.',
  easterEggs: 'This website has a few easter eggs. Can you find them all?',
  zeugmaTipTitle: "Why's this funny?",
  zeugmaTipBody:
    'A zeugma ("ZOOG-muh") is a sentence that uses a word in two different meanings. In this case, "mulling" cider and "mulling over" zeugmas is in itself a zeugma, simultaneously making it a pun. Also, "zeugma" looks and sounds funny.',
  viewProjects: 'View Projects',
  celebrate: 'Celebrate',
};

// In display order. Titles, companies and dates are the original site's, except
// the Birdflop title and the added teaching role.
export const experiences: ApprovedExperience[] = [
  {
    title: 'Software Engineer (Observability + AI)',
    company: 'Roblox',
    duration: 'Jul. 2025 - Present',
  },
  {
    title: 'Executive Director',
    company: 'Birdflop, 501(c)(3)',
    duration: 'Oct. 2018 - Present',
    detail: 'Hosting, free tools, and now CS Room.',
  },
  {
    title: 'Undergraduate Researcher',
    company: 'Yale Department of Computer Science (van Dijk Lab)',
    duration: 'Mar. 2023 - Jan. 2025',
  },
  {
    title: 'Teaching Assistant, Creative Embedded Systems (CPSC 334)',
    company: 'Yale University',
    duration: 'Aug. 2024 - Dec. 2024',
    detail: 'The only undergraduate learning assistant: Raspberry Pis, ESP32s, C++ and circuits.',
  },
  {
    title: 'Software Engineer Intern (Infrastructure > Observability)',
    company: 'Roblox',
    duration: 'May 2024 - Aug. 2024',
  },
  {
    title: 'Undergraduate Learning Assistant (CPSC 365: Algorithms)',
    company: 'Yale University',
    duration: 'Feb. 2024 - May 2024',
  },
  {
    title: 'Research Fellow (Computational Biology > Machine Learning)',
    company: 'Rethink Priorities / Existential Risk Alliance (ERA)',
    duration: 'Jul 2023 - Aug 2023',
    detail:
      'Featurized 200,000+ engineered DNA sequences and built models that put the right lab of origin in the top 10 of 2,100 labs 92% of the time.',
  },
  {
    title: 'Undergraduate Researcher',
    company: 'Yale School of Medicine (Ring Lab)',
    duration: 'Feb. 2022 - Mar. 2023',
    detail: 'Profiled patient autoantibodies against 6,000 targets in the human exoproteome.',
  },
];

export const projectsHeading = 'Selected Projects';

// The projects to lead with, each with a screenshot. Interchange is in the arcade
// instead (his call, 2026-11-28).
export const featured: ApprovedProject[] = [
  {
    id: 'csroom',
    title: 'CS Room',
    date: 'July 2025 - Present',
    blurb: 'A free coding classroom that runs in the browser.',
    body:
      'Every student gets their own Linux container with an editor, a terminal and a public web address for whatever they build. Teachers post assignments, autograde them with their own tests, and can open any student’s code to help live. Nothing to install, Chromebooks included.',
    bodyCredit: {
      before: 'Run as a project by ',
      link: { label: 'Birdflop', href: 'https://birdflop.org/' },
      after: '.',
    },
    links: [
      { badgeId: 'csroom-site', label: 'Open csroom.org', href: 'https://csroom.org' },
      { badgeId: 'birdflop-org', label: 'About Birdflop 501(c)(3)', href: 'https://birdflop.org/' },
    ],
    image: {
      src: '/assets/projects/csroom.jpg',
      width: 1440,
      height: 900,
      alt: 'The CS Room home page with a code editor showing a Fibonacci function',
    },
  },
  {
    id: 'sf-trace',
    title: 'SF-TRACE',
    date: 'October 2026',
    blurb: 'An open model of who rides what in San Francisco, and why.',
    body:
      'The San Francisco Transit Ridership And Choice Estimator is a tour-based travel model of the city that runs entirely in your browser. It estimates ridership on every route, checks itself against passenger counts, and lets you build and run your own scenarios. Its accuracy is comparable with SFCTA\u2019s proprietary SF-CHAMP 3.',
    links: [
      { badgeId: 'sf-trace-app', label: 'Run the model', href: 'https://kakduman.github.io/sf-trace/' },
      { badgeId: 'sf-trace-method', label: 'Read the method', href: 'https://kakduman.github.io/sf-trace/method/' },
      { badgeId: 'sf-trace-github', label: 'Source on GitHub', href: 'https://github.com/kakduman/sf-trace' },
    ],
    image: {
      src: '/assets/projects/sf-trace.jpg',
      width: 1440,
      height: 900,
      alt: 'The SF-TRACE app: a map of San Francisco with routes drawn by ridership',
    },
  },
  {
    id: 'birdflop',
    title: 'Birdflop',
    date: 'August 2020 - Present',
    blurb: 'A nonprofit server host.',
    body:
      'Birdflop is a 501(c)(3) that promotes interest in technology and computer science through affordable hosting and free tools. I rack, configure and debug the bare-metal Debian servers behind it (over 1 TB of memory, 100 TB of storage and 250 CPUs) and lead the open-source software around it.',
    links: [
      { badgeId: 'birdflop-site', label: 'Visit birdflop.com', href: 'https://birdflop.com/' },
      { badgeId: 'birdflop-org', label: 'About the nonprofit', href: 'https://birdflop.org/' },
      { badgeId: 'birdflop-github', label: 'Website source', href: 'https://github.com/birdflop/web' },
    ],
    image: {
      src: '/assets/projects/birdflop.jpg',
      width: 1440,
      height: 900,
      alt: 'The Birdflop home page',
    },
  },
];

// The rest, newest first.
export const others: ApprovedProject[] = [
  {
    id: 'surgical-ergonomics',
    title: 'Deep learning-enhanced 3D modeling for surgical ergonomics',
    date: 'May 2025',
    blurb: 'Senior thesis: surgeon posture in 3D from a single ordinary camera.',
    body:
      'Depth Anything V2 for depth, a fine-tuned SegFormer for segmentation, RANSAC calibration to recover real-world scale, then watertight meshes and curvature-based posture scores.',
    links: [{ badgeId: 'surgical-ergonomics', label: 'Paper and code', href: 'https://github.com/kakduman/modeling-surgical-ergonomics/blob/main/Final_Report.pdf' }],
  },
  {
    id: 'traffic-gnn',
    title: 'Traffic flow prediction with graph neural networks',
    date: 'December 2024',
    blurb: 'Does a road network need real distances, or just correlations?',
    body:
      'Compared DCRNNs trained on distance-based and correlation-based graphs of Los Angeles traffic sensors. Distance wins for forecasting; correlation still captures useful spatial structure.',
    links: [{ badgeId: 'traffic-gnn', label: 'Paper and code', href: 'https://github.com/kakduman/dcrnn-distance-correlation/blob/main/Yale_CPSC_483_583__Deep_Learning_on_Graph_Structured_Data__Fall_2024_.pdf' }],
  },
  {
    id: 'performance-dataset',
    title: 'Birdflop Performance Dataset',
    date: 'November 2024',
    blurb: '7,661 anonymized Minecraft server profiles, published for research.',
    body:
      'Spark profiles collected through Birdflop’s free analysis tools, with IPs, names, tokens and rare plugins redacted.',
    links: [{ badgeId: 'performance-dataset', label: 'Dataset', href: 'https://github.com/birdflop/performance-dataset' }],
  },
  {
    id: 'yuttle',
    title: 'A better Yale shuttle tracker',
    date: 'May 2024',
    blurb: 'A neural net that predicts shuttle arrivals better than the official app.',
    body:
      'Scraped the campus shuttle feed every ten seconds for weeks, rebuilt the stop data the app gets wrong, and trained models on it.',
    links: [{ badgeId: 'yuttle', label: 'Code', href: 'https://github.com/kakduman/yuttle-tracker' }],
  },
  {
    id: 'ngram-language',
    title: 'Language families from character n-grams',
    date: 'March 2024',
    blurb: 'An unsupervised model that rediscovers "Romance" and "West Germanic" on its own.',
    body:
      'Character n-gram vectors, k-means and UMAP are enough to group languages into their recognized families and to trace some of their history backwards.',
    links: [{ badgeId: 'ngram-language', label: 'Writeup and code', href: 'https://github.com/kakduman/n-gram-language-classification/blob/main/results.ipynb' }],
  },
  {
    id: 'sir-stabby',
    title: 'Sir Stabby’s Perpetual Motion Machine',
    date: 'December 2023',
    blurb: 'An embedded-systems class project with voice FFTs, ESP32s, servos and two-way wireless.',
    body: 'Python and C++.',
    links: [{ badgeId: 'sir-stabby', label: 'GitHub', href: 'https://github.com/AddisonGoolsbee/sir-stabbys-torture-device' }],
  },
  {
    id: 'death-machine',
    title: 'Peter Scottsen’s Death Machine',
    date: 'November 2023',
    blurb: 'Befriend a murderous AI over a terminal while its windshield wipers swipe at your fingers.',
    body:
      'A physical game: get the hidden friendship score to 100 and hold the power sensor before it cracks the launch codes.',
    links: [{ badgeId: 'death-machine', label: 'GitHub', href: 'https://github.com/kakduman/peter-scottsens-death-machine' }],
  },
  {
    id: 'long-covid',
    title: 'Distinguishing features of long COVID identified through immune profiling',
    date: 'Nature, September 2023',
    blurb: 'Co-author, published in Nature.',
    body:
      'A cross-sectional study using multidimensional immune phenotyping and unbiased machine learning to find what sets long COVID apart. Low cortisol turned out to be the single strongest predictor.',
    links: [{ badgeId: 'long-covid', label: 'Read the paper', href: 'https://www.nature.com/articles/s41586-023-06651-y' }],
  },
  {
    id: 'botflop',
    title: 'Botflop',
    date: 'January 2021 - July 2023',
    blurb: 'A Discord bot that reads a lagging Minecraft server’s timings report and says what to fix.',
    body: 'Open source. It has helped 300,000+ people in 2,100+ Discord servers.',
    links: [{ badgeId: 'botflop', label: 'GitHub', href: 'https://github.com/birdflop/botflop' }],
  },
  {
    id: 'binflop',
    title: 'Binflop',
    date: 'February 2021 - July 2021',
    blurb: 'A fork of hastebin that fixes its copy-paste and line-number bugs and never expires a paste.',
    body: 'Adds a "Hide IPs" toggle and a larger REST API.',
    links: [{ badgeId: 'binflop', label: 'Try it', href: 'https://bin.birdflop.com' }],
  },
];

// The one navigation label that is not the owner's wording: the name of the list
// of `others`, used in the first-screen directory and above that list. It was in
// the version of this design he chose. Flagged to him; he may rename it.
export const othersLabel = 'Everything else';

// The arcade: games Koray has made. He named the first three himself (2026-11-28)
// and asked for Outside to be added (2026-12-21).
// The one-line descriptions are his wording (2026-11-30), except Pecking Order's,
// which he asked for as one line, and Outside's, which he has not reviewed yet. The link labels follow
// "Play Interchange".
export interface ArcadeGame {
  id: string;
  title: string;
  blurb: string;
  /** Where the game is played. */
  href: string;
  /**
   * True when the game lives on another site: open it in a new tab with
   * rel="noreferrer". Otherwise it is a static page on this site (in public/)
   * and opens in the same tab with an ordinary link.
   */
  external?: boolean;
  badgeId: string;
  playLabel: string;
  image: { src: string; width: number; height: number; alt: string };
}

export const arcade: { heading: string; games: ArcadeGame[] } = {
  heading: 'Arcade',
  games: [
    {
      id: 'pecking-order',
      title: 'Pecking Order',
      blurb: 'A daily sorting game.',
      href: '/pecking-order/',
      badgeId: 'pecking-order-play',
      playLabel: 'Play Pecking Order',
      image: {
        src: '/assets/arcade/pecking-order.jpg',
        width: 880,
        height: 1240,
        alt: 'A round of Pecking Order: songs sorted by release year, with the next card waiting to be placed',
      },
    },
    {
      id: 'poppy-post',
      title: 'Poppy Post',
      blurb: 'A calming 2D adventure game.',
      href: '/poppy-post/',
      badgeId: 'poppy-post-play',
      playLabel: 'Play Poppy Post',
      image: {
        src: '/assets/arcade/poppy-post.jpg',
        width: 1280,
        height: 800,
        alt: 'The Poppy Post title screen: a letter carrier on the quay of a seaside town, outside the post office',
      },
    },
    {
      id: 'interchange',
      title: 'Interchange',
      blurb: 'A frantic transit game for two.',
      href: 'https://interchange.csroom.app',
      external: true,
      badgeId: 'interchange-play',
      playLabel: 'Play Interchange',
      image: {
        src: '/assets/projects/interchange.jpg',
        width: 1440,
        height: 810,
        alt: 'A game of Interchange in progress: districts joined by coloured rail and bus lines',
      },
    },
    {
      id: 'outside',
      title: 'Outside',
      blurb: 'A puzzle played with your browser.',
      href: '/outside/',
      badgeId: 'outside-play',
      playLabel: 'Play Outside',
      image: {
        src: '/assets/arcade/outside.jpg',
        width: 1160,
        height: 1004,
        alt: 'A level of Outside: a ball pacing in a cage, asking “How do I get out of here?”',
      },
    },
  ],
};

export const footer = {
  trophy: 'Thanks for scrolling to the bottom of my website! Have a badge.',
};
