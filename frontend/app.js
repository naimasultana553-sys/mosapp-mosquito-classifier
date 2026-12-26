"use strict";

const fileInput = document.getElementById("imageInput");
const previewGrid = document.getElementById("previewGrid");
const selectionBox = document.getElementById("selectionBox");
const fileNameEl = document.getElementById("fileName");
const clearBtn = document.getElementById("clearBtn");
const predictBtn = document.getElementById("predictBtn");
const statusEl = document.getElementById("status");
const resultCards = document.getElementById("resultCards");
const resultCount = document.getElementById("resultCount");
const cameraInput = document.getElementById("cameraInput");
const cameraModal = document.getElementById("cameraModal");
const cameraVideo = document.getElementById("cameraVideo");
const cameraMessage = document.getElementById("cameraMessage");
const cameraClose = document.getElementById("cameraClose");
const cameraCancel = document.getElementById("cameraCancel");
const cameraShutter = document.getElementById("cameraShutter");
const cameraFallback = document.getElementById("cameraFallback");
const folderInput = document.getElementById("folderInput");
const themeToggle = document.getElementById("themeToggle");

const MAX_BYTES = 10 * 1024 * 1024;
const LOW_CONFIDENCE = 0.6;
const BLUR_THRESHOLD = 80;
const DARK_THRESHOLD = 45;
const BRIGHT_THRESHOLD = 235;
const THEME_KEY = "mosapp-theme";
const CLASSES = ["AEDES", "CULEX", "ANOPHELES"];
const DONUT_COLORS = { AEDES: "#12634d", CULEX: "#3b82f6", ANOPHELES: "#e67e22" };

