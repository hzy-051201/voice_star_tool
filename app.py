"""
人声识别与星球匹配工具 - FastAPI 后端

启动方式二选一：
1) python app.py
2) uvicorn app:app --reload

核心逻辑：
- 前端录制 WAV 音频并上传；
- 后端调用 project_step4_get_features.py 中的 extract_all_features；
- 读取 galaxy_info.csv；
- 使用星球特征做 log 尺度标准化；
- 使用加权六维欧氏距离匹配最相似星球；
- 返回网页可展示的 JSON 结果。
"""

import csv
import os
import tempfile
from pathlib import Path
from typing import Dict, List, Any

import numpy as np
from fastapi import FastAPI, UploadFile, File, Request
from fastapi.responses import HTMLResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates

from project_step4_get_features import extract_all_features


BASE_DIR = Path(__file__).resolve().parent
GALAXY_CSV = BASE_DIR / "galaxy_info.csv"

FEATURE_NAMES = [
    "基频(Hz)",
    "谐波比",
    "共振峰Q值",
    "谱熵",
    "频谱质心(Hz)",
    "过零率",
]

# 六维声学特征的匹配权重。保持接近均衡，避免地球/金星这类
# 频谱质心接近的天体只靠少数稳定维度被错误合并。
FEATURE_WEIGHTS = np.array([1.15, 1.1, 0.9, 1.0, 1.0, 0.95], dtype=float)
LOG_FEATURE_INDICES = (0, 2, 4, 5)

PLANET_META: Dict[str, Dict[str, Any]] = {
    "black-hole-merge": {
        "display": "黑洞合并星",
        "icon": "🕳️",
        "keywords": ["深沉", "强引力", "低频共振"],
        "desc": "你的声音更接近黑洞合并的厚重质感，带有强烈的低频能量和空间压迫感。"
    },
    "black-hole": {
        "display": "黑洞星",
        "icon": "🕳️",
        "keywords": ["沉稳", "神秘", "低频"],
        "desc": "你的声音更接近黑洞星，整体偏沉稳、内敛，像被暗色宇宙包裹的回声。"
    },
    "comet": {
        "display": "彗星",
        "icon": "☄️",
        "keywords": ["明亮", "跳跃", "流动"],
        "desc": "你的声音更接近彗星，具有明显的流动感与穿透感，像划过夜空的明亮轨迹。"
    },
    "earth": {
        "display": "地球",
        "icon": "🌍",
        "keywords": ["自然", "稳定", "亲和"],
        "desc": "你的声音更接近地球，整体自然、平衡，有较强的亲和力和现实感。"
    },
    "jupiter": {
        "display": "木星",
        "icon": "🪐",
        "keywords": ["宏大", "厚重", "层次"],
        "desc": "你的声音更接近木星，呈现出较强的层次和宏大感，像气态巨行星的环流。"
    },
    "mars": {
        "display": "火星",
        "icon": "🔴",
        "keywords": ["干脆", "力量", "颗粒感"],
        "desc": "你的声音更接近火星，带有干脆、直接、略带颗粒感的表达特征。"
    },
    "moon": {
        "display": "月球",
        "icon": "🌙",
        "keywords": ["清冷", "安静", "柔和"],
        "desc": "你的声音更接近月球，偏安静、清冷，像柔和月光下的低声表达。"
    },
    "neptune": {
        "display": "海王星",
        "icon": "🔵",
        "keywords": ["遥远", "深蓝", "梦幻"],
        "desc": "你的声音更接近海王星，具有遥远、梦幻和深蓝色的空间感。"
    },
    "saturn": {
        "display": "土星",
        "icon": "🪐",
        "keywords": ["环绕", "优雅", "稳定"],
        "desc": "你的声音更接近土星，平稳中带有环绕感，整体气质优雅而克制。"
    },
    "sun": {
        "display": "太阳",
        "icon": "☀️",
        "keywords": ["明亮", "热量", "能量"],
        "desc": "你的声音更接近太阳，明亮、有能量，给人明显的存在感。"
    },
    "uranus": {
        "display": "天王星",
        "icon": "🔵",
        "keywords": ["遥远", "冷色", "梦幻"],
        "desc": "你的声音更接近天王星，带着遥远、冷色、梦幻的空间感。"
    },
    "venus": {
        "display": "金星",
        "icon": "🟡",
        "keywords": ["柔亮", "细腻", "温度"],
        "desc": "你的声音更接近金星，声音质感较柔亮，带有细腻和温暖的气息。"
    },
    "mercury": {
        "display": "水星",
        "icon": "⚪",
        "keywords": ["敏捷", "轻快", "高频"],
        "desc": "你的声音更接近水星，节奏轻快，带有较灵活的高频变化。"
    },
}


def clean_name(filename: str) -> str:
    return Path(filename).stem


