import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.181.2/+esm";
import { animate as animeAnimate } from "https://cdn.jsdelivr.net/npm/animejs@4.0.2/+esm";

const ASSET_ROOT = "/static/images/planets";
const SOUND_ROOTS = ["/static/audio", "/static/sounds", "/uploads"];

const CELESTIALS = [
    {
        key: "sun",
        name: "太阳",
        image: `${ASSET_ROOT}/sun.png`,
        radius: 0,
        size: 2.45,
        speed: 0,
        phase: 0,
        color: 0xffd166,
        keywords: ["明亮", "热量", "能量"],
        description: "声音像太阳一样明亮、稳定、有存在感，带着清晰的中心能量。",
        type: "star",
        tone: [196, 246.94, 392],
    },
    {
        key: "mercury",
        name: "水星",
        image: `${ASSET_ROOT}/mercury.png`,
        radius: 3.4,
        size: 0.62,
        speed: 0.88,
        phase: 1.1,
        color: 0xaeb7c9,
        keywords: ["敏捷", "轻快", "高频"],
        description: "声音节奏轻快，带有灵活的高频变化，像贴近太阳快速运行的水星。",
        tone: [329.63, 440, 659.25],
    },
    {
        key: "venus",
        name: "金星",
        image: `${ASSET_ROOT}/venus.png`,
        radius: 4.7,
        size: 0.86,
        speed: 0.62,
        phase: 2.7,
        color: 0xf0bd72,
        keywords: ["柔亮", "细腻", "温度"],
        description: "声音质感柔和而明亮，带有细腻的温度与圆润的包裹感。",
        tone: [261.63, 329.63, 523.25],
    },
    {
        key: "earth",
        name: "地球",
        image: `${ASSET_ROOT}/earth.png`,
        radius: 6.2,
        size: 0.92,
        speed: 0.48,
        phase: 3.9,
        color: 0x5ad7ff,
        keywords: ["自然", "稳定", "亲和"],
        description: "声音自然、均衡、亲和，像地球一样拥有现实感与可停留的稳定气质。",
        tone: [220, 277.18, 440],
    },
    {
        key: "mars",
        name: "火星",
        image: `${ASSET_ROOT}/mars.png`,
        radius: 7.75,
        size: 0.78,
        speed: 0.38,
        phase: 5.2,
        color: 0xff725c,
        keywords: ["干脆", "力量", "颗粒感"],
        description: "声音直接、有力量，略带颗粒感，像火星表面粗粝但醒目的红色地貌。",
        tone: [146.83, 220, 293.66],
    },
    {
        key: "jupiter",
        name: "木星",
        image: `${ASSET_ROOT}/jupiter.png`,
        radius: 9.8,
        size: 1.55,
        speed: 0.25,
        phase: 0.4,
        color: 0xd6a16c,
        keywords: ["宏大", "厚重", "层次"],
        description: "声音层次宽阔、体量感明显，像巨行星的环流在低频和中频之间缓慢展开。",
        tone: [110, 164.81, 220],
    },
    {
        key: "saturn",
        name: "土星",
        image: `${ASSET_ROOT}/saturn.png`,
        radius: 12.0,
        size: 1.34,
        speed: 0.19,
        phase: 2.05,
        color: 0xf1d18b,
        keywords: ["环绕", "优雅", "克制"],
        description: "声音平稳、优雅、克制，带着环绕式的层次和清晰边界。",
        tone: [130.81, 196, 261.63],
    },
    {
        key: "uranus",
        name: "天王星",
        image: `${ASSET_ROOT}/uranus.png`,
        radius: 14.15,
        size: 1.1,
        speed: 0.14,
        phase: 4.3,
        color: 0x89f0ff,
        keywords: ["遥远", "冷色", "梦幻"],
        description: "声音带着遥远、冷色、梦幻的空间感，像外层轨道里的蓝绿色微光。",
        tone: [174.61, 233.08, 349.23],
    },
    {
        key: "comet",
        name: "彗星",
        image: `${ASSET_ROOT}/comet.svg`,
        radius: 16.35,
        size: 0.92,
        speed: 0.36,
        phase: 5.85,
        color: 0xa8f7ff,
        keywords: ["明亮", "跳跃", "流动"],
        description: "声音具有明显的流动感与穿透感，像一条亮尾划过深空。",
        tone: [392, 493.88, 783.99],
        eccentricity: 0.28,
    },
    {
        key: "black-hole",
        name: "黑洞",
        image: `${ASSET_ROOT}/black-hole.png`,
        position: [-12.9, -6.15, -1.4],
        size: 2.08,
        color: 0x7b61ff,
        keywords: ["沉稳", "神秘", "低频"],
        description: "声音偏沉稳、内敛，像被暗色宇宙包裹的低频回声。",
        type: "blackhole",
        tone: [55, 82.41, 110],
    },
    {
        key: "black-hole-merge",
        name: "黑洞合并",
        image: `${ASSET_ROOT}/black-hole-merge.png`,
        position: [13.6, 5.7, -1.7],
        size: 2.22,
        color: 0xff7bbd,
        keywords: ["深沉", "强引力", "低频共振"],
        description: "声音更接近黑洞合并的厚重质感，带有强烈的低频能量和空间压迫感。",
        type: "blackhole",
        tone: [43.65, 65.41, 98],
    },
];

const FEATURE_LABELS = ["基频(Hz)", "谐波比", "共振峰Q值", "谱熵", "频谱质心(Hz)", "过零率"];
const FEATURE_WEIGHTS = [1.15, 1.1, 0.9, 1.0, 1.0, 0.95];
const PLANET_FEATURES = {
    "black-hole-merge": [229.69, 0.3090, 8.6650, 0.6383, 401.08, 0.043929],
    "black-hole": [148.99, 0.4905, 4.0302, 0.5028, 234.62, 0.024789],
    comet: [168.12, 0.1604, 5.1224, 0.7671, 1109.79, 0.267081],
    earth: [135.28, 0.3578, 4.7210, 0.5129, 297.54, 0.037523],
    jupiter: [424.04, 0.3005, 4.2751, 0.6675, 1178.93, 0.123810],
    mars: [214.08, 0.3096, 5.8661, 0.5277, 240.31, 0.026410],
    mercury: [204.17, 0.3766, 4.2397, 0.5155, 278.89, 0.048288],
    saturn: [304.15, 0.3083, 6.4121, 0.6915, 511.08, 0.053561],
    sun: [142.26, 0.8707, 12.8299, 0.1514, 143.97, 0.015944],
    uranus: [272.22, 0.2961, 6.2904, 0.7630, 2227.07, 0.213345],
    venus: [412.19, 0.6259, 6.3795, 0.4932, 297.53, 0.034890],
};