const I18N = {
  en: {
    appTitle: "MOSAPP - Mosquito Vector Identification System",
    edgeActive: "Edge Active",
    offline: "Offline",
    navInput: "Input",
    navConfidence: "Confidence",
    navIssues: "Issues",
    navSpecies: "Species & Stats",
    selectInput: "Select Input",
    selectInputSub: "Choose an image source to identify",
    imgCapture: "Image Capture",
    singleImage: "Single Image",
    multipleImage: "Multiple Image",
    fileUpload: "Upload Folder",
    remove: "Remove",
    identify: "Identify Species",
    viewStats: "View Model Stats",
    predictionTitle: "Prediction Confidence Level",
    viewIssues: "View Unidentified / Problematic Captures",
    unidentified: "Unidentified Images",
    speciesComposition: "Species Composition",
    total: "TOTAL",
    identifiedLabel: "Identified",
    tabIdentify: "Identify",
    tabHistory: "History",
    tabSpecies: "Species",
    tabStats: "Stats",
    themeDark: "Switch to dark mode",
    themeLight: "Switch to light mode",

    checkingModelStatus: "Checking model status...",
    checkingEngine: "Checking engine...",
    modelReady: "Model ready · {backend} · {inputSize}px input",
    readyShort: "Model ready · {backend}",
    engineOfflineStatus: "Engine offline — could not reach the model server.",
    edgeEngineBanner: "Edge Engine v2.4 · {backend} model ready",
    edgeEngineUnavailable: "Edge Engine unavailable",
    selectedImage: "Selected image",
    imagesSelected: "{count} images selected",
    imagesReady: "{count} images ready. Tap Identify {count} Images.",
    imageReady: "Image ready. Tap Identify Species.",
    identifyImages: "Identify {count} Images",
    identifying: "Identifying...",
    identifyingBatch: "Identifying {current} of {total}...",
    analyzingBatch: "Analyzing {name} ({current}/{total})...",
    runningModel: "Running model...",
    doneIdentifiedOne: "Done. {count} image identified.",
    doneIdentifiedMany: "Done. {count} images identified.",
    failedIdentified: "{count} identified · {failures} failed",
    onlyImages: "Please choose image files only.",
    fileTooLarge: "\"{name}\" is larger than 10 MB.",
    selectedPreview: "Selected specimen preview",
    selectedSpecimenN: "Selected specimen {count}",
    problematicSpecimen: "Problematic specimen",
    identifiedSpecimen: "Identified specimen",
    justNow: "just now",
    openSpeciesDetails: "Open Species Details",
    probabilitiesTitle: "{name} · Probabilities",
    allProbabilities: "All Class Probabilities",
    fallbackTitle: "Identified specimen",
    fallbackDesc: "Classification result",
    fallbackRisk: "Result",
    oodRejected: "Unrecognized / Trap Debris",
    oodRejectedTip: "This does not look like a mosquito specimen. Try a clear, close-up photo of a single mosquito.",
    oodTitle: "Not recognized",
    oodDesc: "No matching mosquito species",
    oodRisk: "Needs review",

    itemCountOne: "{count} item",
    itemCountMany: "{count} items",
    noIssuesTitle: "No issues recorded",
    noIssuesBody: "Images that fail validation, analysis, or fall below 60% confidence will appear here.",
    tryAgain: "Try Again",
    dismiss: "Dismiss",
    badLighting: "Bad Lighting",
    overexposed: "Overexposed",
    tooBlurry: "Too Blurry",
    invalidFile: "Invalid File",
    fileTooLargeIssue: "File Too Large",
    lowConfidence: "Low Confidence",
    analysisFailed: "Analysis Failed",
    badLightingTip: "Move to a brighter area or use a flash to avoid dark shadows.",
    overexposedTip: "Reduce direct light or move out of glare so markings stay visible.",
    tooBlurryTip: "Hold the camera steady and tap the screen to focus on the mosquito.",
    invalidFileTip: "Choose a JPG, PNG, WEBP, or BMP image.",
    fileTooLargeTip: "Images must be 10 MB or smaller.",
    lowConfidenceTip: "Best match was only {pct}%. Try a clearer, centered photo.",
    analysisFailedTip: "{message}",
    analysisFailedServer: "The server could not analyze this image.",
    cameraTitle: "Take a Picture",
    closeCamera: "Close camera",
    cancel: "Cancel",
    takePhoto: "Take photo",
    uploadInstead: "Upload Instead",
    startingCamera: "Starting camera...",
    cameraReady: "Camera ready. Tap the shutter to take a photo.",
    cameraUnavailable: "Camera unavailable. Choose a photo instead.",
    cameraDenied: "Camera permission denied. Choose a photo instead.",
    captureFailed: "Could not capture the photo. Try again.",
    cameraCancelled: "Camera closed.",

    basedOnOne: "Based on {count} analyzed image this session",
    basedOnMany: "Based on {count} analyzed images this session",
    noImagesAnalyzed: "No images analyzed yet",
    noSpeciesRecorded: "No species recorded yet",
    identifiedCountOne: "{count} identified",
    identifiedCountMany: "{count} identified",
    noSpeciesDataTitle: "No species data yet",
    noSpeciesDataBody: "Analyze at least one image to see species details.",
    foundPct: "{count} found ({pct}%)",
    diseasesCarried: "Diseases Carried",
    behaviorHabitats: "Behavior & Habitats",
    whenBite: "When they bite:",
    whereBreed: "Where they breed:",
    target: "Target:",

    spAedesName: "Aedes aegypti",
    spAedesTitle: "Yellow Fever & Dengue Mosquito",
    spAedesDesc: "Urban container breeder",
    spAedesRisk: "High Risk · Dengue / Zika",
    spAedesRiskShort: "High Risk",
    spAedesTag: "HIGH VECTOR",
    spAedesDisease1: "Dengue Virus",
    spAedesDisease2: "Zika Virus",
    spAedesDisease3: "Chikungunya",
    spAedesDisease4: "Yellow Fever",
    spAedesBite: "Mostly during the day.",
    spAedesBreed: "Artificial containers, tires, and gutters.",
    spAedesTarget: "Prefers biting humans indoors.",
    spAnophelesName: "Anopheles stephensi",
    spAnophelesTitle: "Urban Malaria Vector",
    spAnophelesDesc: "Freshwater breeder",
    spAnophelesRisk: "High Risk · Malaria",
    spAnophelesRiskShort: "High Risk",
    spAnophelesTag: "HIGH VECTOR",
    spAnophelesDisease1: "Malaria Parasite",
    spAnophelesDisease2: "Urban Malaria",
    spAnophelesBite: "Mostly at night and early morning.",
    spAnophelesBreed: "Freshwater pools, wells, and irrigation channels.",
    spAnophelesTarget: "Bites humans and animals outdoors.",
    spCulexName: "Culex quinquefasciatus",
    spCulexTitle: "Southern House Mosquito",
    spCulexDesc: "Polluted water breeder",
    spCulexRisk: "Moderate Risk · WNV",
    spCulexRiskShort: "Moderate Risk",
    spCulexTag: "MODERATE",
    spCulexDisease1: "West Nile Virus",
    spCulexDisease2: "Filariasis",
    spCulexBite: "Primarily at night.",
    spCulexBreed: "Polluted water, drains, and stagnant containers.",
    spCulexTarget: "Bites birds and humans.",
  },
  bn: {
    appTitle: "MOSAPP - মশা প্রজাতি শনাক্তকরণ ব্যবস্থা",
    edgeActive: "এজ সক্রিয়",
    offline: "অফলাইন",
    navInput: "ইনপুট",
    navConfidence: "বিশ্বাসযোগ্যতা",
    navIssues: "সমস্যা",
    navSpecies: "প্রজাতি ও পরিসংখ্যান",
    selectInput: "ইনপুট নির্বাচন করুন",
    selectInputSub: "শনাক্ত করতে একটি ছবির উৎস বেছে নিন",
    imgCapture: "ছবি তোলা",
    singleImage: "একক ছবি",
    multipleImage: "একাধিক ছবি",
    fileUpload: "ফোল্ডার আপলোড",
    remove: "সরান",
    identify: "প্রজাতি শনাক্ত করুন",
    viewStats: "মডেল পরিসংখ্যান দেখুন",
    predictionTitle: "ভবিষ্যদ্বাণীর বিশ্বাসযোগ্যতা",
    viewIssues: "অশনাক্ত / সমস্যাযুক্ত ছবি দেখুন",
    unidentified: "অশনাক্ত ছবি",
    speciesComposition: "প্রজাতির গঠন",
    total: "মোট",
    identifiedLabel: "শনাক্ত",
    tabIdentify: "শনাক্ত",
    tabHistory: "ইতিহাস",
    tabSpecies: "প্রজাতি",
    tabStats: "পরিসংখ্যান",
    themeDark: "ডার্ক মোডে যান",
    themeLight: "লাইট মোডে যান",

    checkingModelStatus: "মডেলের অবস্থা যাচাই করা হচ্ছে...",
    checkingEngine: "ইঞ্জিন যাচাই করা হচ্ছে...",
    modelReady: "মডেল প্রস্তুত · {backend} · {inputSize}px ইনপুট",
    readyShort: "মডেল প্রস্তুত · {backend}",
    engineOfflineStatus: "ইঞ্জিন অফলাইন — মডেল সার্ভারের সঙ্গে যোগাযোগ করা যায়নি।",
    edgeEngineBanner: "এজ ইঞ্জিন v2.4 · {backend} মডেল প্রস্তুত",
    edgeEngineUnavailable: "এজ ইঞ্জিন উপলব্ধ নেই",
    selectedImage: "নির্বাচিত ছবি",
    imagesSelected: "{count}টি ছবি নির্বাচিত",
    imagesReady: "{count}টি ছবি প্রস্তুত। {count}টি ছবি শনাক্ত করুন চাপুন।",
    imageReady: "ছবি প্রস্তুত। প্রজাতি শনাক্ত করুন চাপুন।",
    identifyImages: "{count}টি ছবি শনাক্ত করুন",
    identifying: "শনাক্ত করা হচ্ছে...",
    identifyingBatch: "{total} এর মধ্যে {current} শনাক্ত করা হচ্ছে...",
    analyzingBatch: "{name} বিশ্লেষণ করা হচ্ছে ({current}/{total})...",
    runningModel: "মডেল চালানো হচ্ছে...",
    doneIdentifiedOne: "সম্পন্ন। {count}টি ছবি শনাক্ত।",
    doneIdentifiedMany: "সম্পন্ন। {count}টি ছবি শনাক্ত।",
    failedIdentified: "{count}টি শনাক্ত · {failures}টি ব্যর্থ",
    onlyImages: "শুধুমাত্র ছবি ফাইল বেছে নিন।",
    fileTooLarge: "\"{name}\" ১০ MB এর চেয়ে বড়।",
    selectedPreview: "নির্বাচিত নমুনার প্রিভিউ",
    selectedSpecimenN: "{count} নম্বর নির্বাচিত নমুনা",
    problematicSpecimen: "সমস্যাযুক্ত নমুনা",
    identifiedSpecimen: "শনাক্ত নমুনা",
    justNow: "এইমাত্র",
    openSpeciesDetails: "প্রজাতির বিবরণ খুলুন",
    probabilitiesTitle: "{name} · সম্ভাবনা",
    allProbabilities: "সব শ্রেণির সম্ভাবনা",
    fallbackTitle: "শনাক্ত নমুনা",
    fallbackDesc: "শ্রেণীবিন্যাস ফলাফল",
    fallbackRisk: "ফলাফল",
    oodRejected: "অচেনা নমুনা / ফাঁদের আবর্জনা",
    oodRejectedTip: "এই ছবিতে মশা স্পষ্টভাবে দেখা যাচ্ছে না। একটি মাত্র মশার পরিষ্কার ক্লোজ-আপ ছবি দিন।",
    oodTitle: "শনাক্ত করা যায়নি",
    oodDesc: "কোনো মশার প্রজাতি মেলেনি",
    oodRisk: "পুনরায় যাচাই প্রয়োজন",

    itemCountOne: "{count}টি আইটেম",
    itemCountMany: "{count}টি আইটেম",
    noIssuesTitle: "কোনো সমস্যা নেই",
    noIssuesBody: "যে ছবিগুলি বৈধতা বা বিশ্লেষণে ব্যর্থ হয়, অথবা ৬০% এর নিচে বিশ্বাসযোগ্যতা পায়, সেগুলি এখানে দেখা যাবে।",
    tryAgain: "আবার চেষ্টা করুন",
    dismiss: "বাতিল",
    badLighting: "খারাপ আলো",
    overexposed: "অতিরিক্ত উজ্জ্বল",
    tooBlurry: "অস্পষ্ট ছবি",
    invalidFile: "অবৈধ ফাইল",
    fileTooLargeIssue: "ফাইল খুব বড়",
    lowConfidence: "কম বিশ্বাসযোগ্যতা",
    analysisFailed: "বিশ্লেষণ ব্যর্থ",
    badLightingTip: "উজ্জ্বল জায়গায় যান বা অন্ধকার এড়াতে ফ্ল্যাশ ব্যবহার করুন।",
    overexposedTip: "সরাসরি আলো কমান বা চারপাশের চকচকে আলো এড়িয়ে চলুন যাতে চিহ্নগুলো দেখা যায়।",
    tooBlurryTip: "ক্যামেরা স্থির রাখুন এবং মশার ওপর ফোকাস করতে স্ক্রিনে চাপুন।",
    invalidFileTip: "JPG, PNG, WEBP বা BMP ছবি বেছে নিন।",
    fileTooLargeTip: "ছবি ১০ MB বা তার ছোট হতে হবে।",
    lowConfidenceTip: "সেরা মিল ছিল মাত্র {pct}%। পরিচ্ছন্ন ও কেন্দ্রীভূত ছবি ব্যবহার করুন।",
    analysisFailedTip: "{message}",
    analysisFailedServer: "সার্ভার এই ছবিটি বিশ্লেষণ করতে পারেনি।",
    cameraTitle: "ছবি তুলুন",
    closeCamera: "ক্যামেরা বন্ধ করুন",
    cancel: "বাতিল",
    takePhoto: "ছবি তুলুন",
    uploadInstead: "পরিবর্তে আপলোড করুন",
    startingCamera: "ক্যামেরা চালু করা হচ্ছে...",
    cameraReady: "ক্যামেরা প্রস্তুত। ছবি তুলতে শাটার চাপুন।",
    cameraUnavailable: "ক্যামেরা উপলব্ধ নেই। পরিবর্তে একটি ছবি বেছে নিন।",
    cameraDenied: "ক্যামেরার অনুমতি প্রত্যাখ্যাত। পরিবর্তে একটি ছবি বেছে নিন।",
    captureFailed: "ছবিটি তোলা যায়নি। আবার চেষ্টা করুন।",
    cameraCancelled: "ক্যামেরা বন্ধ হয়েছে।",

    basedOnOne: "এই সেশনে {count}টি বিশ্লেষিত ছবির ভিত্তিতে",
    basedOnMany: "এই সেশনে {count}টি বিশ্লেষিত ছবির ভিত্তিতে",
    noImagesAnalyzed: "এখনো কোনো ছবি বিশ্লেষণ করা হয়নি",
    noSpeciesRecorded: "এখনো কোনো প্রজাতি নিবন্ধিত হয়নি",
    identifiedCountOne: "{count}টি শনাক্ত",
    identifiedCountMany: "{count}টি শনাক্ত",
    noSpeciesDataTitle: "এখনো প্রজাতির তথ্য নেই",
    noSpeciesDataBody: "প্রজাতির বিবরণ দেখতে কমপক্ষে একটি ছবি বিশ্লেষণ করুন।",
    foundPct: "{count}টি পাওয়া ({pct}%)",
    diseasesCarried: "বাহিত রোগ",
    behaviorHabitats: "আচরণ ও আবাসস্থল",
    whenBite: "কখন কামড়ায়:",
    whereBreed: "কোথায় প্রজনন করে:",
    target: "লক্ষ্য:",

    spAedesName: "এডিস ইজিপ্টি",
    spAedesTitle: "হলুদ জ্বর ও ডেঙ্গু মশা",
    spAedesDesc: "শহরের পাত্রে প্রজননকারী",
    spAedesRisk: "উচ্চ ঝুঁকি · ডেঙ্গু / জিকা",
    spAedesRiskShort: "উচ্চ ঝুঁকি",
    spAedesTag: "উচ্চ ভেক্টর",
    spAedesDisease1: "ডেঙ্গু ভাইরাস",
    spAedesDisease2: "জিকা ভাইরাস",
    spAedesDisease3: "চিকুনগুন্যা",
    spAedesDisease4: "হলুদ জ্বর",
    spAedesBite: "মূলত দিনের বেলা।",
    spAedesBreed: "কৃত্রিম পাত্র, টায়ার ও নর্দমা।",
    spAedesTarget: "ঘরের ভিতরে মানুষ কামড়াতে পছন্দ করে।",
    spAnophelesName: "অ্যানোফিলিস স্টেফেনসি",
    spAnophelesTitle: "শহরের ম্যালেরিয়া ভেক্টর",
    spAnophelesDesc: "মিঠা পানিতে প্রজননকারী",
    spAnophelesRisk: "উচ্চ ঝুঁকি · ম্যালেরিয়া",
    spAnophelesRiskShort: "উচ্চ ঝুঁকি",
    spAnophelesTag: "উচ্চ ভেক্টর",
    spAnophelesDisease1: "ম্যালেরিয়া পরজীবী",
    spAnophelesDisease2: "শহরের ম্যালেরিয়া",
    spAnophelesBite: "মূলত রাতে ও ভোরে।",
    spAnophelesBreed: "মিঠা পানির পুকুর, কূপ ও সেচ নালা।",
    spAnophelesTarget: "বাইরে মানুষ ও প্রাণী কামড়ায়।",
    spCulexName: "কুলেক্স কুইনকুইফাসিয়াটাস",
    spCulexTitle: "দক্ষিণের গৃহ মশা",
    spCulexDesc: "দূষিত পানিতে প্রজননকারী",
    spCulexRisk: "মাঝারি ঝুঁকি · WNV",
    spCulexRiskShort: "মাঝারি ঝুঁকি",
    spCulexTag: "মাঝারি",
    spCulexDisease1: "পশ্চিম নাইল ভাইরাস",
    spCulexDisease2: "ফাইলেরিয়াসিস",
    spCulexBite: "মূলত রাতে।",
    spCulexBreed: "দূষিত পানি, নর্দমা ও স্থবির পাত্র।",
    spCulexTarget: "পাখি ও মানুষ কামড়ায়।",
  },
};

