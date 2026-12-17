// Everything on the site that is "about me" lives here, so it can be edited in one place.

export const profile = {
  name: 'Aditya Kulkarni',
  role: 'Deep learning engineer for medical imaging',
  location: 'Eindhoven, the Netherlands',
  email: 'aadi070201@gmail.com',
  phone: { show: '+31 6 1751 0013', tel: '+31617510013' },
  whatsapp: { show: '+91 91677 95249', link: 'https://wa.me/919167795249' },
  github: 'https://github.com/Aadi070201',
  githubUser: 'Aadi070201',
  linkedin: 'https://www.linkedin.com/in/aditya-kulkarni-695211242/',
  availability: 'Available now. Orientation year permit, no sponsorship needed to start.',
}

export const stats = [
  { value: '3×', label: 'faster production model I built and owned at Medis' },
  { value: '99.83%', label: 'AUC of my angiogram quality classifier' },
  { value: '1.7°', label: 'mean error, 3D CT to 2D X-ray registration at Philips' },
  { value: '97%', label: 'defect accuracy on battery CT at Inner' },
]

export type Job = { when: string; org: string; role: string; text: string; tags: string[]; mark?: string; logo: string; short: string }

export const jobs: Job[] = [
  {
    when: 'Apr – Nov 2026', org: 'Medis Medical Imaging, Leiden', role: 'Deep Learning Engineer Intern', logo: 'medis', short: 'Medis', mark: '3× faster',
    text: 'Built and independently owned a production PyTorch model that reasons over time-resolved angiogram sequences to pick key frames in the cardiac cycle. Shipped a mixed-precision version about 3× faster and 3.5× smaller (3.5 MB → 1 MB, 3.57× with OpenVINO), plus an image quality classifier at 99.83% AUC.',
    tags: ['PyTorch', 'mixed precision', 'OpenVINO', 'angiography', 'production'],
  },
  {
    when: 'Sep 2024 – Aug 2026', org: 'Innertech.ai (Inner), Eindhoven', role: 'Deep Learning Intern', logo: 'inner', short: 'Inner', mark: '97% on real cells',
    text: 'Fault detection and classification in CT scans of EV battery cells. Anomaly detection with Anomalib (PaDiM) for faults with almost no labels, dedicated CNN classifiers where labels existed. 97% accuracy on cylindrical cells, shipped as a Gradio web app with defect heatmaps and CI/CD to Hugging Face.',
    tags: ['Anomalib', 'PaDiM', 'CNN', 'industrial CT', 'Gradio', 'GitHub Actions'],
  },
  {
    when: 'Feb – Jul 2025', org: 'Philips, Eindhoven', role: 'Medical Imaging Research Intern', logo: 'philips', short: 'Philips', mark: '1.7° error',
    text: 'Registered 3D CT coronary arteries onto 2D X-ray so the pre-procedure vessel tree can be overlaid during image-guided interventions. Generated 5,000 synthetic CT/X-ray pairs with known ground truth and reached 1.7° mean error. Co-authored a research paper.',
    tags: ['2D/3D registration', 'CT', 'X-ray', 'synthetic data', 'research'],
  },
  {
    when: 'Oct 2023 – Jul 2024', org: 'Ventura, Thane, India', role: 'Executive Project Manager, Application Support', logo: 'ventura', short: 'Ventura',
    text: 'Agile delivery and L1/L2 support for a live stock-trading app. Built an incident dashboard, automated daily checks with cron jobs and did real-time analysis on market data.',
    tags: ['L1/L2 support', 'Linux', 'cron', 'SQL', 'agile'],
  },
]

export const education = [
  { logo: 'tue', short: 'TU/e', when: '2024 – 2026', org: 'Eindhoven University of Technology', what: 'MSc AI & Engineering Systems', note: 'Thesis graded 8.0, written as an IEEE-style paper. Team internship graded 9.0' },
  { logo: 'somaiya', short: 'KJSIT', when: '2019 – 2023', org: 'K. J. Somaiya Institute of Technology, Mumbai', what: 'BTech Electronics & Telecommunication', note: 'Internship at Capgemini, object detection with YOLOv3' },
]

export type SkillGroup = { title: string; blurb: string; items: { name: string; level: 1 | 2 | 3; where: string }[] }

