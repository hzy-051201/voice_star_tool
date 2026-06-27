"""
project_step5_comparision.py
============================
读取人声音频，提取 6 个 DSP 特征，并与 galaxy_info.csv 中的星球声音特征
计算相似度，输出最相似天体。

优化点：
1. 与 step4 使用同一套特征提取逻辑，尤其是优化后的 LPC 共振峰 Q 值。
2. 先对 6 维特征做 z-score，再计算余弦相似度，避免 Hz 量纲特征压倒其他特征。
3. 输出可视化结果：相似度柱状图、热力图、最佳匹配特征雷达图。

仅使用 numpy + scipy + matplotlib + csv。
"""

import csv
import os
import re

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np

from project_step4_get_features import (
    FEATURE_NAMES,
    INPUT_DIR as GALAXY_DIR,
    OUTPUT_CSV as GALAXY_CSV,
    extract_all_features,
)


plt.rcParams["font.sans-serif"] = ["Microsoft YaHei", "SimHei", "SimSun", "DejaVu Sans"]
plt.rcParams["axes.unicode_minus"] = False

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
HUMAN_DIR_CANDIDATES = [
    os.path.join(BASE_DIR, "sound_of_human"),
    os.path.join(BASE_DIR, "sounf_of_human"),
]
OUTPUT_DIR = os.path.join(BASE_DIR, "comparison_visuals")


def find_human_dir():
    for path in HUMAN_DIR_CANDIDATES:
        if os.path.isdir(path):
            return path
    return HUMAN_DIR_CANDIDATES[0]


def safe_name(filename):
    name = os.path.splitext(filename)[0]
    return re.sub(r"[^0-9A-Za-z._-]+", "_", name)


def read_galaxy_features(csv_path):
    names = []
    features = []

    with open(csv_path, "r", encoding="utf-8-sig") as f:
        reader = csv.DictReader(f)
        for row in reader:
            names.append(row["MP3文件名"])
            features.append([float(row[key]) for key in FEATURE_NAMES])

    if not features:
        return [], np.empty((0, len(FEATURE_NAMES)))
    return names, np.array(features, dtype=float)


def zscore_by_galaxy(galaxy_features, human_features):
    """使用星球特征的均值和标准差统一标准化。"""
    mean = np.mean(galaxy_features, axis=0)
    std = np.std(galaxy_features, axis=0)
    std[std < 1e-12] = 1.0
    galaxy_z = (galaxy_features - mean) / std
    human_z = (human_features - mean) / std
    return galaxy_z, human_z, mean, std


def cosine_similarity(galaxy_z, human_z):
    galaxy_norm = np.linalg.norm(galaxy_z, axis=1)
    human_norm = np.linalg.norm(human_z)
    denom = galaxy_norm * human_norm
    similarities = np.zeros(len(galaxy_z), dtype=float)
    valid = denom > 1e-12
    similarities[valid] = np.sum(galaxy_z[valid] * human_z, axis=1) / denom[valid]
    return similarities


def save_similarity_bar(human_name, galaxy_names, similarities):
    os.makedirs(OUTPUT_DIR, exist_ok=True)
    order = np.argsort(similarities)[::-1]
    sorted_names = [galaxy_names[i] for i in order]
    sorted_scores = similarities[order]
    colors = ["#d75f4f" if i == order[0] else "#4776b4" for i in order]

    fig, ax = plt.subplots(figsize=(12, 5), dpi=150)
    ax.bar(sorted_names, sorted_scores, color=colors)
    ax.set_title(f"Cosine Similarity: {human_name}")
    ax.set_ylabel("z-score cosine similarity")
    ax.set_ylim(-1.0, 1.0)
    ax.tick_params(axis="x", rotation=45, labelsize=8)
    ax.grid(axis="y", alpha=0.25)
    fig.tight_layout()

    path = os.path.join(OUTPUT_DIR, f"{safe_name(human_name)}_similarity.png")
    fig.savefig(path, bbox_inches="tight")
    plt.close(fig)
    return path


def save_feature_radar(human_name, best_name, human_z, best_z):
    os.makedirs(OUTPUT_DIR, exist_ok=True)
    angles = np.linspace(0, 2 * np.pi, len(FEATURE_NAMES), endpoint=False)
    angles = np.concatenate([angles, angles[:1]])
    human_vals = np.concatenate([human_z, human_z[:1]])
    best_vals = np.concatenate([best_z, best_z[:1]])

    limit = max(2.0, np.max(np.abs(np.concatenate([human_vals, best_vals]))) + 0.5)

    fig = plt.figure(figsize=(7, 7), dpi=150)
    ax = fig.add_subplot(111, polar=True)
    ax.plot(angles, human_vals, color="#d75f4f", linewidth=2, label="Human")
    ax.fill(angles, human_vals, color="#d75f4f", alpha=0.15)
    ax.plot(angles, best_vals, color="#4776b4", linewidth=2, label=best_name)
    ax.fill(angles, best_vals, color="#4776b4", alpha=0.15)
    ax.set_xticks(angles[:-1])
    ax.set_xticklabels(FEATURE_NAMES, fontsize=9)
    ax.set_ylim(-limit, limit)
    ax.set_title(f"Feature Match: {human_name} vs {best_name}", pad=24)
    ax.legend(loc="upper right", bbox_to_anchor=(1.25, 1.12))
    fig.tight_layout()

    path = os.path.join(OUTPUT_DIR, f"{safe_name(human_name)}_best_match_radar.png")
    fig.savefig(path, bbox_inches="tight")
    plt.close(fig)
    return path