let currentLang = "en";
try {
  if (localStorage.getItem("mosapp-lang") === "bn") currentLang = "bn";
} catch (error) {
  // Storage may be unavailable; English is the default.
}

let currentTheme = "light";
try {
  if (localStorage.getItem(THEME_KEY) === "dark") currentTheme = "dark";
} catch (error) {
  // Storage may be unavailable; light theme is the default.
}

function t(key, vars = {}) {
  const value = (I18N[currentLang] && I18N[currentLang][key]) ?? I18N.en[key] ?? key;
  return value.replace(/\{(\w+)\}/g, (_, name) => String(vars[name] ?? ""));
}

function countKey(singular, plural, count) {
  return count === 1 ? singular : plural;
}

const SPECIES = {
  AEDES: {
    nameKey: "spAedesName",
    titleKey: "spAedesTitle",
    descKey: "spAedesDesc",
    riskKey: "spAedesRisk",
    riskShortKey: "spAedesRiskShort",
    tagKey: "spAedesTag",
    riskClass: "red",
    tagClass: "high",
    dotClass: "forest",
    image: "assets/aedes.jpg",
    diseaseKeys: ["spAedesDisease1", "spAedesDisease2", "spAedesDisease3", "spAedesDisease4"],
    behaviorKeys: { bite: "spAedesBite", breed: "spAedesBreed", target: "spAedesTarget" },
  },
  ANOPHELES: {
    nameKey: "spAnophelesName",
    titleKey: "spAnophelesTitle",
    descKey: "spAnophelesDesc",
    riskKey: "spAnophelesRisk",
    riskShortKey: "spAnophelesRiskShort",
    tagKey: "spAnophelesTag",
    riskClass: "red",
    tagClass: "high",
    dotClass: "amber",
    image: "assets/anopheles.jpg",
    diseaseKeys: ["spAnophelesDisease1", "spAnophelesDisease2"],
    behaviorKeys: {
      bite: "spAnophelesBite",
      breed: "spAnophelesBreed",
      target: "spAnophelesTarget",
    },
  },
  CULEX: {
    nameKey: "spCulexName",
    titleKey: "spCulexTitle",
    descKey: "spCulexDesc",
    riskKey: "spCulexRisk",
    riskShortKey: "spCulexRiskShort",
    tagKey: "spCulexTag",
    riskClass: "blue",
    tagClass: "moderate",
    dotClass: "blue",
    image: "assets/culex.jpg",
    diseaseKeys: ["spCulexDisease1", "spCulexDisease2"],
    behaviorKeys: { bite: "spCulexBite", breed: "spCulexBreed", target: "spCulexTarget" },
  },
};