// level: 3 = used in production or a shipped project, 2 = used in projects, 1 = working knowledge
export const skills: SkillGroup[] = [
  {
    title: 'Deep learning', blurb: 'From research prototype to a model someone relies on.',
    items: [
      { name: 'PyTorch', level: 3, where: 'Medis, Philips, Inner, drift monitor, stenting' },
      { name: 'CNNs, U-Net, ResNet', level: 3, where: 'segmentation, classification, feature extraction' },
      { name: 'Anomaly detection (PaDiM)', level: 3, where: 'Inner battery CT' },
      { name: 'Mixed precision & quantisation', level: 3, where: 'Medis production model' },
      { name: 'TensorFlow / Keras', level: 2, where: 'skin classifier, pokerbot' },
      { name: 'Transfer learning', level: 2, where: 'MobileNetV2, ResNet-18' },
    ],
  },
  {
    title: 'Medical imaging', blurb: 'Comfortable with the data, the physics and the clinic.',
    items: [
      { name: 'X-ray angiography', level: 3, where: 'Medis, Philips, virtual stenting' },
      { name: 'CT', level: 3, where: 'Philips, Inner' },
      { name: '2D/3D registration', level: 2, where: 'Philips' },
      { name: 'DICOM, 3D Slicer, TotalSegmentator', level: 2, where: 'CT projects' },
      { name: 'FFR and flow modelling', level: 2, where: 'virtual stenting' },
      { name: 'Drift monitoring', level: 2, where: 'drift monitor' },
    ],
  },
  {
    title: 'MLOps & DevOps', blurb: 'Models are only useful once they run somewhere.',
    items: [
      { name: 'Git & GitHub', level: 3, where: 'every project' },
      { name: 'GitHub Actions CI/CD', level: 3, where: 'battery app, drift monitor, this site' },
      { name: 'ONNX Runtime, OpenVINO', level: 3, where: 'Medis, virtual stenting' },
      { name: 'Docker', level: 2, where: 'packaging models and APIs' },
      { name: 'Linux, cron, SLURM (HPC)', level: 2, where: 'Ventura, TU/e cluster' },
      { name: 'Hugging Face Spaces', level: 2, where: 'battery app deployment' },
      { name: 'Kubernetes', level: 1, where: 'working knowledge' },
    ],
  },
  {
    title: 'Software & data', blurb: 'Enough engineering to ship the whole thing.',
    items: [
      { name: 'Python', level: 3, where: 'daily' },
      { name: 'pytest, typed configs', level: 3, where: 'virtual stenting, drift monitor' },
      { name: 'FastAPI, Flask, Gradio, Streamlit', level: 3, where: 'chatbot, skin app, battery app, dashboards' },
      { name: 'TypeScript, React', level: 2, where: 'chatbot frontend, this site' },
      { name: 'SQL, Redis', level: 2, where: 'Ventura' },
      { name: 'RAG with FAISS & Llama', level: 2, where: 'nutrition chatbot' },
    ],
  },
]

export const pipeline = [
  { step: 'Data', what: 'DICOM and CT loading, synthetic data, augmentation', proof: '5,000 synthetic CT/X-ray pairs at Philips' },
  { step: 'Train', what: 'PyTorch on GPU and SLURM clusters, configs in YAML', proof: 'U-Net, ResNet, PaDiM, MobileNetV2' },
  { step: 'Test', what: 'pytest, acceptance targets, metrics written by script', proof: '21/21 targets in virtual stenting' },
  { step: 'Optimise', what: 'mixed precision, ONNX, OpenVINO', proof: '3× faster, 3.5× smaller at Medis' },
  { step: 'Package', what: 'FastAPI, Gradio, Docker', proof: 'battery app, chatbot API' },
  { step: 'Ship', what: 'GitHub Actions to Hugging Face Spaces and GitHub Pages', proof: 'battery app, this website' },
  { step: 'Monitor', what: 'label-free drift alarms with CUSUM', proof: 'drift monitor, alarm on day 0' },
]

export type Project = {
  id: string; title: string; kind: string; repo: string; demo?: string
  mark: string; img?: string; map?: string
  problem: string; approach: string; result: string; stack: string[]
}