def save_heatmap(human_names, galaxy_names, similarity_rows):
    if not similarity_rows:
        return None

    os.makedirs(OUTPUT_DIR, exist_ok=True)
    matrix = np.vstack(similarity_rows)

    fig_width = max(9, len(galaxy_names) * 0.75)
    fig_height = max(3.5, len(human_names) * 1.1)
    fig, ax = plt.subplots(figsize=(fig_width, fig_height), dpi=150)
    image = ax.imshow(matrix, aspect="auto", cmap="RdYlBu_r", vmin=-1, vmax=1)

    ax.set_xticks(np.arange(len(galaxy_names)))
    ax.set_xticklabels(galaxy_names, rotation=45, ha="right", fontsize=8)
    ax.set_yticks(np.arange(len(human_names)))
    ax.set_yticklabels(human_names, fontsize=9)
    ax.set_title("Human vs Galaxy Similarity Heatmap")

    for i in range(matrix.shape[0]):
        for j in range(matrix.shape[1]):
            ax.text(j, i, f"{matrix[i, j]:.2f}", ha="center", va="center", fontsize=7)

    cbar = fig.colorbar(image, ax=ax)
    cbar.set_label("z-score cosine similarity")
    fig.tight_layout()

    path = os.path.join(OUTPUT_DIR, "similarity_heatmap.png")
    fig.savefig(path, bbox_inches="tight")
    plt.close(fig)
    return path


def main():
    human_dir = find_human_dir()

    if not os.path.isfile(GALAXY_CSV):
        print(f"[!] 未找到 {GALAXY_CSV}")
        print("    请先运行 project_step4_get_features.py 生成 galaxy_info.csv")
        return

    if not os.path.isdir(human_dir):
        print(f"[!] 未找到人声目录: {human_dir}")
        return

    galaxy_names, galaxy_features = read_galaxy_features(GALAXY_CSV)
    if len(galaxy_features) == 0:
        print("[!] galaxy_info.csv 为空或读取失败")
        return

    wav_files = sorted(f for f in os.listdir(human_dir) if f.lower().endswith(".wav"))
    if not wav_files:
        print(f"[!] {human_dir} 中未找到 .wav 文件")
        return

    print("=" * 60)
    print("  人声 -> 星球相似度匹配")
    print("  方法：6维特征 z-score + 余弦相似度")
    print(f"  星球库: {len(galaxy_names)} 个天体 ({GALAXY_DIR})")
    print(f"  人声库: {len(wav_files)} 个文件 ({human_dir})")
    print("=" * 60)

    human_names = []
    similarity_rows = []
    summary_rows = []
    visual_paths = []

    for wav_idx, filename in enumerate(wav_files, 1):
        filepath = os.path.join(human_dir, filename)
        print(f"\n[{wav_idx}/{len(wav_files)}] {filename}")

        human_features = extract_all_features(filepath)
        if human_features is None:
            print("      跳过：音频过短")
            continue

        galaxy_z, human_z, _, _ = zscore_by_galaxy(galaxy_features, human_features)
        similarities = cosine_similarity(galaxy_z, human_z)

        best_idx = int(np.argmax(similarities))
        best_name = galaxy_names[best_idx]
        best_score = float(similarities[best_idx])
        top3 = np.argsort(similarities)[-3:][::-1]

        print(f"      人声特征: f0={human_features[0]:.2f}  谐波比={human_features[1]:.4f}  Q={human_features[2]:.4f}")
        print(f"                谱熵={human_features[3]:.4f}  频谱质心={human_features[4]:.2f}  过零率={human_features[5]:.6f}")
        print(f"      与该声音最相似的天体是: {best_name}  (相似度={best_score:.4f})")
        print("      Top 3:")
        for rank, gi in enumerate(top3, 1):
            print(f"        {rank}. {galaxy_names[gi]}  sim={similarities[gi]:.4f}")

        bar_path = save_similarity_bar(filename, galaxy_names, similarities)
        radar_path = save_feature_radar(filename, best_name, human_z, galaxy_z[best_idx])
        visual_paths.extend([bar_path, radar_path])

        human_names.append(filename)
        similarity_rows.append(similarities)
        summary_rows.append({
            "人声文件名": filename,
            "最相似天体": best_name,
            "相似度": f"{best_score:.6f}",
            "Top1": best_name,
            "Top2": galaxy_names[int(top3[1])] if len(top3) > 1 else "",
            "Top3": galaxy_names[int(top3[2])] if len(top3) > 2 else "",
        })

    heatmap_path = save_heatmap(human_names, galaxy_names, similarity_rows)
    if heatmap_path:
        visual_paths.append(heatmap_path)

    os.makedirs(OUTPUT_DIR, exist_ok=True)
    summary_csv = os.path.join(OUTPUT_DIR, "comparison_results.csv")
    with open(summary_csv, "w", newline="", encoding="utf-8-sig") as f:
        fieldnames = ["人声文件名", "最相似天体", "相似度", "Top1", "Top2", "Top3"]
        writer = csv.DictWriter(f, fieldnames=fieldnames)
        writer.writeheader()
        writer.writerows(summary_rows)

    print(f"\n{'=' * 60}")
    print("[OK] 匹配完成")
    print(f"     结果CSV: {summary_csv}")
    print("     可视化结果:")
    for path in visual_paths:
        print(f"       {path}")


if __name__ == "__main__":
    main()