def get_planet_meta(filename: str) -> Dict[str, Any]:
    key = clean_name(filename)
    if key in PLANET_META:
        return PLANET_META[key]
    title = key.replace("-", " ").replace("_", " ").title()
    return {
        "display": title,
        "icon": "✨",
        "keywords": ["相似", "声学特征", "星球匹配"],
        "desc": f"你的声音在六维声学特征上与 {title} 最接近。"
    }


def read_galaxy_features(csv_path: Path):
    names = []
    features = []
    with open(csv_path, "r", encoding="utf-8-sig") as f:
        reader = csv.DictReader(f)
        for row in reader:
            names.append(row["MP3文件名"])
            features.append([float(row[key]) for key in FEATURE_NAMES])
    if not features:
        return [], np.empty((0, len(FEATURE_NAMES)), dtype=float)
    return names, np.array(features, dtype=float)


def transform_features(features: np.ndarray) -> np.ndarray:
    """
    把六维特征转换到更适合距离比较的空间。

    频率、Q 值和过零率是乘法尺度，直接线性比较会让大数维度
    支配结果；对这些维度做 log1p 后再标准化，匹配度更接近真实声学差异。
    """
    arr = np.asarray(features, dtype=float)
    is_vector = arr.ndim == 1
    if is_vector:
        arr = arr.reshape(1, -1)

    arr = np.nan_to_num(arr, nan=0.0, posinf=0.0, neginf=0.0).copy()
    for index in LOG_FEATURE_INDICES:
        arr[:, index] = np.log1p(np.maximum(arr[:, index], 0.0))

    return arr[0] if is_vector else arr


def standardize_by_galaxy(galaxy_features: np.ndarray, human_features: np.ndarray):
    galaxy_t = transform_features(galaxy_features)
    human_t = transform_features(human_features)

    center = np.median(galaxy_t, axis=0)
    scale = np.std(galaxy_t, axis=0)
    scale[scale < 1e-9] = 1.0

    galaxy_z = (galaxy_t - center) / scale
    human_z = (human_t - center) / scale
    return galaxy_z, human_z


def weighted_feature_distances(galaxy_z: np.ndarray, human_z: np.ndarray) -> np.ndarray:
    """
    计算真实六维特征距离，距离越小越匹配。

    每一维先限制最大贡献，避免单个被麦克风误检的特征把整体结果完全带偏。
    """
    delta = np.clip(galaxy_z - human_z, -3.0, 3.0) * FEATURE_WEIGHTS
    return np.sqrt(np.sum(delta * delta, axis=1) / np.sum(FEATURE_WEIGHTS * FEATURE_WEIGHTS))


def weighted_feature_deltas(galaxy_z: np.ndarray, human_z: np.ndarray) -> np.ndarray:
    """返回每个天体、每个维度的标准化差异，用于解释匹配度。"""
    return np.clip(galaxy_z - human_z, -3.0, 3.0)


def distance_to_percent(distance: float) -> float:
    """
    把六维标准化距离转换为匹配度。

    0 表示六维特征完全相同，得到 100%；距离约 1 个标准尺度时约为 50%，
    不再把普通相似声音虚高展示为 90% 以上。
    """
    distance = max(float(distance), 0.0)
    return round(float(100.0 / (1.0 + distance * distance)), 1)


def feature_distance_to_percent(delta: float) -> float:
    """单个维度的匹配度，delta 是该维度的标准化差异。"""
    delta = abs(float(delta))
    return round(float(100.0 / (1.0 + delta * delta)), 1)


def features_to_dict(features: np.ndarray) -> Dict[str, float]:
    return {name: round(float(val), 6) for name, val in zip(FEATURE_NAMES, features)}


def build_feature_comparison(
    human_features: np.ndarray,
    planet_features: np.ndarray,
    feature_deltas: np.ndarray,
) -> List[Dict[str, float]]:
    weight_sum = float(np.sum(FEATURE_WEIGHTS))
    rows = []
    for index, name in enumerate(FEATURE_NAMES):
        delta = float(feature_deltas[index])
        weight = float(FEATURE_WEIGHTS[index])
        rows.append({
            "name": name,
            "input": round(float(human_features[index]), 6),
            "planet": round(float(planet_features[index]), 6),
            "delta": round(delta, 4),
            "weight": round(weight, 3),
            "weight_percent": round(weight / weight_sum * 100.0, 1),
            "match": feature_distance_to_percent(delta),
        })
    return rows