function sp(info, field) {
  return t(info[field + "Key"]);
}

const ICONS = {
  bulb: '<svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" stroke-linecap="round" stroke-linejoin="round"></path></svg>',
  sun: '<svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" stroke-linecap="round" stroke-linejoin="round"></path></svg>',
  drop: '<svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" stroke-linecap="round" stroke-linejoin="round"></path></svg>',
  home: '<svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" stroke-linecap="round" stroke-linejoin="round"></path></svg>',
  check: '<svg fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24" style="width:28px;height:28px;color:#158057"><path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" stroke-linecap="round" stroke-linejoin="round"></path></svg>',
  bug: '<svg fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24" style="width:28px;height:28px;color:#94a3b8"><path d="M12 4v1m6 11h2m-6 0h-4m0 0H4m8 0v6m-4-6V8a4 4 0 018 0v7M6 10l-2-2m14 0l-2 2" stroke-linecap="round" stroke-linejoin="round"></path></svg>',
  behavior: '<svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064" stroke-linecap="round" stroke-linejoin="round"></path></svg>',
  chevron: '<svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M9 5l7 7-7 7" stroke-linecap="round" stroke-linejoin="round"></path></svg>',
};

let selectedFiles = [];
let previewUrls = [];
let selectionLabel = null;
let sessionResults = [];
let sessionIssues = [];
let healthData = null;
let statusState = { key: "checkingModelStatus", vars: {}, isError: false };
let edgeState = "checking";
let bannerState = { key: "checkingEngine", vars: {} };
let predictState = "idle";
let cameraStream = null;
let cameraRequestId = 0;

function makeEl(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined) el.textContent = text;
  return el;
}

function setStatusKey(key, vars = {}, isError = false) {
  statusState = { key, vars, isError };
  renderStatus();
}

function renderStatus() {
  statusEl.textContent = t(statusState.key, statusState.vars);
  statusEl.classList.toggle("error", statusState.isError);
}

function renderEdge() {
  const label = document.getElementById("edgeLabel");
  const dot = document.getElementById("edgeDot");
  if (!label || !dot) return;
  label.textContent = t(edgeState === "active" ? "edgeActive" : edgeState === "offline" ? "offline" : "checkingEngine");
  dot.style.background = edgeState === "offline" ? "#ef4444" : "#10b981";
}

function renderBanner() {
  const text = document.getElementById("bannerText");
  const dot = document.getElementById("bannerDot");
  if (!text || !dot) return;
  text.textContent = t(bannerState.key, bannerState.vars);
  dot.style.background = bannerState.key === "edgeEngineUnavailable" ? "#ef4444" : "#158057";
}