export const projects: Project[] = [
  {
    id: 'stent', title: 'Virtual Stenting Planner', kind: 'Personal project, 2026', repo: 'virtual_stenting', demo: 'stent',
    mark: 'Dice 0.83', img: 'stent/12.jpg',
    problem: 'Before a stent goes in, a cardiologist wants to know how much a narrowing limits flow and which stent would fix it.',
    approach: 'U-Net vessel segmentation on ARCADE angiograms, 2D QCA along the centreline, a reduced-order flow model for FFR, a neural surrogate trained on 125k synthetic vessels, and a planner that searches 5,000 stent options.',
    result: 'All 21 acceptance targets met. Dice 0.83, surrogate FFR error 0.0013, 1.5 ms per vessel in ONNX.',
    stack: ['PyTorch', 'U-Net', 'ONNX Runtime', 'Streamlit', 'pytest'],
  },
  {
    id: 'reg', title: '2D/3D Coronary Registration', kind: 'Philips, 2025', repo: '', demo: 'reg',
    mark: '1.7° error', img: 'philips/drr.jpg',
    problem: 'In a chronic total occlusion the blocked part of the artery is invisible on the live X-ray, so the wire has to cross a segment nobody can see.',
    approach: 'A 3D U-Net plus a graph network segments the coronary tree from CT. From ImageCAS we generated 5,000 synthetic CT and X-ray pairs with exact pose, then trained a network that corrects the pose step by step until the projection matches the X-ray.',
    result: '1.7° mean rotation error, 64% of cases within 2°, and the hidden segment drawn back onto the X-ray. Team project, I co-authored the paper.',
    stack: ['PyTorch', '3D U-Net', 'GCN', 'VTK', 'ImageCAS'],
  },
  {
    id: 'drift', title: 'Clinical AI Drift Monitor', kind: 'Personal project, 2026', repo: 'Drift-monitor', demo: 'drift',
    mark: 'alarm on day 0', img: 'drift/xray_pneumonia_none.png',
    problem: 'Deployed models degrade silently when scanners or protocols change, and labels arrive weeks late.',
    approach: 'ResNet-18 pneumonia classifier, 720 simulated 60-day deployments with six drift types, ten monitors compared at the same false-alarm rate.',
    result: 'Label-free monitors raised the alarm on day 0, label-based ones after 7 to 11 days. Prevalence shift fooled 9 of 10 monitors.',
    stack: ['PyTorch', 'ResNet-18', 'CUSUM', 'Streamlit', 'GitHub Actions'],
  },
  {
    id: 'battery', title: 'Battery Defect Detection', kind: 'Internship at Inner, 2024 to 2026', repo: 'Battery_app', demo: 'battery',
    mark: '97%', img: 'battery/bad_30.jpg', map: 'battery/bad_30_map.png',
    problem: 'Defects in EV battery cells are rare and all look different, so there is never enough labelled data.',
    approach: 'PaDiM learns what a healthy cell looks like and flags anything that does not fit, with dedicated CNN classifiers for known faults.',
    result: '97% accuracy on cylindrical cells, Gradio app with heatmaps, deployed by GitHub Actions to Hugging Face.',
    stack: ['Anomalib', 'PaDiM', 'PyTorch', 'Gradio', 'Hugging Face'],
  },
  {
    id: 'rag', title: 'Nutrition RAG Chatbot', kind: 'Personal project, 2025', repo: 'Nutrition_chatbot', demo: 'rag',
    mark: 'no source, no answer',
    problem: 'Health chatbots that answer from memory sound confident and can be wrong.',
    approach: 'Curated knowledge base, MiniLM embeddings in FAISS, MMR re-ranking, Llama 3.1 8B answering only from retrieved passages, FastAPI backend and Next.js frontend.',
    result: 'Every answer comes with its sources, and the bot says so when the knowledge base does not cover a question.',
    stack: ['FastAPI', 'FAISS', 'sentence-transformers', 'Llama 3.1', 'Next.js'],
  },
  {
    id: 'skin', title: 'Skin Disease Classifier', kind: 'Personal project, 2025 to 2026', repo: 'Skin-disease', demo: 'skin',
    mark: '22 look-alikes',
    problem: '22 skin conditions that look alike, unbalanced classes, uncontrolled phone photos.',
    approach: 'MobileNetV2 transfer learning with two-stage fine-tuning and class weights, a Flask app, and a TensorFlow.js version that runs in the browser.',
    result: '35% top-1 accuracy (chance 4.5%), 67% mean top-5. Honest baseline with a clear plan to improve.',
    stack: ['TensorFlow', 'Keras', 'MobileNetV2', 'Flask'],
  },
]

// Used when the live GitHub API is not reachable (for example in a sandboxed preview).
/** Public README for a project. The code repos are private, the READMEs live in the website repo. */
export const readme = (repo: string) => `https://github.com/Aadi070201/Aadi070201.github.io/tree/main/projects/${repo}`

export const repoFallback = [
  { name: 'virtual_stenting', description: 'Angiogram segmentation, FFR physics, neural surrogate and stent planner', language: 'Python' },
  { name: 'Drift-monitor', description: 'Which drift monitor catches a failing medical AI model first?', language: 'Python' },
  { name: 'Battery_app', description: 'PaDiM defect detection on battery CT, deployed to Hugging Face', language: 'Python' },
  { name: 'Skin-disease', description: '22-class skin condition classifier with a Flask web app', language: 'Jupyter Notebook' },
  { name: 'Nutrition_chatbot', description: 'RAG backend: FastAPI, FAISS, MiniLM, Llama 3.1', language: 'Python' },
  { name: 'Chatbot_frontend', description: 'Next.js chat interface for the nutrition bot', language: 'TypeScript' },
  { name: 'Mushroom_predit', description: 'Edible or not, with scikit-learn pipelines and tests', language: 'Python' },
  { name: 'pokerbot', description: 'Kuhn poker agent with a Keras card reader (TU/e group project)', language: 'Python' },
]