def build_feature_tags(features: np.ndarray) -> List[str]:
    f0, hnr, q, entropy, centroid, zcr = features
    tags = []
    if f0 >= 260:
        tags.append("基频偏高")
    elif f0 > 0 and f0 <= 150:
        tags.append("基频偏低")
    else:
        tags.append("基频中等")

    if hnr >= 0.4:
        tags.append("谐波稳定")
    else:
        tags.append("颗粒感较强")

    if entropy >= 0.65:
        tags.append("频谱丰富")
    else:
        tags.append("频谱集中")

    if centroid >= 900:
        tags.append("高频明亮")
    elif centroid <= 350:
        tags.append("低频厚重")
    else:
        tags.append("中频均衡")

    if zcr >= 0.12:
        tags.append("变化敏捷")
    else:
        tags.append("变化平稳")

    return tags[:5]


def match_human_voice(wav_bytes: bytes) -> Dict[str, Any]:
    if not GALAXY_CSV.exists():
        return {"error": "缺少 galaxy_info.csv，请先运行 project_step4_get_features.py 生成星球特征表。"}

    galaxy_names, galaxy_features = read_galaxy_features(GALAXY_CSV)
    if len(galaxy_names) == 0:
        return {"error": "galaxy_info.csv 为空，无法匹配。"}

    with tempfile.NamedTemporaryFile(delete=False, suffix=".wav") as tmp:
        tmp.write(wav_bytes)
        tmp_path = tmp.name

    try:
        human_features = extract_all_features(tmp_path)
    finally:
        try:
            os.unlink(tmp_path)
        except OSError:
            pass

    if human_features is None:
        return {"error": "录音太短或无法提取声学特征，请录制 3~8 秒清晰语音后重试。"}

    galaxy_z, human_z = standardize_by_galaxy(galaxy_features, human_features)
    feature_deltas = weighted_feature_deltas(galaxy_z, human_z)
    distances = weighted_feature_distances(galaxy_z, human_z)
    scores = np.array([distance_to_percent(distance) for distance in distances], dtype=float)

    order = np.argsort(distances)
    best_idx = int(order[0])
    best_file = galaxy_names[best_idx]
    best_meta = get_planet_meta(best_file)
    best_distance = float(distances[best_idx])

    top3 = []
    for i in order[:3]:
        file_name = galaxy_names[int(i)]
        meta = get_planet_meta(file_name)
        distance = float(distances[int(i)])
        score = float(scores[int(i)])
        top3.append({
            "file": file_name,
            "name": meta["display"],
            "icon": meta["icon"],
            "distance": round(distance, 4),
            "raw_similarity": round(score / 100.0, 4),
            "score": score,
        })

    feature_tags = build_feature_tags(human_features)
    keywords = list(dict.fromkeys(best_meta["keywords"] + feature_tags))

    return {
        "name": best_meta["display"],
        "file": best_file,
        "icon": best_meta["icon"],
        "score": float(scores[best_idx]),
        "distance": round(best_distance, 4),
        "raw_similarity": round(float(scores[best_idx]) / 100.0, 4),
        "keywords": keywords,
        "description": best_meta["desc"],
        "top3": top3,
        "features": features_to_dict(human_features),
        "planet_features": features_to_dict(galaxy_features[best_idx]),
        "feature_comparison": build_feature_comparison(
            human_features,
            galaxy_features[best_idx],
            feature_deltas[best_idx],
        ),
        "formula": {
            "weights": {
                name: round(float(weight), 3)
                for name, weight in zip(FEATURE_NAMES, FEATURE_WEIGHTS)
            },
            "distance": "sqrt(sum((clamp(z_input - z_planet, -3, 3) * weight)^2) / sum(weight^2))",
            "score": "100 / (1 + distance^2)",
        },
        "feature_names": FEATURE_NAMES,
        "algorithm": "六维DSP特征逐项比较：先按参考星系做log尺度标准化，再按权重计算加权欧氏距离，整体匹配度 = 100 / (1 + 距离²)",
    }


app = FastAPI(title="人声识别与星球匹配工具")

app.mount("/static", StaticFiles(directory=BASE_DIR / "static"), name="static")
templates = Jinja2Templates(directory=str(BASE_DIR / "templates"))


@app.get("/", response_class=HTMLResponse)
async def index(request: Request):
    return templates.TemplateResponse(request, "index.html")


@app.get("/health")
async def health():
    return {
        "status": "ok",
        "galaxy_csv": str(GALAXY_CSV),
        "galaxy_csv_exists": GALAXY_CSV.exists(),
    }


@app.post("/process")
async def process_audio(audio: UploadFile = File(...)):
    data = await audio.read()
    if not data:
        return JSONResponse({"error": "没有收到音频数据，请重新录音。"}, status_code=400)

    result = match_human_voice(data)
    return JSONResponse(result)


if __name__ == "__main__":
    import uvicorn
    print("启动人声识别与星球匹配工具：")
    print("浏览器访问：http://127.0.0.1:8000")
    uvicorn.run("app:app", host="127.0.0.1", port=8000, reload=False)
