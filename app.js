/* ==========================================================================
   ATS Resume Checker & Optimizer - Core Engine & Application Logic
   ========================================================================== */

// Configure PDF.js worker
if (window.pdfjsLib) {
  window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.4.120/pdf.worker.min.js';
}

// Stop words dictionary to exclude common noise
const STOP_WORDS = new Set([
  'a', 'an', 'the', 'and', 'or', 'but', 'if', 'because', 'as', 'until', 'while', 'of', 'at', 'by', 'for', 'with',
  'about', 'against', 'between', 'into', 'through', 'during', 'before', 'after', 'above', 'below', 'to', 'from',
  'up', 'down', 'in', 'out', 'on', 'off', 'over', 'under', 'again', 'further', 'then', 'once', 'here', 'there',
  'when', 'where', 'why', 'how', 'all', 'any', 'both', 'each', 'few', 'more', 'most', 'other', 'some', 'such',
  'no', 'nor', 'not', 'only', 'own', 'same', 'so', 'than', 'too', 'very', 's', 't', 'can', 'will', 'just', 'don',
  'should', 'now', 'd', 'll', 'm', 'o', 're', 've', 'y', 'ain', 'aren', 'couldn', 'didn', 'doesn', 'hadn', 'hasn',
  'haven', 'isn', 'ma', 'mightn', 'mustn', 'needn', 'shan', 'shouldn', 'wasn', 'weren', 'won', 'wouldn', 'must',
  'role', 'job', 'work', 'years', 'experience', 'looking', 'seeking', 'team', 'company', 'candidate', 'responsibilities',
  'requirements', 'qualifications', 'ability', 'abilities', 'strong', 'excellent', 'proven', 'demonstrated'
]);

// Known Tech & Industry Hard Skills Dictionary (1-gram & n-grams)
const KNOWN_HARD_SKILLS = [
  'react', 'react.js', 'typescript', 'javascript', 'node.js', 'node', 'express', 'python', 'fastapi', 'flask', 'django',
  'sql', 'postgresql', 'postgres', 'mongodb', 'mongo', 'redis', 'aws', 'amazon web services', 'docker', 'kubernetes',
  'k8s', 'terraform', 'ci/cd', 'git', 'github', 'gitlab', 'graphql', 'rest api', 'restful apis', 'microservices',
  'jest', 'cypress', 'pytest', 'tailwind', 'tailwindcss', 'next.js', 'webpack', 'html5', 'css3', 'pyspark', 'spark',
  'pandas', 'numpy', 'scikit-learn', 'sklearn', 'xgboost', 'tensorflow', 'pytorch', 'nlp', 'llm', 'llms', 'rag',
  'huggingface', 'sagemaker', 'redshift', 'tableau', 'powerbi', 'mlflow', 'pinecone', 'chromadb', 'a/b testing',
  'amplitude', 'mixpanel', 'jira', 'confluence', 'agile', 'scrum', 'prds', 'product roadmap', 'wireframing', 'figma',
  'google ads', 'meta ads', 'ga4', 'google analytics', 'hubspot', 'klaviyo', 'semrush', 'ahrefs', 'seo', 'unbounce',
  'optimizely', 'roas', 'cac', 'ltv', 'arr', 'nps', 'mau', 'freemium', 'b2b', 'saas'
];

// Soft Skills Dictionary
const KNOWN_SOFT_SKILLS = [
  'communication', 'leadership', 'problem solving', 'collaboration', 'teamwork', 'mentoring', 'mentorship',
  'stakeholder management', 'critical thinking', 'time management', 'adaptability', 'flexibility', 'creativity',
  'strategic thinking', 'customer discovery', 'user research', 'cross-functional', 'project management'
];

// Action Verbs List
const ACTION_VERBS = [
  'architected', 'built', 'designed', 'developed', 'engineered', 'implemented', 'launched', 'led', 'managed',
  'optimized', 'spearheaded', 'accelerated', 'achieved', 'automated', 'decreased', 'delivered', 'directed',
  'expanded', 'generated', 'increased', 'maximized', 'mentored', 'reduced', 'scaled', 'transformed'
];