const state = {
    activeKey: null,
    hoverKey: null,
    matchKey: null,
    isMatchingFocus: false,
    pointer: new THREE.Vector2(10, 10),
    elapsed: 0,
};

const dom = {
    shell: document.getElementById("cosmos-shell"),
    canvas: document.getElementById("cosmos-canvas"),
    labels: document.getElementById("orbit-labels"),
    twinkle: document.querySelector(".star-twinkle-field"),
    comets: document.getElementById("comet-field"),
    trails: document.getElementById("cursor-trails"),
    startBtn: document.getElementById("start-record"),
    stopBtn: document.getElementById("stop-record"),
    playInputBtn: document.getElementById("play-input-audio"),
    uploadInput: document.getElementById("upload-audio"),
    uploadName: document.getElementById("upload-name"),
    statusText: document.getElementById("status-text"),
    timer: document.getElementById("timer"),
    mic: document.getElementById("mic-wrapper"),
    detailPanel: document.getElementById("detail-panel"),
    closeDetail: document.getElementById("close-detail"),
    detailKicker: document.getElementById("detail-kicker"),
    detailImage: document.getElementById("detail-image"),
    starName: document.getElementById("star-name"),
    matchChip: document.getElementById("match-chip"),
    matchScore: document.getElementById("match-score"),
    stopSound: document.getElementById("stop-sound"),
    keywords: document.getElementById("keywords"),
    description: document.getElementById("description"),
    top3Block: document.getElementById("top3-block"),
    top3List: document.getElementById("top3-list"),
    featureBlock: document.getElementById("feature-block"),
    featureGrid: document.getElementById("feature-grid"),
    algorithm: document.getElementById("algorithm"),
};

