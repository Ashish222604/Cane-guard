import redRot from '../assets/stitch/leaf_red_rot.jpg';
import rust from '../assets/stitch/leaf_rust.jpg';
import mosaic from '../assets/stitch/leaf_mosaic.jpg';
import yellow from '../assets/stitch/leaf_yellow.jpg';
import ringSpot from '../assets/stitch/leaf_ring_spot.jpg';
import healthy from '../assets/stitch/leaf_healthy.jpg';

export const DISEASE_IMAGES = {
  'red-rot': redRot,
  rust,
  mosaic,
  'yellow-leaf-disease': yellow,
  smut: ringSpot,
  wilt: yellow,
  'banded-chlorosis': mosaic,
  'pokkah-boeng': rust,
  'ring-spot': ringSpot,
  'healthy-leaf': healthy,
};

export const FEATURED_DISEASES = [
  {
    id: 'red-rot',
    name: 'Red Rot',
    type: 'Fungal',
    organism: 'Colletotrichum falcatum',
    severity: 'High',
    image: redRot,
    description: 'Red midrib lesions with white cross-bands inside split stalks.',
  },
  {
    id: 'rust',
    name: 'Sugarcane Rust',
    type: 'Fungal',
    organism: 'Puccinia melanocephala',
    severity: 'Medium',
    image: rust,
    description: 'Orange-brown elongated pustules on lower leaf surfaces.',
  },
  {
    id: 'mosaic',
    name: 'Mosaic Virus',
    type: 'Viral',
    organism: 'Sugarcane mosaic virus',
    severity: 'Medium',
    image: mosaic,
    description: 'Alternating pale green and yellow streaks on young leaves.',
  },
  {
    id: 'yellow-leaf-disease',
    name: 'Yellow Leaf Disease',
    type: 'Viral',
    organism: 'Sugarcane yellow leaf virus',
    severity: 'Medium',
    image: yellow,
    description: 'Intense yellowing starting at the midrib and spreading outward.',
  },
];

export const HOW_IT_WORKS = [
  {
    icon: 'upload',
    title: '1. Capture or Upload Leaf',
    body: 'Drag and drop a leaf photo or use your webcam. Built-in lighting and focus checks verify image quality before analysis.',
  },
  {
    icon: 'cpu',
    title: '2. Deep CNN & Grad-CAM',
    body: 'Our vision model classifies the sugarcane conditions it was trained on and highlights symptomatic lesions with a Grad-CAM heatmap.',
  },
  {
    icon: 'shield',
    title: '3. Treat & Prevent Spread',
    body: 'Follow a timed action plan with organic and chemical dosage options, plus regional alerts to protect neighbouring plots.',
  },
];

export const PHOTO_TIPS = {
  dos: [
    'Photograph in bright, indirect daylight',
    'Keep the symptomatic region centered and sharp',
    'Fill 60%–80% of the frame with a single leaf',
  ],
  donts: [
    'Avoid harsh midday shadows across the blade',
    'Do not upload blurry motion shots',
    'Avoid photographing soil or distant canopy',
  ],
};

export const TESTIMONIALS = [
  {
    quote:
      '"CaneGuard caught early Red Rot in our Co 86032 plot two weeks before our cooperative scout arrived, saving nearly 4 acres."',
    author: 'Rajesh Patil',
    role: 'Sugarcane Grower · Kolhapur, Maharashtra',
  },
  {
    quote:
      '"As an agriculture student, the Grad-CAM overlay and disease library help me verify fungal vs viral leaf symptoms in seconds."',
    author: 'Ananya Kulkarni',
    role: 'M.Sc. Plant Pathology · Pune',
  },
  {
    quote:
      '"The regional rust alerts and Hindi/Marathi language switch make field advisory effortless for our extension team."',
    author: 'Dr. S. Deshmukh',
    role: 'Senior Agronomist · VSI Pune',
  },
];

export const HOME_STATS = [
  { icon: 'bug', value: 10, suffix: '+', label: 'Sugarcane Diseases', staticValue: '10+' },
  { icon: 'shield-check', value: 95, suffix: '%+', label: 'Validation Accuracy' },
  { icon: 'zap', value: null, label: 'Inference Time', staticValue: '< 3s' },
  { icon: 'heart-handshake', value: null, label: 'Farmers & Students', staticValue: 'Free' },
];