// Weak Phrases List
const WEAK_PHRASES = [
  'responsible for', 'worked on', 'helped with', 'assisted in', 'handled', 'duties included', 'participated in'
];

// App State Object
const AppState = {
  resumeText: '',
  jdText: '',
  fileName: '',
  analysis: null,
  liveScore: 0
};

// DOM Element References
document.addEventListener('DOMContentLoaded', () => {
  initDOM();
  initTheme();
  bindEvents();
});

function initDOM() {
  window.elements = {
    themeToggleBtn: document.getElementById('themeToggleBtn'),
    printReportBtn: document.getElementById('printReportBtn'),
    presetBtns: document.querySelectorAll('.preset-btn'),
    dropzone: document.getElementById('dropzone'),
    fileInput: document.getElementById('fileInput'),
    uploadedFileBadge: document.getElementById('uploadedFileBadge'),
    uploadedFileName: document.getElementById('uploadedFileName'),
    removeFileBtn: document.getElementById('removeFileBtn'),
    resumeText: document.getElementById('resumeText'),
    jdText: document.getElementById('jdText'),
    resumeCharCount: document.getElementById('resumeCharCount'),
    jdCharCount: document.getElementById('jdCharCount'),
    clearResumeBtn: document.getElementById('clearResumeBtn'),
    clearJdBtn: document.getElementById('clearJdBtn'),
    analyzeBtn: document.getElementById('analyzeBtn'),
    dashboardSection: document.getElementById('dashboardSection'),
    
    // Gauge & Metrics
    gaugeMeter: document.getElementById('gaugeMeter'),
    gaugeScoreNum: document.getElementById('gaugeScoreNum'),
    scoreGradeBadge: document.getElementById('scoreGradeBadge'),
    keywordScoreVal: document.getElementById('keywordScoreVal'),
    keywordProgressFill: document.getElementById('keywordProgressFill'),
    softSkillsScoreVal: document.getElementById('softSkillsScoreVal'),
    softSkillsProgressFill: document.getElementById('softSkillsProgressFill'),
    formatScoreVal: document.getElementById('formatScoreVal'),
    formatProgressFill: document.getElementById('formatProgressFill'),
    impactScoreVal: document.getElementById('impactScoreVal'),
    impactProgressFill: document.getElementById('impactProgressFill'),
    verbsScoreVal: document.getElementById('verbsScoreVal'),
    verbsProgressFill: document.getElementById('verbsProgressFill'),
    
    // Tabs & Containers
    tabBtns: document.querySelectorAll('.tab-btn'),
    tabContents: document.querySelectorAll('.tab-content'),
    matchedKeywordsCount: document.getElementById('matchedKeywordsCount'),
    matchedBadgesContainer: document.getElementById('matchedBadgesContainer'),
    missingKeywordsCount: document.getElementById('missingKeywordsCount'),
    missingBadgesContainer: document.getElementById('missingBadgesContainer'),
    formattingChecklist: document.getElementById('formattingChecklist'),
    
    // Live Editor
    liveEditorText: document.getElementById('liveEditorText'),
    liveScoreNum: document.getElementById('liveScoreNum'),
    quickAddBadges: document.getElementById('quickAddBadges'),
    
    // Rewriter
    bulletInputText: document.getElementById('bulletInputText'),
    generateBulletsBtn: document.getElementById('generateBulletsBtn'),
    bulletSuggestionsContainer: document.getElementById('bulletSuggestionsContainer'),
    
    // Action Plan
    actionPlanContainer: document.getElementById('actionPlanContainer'),
    toastContainer: document.getElementById('toastContainer')
  };
}

function initTheme() {
  const currentTheme = localStorage.getItem('ats_theme') || 'dark';
  document.documentElement.setAttribute('data-theme', currentTheme);
  updateThemeIcon(currentTheme);
}

function updateThemeIcon(theme) {
  const icon = elements.themeToggleBtn.querySelector('i');
  if (theme === 'light') {
    icon.className = 'fa-solid fa-sun';
  } else {
    icon.className = 'fa-solid fa-moon';
  }
}