function applyStaticTranslations() {
  document.documentElement.lang = currentLang === "bn" ? "bn" : "en";
  document.title = t("appTitle");
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    el.textContent = t(el.dataset.i18n);
  });
  document.querySelectorAll("[data-i18n-aria]").forEach((el) => {
    el.setAttribute("aria-label", t(el.dataset.i18nAria));
  });
  document.querySelectorAll("[data-lang]").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.lang === currentLang);
  });
  renderEdge();
}

function refreshDynamicTranslations() {
  renderStatus();
  renderBanner();
  renderSelectionLabel();
  updatePredictButton();
  renderPreviews();
  renderResults();
  renderIssues();
  renderStats();
}

function setLanguage(lang) {
  currentLang = lang === "bn" ? "bn" : "en";
  try {
    localStorage.setItem("mosapp-lang", currentLang);
  } catch (error) {
    // Ignore storage failures.
  }
  applyStaticTranslations();
  refreshDynamicTranslations();
  applyTheme(currentTheme);
}

document.querySelectorAll("[data-lang]").forEach((btn) => {
  btn.addEventListener("click", () => setLanguage(btn.dataset.lang));
});

function applyTheme(theme) {
  currentTheme = theme === "dark" ? "dark" : "light";
  const root = document.documentElement;
  root.setAttribute("data-theme", currentTheme);
  root.style.colorScheme = currentTheme;
  try {
    localStorage.setItem(THEME_KEY, currentTheme);
  } catch (error) {
    // Ignore storage failures.
  }
  const label = t(currentTheme === "dark" ? "themeLight" : "themeDark");
  themeToggle.setAttribute("aria-label", label);
  themeToggle.title = label;
}

themeToggle.addEventListener("click", () => {
  applyTheme(currentTheme === "dark" ? "light" : "dark");
});

async function loadHealth() {
  try {
    const response = await fetch("/health");
    const data = await response.json();
    if (!response.ok) throw new Error("health check failed");
    healthData = data;
    const backend = String(data.model_backend || "model").toUpperCase();
    setStatusKey("modelReady", { backend, inputSize: data.input_size || 224 });
    edgeState = "active";
    bannerState = { key: "edgeEngineBanner", vars: { backend } };
  } catch (error) {
    healthData = null;
    setStatusKey("engineOfflineStatus", {}, true);
    edgeState = "offline";
    bannerState = { key: "edgeEngineUnavailable", vars: {} };
  }
  renderEdge();
  renderBanner();
}
loadHealth();

function switchScreen(targetId) {
  document.querySelectorAll(".view-panel").forEach((panel) => {
    panel.classList.toggle("active", panel.id === targetId);
  });
  document.querySelectorAll(".screen-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.target === targetId);
  });
  const tabForScreen = {
    "input-screen": "tab-identify",
    "results-screen": "tab-history",
    "errors-screen": "tab-history",
    "species-screen": "tab-species",
  };
  const activeTabId = tabForScreen[targetId];
  document.querySelectorAll(".tab").forEach((tab) => {
    tab.classList.toggle("active", tab.id === activeTabId);
  });
  const main = document.querySelector(".content");
  if (main) main.scrollTop = 0;
}

document.querySelectorAll(".screen-btn, .tab").forEach((btn) => {
  btn.addEventListener("click", () => {
    if (btn.dataset.target) switchScreen(btn.dataset.target);
  });
});
document.getElementById("viewStatsLink").addEventListener("click", () => {
  renderStats();
  switchScreen("species-screen");
});
document.getElementById("viewIssuesBtn").addEventListener("click", () => {
  renderIssues();
  switchScreen("errors-screen");
});

// Delegated so dynamically created issue buttons also work.
document.addEventListener("click", (event) => {
  const btn = event.target.closest("[data-mode]");
  if (!btn) return;
  const mode = btn.dataset.mode;
  if (mode === "camera") {
    openCamera();
    return;
  }
  if (mode === "file") {
    folderInput.value = "";
    folderInput.click();
    return;
  }
  fileInput.multiple = mode === "multiple";
  fileInput.value = "";
  fileInput.click();
});

function restoreStatusAfterCamera() {
  setStatusKey(
    healthData ? "readyShort" : "engineOfflineStatus",
    { backend: String(healthData?.model_backend || "").toUpperCase() },
    !healthData
  );
}

function stopCameraStream() {
  if (cameraStream) {
    cameraStream.getTracks().forEach((track) => track.stop());
    cameraStream = null;
  }
  cameraVideo.srcObject = null;
}

function closeCamera() {
  cameraRequestId += 1;
  stopCameraStream();
  cameraModal.hidden = true;
  cameraMessage.hidden = true;
}

function openCameraFallback(error) {
  closeCamera();
  const denied =
    error && (error.name === "NotAllowedError" || error.name === "PermissionDeniedError");
  setStatusKey(denied ? "cameraDenied" : "cameraUnavailable", {}, true);
  cameraInput.value = "";
  cameraInput.click();
}

async function openCamera() {
  if (
    !navigator.mediaDevices ||
    typeof navigator.mediaDevices.getUserMedia !== "function" ||
    !window.isSecureContext
  ) {
    openCameraFallback();
    return;
  }

  const requestId = ++cameraRequestId;
  cameraMessage.hidden = true;
  cameraModal.hidden = false;
  setStatusKey("startingCamera");

  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: "environment" } },
      audio: false,
    });
    if (requestId !== cameraRequestId) {
      stream.getTracks().forEach((track) => track.stop());
      return;
    }
    cameraStream = stream;
    cameraVideo.srcObject = stream;
    await cameraVideo.play();
    setStatusKey("cameraReady");
  } catch (error) {
    if (requestId !== cameraRequestId) return;
    openCameraFallback(error);
  }
}

function capturePhoto() {
  if (!cameraVideo.videoWidth || !cameraVideo.videoHeight) {
    setStatusKey("captureFailed", {}, true);
    return;
  }
  const canvas = document.createElement("canvas");
  canvas.width = cameraVideo.videoWidth;
  canvas.height = cameraVideo.videoHeight;
  canvas.getContext("2d").drawImage(cameraVideo, 0, 0);
  canvas.toBlob((blob) => {
    if (!blob) {
      setStatusKey("captureFailed", {}, true);
      return;
    }
    const file = new File([blob], `camera_${Date.now()}.jpg`, { type: "image/jpeg" });
    closeCamera();
    acceptFiles([file]);
  }, "image/jpeg", 0.92);
}