let audioContext = null;
let sourceNode = null;
let processorNode = null;
let muteNode = null;
let mediaStream = null;
let audioBuffers = [];
let sampleRate = 44100;
let timer = null;
let seconds = 0;
let synthContext = null;
let currentCelestialAudio = null;
let currentInputAudio = null;
let currentInputAudioUrl = null;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(38, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(0, 0, 31);

const renderer = new THREE.WebGLRenderer({
    canvas: dom.canvas,
    alpha: true,
    antialias: true,
    powerPreference: "high-performance",
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.65));
renderer.setSize(window.innerWidth, window.innerHeight, false);

const raycaster = new THREE.Raycaster();
const textureLoader = new THREE.TextureLoader();
const objects = new Map();
const labelMap = new Map();
const orbitGroup = new THREE.Group();
const blackHoleParticleGroup = new THREE.Group();
scene.add(orbitGroup, blackHoleParticleGroup);

scene.add(new THREE.AmbientLight(0x7895bd, 1.75));
const keyLight = new THREE.PointLight(0xaeeeff, 6, 80);
keyLight.position.set(-7, 9, 16);
scene.add(keyLight);
const warmLight = new THREE.PointLight(0xffd08a, 5, 52);
warmLight.position.set(0, 0, 8);
scene.add(warmLight);

function byKey(key) {
    return CELESTIALS.find((item) => item.key === key);
}

function cleanKey(fileOrKey = "") {
    return String(fileOrKey)
        .split("/")
        .pop()
        .replace(/\.[^.]+$/, "")
        .toLowerCase();
}

function setStatus(text) {
    dom.statusText.textContent = text;
}

function formatFeatureNumber(value) {
    const number = Number(value);
    if (!Number.isFinite(number)) return "--";
    if (Math.abs(number) >= 100) return number.toFixed(2);
    if (Math.abs(number) >= 10) return number.toFixed(3);
    return number.toFixed(4);
}

function valuesFromFeatureObject(features) {
    if (!features) return null;
    if (Array.isArray(features)) return features.map(Number);
    return FEATURE_LABELS.map((label) => Number(features[label]));
}

function singleFeatureMatch(input, planet) {
    const a = Number(input);
    const b = Number(planet);
    if (!Number.isFinite(a) || !Number.isFinite(b)) return 0;
    const scale = Math.max(Math.abs(a), Math.abs(b), 1e-6);
    const ratioDistance = Math.abs(a - b) / scale;
    return Math.round((100 / (1 + ratioDistance * ratioDistance * 4)) * 10) / 10;
}

function buildFallbackFeatureComparison(features, planetKey) {
    const inputValues = valuesFromFeatureObject(features);
    const planetValues = PLANET_FEATURES[planetKey];
    if (!inputValues || !planetValues) return null;

    const weightSum = FEATURE_WEIGHTS.reduce((sum, weight) => sum + weight, 0);
    return FEATURE_LABELS.map((name, index) => ({
        name,
        input: inputValues[index],
        planet: planetValues[index],
        match: singleFeatureMatch(inputValues[index], planetValues[index]),
        weight: FEATURE_WEIGHTS[index],
        weight_percent: Math.round((FEATURE_WEIGHTS[index] / weightSum) * 1000) / 10,
    }));
}

function buildFormulaText(score) {
    const scorePart = Number.isFinite(Number(score)) ? `当前整体匹配度：${Number(score).toFixed(1)}%。` : "";
    return `${scorePart} 公式：六维特征先按参考星系标准化，距离 = sqrt(sum((标准化差异 × 权重)^2) / sum(权重^2))，整体匹配度 = 100 / (1 + 距离^2)。权重：基频1.15、谐波比1.10、共振峰Q值0.90、谱熵1.00、频谱质心1.00、过零率0.95。`;
}

function seededRandom(seed) {
    let value = seed % 2147483647;
    return () => {
        value = (value * 16807) % 2147483647;
        return (value - 1) / 2147483646;
    };
}

function makeGlowTexture(colorA = "#ffffff", colorB = "rgba(88,215,255,0)") {
    const canvas = document.createElement("canvas");
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext("2d");
    const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    gradient.addColorStop(0, colorA);
    gradient.addColorStop(0.22, colorA);
    gradient.addColorStop(1, colorB);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(canvas);
}

const glowTexture = makeGlowTexture("rgba(255,255,255,0.95)", "rgba(88,215,255,0)");

function createOrbit(radius, color, eccentricity = 0) {
    if (!radius) return;
    const points = [];
    for (let i = 0; i <= 240; i += 1) {
        const angle = (i / 240) * Math.PI * 2;
        const x = Math.cos(angle) * radius * (1 + eccentricity);
        const y = Math.sin(angle) * radius * (0.62 - eccentricity * 0.22);
        points.push(new THREE.Vector3(x, y, -0.45));
    }
    const geometry = new THREE.BufferGeometry().setFromPoints(points);
    const material = new THREE.LineBasicMaterial({
        color: 0x536171,
        transparent: true,
        opacity: 0.2,
        blending: THREE.AdditiveBlending,
    });
    orbitGroup.add(new THREE.LineLoop(geometry, material));
}

function createLabel(item) {
    const label = document.createElement("span");
    label.className = "planet-label";
    label.textContent = item.name;
    label.dataset.key = item.key;
    dom.labels.appendChild(label);
    labelMap.set(item.key, label);
}

function createCelestial(item) {
    createLabel(item);
    createOrbit(item.radius, item.color, item.eccentricity || 0);

    const map = textureLoader.load(item.image);
    map.colorSpace = THREE.SRGBColorSpace;

    const material = new THREE.SpriteMaterial({
        map,
        transparent: true,
        depthWrite: false,
        opacity: item.type === "blackhole" ? 0.92 : 1,
    });
    const sprite = new THREE.Sprite(material);
    sprite.scale.set(item.size, item.size, 1);
    sprite.userData = {
        key: item.key,
        baseSize: item.size,
        focusScale: 1,
        hoverScale: 1,
        pulse: 0,
        material,
        item,
    };

    if (item.position) {
        sprite.position.set(...item.position);
    }

    scene.add(sprite);

    const glowMaterial = new THREE.SpriteMaterial({
        map: glowTexture,
        color: item.color,
        transparent: true,
        opacity: item.type === "blackhole" ? 0.23 : 0.18,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
    });
    const glow = new THREE.Sprite(glowMaterial);
    glow.scale.set(item.size * 2.65, item.size * 2.65, 1);
    sprite.add(glow);

    objects.set(item.key, { item, sprite, glow, material, glowMaterial });

    if (item.type === "blackhole") {
        createBlackHoleParticles(item);
    }
}

function createBlackHoleParticles(item) {
    const rand = seededRandom(item.key.length * 999);
    const count = 280;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const color = new THREE.Color(item.color);

    for (let i = 0; i < count; i += 1) {
        const angle = rand() * Math.PI * 2;
        const ring = item.size * (1.6 + rand() * 2.4);
        const tilt = 0.28 + rand() * 0.18;
        positions[i * 3] = item.position[0] + Math.cos(angle) * ring;
        positions[i * 3 + 1] = item.position[1] + Math.sin(angle) * ring * tilt;
        positions[i * 3 + 2] = item.position[2] + (rand() - 0.5) * 0.8;
        colors[i * 3] = color.r;
        colors[i * 3 + 1] = color.g;
        colors[i * 3 + 2] = color.b;
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    const material = new THREE.PointsMaterial({
        size: 0.045,
        vertexColors: true,
        transparent: true,
        opacity: 0.62,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
    });
    const points = new THREE.Points(geometry, material);
    points.userData = { anchor: item.position.slice(), seed: item.key.length * 31 };
    blackHoleParticleGroup.add(points);
}

function createStarField() {
    const rand = seededRandom(4289);
    const count = 4200;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const twinkles = new Float32Array(count);

    for (let i = 0; i < count; i += 1) {
        const radius = 12 + Math.pow(rand(), 0.38) * 54;
        const angle = rand() * Math.PI * 2;
        const cluster = rand() > 0.72 ? 0.42 + rand() * 0.28 : 1;
        const y = (rand() - 0.5) * 41 * cluster;
        positions[i * 3] = Math.cos(angle) * radius * cluster;
        positions[i * 3 + 1] = y;
        positions[i * 3 + 2] = -9 - rand() * 35;

        const tint = rand();
        const color = new THREE.Color(tint > 0.86 ? 0xdde6ef : tint > 0.55 ? 0x9fb8c9 : 0xffffff);
        colors[i * 3] = color.r;
        colors[i * 3 + 1] = color.g;
        colors[i * 3 + 2] = color.b;
        sizes[i] = rand() > 0.94 ? 3.5 + rand() * 4.5 : 0.8 + Math.pow(rand(), 2) * 2.8;
        twinkles[i] = rand() * Math.PI * 2;
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    geometry.setAttribute("size", new THREE.BufferAttribute(sizes, 1));
    geometry.setAttribute("twinkle", new THREE.BufferAttribute(twinkles, 1));
    const material = new THREE.ShaderMaterial({
        uniforms: {
            uTime: { value: 0 },
            uOpacity: { value: 0.86 },
        },
        vertexShader: `
            attribute float size;
            attribute float twinkle;
            varying vec3 vColor;
            varying float vPulse;
            uniform float uTime;
            void main() {
                vColor = color;
                vPulse = 0.62 + 0.38 * sin(uTime * (0.9 + mod(twinkle, 1.7)) + twinkle);
                vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
                gl_PointSize = size * vPulse * (220.0 / max(8.0, -mvPosition.z));
                gl_Position = projectionMatrix * mvPosition;
            }
        `,
        fragmentShader: `
            varying vec3 vColor;
            varying float vPulse;
            uniform float uOpacity;
            void main() {
                vec2 uv = gl_PointCoord - vec2(0.5);
                float d = length(uv);
                float alpha = smoothstep(0.5, 0.05, d) * uOpacity * vPulse;
                gl_FragColor = vec4(vColor, alpha);
            }
        `,
        vertexColors: true,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
    });
    const points = new THREE.Points(geometry, material);
    points.userData.originalOpacity = material.opacity;
    scene.add(points);
    return points;
}

function createDustStars() {
    if (!dom.twinkle) return;
    dom.twinkle.innerHTML = "";
    const count = window.innerWidth < 760 ? 220 : 520;
    for (let i = 0; i < count; i += 1) {
        const star = document.createElement("span");
        const large = Math.random() > 0.92;
        const size = large ? 2.4 + Math.random() * 3.8 : 0.7 + Math.random() * 1.9;
        star.className = `dust-star${large ? " is-large" : ""}`;
        star.style.setProperty("--x", `${Math.random() * 100}vw`);
        star.style.setProperty("--y", `${Math.random() * 100}vh`);
        star.style.setProperty("--s", `${size}px`);
        star.style.setProperty("--a", `${0.28 + Math.random() * 0.68}`);
        star.style.setProperty("--d", `${2.2 + Math.random() * 5.8}s`);
        star.style.setProperty("--delay", `${Math.random() * -7}s`);
        dom.twinkle.appendChild(star);
    }
}

const starPoints = createStarField();
CELESTIALS.forEach(createCelestial);

function updateOrbits(time) {
    CELESTIALS.forEach((item) => {
        const entry = objects.get(item.key);
        if (!entry) return;

        const { sprite, glow } = entry;
        const isActive = state.activeKey === item.key;
        const isHover = state.hoverKey === item.key;
        const isDimmed = Boolean(state.activeKey && !isActive);
        if (item.radius) {
            const angle = item.phase + time * item.speed;
            const eccentricity = item.eccentricity || 0;
            sprite.position.x = Math.cos(angle) * item.radius * (1 + eccentricity);
            sprite.position.y = Math.sin(angle) * item.radius * (0.62 - eccentricity * 0.22);
            sprite.position.z = Math.sin(angle * 0.7) * 0.65;
        }

        const activeBoost = isActive ? 1.18 : 1;
        const breathe = 1 + Math.sin(time * 1.7 + item.phase) * 0.025;
        const scale = item.size * sprite.userData.focusScale * sprite.userData.hoverScale * activeBoost * breathe;
        sprite.scale.set(scale, scale, 1);
        const glowScale = item.size * (isHover ? 3.7 : 2.8) * sprite.userData.focusScale * sprite.userData.hoverScale * activeBoost;
        glow.scale.set(glowScale, glowScale, 1);
        sprite.material.rotation += item.type === "blackhole" ? 0.002 : 0.0015;
        const baseGlow = (item.type === "blackhole" ? 0.2 : 0.14) + Math.sin(time * 2 + item.phase) * 0.035;
        glow.material.opacity = isDimmed ? 0.035 : isActive ? 0.38 : isHover ? 0.34 : baseGlow;
    });

    blackHoleParticleGroup.children.forEach((points, index) => {
        points.rotation.z = Math.sin(time * 0.12 + index) * 0.08;
        points.rotation.y = time * 0.08 * (index % 2 ? -1 : 1);
    });
    starPoints.rotation.z = time * 0.004;
    starPoints.material.uniforms.uTime.value = time;
    starPoints.material.uniforms.uOpacity.value = 0.78 + Math.sin(time * 0.7) * 0.08;
}

function randomBetween(min, max) {
    return min + Math.random() * (max - min);
}

function chooseCometPath() {
    const width = window.innerWidth;
    const height = window.innerHeight;
    const margin = 180;
    const side = Math.floor(Math.random() * 4);
    let start;
    let end;

    if (side === 0) {
        start = { x: -margin, y: randomBetween(-height * 0.08, height * 0.72) };
        end = { x: width + margin, y: start.y + randomBetween(height * 0.18, height * 0.72) };
    } else if (side === 1) {
        start = { x: width + margin, y: randomBetween(-height * 0.08, height * 0.72) };
        end = { x: -margin, y: start.y + randomBetween(height * 0.16, height * 0.66) };
    } else if (side === 2) {
        start = { x: randomBetween(width * 0.05, width * 0.95), y: -margin };
        end = { x: start.x + randomBetween(-width * 0.58, width * 0.58), y: height + margin };
    } else {
        start = { x: randomBetween(width * 0.05, width * 0.95), y: height + margin };
        end = { x: start.x + randomBetween(-width * 0.58, width * 0.58), y: -margin };
    }

    const mid = {
        x: (start.x + end.x) / 2,
        y: (start.y + end.y) / 2,
    };
    const dx = end.x - start.x;
    const dy = end.y - start.y;
    const length = Math.hypot(dx, dy) || 1;
    const curve = Math.random() > 0.42 ? randomBetween(-0.24, 0.24) * Math.min(width, height) : 0;
    const control = {
        x: mid.x + (-dy / length) * curve,
        y: mid.y + (dx / length) * curve,
    };

    return { start, control, end };
}

function pointOnQuadratic(path, t) {
    const inv = 1 - t;
    return {
        x: inv * inv * path.start.x + 2 * inv * t * path.control.x + t * t * path.end.x,
        y: inv * inv * path.start.y + 2 * inv * t * path.control.y + t * t * path.end.y,
    };
}

function spawnComet() {
    if (!dom.comets) return;
    const comet = document.createElement("span");
    comet.className = "dynamic-comet";
    comet.style.setProperty("--tail", `${randomBetween(120, 320)}px`);
    comet.style.setProperty("--thickness", `${randomBetween(1.2, 2.6)}px`);
    comet.style.setProperty("--head", `${randomBetween(5, 9)}px`);
    dom.comets.appendChild(comet);

    const path = chooseCometPath();
    const duration = randomBetween(620, 1650);
    const born = performance.now();

    function frame(now) {
        const t = Math.min(1, (now - born) / duration);
        const eased = t;
        const point = pointOnQuadratic(path, eased);
        const next = pointOnQuadratic(path, Math.min(1, eased + 0.012));
        const angle = Math.atan2(next.y - point.y, next.x - point.x);
        const fadeIn = Math.min(1, t / 0.12);
        const fadeOut = Math.min(1, (1 - t) / 0.18);
        comet.style.opacity = String(Math.min(fadeIn, fadeOut) * 0.95);
        comet.style.transform = `translate3d(${point.x}px, ${point.y}px, 0) rotate(${angle}rad) translate(-100%, -50%)`;

        if (t < 1) {
            requestAnimationFrame(frame);
        } else {
            comet.remove();
        }
    }

    requestAnimationFrame(frame);
}

function scheduleComets(initial = false) {
    const delay = initial ? randomBetween(450, 1100) : randomBetween(900, 4200);
    window.setTimeout(() => {
        const burst = Math.random() > 0.86 ? 3 : Math.random() > 0.62 ? 2 : 1;
        for (let i = 0; i < burst; i += 1) {
            window.setTimeout(spawnComet, i * randomBetween(110, 420));
        }
        scheduleComets(false);
    }, delay);
}

function updateLabels() {
    const width = window.innerWidth;
    const height = window.innerHeight;
    const vector = new THREE.Vector3();

    objects.forEach(({ sprite, item }) => {
        const label = labelMap.get(item.key);
        if (!label) return;
        vector.copy(sprite.position).project(camera);
        const x = (vector.x * 0.5 + 0.5) * width;
        const y = (-vector.y * 0.5 + 0.5) * height;
        label.style.left = `${x}px`;
        label.style.top = `${y + item.size * 14 + 20}px`;
        label.style.display = vector.z > 1 ? "none" : "";
    });
}

function render(timeMs = 0) {
    state.elapsed = timeMs * 0.001;
    const parallaxX = THREE.MathUtils.clamp(state.pointer.x, -1, 1) * 0.55;
    const parallaxY = THREE.MathUtils.clamp(state.pointer.y, -1, 1) * 0.38;
    camera.position.x += (parallaxX - camera.position.x) * 0.025;
    camera.position.y += (-parallaxY - camera.position.y) * 0.025;
    camera.lookAt(0, 0, 0);
    updateOrbits(state.elapsed);
    updateLabels();
    renderer.render(scene, camera);
    requestAnimationFrame(render);
}

function resizeScene() {
    const width = window.innerWidth;
    const height = window.innerHeight;
    camera.aspect = width / height;
    camera.position.z = width < 760 ? 46 : width < 1050 ? 42 : 38;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.65));
    renderer.setSize(width, height, false);
    createDustStars();
}

function setDimmed(activeKey) {
    dom.shell.classList.toggle("system-dimmed", Boolean(activeKey));
    objects.forEach(({ sprite, glowMaterial }, key) => {
        const active = key === activeKey;
        const opacity = !activeKey || active ? 1 : 0.18;
        gsap.to(sprite.material, { opacity, duration: 0.45, ease: "power2.out" });
        gsap.to(glowMaterial, { opacity: active ? 0.4 : activeKey ? 0.05 : 0.18, duration: 0.45 });
        const label = labelMap.get(key);
        if (label) {
            label.classList.toggle("is-active", active);
            label.classList.toggle("is-muted", Boolean(activeKey && !active));
        }
    });
}

function pickCelestialFromEvent(event) {
    const rect = renderer.domElement.getBoundingClientRect();
    const pointer = new THREE.Vector2(
        ((event.clientX - rect.left) / rect.width) * 2 - 1,
        -((event.clientY - rect.top) / rect.height) * 2 + 1,
    );
    raycaster.setFromCamera(pointer, camera);
    const sprites = Array.from(objects.values()).map((entry) => entry.sprite);
    const hits = raycaster.intersectObjects(sprites, false);
    if (hits.length) return hits[0].object.userData.key;

    const screen = new THREE.Vector3();
    let nearest = null;
    let nearestDistance = Infinity;
    objects.forEach(({ sprite, item }) => {
        screen.copy(sprite.position).project(camera);
        if (screen.z > 1) return;
        const x = (screen.x * 0.5 + 0.5) * window.innerWidth;
        const y = (-screen.y * 0.5 + 0.5) * window.innerHeight;
        const distance = Math.hypot(event.clientX - x, event.clientY - y);
        const hitRadius = Math.max(34, item.size * 42);
        if (distance < hitRadius && distance < nearestDistance) {
            nearest = item.key;
            nearestDistance = distance;
        }
    });
    return nearest;
}

function setHoverCelestial(key) {
    if (state.hoverKey === key) return;

    if (state.hoverKey) {
        const oldEntry = objects.get(state.hoverKey);
        const oldLabel = labelMap.get(state.hoverKey);
        if (oldEntry) {
            gsap.to(oldEntry.sprite.userData, { hoverScale: 1, duration: 0.26, ease: "power2.out" });
        }
        oldLabel?.classList.remove("is-hover");
    }

    state.hoverKey = key;
    dom.canvas.style.cursor = key ? "pointer" : "";

    if (key) {
        const entry = objects.get(key);
        const label = labelMap.get(key);
        if (entry) {
            gsap.to(entry.sprite.userData, { hoverScale: 1.22, duration: 0.32, ease: "power3.out" });
        }
        label?.classList.add("is-hover");
    }
}

function showDetail(item, options = {}) {
    const matched = Boolean(options.matched);
    dom.detailKicker.textContent = matched ? "声音匹配" : item.type === "blackhole" ? "隔离天体" : "天体观测";
    dom.detailImage.src = item.image;
    dom.detailImage.alt = item.name;
    dom.starName.textContent = item.name;
    dom.description.textContent = options.description || item.description;
    dom.keywords.innerHTML = "";
    (options.keywords || item.keywords || []).forEach((keyword) => {
        const chip = document.createElement("span");
        chip.className = "chip";
        chip.textContent = keyword;
        dom.keywords.appendChild(chip);
    });

    dom.matchChip.classList.toggle("hidden", !matched);
    if (matched) {
        dom.matchScore.textContent = `${options.score ?? "--"}%`;
    }

    dom.top3Block.classList.toggle("hidden", !(options.top3 && options.top3.length));
    dom.top3List.innerHTML = "";
    (options.top3 || []).forEach((top, index) => {
        const key = cleanKey(top.file || top.key || top.name);
        const meta = byKey(key) || {};
        const row = document.createElement("div");
        row.className = "top-item";
        row.innerHTML = `
            <img class="top-thumb" src="${meta.image || `${ASSET_ROOT}/sun.png`}" alt="">
            <div>
                <div class="top-name">TOP ${index + 1} · ${meta.name || top.name || key}</div>
                <div class="top-raw">六维距离：${top.distance ?? "-"}</div>
            </div>
            <div class="top-score">${top.score ?? "--"}%</div>
        `;
        dom.top3List.appendChild(row);
    });

    const comparisonRows = options.featureComparison || buildFallbackFeatureComparison(options.features, item.key);
    dom.featureBlock.classList.toggle("hidden", !(comparisonRows || options.features));
    dom.featureGrid.innerHTML = "";
    if (comparisonRows) {
        comparisonRows.forEach((row) => {
            const itemEl = document.createElement("div");
            itemEl.className = "feature-item";
            itemEl.innerHTML = `
                <div class="feature-name">${row.name}</div>
                <div class="feature-value">${formatFeatureNumber(row.input)} / ${formatFeatureNumber(row.planet)}</div>
                <div class="feature-legend">录音/上传音频特征值 / ${item.name}声音特征值</div>
                <div class="feature-match">匹配度：${row.match}%</div>
                <div class="feature-weight">权重：${row.weight}（${row.weight_percent}%）</div>
            `;
            dom.featureGrid.appendChild(itemEl);
        });
    } else if (options.features) {
        Object.values(options.features).forEach((value, index) => {
            const itemEl = document.createElement("div");
            itemEl.className = "feature-item";
            itemEl.innerHTML = `
                <div class="feature-name">${FEATURE_LABELS[index] || `特征 ${index + 1}`}</div>
                <div class="feature-value">${formatFeatureNumber(value)}</div>
            `;
            dom.featureGrid.appendChild(itemEl);
        });
    }

    dom.algorithm.textContent = matched ? `${options.algorithm || "六维DSP特征加权匹配"}。${buildFormulaText(options.score)}` : "";
    dom.detailPanel.classList.add("is-open");
    gsap.fromTo(dom.detailPanel, { x: 24, autoAlpha: 0.1 }, { x: 0, autoAlpha: 1, duration: 0.48, ease: "power3.out" });
}

function focusCelestial(key, options = {}) {
    const item = byKey(key);
    const entry = objects.get(key);
    if (!item || !entry) return;

    state.activeKey = key;
    state.matchKey = options.matched ? key : state.matchKey;
    state.isMatchingFocus = Boolean(options.matched);
    setDimmed(key);

    objects.forEach(({ sprite }, objectKey) => {
        const target = objectKey === key ? (options.matched ? 2.15 : 1.42) : 1;
        gsap.to(sprite.userData, {
            focusScale: target,
            duration: objectKey === key ? 0.8 : 0.42,
            ease: objectKey === key ? "elastic.out(1, 0.5)" : "power2.out",
        });
    });

    if (options.open !== false) {
        showDetail(item, options);
    }

    if (options.playSound) {
        playCelestialSound(item);
    }
}

function clearFocus() {
    stopCelestialSound();
    state.activeKey = null;
    state.isMatchingFocus = false;
    setDimmed(null);
    objects.forEach(({ sprite }) => {
        gsap.to(sprite.userData, { focusScale: 1, duration: 0.55, ease: "power2.out" });
    });
    gsap.killTweensOf(dom.detailPanel);
    dom.detailPanel.classList.remove("is-open");
    gsap.set(dom.detailPanel, { clearProps: "opacity,visibility,transform,pointerEvents" });
}

function updateTimer() {
    seconds += 1;
    const minutes = Math.floor(seconds / 60);
    const sec = String(seconds % 60).padStart(2, "0");
    dom.timer.textContent = `${minutes}:${sec}`;
}

function stopCelestialSound() {
    if (currentCelestialAudio) {
        currentCelestialAudio.pause();
        currentCelestialAudio.currentTime = 0;
        currentCelestialAudio = null;
    }
    dom.stopSound?.classList.add("hidden");
}

function stopInputAudio() {
    if (currentInputAudio) {
        currentInputAudio.pause();
        currentInputAudio.currentTime = 0;
        currentInputAudio = null;
    }
}

function setPlayableInputAudio(blob) {
    stopInputAudio();
    if (currentInputAudioUrl) {
        URL.revokeObjectURL(currentInputAudioUrl);
        currentInputAudioUrl = null;
    }
    if (!blob) {
        dom.playInputBtn?.classList.add("hidden");
        return;
    }
    currentInputAudioUrl = URL.createObjectURL(blob);
    dom.playInputBtn?.classList.remove("hidden");
}

function getAudioStats(samples) {
    if (!samples || samples.length === 0) {
        return { rms: 0, peak: 0 };
    }
    let sumSquares = 0;
    let peak = 0;
    for (let i = 0; i < samples.length; i += 1) {
        const value = Math.abs(samples[i]);
        peak = Math.max(peak, value);
        sumSquares += value * value;
    }
    return {
        rms: Math.sqrt(sumSquares / samples.length),
        peak,
    };
}

function isAudible(samples) {
    const { rms, peak } = getAudioStats(samples);
    return peak >= 0.015 && rms >= 0.0025;
}

function showQuietAudioMessage() {
    const message = "声音太小，请重新录制或上传更清晰的音频。";
    setStatus(message);
    window.alert(message);
}

async function playInputAudio() {
    if (!currentInputAudioUrl) {
        showQuietAudioMessage();
        return;
    }

    stopCelestialSound();
    stopInputAudio();
    currentInputAudio = new Audio(currentInputAudioUrl);
    currentInputAudio.volume = 0.85;
    currentInputAudio.addEventListener("ended", () => {
        currentInputAudio = null;
    });

    try {
        await currentInputAudio.play();
    } catch (error) {
        console.error(error);
        currentInputAudio = null;
        setStatus("无法播放当前音频，请重新录制或上传。");
    }
}

function flattenBuffers(buffers) {
    const length = buffers.reduce((sum, buffer) => sum + buffer.length, 0);
    const result = new Float32Array(length);
    let offset = 0;
    buffers.forEach((buffer) => {
        result.set(buffer, offset);
        offset += buffer.length;
    });
    return result;
}

function writeString(view, offset, string) {
    for (let i = 0; i < string.length; i += 1) {
        view.setUint8(offset + i, string.charCodeAt(i));
    }
}

function encodeWAV(samples, sr) {
    const buffer = new ArrayBuffer(44 + samples.length * 2);
    const view = new DataView(buffer);

    writeString(view, 0, "RIFF");
    view.setUint32(4, 36 + samples.length * 2, true);
    writeString(view, 8, "WAVE");
    writeString(view, 12, "fmt ");
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, 1, true);
    view.setUint32(24, sr, true);
    view.setUint32(28, sr * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    writeString(view, 36, "data");
    view.setUint32(40, samples.length * 2, true);

    let offset = 44;
    for (let i = 0; i < samples.length; i += 1, offset += 2) {
        const sample = Math.max(-1, Math.min(1, samples[i]));
        view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
    }

    return new Blob([view], { type: "audio/wav" });
}

async function startRecording() {
    try {
        stopCelestialSound();
        stopInputAudio();
        clearFocus();
        audioBuffers = [];
        seconds = 0;
        dom.timer.textContent = "0:00";
        dom.playInputBtn?.classList.add("hidden");

        mediaStream = await navigator.mediaDevices.getUserMedia({
            audio: {
                channelCount: 1,
                echoCancellation: false,
                noiseSuppression: false,
                autoGainControl: false,
            },
        });

        audioContext = new (window.AudioContext || window.webkitAudioContext)();
        sampleRate = audioContext.sampleRate;
        sourceNode = audioContext.createMediaStreamSource(mediaStream);
        processorNode = audioContext.createScriptProcessor(4096, 1, 1);
        muteNode = audioContext.createGain();
        muteNode.gain.value = 0;

        processorNode.onaudioprocess = (event) => {
            const input = event.inputBuffer.getChannelData(0);
            audioBuffers.push(new Float32Array(input));
        };

        sourceNode.connect(processorNode);
        processorNode.connect(muteNode);
        muteNode.connect(audioContext.destination);

        dom.mic.classList.add("recording");
        dom.startBtn.classList.add("hidden");
        dom.stopBtn.classList.remove("hidden");
        dom.timer.classList.remove("hidden");
        setStatus("正在录音，保持语音清晰，星系正在监听。");
        timer = setInterval(updateTimer, 1000);
    } catch (error) {
        console.error(error);
        setStatus("无法访问麦克风，请检查浏览器权限后重试。");
    }
}

async function stopRecording() {
    clearInterval(timer);
    timer = null;

    if (processorNode) {
        processorNode.disconnect();
        processorNode.onaudioprocess = null;
        processorNode = null;
    }
    if (sourceNode) {
        sourceNode.disconnect();
        sourceNode = null;
    }
    if (muteNode) {
        muteNode.disconnect();
        muteNode = null;
    }
    if (mediaStream) {
        mediaStream.getTracks().forEach((track) => track.stop());
        mediaStream = null;
    }
    if (audioContext) {
        await audioContext.close();
        audioContext = null;
    }

    dom.mic.classList.remove("recording");
    dom.stopBtn.classList.add("hidden");
    setStatus("正在提取六维 DSP 特征，并计算最接近的天体。");

    const samples = flattenBuffers(audioBuffers);
    audioBuffers = [];
    if (!isAudible(samples)) {
        showQuietAudioMessage();
        dom.startBtn.classList.remove("hidden");
        dom.timer.classList.add("hidden");
        return;
    }

    const wavBlob = encodeWAV(samples, sampleRate);
    setPlayableInputAudio(wavBlob);
    await sendAudio(wavBlob);
}

async function sendAudio(blob) {
    const formData = new FormData();
    formData.append("audio", blob, `recording_${Date.now()}.wav`);

    try {
        const response = await fetch("/process", {
            method: "POST",
            body: formData,
        });
        const result = await response.json();
        displayResult(result);
    } catch (error) {
        console.error(error);
        setStatus("上传或分析失败，请确认后端服务仍在运行。");
        dom.startBtn.classList.remove("hidden");
    }
}

function audioBufferToMonoSamples(buffer) {
    const samples = new Float32Array(buffer.length);
    for (let channel = 0; channel < buffer.numberOfChannels; channel += 1) {
        const data = buffer.getChannelData(channel);
        for (let i = 0; i < buffer.length; i += 1) {
            samples[i] += data[i] / buffer.numberOfChannels;
        }
    }
    return samples;
}

async function decodeAudioBlob(blob) {
    const arrayBuffer = await blob.arrayBuffer();
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    try {
        const decoded = await ctx.decodeAudioData(arrayBuffer.slice(0));
        const samples = audioBufferToMonoSamples(decoded);
        return {
            samples,
            sampleRate: decoded.sampleRate,
            duration: decoded.duration,
            wavBlob: encodeWAV(samples, decoded.sampleRate),
        };
    } finally {
        await ctx.close();
    }
}

async function prepareAudioForAnalysis(blob) {
    const decoded = await decodeAudioBlob(blob);
    if (!isAudible(decoded.samples)) {
        showQuietAudioMessage();
        return null;
    }
    return decoded.wavBlob;
}

async function uploadAudioFile(event) {
    const file = event.target.files?.[0];
    if (!file) return;

    clearFocus();
    stopInputAudio();
    dom.uploadName.textContent = file.name;
    dom.timer.classList.add("hidden");
    dom.stopBtn.classList.add("hidden");
    dom.startBtn.classList.add("hidden");
    dom.playInputBtn?.classList.add("hidden");
    setStatus("正在读取音频文件，并提取可分析的声学样本。");

    try {
        const wavBlob = await prepareAudioForAnalysis(file);
        if (!wavBlob) {
            dom.startBtn.classList.remove("hidden");
            return;
        }
        setPlayableInputAudio(file);
        setStatus("音频已载入，正在提取六维 DSP 特征。");
        await sendAudio(wavBlob);
    } catch (error) {
        console.error(error);
        setStatus("音频文件无法解析，请换用 WAV、MP3、M4A 或 OGG 格式重试。");
        dom.startBtn.classList.remove("hidden");
    } finally {
        event.target.value = "";
    }
}

function displayResult(result) {
    if (!result || result.error) {
        setStatus(result?.error || "分析失败，请重新录音。");
        dom.startBtn.classList.remove("hidden");
        dom.timer.classList.add("hidden");
        return;
    }

    const key = cleanKey(result.file || result.name);
    const item = byKey(key) || byKey("earth");
    focusCelestial(item.key, {
        matched: true,
        open: true,
        playSound: true,
        score: result.score,
        description: result.description || item.description,
        keywords: result.keywords || item.keywords,
        top3: result.top3 || [],
        features: result.features || null,
        featureComparison: result.feature_comparison || null,
        algorithm: result.algorithm,
    });

    setStatus(`匹配完成：你的声音最接近「${item.name}」。`);
    dom.startBtn.classList.remove("hidden");
    dom.timer.classList.add("hidden");
}

async function playCelestialSound(item) {
    stopCelestialSound();

    for (const root of SOUND_ROOTS) {
        const url = `${root}/${item.key}.wav`;
        let audio = null;
        try {
            const probe = await fetch(url, { method: "HEAD" });
            if (!probe.ok) {
                continue;
            }
            audio = new Audio(url);
            audio.volume = 0.55;
            currentCelestialAudio = audio;
            audio.addEventListener("ended", () => {
                if (currentCelestialAudio === audio) {
                    currentCelestialAudio = null;
                    dom.stopSound?.classList.add("hidden");
                }
            });
            await audio.play();
            dom.stopSound?.classList.remove("hidden");
            return true;
        } catch {
            if (currentCelestialAudio === audio) {
                currentCelestialAudio = null;
                dom.stopSound?.classList.add("hidden");
            }
            // Try the next path. Do not synthesize fallback audio because it is not
            // part of the six-dimensional reference feature library.
        }
    }
    return false;
}

function synthesizeCelestialTone(item) {
    synthContext = synthContext || new (window.AudioContext || window.webkitAudioContext)();
    const now = synthContext.currentTime;
    const master = synthContext.createGain();
    const filter = synthContext.createBiquadFilter();
    const delay = synthContext.createDelay();
    const feedback = synthContext.createGain();

    master.gain.setValueAtTime(0, now);
    master.gain.linearRampToValueAtTime(0.22, now + 0.08);
    master.gain.exponentialRampToValueAtTime(0.001, now + 1.65);
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(item.type === "blackhole" ? 520 : 1600, now);
    delay.delayTime.value = 0.18;
    feedback.gain.value = 0.22;

    filter.connect(delay);
    delay.connect(feedback);
    feedback.connect(delay);
    delay.connect(master);
    filter.connect(master);
    master.connect(synthContext.destination);

    item.tone.forEach((frequency, index) => {
        const osc = synthContext.createOscillator();
        const gain = synthContext.createGain();
        osc.type = index === 0 ? "sine" : "triangle";
        osc.frequency.setValueAtTime(frequency, now);
        osc.frequency.exponentialRampToValueAtTime(frequency * (item.key === "comet" ? 1.65 : 1.04), now + 1.2);
        gain.gain.setValueAtTime(0, now);
        gain.gain.linearRampToValueAtTime(0.22 / (index + 1), now + 0.06 + index * 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 1.45);
        osc.connect(gain);
        gain.connect(filter);
        osc.start(now);
        osc.stop(now + 1.7);
    });
}

function createTrail(event) {
    const dot = document.createElement("span");
    dot.className = "trail-dot";
    dot.style.setProperty("--x", `${event.clientX}px`);
    dot.style.setProperty("--y", `${event.clientY}px`);
    dom.trails.appendChild(dot);

    if (animeAnimate) {
        const anim = animeAnimate(dot, {
            opacity: [0.95, 0],
            scale: [1, 0.08],
            translateX: [0, -22],
            translateY: [0, 10],
            duration: 760,
            easing: "easeOutExpo",
            autoplay: true,
            complete: () => dot.remove(),
        });
        window.__hfAnime = window.__hfAnime || [];
        window.__hfAnime.push(anim);
    } else {
        gsap.to(dot, { autoAlpha: 0, scale: 0.1, x: -22, y: 10, duration: 0.76, ease: "power3.out", onComplete: () => dot.remove() });
    }
    window.setTimeout(() => dot.remove(), 950);
}

let lastTrail = 0;
function onPointerMove(event) {
    state.pointer.x = (event.clientX / window.innerWidth) * 2 - 1;
    state.pointer.y = (event.clientY / window.innerHeight) * 2 - 1;
    if (performance.now() - lastTrail > 28) {
        createTrail(event);
        lastTrail = performance.now();
    }

    const isUi = event.target.closest?.(".hud-panel, .system-caption, .control-btn, .upload-row");
    if (!isUi) {
        setHoverCelestial(pickCelestialFromEvent(event));
    } else {
        setHoverCelestial(null);
    }
}

function onCanvasClick(event) {
    const isUi = event.target.closest?.(".hud-panel, .system-caption, .control-btn, .upload-row");
    if (isUi) return;
    const key = pickCelestialFromEvent(event) || state.hoverKey;
    if (key) {
        focusCelestial(key, { matched: false, open: true, playSound: false });
    }
}

function bootAnimations() {
    gsap.from(".record-panel", { x: -26, autoAlpha: 0, duration: 0.8, ease: "power3.out" });
    gsap.from(".system-caption", { y: 18, autoAlpha: 0, duration: 0.8, delay: 0.25, ease: "power3.out" });
    gsap.fromTo(
        ".planet-label",
        { autoAlpha: 0, y: 8 },
        { autoAlpha: 1, y: 0, stagger: 0.025, duration: 0.5, delay: 0.6, ease: "power2.out", clearProps: "opacity,visibility,transform" },
    );
}

dom.startBtn.addEventListener("click", startRecording);
dom.stopBtn.addEventListener("click", stopRecording);
dom.playInputBtn?.addEventListener("click", playInputAudio);
dom.uploadInput.addEventListener("change", uploadAudioFile);
dom.stopSound?.addEventListener("click", (event) => {
    event.preventDefault();
    event.stopPropagation();
    stopCelestialSound();
});
dom.closeDetail.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    event.stopPropagation();
});
dom.closeDetail.addEventListener("click", (event) => {
    event.preventDefault();
    event.stopPropagation();
    clearFocus();
});
dom.detailPanel.addEventListener("pointerdown", (event) => event.stopPropagation());
dom.detailPanel.addEventListener("click", (event) => event.stopPropagation());
dom.canvas.addEventListener("click", onCanvasClick);
dom.canvas.addEventListener("pointerdown", onCanvasClick);
dom.canvas.addEventListener("mouseleave", () => setHoverCelestial(null));
window.addEventListener("click", onCanvasClick);
window.addEventListener("pointerdown", onCanvasClick);
window.addEventListener("pointermove", onPointerMove, { passive: true });
window.addEventListener("resize", resizeScene);

resizeScene();
bootAnimations();
scheduleComets(true);
updateOrbits(0);
updateLabels();
renderer.render(scene, camera);
requestAnimationFrame(render);