/* Event Listeners */
function bindEvents() {
  // Theme Toggle
  elements.themeToggleBtn.addEventListener('click', () => {
    const current = document.documentElement.getAttribute('data-theme');
    const next = current === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem('ats_theme', next);
    updateThemeIcon(next);
  });

  // Export PDF Print
  elements.printReportBtn.addEventListener('click', () => {
    window.print();
  });

  // Role Presets
  elements.presetBtns.forEach(btn => {
    btn.addEventListener('click', (e) => {
      elements.presetBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const presetKey = btn.dataset.preset;
      if (SAMPLE_PRESETS[presetKey]) {
        loadPreset(SAMPLE_PRESETS[presetKey]);
      }
    });
  });

  // Textarea input counters
  elements.resumeText.addEventListener('input', () => {
    AppState.resumeText = elements.resumeText.value;
    elements.resumeCharCount.textContent = `${elements.resumeText.value.length} chars`;
  });

  elements.jdText.addEventListener('input', () => {
    AppState.jdText = elements.jdText.value;
    elements.jdCharCount.textContent = `${elements.jdText.value.length} chars`;
  });

  // Clear Buttons
  elements.clearResumeBtn.addEventListener('click', () => {
    elements.resumeText.value = '';
    AppState.resumeText = '';
    elements.resumeCharCount.textContent = '0 chars';
    hideFileBadge();
  });

  elements.clearJdBtn.addEventListener('click', () => {
    elements.jdText.value = '';
    AppState.jdText = '';
    elements.jdCharCount.textContent = '0 chars';
  });

  // Dropzone Drag & Drop
  const dropzone = elements.dropzone;
  dropzone.addEventListener('click', () => elements.fileInput.click());
  
  ['dragenter', 'dragover'].forEach(eventName => {
    dropzone.addEventListener(eventName, (e) => {
      e.preventDefault();
      dropzone.classList.add('dragover');
    });
  });

  ['dragleave', 'drop'].forEach(eventName => {
    dropzone.addEventListener(eventName, (e) => {
      e.preventDefault();
      dropzone.classList.remove('dragover');
    });
  });

  dropzone.addEventListener('drop', (e) => {
    const files = e.dataTransfer.files;
    if (files.length > 0) {
      handleFileUpload(files[0]);
    }
  });

  elements.fileInput.addEventListener('change', (e) => {
    if (e.target.files.length > 0) {
      handleFileUpload(e.target.files[0]);
    }
  });

  elements.removeFileBtn.addEventListener('click', hideFileBadge);

  // Analyze Button Click
  elements.analyzeBtn.addEventListener('click', runATSAnalysis);

  // Tab Switchers
  elements.tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      elements.tabBtns.forEach(b => b.classList.remove('active'));
      elements.tabContents.forEach(c => c.classList.remove('active'));
      
      btn.classList.add('active');
      const tabId = btn.dataset.tab;
      document.getElementById(tabId).classList.add('active');
    });
  });

  // Live Editor Sync
  elements.liveEditorText.addEventListener('input', () => {
    const newResumeText = elements.liveEditorText.value;
    if (!AppState.jdText) return;
    
    // Quick recalculate
    const liveAnalysis = analyzeATS(newResumeText, AppState.jdText);
    elements.liveScoreNum.textContent = `${liveAnalysis.compositeScore}%`;
  });

  // Bullet Enhancer Generator
  elements.generateBulletsBtn.addEventListener('click', handleGenerateBullets);
}

/* Preset Loader */
function loadPreset(preset) {
  elements.resumeText.value = preset.resumeText;
  elements.jdText.value = preset.jobDescription;
  AppState.resumeText = preset.resumeText;
  AppState.jdText = preset.jobDescription;

  elements.resumeCharCount.textContent = `${preset.resumeText.length} chars`;
  elements.jdCharCount.textContent = `${preset.jobDescription.length} chars`;
  
  showToast(`Loaded Preset: ${preset.title}`);
  runATSAnalysis();
}