[cameraClose, cameraCancel].forEach((btn) => {
  btn.addEventListener("click", () => {
    const wasOpen = !cameraModal.hidden;
    closeCamera();
    if (wasOpen) setStatusKey("cameraCancelled");
    else restoreStatusAfterCamera();
  });
});
cameraShutter.addEventListener("click", capturePhoto);
cameraFallback.addEventListener("click", () => {
  closeCamera();
  cameraInput.value = "";
  cameraInput.click();
});
cameraInput.addEventListener("change", (event) => {
  acceptFiles(event.target.files);
  event.target.value = "";
});

function renderSelectionLabel() {
  if (!selectionLabel) {
    fileNameEl.textContent = t("selectedImage");
    return;
  }
  fileNameEl.textContent = selectionLabel.key
    ? t(selectionLabel.key, selectionLabel.vars)
    : selectionLabel.value;
}

function updatePredictButton() {
  if (predictState === "busy") {
    predictBtn.textContent =
      selectedFiles.length > 1
        ? t("identifyingBatch", predictState.vars)
        : t("identifying");
    return;
  }
  predictBtn.textContent =
    selectedFiles.length > 1
      ? t("identifyImages", { count: selectedFiles.length })
      : t("identify");
}

function renderPreviews() {
  previewGrid.innerHTML = "";
  previewGrid.classList.toggle("single", previewUrls.length === 1);
  previewUrls.forEach((url, index) => {
    const img = document.createElement("img");
    img.src = url;
    img.alt =
      previewUrls.length > 1
        ? t("selectedSpecimenN", { count: index + 1 })
        : t("selectedPreview");
    previewGrid.appendChild(img);
  });
}

function addIssue(name, reasonKey, tipKey, imageUrl, tipVars = {}) {
  if (sessionIssues.some((issue) => issue.name === name && issue.reasonKey === reasonKey)) return;
  sessionIssues.push({ name, reasonKey, tipKey, tipVars, imageUrl, time: new Date() });
  renderIssues();
}

async function checkImageQuality(url, name) {
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const canvas = document.createElement("canvas");
    const n = 64;
    canvas.width = n;
    canvas.height = n;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    ctx.drawImage(img, 0, 0, n, n);
    const data = ctx.getImageData(0, 0, n, n).data;
    const gray = new Float32Array(n * n);
    let sum = 0;
    for (let i = 0; i < gray.length; i++) {
      gray[i] = 0.299 * data[i * 4] + 0.587 * data[i * 4 + 1] + 0.114 * data[i * 4 + 2];
      sum += gray[i];
    }
    const brightness = sum / gray.length;
    let s = 0;
    let s2 = 0;
    let count = 0;
    for (let y = 1; y < n - 1; y++) {
      for (let x = 1; x < n - 1; x++) {
        const i = y * n + x;
        const lap = gray[i - 1] + gray[i + 1] + gray[i - n] + gray[i + n] - 4 * gray[i];
        s += lap;
        s2 += lap * lap;
        count++;
      }
    }
    const sharpness = s2 / count - (s / count) ** 2;

    if (brightness < DARK_THRESHOLD) {
      addIssue(name, "badLighting", "badLightingTip", url);
    } else if (brightness > BRIGHT_THRESHOLD) {
      addIssue(name, "overexposed", "overexposedTip", url);
    }
    if (sharpness < BLUR_THRESHOLD) {
      addIssue(name, "tooBlurry", "tooBlurryTip", url);
    }
  } catch (error) {
    // If local quality analysis fails, the server result still stands.
  }
}

function resetSessionState() {
  sessionResults = [];
  sessionIssues = [];
  renderResults();
  renderStats();
  renderIssues();
}

function fileDisplayName(file) {
  return file.webkitRelativePath || file.name;
}

function acceptFiles(fileList) {
  const incoming = Array.from(fileList || []);
  if (!incoming.length) return;

  switchScreen("input-screen");
  resetSessionState();

  const images = [];
  let tooLargeName = null;
  for (const file of incoming) {
    const name = fileDisplayName(file);
    if (!file.type.startsWith("image/")) {
      addIssue(name, "invalidFile", "invalidFileTip", null);
      continue;
    }
    if (file.size > MAX_BYTES) {
      addIssue(name, "fileTooLargeIssue", "fileTooLargeTip", null);
      tooLargeName = tooLargeName || name;
      continue;
    }
    images.push(file);
  }

  if (!images.length) {
    setStatusKey(
      tooLargeName ? "fileTooLarge" : "onlyImages",
      { name: tooLargeName || "" },
      true
    );
    return;
  }

  selectedFiles = images;
  previewUrls = images.map((file) => URL.createObjectURL(file));
  renderPreviews();

  selectionBox.hidden = false;
  selectionLabel =
    images.length > 1
      ? { key: "imagesSelected", vars: { count: images.length } }
      : { value: fileDisplayName(images[0]) };
  renderSelectionLabel();
  predictState = "idle";
  updatePredictButton();
  setStatusKey(
    images.length > 1 ? "imagesReady" : "imageReady",
    { count: images.length }
  );

  images.forEach((file, index) => checkImageQuality(previewUrls[index], fileDisplayName(file)));
}

function clearFile() {
  resetSessionState();
  selectedFiles = [];
  previewUrls = [];
  selectionLabel = null;
  predictState = "idle";
  fileInput.value = "";
  folderInput.value = "";
  previewGrid.innerHTML = "";
  selectionBox.hidden = true;
  updatePredictButton();
  setStatusKey(
    healthData ? "readyShort" : "engineOfflineStatus",
    { backend: String(healthData?.model_backend || "").toUpperCase() },
    !healthData
  );
}

fileInput.addEventListener("change", (event) => {
  acceptFiles(event.target.files);
});
folderInput.addEventListener("change", (event) => {
  acceptFiles(event.target.files);
});
clearBtn.addEventListener("click", clearFile);