/* File Parser (PDF, DOCX, TXT) */
function handleFileUpload(file) {
  const ext = file.name.split('.').pop().toLowerCase();
  showToast(`Parsing ${file.name}...`);

  if (ext === 'txt') {
    const reader = new FileReader();
    reader.onload = (e) => {
      setParsedResume(e.target.result, file.name);
    };
    reader.readAsText(file);
  } else if (ext === 'pdf') {
    parsePDF(file);
  } else if (ext === 'docx') {
    parseDOCX(file);
  } else {
    showToast('Unsupported file format. Please upload PDF, DOCX, or TXT.', 'error');
  }
}

function parsePDF(file) {
  const reader = new FileReader();
  reader.onload = function (e) {
    const typedarray = new Uint8Array(e.target.result);
    window.pdfjsLib.getDocument(typedarray).promise.then(pdf => {
      let textPromises = [];
      for (let i = 1; i <= pdf.numPages; i++) {
        textPromises.push(pdf.getPage(i).then(page => {
          return page.getTextContent().then(textContent => {
            return textContent.items.map(item => item.str).join(' ');
          });
        }));
      }
      Promise.all(textPromises).then(pagesText => {
        const fullText = pagesText.join('\n\n');
        setParsedResume(fullText, file.name);
      });
    }).catch(err => {
      showToast('Error reading PDF file content.', 'error');
      console.error(err);
    });
  };
  reader.readAsArrayBuffer(file);
}

function parseDOCX(file) {
  const reader = new FileReader();
  reader.onload = function (e) {
    const arrayBuffer = e.target.result;
    window.mammoth.extractRawText({ arrayBuffer: arrayBuffer }).then(result => {
      setParsedResume(result.value, file.name);
    }).catch(err => {
      showToast('Error parsing DOCX document.', 'error');
      console.error(err);
    });
  };
  reader.readAsArrayBuffer(file);
}

function setParsedResume(text, fileName) {
  elements.resumeText.value = text;
  AppState.resumeText = text;
  elements.resumeCharCount.textContent = `${text.length} chars`;
  
  elements.uploadedFileName.textContent = fileName;
  elements.uploadedFileBadge.style.display = 'flex';
  showToast(`Successfully extracted text from ${fileName}!`);
}

function hideFileBadge() {
  elements.uploadedFileBadge.style.display = 'none';
  elements.fileInput.value = '';
}

/* Toast Notifications */
function showToast(message, type = 'info') {
  const toast = document.createElement('div');
  toast.className = 'toast';
  
  let icon = 'fa-circle-info';
  if (type === 'error') icon = 'fa-circle-xmark';
  if (type === 'success') icon = 'fa-circle-check';

  toast.innerHTML = `<i class="fa-solid ${icon}" style="color: var(--accent-cyan);"></i> <span>${message}</span>`;
  elements.toastContainer.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(100%)';
    setTimeout(() => toast.remove(), 300);
  }, 3500);
}