function renderIssues() {
  const list = document.getElementById("issueList");
  document.getElementById("issueCount").textContent = t(
    countKey("itemCountOne", "itemCountMany", sessionIssues.length),
    { count: sessionIssues.length }
  );
  list.innerHTML = "";

  if (!sessionIssues.length) {
    const empty = makeEl("div", "empty-state");
    empty.innerHTML = ICONS.check;
    empty.appendChild(makeEl("h3", null, t("noIssuesTitle")));
    empty.appendChild(makeEl("p", null, t("noIssuesBody")));
    list.appendChild(empty);
    return;
  }

  sessionIssues.forEach((issue) => {
    const card = makeEl("article", "specimen-card");
    const top = makeEl("div", "specimen-top");
    const main = makeEl("div", "specimen-main");
    const thumb = makeEl("div", "thumb" + (issue.imageUrl ? "" : " dark"));
    if (issue.imageUrl) {
      const img = document.createElement("img");
      img.src = issue.imageUrl;
      img.alt = t("problematicSpecimen");
      thumb.appendChild(img);
    } else {
      thumb.style.display = "grid";
      thumb.style.placeItems = "center";
      thumb.innerHTML = ICONS.bug;
    }
    const details = makeEl("div", "specimen-details");
    details.appendChild(
      makeEl("div", "specimen-file", new Date(issue.time).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }))
    );
    details.appendChild(makeEl("h3", "issue-title", issue.name));
    details.appendChild(makeEl("span", "issue-tag", t(issue.reasonKey)));
    main.append(thumb, details);
    top.appendChild(main);
    card.appendChild(top);

    const tip = makeEl("div", "tip-box");
    tip.innerHTML = ICONS.bulb;
    tip.appendChild(makeEl("p", null, t(issue.tipKey, issue.tipVars)));
    card.appendChild(tip);

    const actions = makeEl("div", "issue-actions");
    const retry = makeEl("button", "primary-small", t("tryAgain"));
    retry.type = "button";
    retry.dataset.mode = "single";
    const dismiss = makeEl("button", "secondary-small", t("dismiss"));
    dismiss.type = "button";
    dismiss.addEventListener("click", () => {
      sessionIssues = sessionIssues.filter((item) => item !== issue);
      renderIssues();
    });
    actions.append(retry, dismiss);
    card.appendChild(actions);
    list.appendChild(card);
  });
}

function buildSpecimenCard(item, isBatch) {
  const { data, imageUrl, name } = item;
  const predicted = data.predicted_class;
  const confidence = Number(data.confidence) || 0;
  const info = data.ood_rejected
    ? {
        nameKey: null,
        titleKey: "oodTitle",
        descKey: "oodDesc",
        riskKey: "oodRisk",
        riskClass: "blue",
      }
    : SPECIES[predicted] || {
        nameKey: null,
        titleKey: "fallbackTitle",
        descKey: "fallbackDesc",
        riskKey: "fallbackRisk",
        riskClass: "blue",
      };
  const displayName = predicted && info.nameKey ? sp(info, "name") : predicted;

  const card = makeEl("article", "specimen-card");
  const top = makeEl("div", "specimen-top");
  const main = makeEl("div", "specimen-main");

  const thumb = makeEl("div", "thumb");
  if (imageUrl) {
    const img = document.createElement("img");
    img.src = imageUrl;
    img.alt = t("identifiedSpecimen");
    thumb.appendChild(img);
  }
  thumb.appendChild(makeEl("span", "zoom-badge", "10x"));

  const details = makeEl("div", "specimen-details");
  details.appendChild(
    makeEl(
      "div",
      "specimen-file",
      (isBatch ? name : t("selectedImage")) + " · " + t("justNow")
    )
  );
  details.appendChild(makeEl("h3", "specimen-name", displayName));
  details.appendChild(makeEl("p", "specimen-desc", sp(info, "title") + " — " + sp(info, "desc")));
  main.append(thumb, details);

  const chevron = makeEl("button", "icon-btn");
  chevron.type = "button";
  chevron.setAttribute("aria-label", t("openSpeciesDetails"));
  chevron.innerHTML = ICONS.chevron;
  chevron.addEventListener("click", () => {
    renderStats();
    switchScreen("species-screen");
  });

  top.append(main, chevron);
  card.appendChild(top);

  const mid = makeEl("div", "specimen-mid");
  const risk = makeEl("span", "risk-tag " + info.riskClass);
  risk.append(makeEl("span", "dot"), document.createTextNode(sp(info, "risk")));
  mid.append(risk, makeEl("span", "confidence-value", (confidence * 100).toFixed(1) + "%"));
  card.appendChild(mid);

  const progress = makeEl("div", "progress");
  const fill = makeEl("div", "progress-fill");
  progress.appendChild(fill);
  card.appendChild(progress);
  requestAnimationFrame(() => {
    fill.style.width = Math.min(100, Math.max(0, confidence * 100)) + "%";
  });

  return card;
}

function buildProbabilityCard(item, isBatch) {
  const probCard = makeEl("div", "prob-card");
  probCard.appendChild(
    makeEl(
      "h3",
      null,
      isBatch ? t("probabilitiesTitle", { name: item.name }) : t("allProbabilities")
    )
  );
  Object.entries(item.data.probabilities || {}).forEach(([name, score]) => {
    const value = Number(score) || 0;
    const row = makeEl("div", "prob-row" + (name === item.data.predicted_class ? " top" : ""));
    row.appendChild(makeEl("span", "prob-label", name));
    const bar = makeEl("div", "prob-bar");
    const barFill = makeEl("div");
    bar.appendChild(barFill);
    row.append(bar, makeEl("span", "prob-val", (value * 100).toFixed(1) + "%"));
    probCard.appendChild(row);
    requestAnimationFrame(() => {
      barFill.style.width = Math.min(100, Math.max(0, value * 100)) + "%";
    });
  });
  return probCard;
}

function renderResults() {
  resultCards.innerHTML = "";
  const isBatch = sessionResults.length > 1;
  sessionResults.forEach((item) => {
    resultCards.appendChild(buildSpecimenCard(item, isBatch));
    resultCards.appendChild(buildProbabilityCard(item, isBatch));
  });
  resultCount.textContent = t("identifiedCountMany", { count: sessionResults.length });
}

function renderSpeciesDetail(counts, total) {
  const detail = document.getElementById("speciesDetail");
  detail.innerHTML = "";

  if (!total) {
    detail.className = "empty-state";
    detail.innerHTML = ICONS.bug;
    detail.appendChild(makeEl("h3", null, t("noSpeciesDataTitle")));
    detail.appendChild(makeEl("p", null, t("noSpeciesDataBody")));
    return;
  }

  detail.className = "detail-card";
  const topClass = CLASSES.reduce((a, b) => (counts[b] > counts[a] ? b : a), CLASSES[0]);
  const info = SPECIES[topClass];
  const sample = sessionResults.find((item) => item.data.predicted_class === topClass);

  const hero = makeEl("div", "hero");
  const img = document.createElement("img");
  img.src = sample ? sample.imageUrl : info.image;
  img.alt = sp(info, "name");
  hero.appendChild(img);

  const badges = makeEl("div", "hero-badges");
  const risk = makeEl("span", "hero-risk");
  risk.append(makeEl("span", "hero-dot"), document.createTextNode(sp(info, "riskShort")));
  badges.append(
    risk,
    makeEl(
      "span",
      "hero-count",
      t("foundPct", {
        count: counts[topClass],
        pct: Math.round((counts[topClass] / total) * 100),
      })
    )
  );
  hero.appendChild(badges);

  const caption = makeEl("div", "hero-caption");
  caption.append(makeEl("h3", null, sp(info, "title")), makeEl("p", null, sp(info, "name")));
  hero.appendChild(caption);
  detail.appendChild(hero);

  const body = makeEl("div", "detail-body");
  body.appendChild(makeEl("div", "detail-label", t("diseasesCarried")));
  const chipRow = makeEl("div", "chip-row");
  info.diseaseKeys.forEach((key) => chipRow.appendChild(makeEl("span", "chip", t(key))));
  body.appendChild(chipRow);

  const dots = makeEl("div", "dots");
  dots.innerHTML = '<span class="on"></span><span></span><span></span>';
  body.appendChild(dots);

  const behavior = makeEl("div", "behavior");
  const head = makeEl("div", "behavior-head");
  const title = makeEl("span");
  title.innerHTML = ICONS.behavior + " " + t("behaviorHabitats");
  head.append(title);
  const chev = makeEl("span");
  chev.innerHTML = ICONS.chevron;
  head.appendChild(chev);
  behavior.appendChild(head);

  const box = makeEl("div", "behavior-box");
  [
    [ICONS.sun, "whenBite", info.behaviorKeys.bite],
    [ICONS.drop, "whereBreed", info.behaviorKeys.breed],
    [ICONS.home, "target", info.behaviorKeys.target],
  ].forEach(([icon, labelKey, valueKey]) => {
    const row = makeEl("div");
    row.innerHTML = icon;
    const text = document.createElement("span");
    text.append(makeEl("strong", null, t(labelKey) + " "), document.createTextNode(t(valueKey)));
    row.appendChild(text);
    box.appendChild(row);
  });
  behavior.appendChild(box);
  body.appendChild(behavior);
  detail.appendChild(body);
}

function renderStats() {
  const total = sessionResults.length;
  const counts = { AEDES: 0, CULEX: 0, ANOPHELES: 0 };
  sessionResults.forEach((item) => {
    const cls = item.data.predicted_class;
    if (counts[cls] !== undefined) counts[cls] += 1;
  });

  document.getElementById("donutTotal").textContent = String(total);
  document.getElementById("compositionSub").textContent = total
    ? t(countKey("basedOnOne", "basedOnMany", total), { count: total })
    : t("noImagesAnalyzed");

  if (!total) {
    document.getElementById("donut").style.background = "#e2e8f0";
  } else {
    let acc = 0;
    const stops = [];
    CLASSES.forEach((cls) => {
      const pct = (counts[cls] / total) * 100;
      if (pct > 0) {
        stops.push(`${DONUT_COLORS[cls]} ${acc}% ${acc + pct}%`);
        acc += pct;
      }
    });
    if (acc < 100) stops.push(`#94a3b8 ${acc}% 100%`);
    document.getElementById("donut").style.background = `conic-gradient(${stops.join(", ")})`;
  }

  const legend = document.getElementById("legend");
  legend.innerHTML = "";
  if (!total) {
    const row = makeEl("div", "legend-row");
    row.appendChild(makeEl("div", "legend-name muted", t("noSpeciesRecorded")));
    legend.appendChild(row);
  } else {
    CLASSES.forEach((cls) => {
      const count = counts[cls];
      const pct = Math.round((count / total) * 100);
      const info = SPECIES[cls];
      const row = makeEl("div", "legend-row");
      const left = makeEl("div", "legend-left");
      const texts = makeEl("div");
      texts.append(
        makeEl("div", "legend-name", sp(info, "name")),
        makeEl("div", "legend-sub", t("identifiedCountOne", { count }))
      );
      left.append(makeEl("span", "color-dot " + info.dotClass), texts);
      const right = makeEl("div", "legend-right");
      right.append(
        makeEl("span", "legend-pct", pct + "%"),
        makeEl("span", "tag " + info.tagClass, sp(info, "tag"))
      );
      row.append(left, right);
      legend.appendChild(row);
    });
  }

  renderSpeciesDetail(counts, total);
}

applyTheme(currentTheme);
applyStaticTranslations();
refreshDynamicTranslations();

predictBtn.addEventListener("click", async () => {
  if (!selectedFiles.length) return;

  const isBatch = selectedFiles.length > 1;
  let failures = 0;

  predictBtn.disabled = true;
  try {
    for (let i = 0; i < selectedFiles.length; i++) {
      const file = selectedFiles[i];
      if (isBatch) {
        predictState = { vars: { current: i + 1, total: selectedFiles.length } };
        updatePredictButton();
      } else {
        predictState = { vars: {} };
        updatePredictButton();
      }
      setStatusKey(
        isBatch ? "analyzingBatch" : "runningModel",
        { name: fileDisplayName(file), current: i + 1, total: selectedFiles.length }
      );

      const body = new FormData();
      body.append("file", file);

      try {
        const response = await fetch("/predict", { method: "POST", body });
        const data = await response.json();
        if (!response.ok) throw new Error(data.detail || t("analysisFailedServer"));

        sessionResults.push({ data, imageUrl: previewUrls[i], name: fileDisplayName(file), time: new Date() });
        const confidence = Number(data.confidence) || 0;
        if (data.ood_rejected) {
          addIssue(fileDisplayName(file), "oodRejected", "oodRejectedTip", previewUrls[i]);
        } else if (confidence < LOW_CONFIDENCE) {
          addIssue(
            fileDisplayName(file),
            "lowConfidence",
            "lowConfidenceTip",
            previewUrls[i],
            { pct: (confidence * 100).toFixed(1) }
          );
        }
      } catch (error) {
        failures += 1;
        addIssue(fileDisplayName(file), "analysisFailed", "analysisFailedTip", null, {
          message: error.message || t("analysisFailedServer"),
        });
      }
    }

    renderResults();
    renderStats();
    renderIssues();
    setStatusKey(
      failures ? "failedIdentified" : countKey("doneIdentifiedOne", "doneIdentifiedMany", sessionResults.length),
      { count: sessionResults.length, failures }
    );
    switchScreen("results-screen");
  } finally {
    predictBtn.disabled = false;
    predictState = "idle";
    updatePredictButton();
  }
});