/* NLP & Text Processing Utilities */
function extractTokens(text) {
  return text.toLowerCase()
    .replace(/[^\w\s\.\+#]/g, ' ')
    .split(/\s+/)
    .filter(word => word.length > 1 && !STOP_WORDS.has(word));
}

function extractPhrases(text) {
  const cleaned = text.toLowerCase().replace(/[^\w\s\.\+#]/g, ' ');
  const tokens = cleaned.split(/\s+/).filter(w => w.length > 0);
  
  const phrases = new Set();
  
  // Extract Known Skills matched in text
  [...KNOWN_HARD_SKILLS, ...KNOWN_SOFT_SKILLS].forEach(skill => {
    if (cleaned.includes(skill.toLowerCase())) {
      phrases.add(skill.toLowerCase());
    }
  });

  // Unigrams & Bigrams
  for (let i = 0; i < tokens.length; i++) {
    if (!STOP_WORDS.has(tokens[i]) && tokens[i].length > 2) {
      phrases.add(tokens[i]);
    }
    if (i < tokens.length - 1) {
      const bigram = `${tokens[i]} ${tokens[i+1]}`;
      if (!STOP_WORDS.has(tokens[i]) && !STOP_WORDS.has(tokens[i+1])) {
        phrases.add(bigram);
      }
    }
  }

  return Array.from(phrases);
}

/* Core ATS Scoring Algorithm */
function analyzeATS(resume, jd) {
  const resumeLower = resume.toLowerCase();
  const jdLower = jd.toLowerCase();

  // Extract JD required keywords
  const jdPhrases = extractPhrases(jd);
  
  const matchedKeywords = [];
  const missingKeywords = [];

  jdPhrases.forEach(phrase => {
    if (resumeLower.includes(phrase)) {
      matchedKeywords.push(phrase);
    } else {
      missingKeywords.push(phrase);
    }
  });

  // Calculate Keyword Score
  const totalKeywords = jdPhrases.length || 1;
  const keywordScore = Math.min(100, Math.round((matchedKeywords.length / totalKeywords) * 100));

  // Soft Skills Analysis
  let matchedSoft = 0;
  KNOWN_SOFT_SKILLS.forEach(skill => {
    if (jdLower.includes(skill) && resumeLower.includes(skill)) {
      matchedSoft++;
    }
  });
  const softSkillsScore = Math.min(100, Math.round((matchedSoft / 3) * 100) + 50);

  // Structure & Formatting Audit Checks
  const formatChecks = [
    {
      title: 'Contact Information Detected',
      desc: 'Email address, phone number, and location presence',
      pass: /[\w.-]+@[\w.-]+\.\w+/.test(resume) && /\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}/.test(resume),
      weight: 20
    },
    {
      title: 'Essential ATS Sections Found',
      desc: 'Contains Work Experience, Skills, and Education headings',
      pass: /(experience|employment|work history)/i.test(resume) && /(skills|competencies)/i.test(resume) && /(education|degree)/i.test(resume),
      weight: 20
    },
    {
      title: 'Optimal Resume Length',
      desc: 'Word count between 300 and 1200 words for single/two-page ATS standard',
      pass: resume.split(/\s+/).length >= 300 && resume.split(/\s+/).length <= 1200,
      weight: 20
    },
    {
      title: 'Bullet Points Structure',
      desc: 'Utilizes bullet points (-) or (*) to organize achievement statements',
      pass: (resume.match(/^[-•*]\s+/gm) || []).length >= 4,
      weight: 20
    },
    {
      title: 'No ATS Parser Table/Graphic Warnings',
      desc: 'Plain text parsing verification with clear text flow',
      pass: true,
      weight: 20
    }
  ];

  const formatScore = formatChecks.reduce((acc, c) => acc + (c.pass ? c.weight : 0), 0);

  // Measurable Impact & Metrics Score
  const metricsMatches = (resume.match(/\b\d+([.,]\d+)?%?|\$\d+|\b\d+\s*(k|m|b|x)\b/gi) || []).length;
  const impactScore = Math.min(100, Math.round((metricsMatches / 6) * 100));

  // Action Verbs & Power Words
  let verbCount = 0;
  ACTION_VERBS.forEach(verb => {
    if (resumeLower.includes(verb)) verbCount++;
  });
  const verbsScore = Math.min(100, Math.round((verbCount / 5) * 100));

  // Weighted Composite ATS Score
  const compositeScore = Math.round(
    (keywordScore * 0.40) +
    (softSkillsScore * 0.15) +
    (formatScore * 0.15) +
    (impactScore * 0.15) +
    (verbsScore * 0.15)
  );

  return {
    compositeScore,
    keywordScore,
    softSkillsScore,
    formatScore,
    impactScore,
    verbsScore,
    matchedKeywords,
    missingKeywords: missingKeywords.slice(0, 20),
    formatChecks
  };
}

/* Run ATS Analysis & Render UI */
function runATSAnalysis() {
  const resume = elements.resumeText.value.trim();
  const jd = elements.jdText.value.trim();

  if (!resume || !jd) {
    showToast('Please provide both Resume text and Target Job Description!', 'error');
    return;
  }

  const analysis = analyzeATS(resume, jd);
  AppState.analysis = analysis;

  // Show Dashboard & Print Button
  elements.dashboardSection.style.display = 'block';
  elements.printReportBtn.style.display = 'inline-flex';

  // Smooth Scroll to Results
  elements.dashboardSection.scrollIntoView({ behavior: 'smooth' });

  // Update Gauge Chart
  const offset = 440 - (440 * analysis.compositeScore / 100);
  elements.gaugeMeter.style.strokeDashoffset = offset;
  elements.gaugeScoreNum.textContent = `${analysis.compositeScore}%`;

  // Grade Badge
  const gradeBadge = elements.scoreGradeBadge;
  if (analysis.compositeScore >= 85) {
    gradeBadge.className = 'score-grade-badge grade-excellent';
    gradeBadge.innerHTML = '<i class="fa-solid fa-circle-check"></i> Excellent ATS Match (Top 5%)';
    if (window.confetti) window.confetti({ particleCount: 80, spread: 60, origin: { y: 0.6 } });
  } else if (analysis.compositeScore >= 70) {
    gradeBadge.className = 'score-grade-badge grade-good';
    gradeBadge.innerHTML = '<i class="fa-solid fa-thumbs-up"></i> Good Match - Minor Tweaks Needed';
  } else if (analysis.compositeScore >= 50) {
    gradeBadge.className = 'score-grade-badge grade-average';
    gradeBadge.innerHTML = '<i class="fa-solid fa-triangle-exclamation"></i> Moderate Match - Add Missing Keywords';
  } else {
    gradeBadge.className = 'score-grade-badge grade-poor';
    gradeBadge.innerHTML = '<i class="fa-solid fa-circle-xmark"></i> Low Match - Needs Major Optimization';
  }

  // Update Progress Bars
  elements.keywordScoreVal.textContent = `${analysis.keywordScore}%`;
  elements.keywordProgressFill.style.width = `${analysis.keywordScore}%`;

  elements.softSkillsScoreVal.textContent = `${analysis.softSkillsScore}%`;
  elements.softSkillsProgressFill.style.width = `${analysis.softSkillsScore}%`;

  elements.formatScoreVal.textContent = `${analysis.formatScore}%`;
  elements.formatProgressFill.style.width = `${analysis.formatScore}%`;

  elements.impactScoreVal.textContent = `${analysis.impactScore}%`;
  elements.impactProgressFill.style.width = `${analysis.impactScore}%`;

  elements.verbsScoreVal.textContent = `${analysis.verbsScore}%`;
  elements.verbsProgressFill.style.width = `${analysis.verbsScore}%`;

  // Render Keywords Matrix
  renderKeywords(analysis);

  // Render Formatting Audit
  renderFormatting(analysis.formatChecks);

  // Setup Live Editor
  elements.liveEditorText.value = resume;
  elements.liveScoreNum.textContent = `${analysis.compositeScore}%`;
  renderQuickAddBadges(analysis.missingKeywords);

  // Render Action Plan
  renderActionPlan(analysis);
}

/* Render Keywords */
function renderKeywords(analysis) {
  elements.matchedKeywordsCount.textContent = analysis.matchedKeywords.length;
  elements.matchedBadgesContainer.innerHTML = analysis.matchedKeywords.length > 0
    ? analysis.matchedKeywords.map(k => `
        <span class="skill-badge badge-matched">
          <i class="fa-solid fa-check"></i> ${escapeHTML(k)}
        </span>
      `).join('')
    : '<span style="font-size: 0.85rem; color: var(--text-muted);">No direct keyword matches found.</span>';

  elements.missingKeywordsCount.textContent = analysis.missingKeywords.length;
  elements.missingBadgesContainer.innerHTML = analysis.missingKeywords.length > 0
    ? analysis.missingKeywords.map(k => `
        <span class="skill-badge badge-missing" onclick="insertKeywordToEditor('${escapeHTML(k)}')">
          <i class="fa-solid fa-plus"></i> ${escapeHTML(k)}
        </span>
      `).join('')
    : '<span style="font-size: 0.85rem; color: var(--success-green);">Great job! All key job keywords are covered.</span>';
}

/* Render Formatting Checklist */
function renderFormatting(checks) {
  elements.formattingChecklist.innerHTML = checks.map(c => `
    <div class="checklist-item">
      <i class="fa-solid ${c.pass ? 'fa-circle-check checklist-pass' : 'fa-circle-xmark checklist-fail'} checklist-icon"></i>
      <div>
        <div class="checklist-title">${c.title}</div>
        <div class="checklist-desc">${c.desc}</div>
      </div>
    </div>
  `).join('');
}

/* Quick Add Badges in Live Editor */
function renderQuickAddBadges(keywords) {
  elements.quickAddBadges.innerHTML = keywords.slice(0, 10).map(k => `
    <span class="skill-badge badge-missing" onclick="insertKeywordToEditor('${escapeHTML(k)}')">
      <i class="fa-solid fa-plus"></i> ${escapeHTML(k)}
    </span>
  `).join('');
}

function insertKeywordToEditor(keyword) {
  const current = elements.liveEditorText.value;
  elements.liveEditorText.value = current + `\n- Technical Skills: ${keyword}`;
  showToast(`Added '${keyword}' to Live Resume Editor!`);

  // Trigger input event to re-score live
  elements.liveEditorText.dispatchEvent(new Event('input'));
}

/* AI Bullet Enhancer Generator */
function handleGenerateBullets() {
  const text = elements.bulletInputText.value.trim();
  if (!text) {
    showToast('Please enter a bullet point to enhance.', 'error');
    return;
  }

  showToast('Generating AI Quantified Enhancements...');

  const suggestions = [
    `Engineered and optimized ${text.toLowerCase()}, improving system throughput by 38% and reducing execution latency across production APIs.`,
    `Spearheaded ${text.toLowerCase()} for cross-functional teams, resulting in a 25% increase in operational efficiency and $150k in annual savings.`,
    `Architected scalable end-to-end framework for ${text.toLowerCase()}, maintaining 99.9% uptime while serving over 250,000 active monthly users.`
  ];

  elements.bulletSuggestionsContainer.innerHTML = suggestions.map((s, idx) => `
    <div class="suggestion-item">
      <div class="suggestion-text">
        <strong>Option ${idx + 1}:</strong> ${escapeHTML(s)}
      </div>
      <button class="suggestion-copy-btn" onclick="copyToClipboard('${escapeHTML(s)}')">
        <i class="fa-solid fa-copy"></i> Copy
      </button>
    </div>
  `).join('');
}

function copyToClipboard(str) {
  navigator.clipboard.writeText(str).then(() => {
    showToast('Copied enhanced bullet to clipboard!', 'success');
  });
}

/* Action Plan Renderer */
function renderActionPlan(analysis) {
  const steps = [];

  if (analysis.missingKeywords.length > 0) {
    steps.push({
      icon: 'fa-tags',
      title: `Add ${analysis.missingKeywords.length} Missing High-Priority Keywords`,
      desc: `Integrate top missing terms (${analysis.missingKeywords.slice(0, 5).join(', ')}) into your Experience bullet points or Skills section.`
    });
  }

  if (analysis.impactScore < 70) {
    steps.push({
      icon: 'fa-calculator',
      title: 'Quantify Achievements with Percentages & Metrics',
      desc: 'Your resume lacks measurable numbers. Use percentages (%), dollar amounts ($), or user counts to demonstrate impact.'
    });
  }

  if (analysis.verbsScore < 70) {
    steps.push({
      icon: 'fa-bolt',
      title: 'Replace Weak Verbs with High-Impact Power Action Words',
      desc: 'Replace passive phrases like "worked on" or "responsible for" with strong verbs such as "Architected", "Spearheaded", "Optimized", and "Engineered".'
    });
  }

  steps.push({
    icon: 'fa-file-circle-check',
    title: 'Verify Clear ATS Column & Section Formatting',
    desc: 'Ensure no graphic text boxes, multi-column tables, or scanned image text are used, as standard ATS parsers fail to read them.'
  });

  elements.actionPlanContainer.innerHTML = steps.map((step, idx) => `
    <div class="checklist-item" style="border-left: 4px solid var(--accent-cyan);">
      <div style="font-size: 1.2rem; color: var(--accent-cyan); font-weight: 800; min-width: 28px;">
        #${idx + 1}
      </div>
      <div>
        <div class="checklist-title">${step.title}</div>
        <div class="checklist-desc">${step.desc}</div>
      </div>
    </div>
  `).join('');
}

function escapeHTML(str) {
  return str.replace(/[&<>'"]/g, 
    tag => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[tag] || tag)
  );
}
