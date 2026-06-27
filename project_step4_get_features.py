"""
project_step4_get_features.py
=============================
读取 sound_of_galaxy 文件夹的所有 .wav 文件，提取 6 个 DSP 特征：
基频、谐波比、共振峰 Q 值、谱熵、频谱质心、过零率。

输出：
1. sound_of_galaxy/galaxy_info.csv
2. sound_of_galaxy/feature_visuals/galaxy_features.png
3. sound_of_galaxy/feature_visuals/galaxy_q_values.png

仅使用 numpy + scipy + matplotlib + csv。
"""

import csv
import os
from math import gcd

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
from scipy.io import wavfile
from scipy.signal import lfilter, resample_poly, spectrogram


plt.rcParams["font.sans-serif"] = ["Microsoft YaHei", "SimHei", "SimSun", "DejaVu Sans"]
plt.rcParams["axes.unicode_minus"] = False

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
INPUT_DIR = os.path.join(BASE_DIR, "sound_of_galaxy")
OUTPUT_CSV = os.path.join(INPUT_DIR, "galaxy_info.csv")
OUTPUT_DIR = os.path.join(INPUT_DIR, "feature_visuals")
TARGET_SR = 22050

FEATURE_NAMES = [
    "基频(Hz)",
    "谐波比",
    "共振峰Q值",
    "谱熵",
    "频谱质心(Hz)",
    "过零率",
]
CSV_FIELDNAMES = ["MP3文件名"] + FEATURE_NAMES


def load_wav(filepath, sr_target=None):
    """读取 WAV，转为单声道 float64，并在需要时重采样。"""
    sr, y = wavfile.read(filepath)

    if y.ndim > 1:
        y = np.mean(y, axis=1)

    if np.issubdtype(y.dtype, np.integer):
        y = y.astype(np.float64) / np.iinfo(y.dtype).max
    else:
        y = y.astype(np.float64)

    y = np.nan_to_num(y)
    if sr_target is not None and sr != sr_target:
        g = gcd(sr, sr_target)
        y = resample_poly(y, sr_target // g, sr // g)
        sr = sr_target

    return y, sr


def trim_silence(y, sr, frame_ms=25, hop_ms=10):
    """按短时 RMS 裁掉首尾静音，避免录音等待时间污染频谱特征。"""
    if len(y) == 0:
        return y

    frame_len = max(16, int(frame_ms * sr / 1000))
    hop_len = max(1, int(hop_ms * sr / 1000))
    if len(y) <= frame_len:
        return y

    rms_values = []
    starts = []
    for start in range(0, len(y) - frame_len + 1, hop_len):
        frame = y[start:start + frame_len]
        rms_values.append(float(np.sqrt(np.mean(frame * frame))))
        starts.append(start)

    rms = np.array(rms_values, dtype=float)
    if rms.size == 0 or np.max(rms) <= 1e-8:
        return y

    threshold = max(np.max(rms) * 0.08, np.median(rms) * 2.5, 1e-5)
    active = np.where(rms >= threshold)[0]
    if active.size == 0:
        return y

    pad = int(0.08 * sr)
    start = max(0, starts[int(active[0])] - pad)
    end = min(len(y), starts[int(active[-1])] + frame_len + pad)
    return y[start:end] if end > start else y


def preprocess_audio(y, sr):
    """统一录音和上传音频的分析前处理，不改变音高，只消除采集差异。"""
    y = np.asarray(y, dtype=np.float64)
    y = np.nan_to_num(y)
    if y.size == 0:
        return y

    y = y - np.mean(y)
    y = trim_silence(y, sr)
    peak = np.max(np.abs(y)) if y.size else 0.0
    if peak > 1e-8:
        y = y / peak
    return y


def iter_frames(y, sr, frame_ms=50, hop_ms=25):
    frame_len = max(16, int(frame_ms * sr / 1000))
    hop_len = max(1, int(hop_ms * sr / 1000))
    if len(y) < frame_len:
        yield y * np.hanning(len(y))
        return

    for start in range(0, len(y) - frame_len + 1, hop_len):
        frame = y[start:start + frame_len]
        if np.sqrt(np.mean(frame * frame)) > 1e-5:
            yield frame * np.hanning(frame_len)


def extract_f0(y, sr):
    """用归一化自相关估计基频。"""
    y_pre = lfilter([1, -0.97], [1], y)
    min_lag = max(1, int(sr / 500.0))
    max_lag = max(min_lag + 1, int(sr / 50.0))
    f0_vals = []

    for frame in iter_frames(y_pre, sr):
        r = np.correlate(frame, frame, mode="full")
        r = r[len(r) // 2:]
        if len(r) <= max_lag or r[0] <= 1e-12:
            continue
        r = r / r[0]
        segment = r[min_lag:max_lag]
        peak_idx = int(np.argmax(segment) + min_lag)
        if r[peak_idx] > 0.3:
            f0_vals.append(sr / peak_idx)

    return float(np.median(f0_vals)) if f0_vals else 0.0


def extract_hnr(y, sr):
    """用自相关主峰强度近似谐波比。"""
    min_lag = max(1, int(sr / 500.0))
    max_lag = max(min_lag + 1, int(sr / 50.0))
    hnr_vals = []

    for frame in iter_frames(y, sr):
        r = np.correlate(frame, frame, mode="full")
        r = r[len(r) // 2:]
        if len(r) <= max_lag or r[0] <= 1e-12:
            continue
        r = r / r[0]
        hnr_vals.append(float(np.max(r[min_lag:max_lag])))

    return float(np.median(hnr_vals)) if hnr_vals else 0.0


def lpc_coefficients(frame, order):
    """自相关法 LPC，返回多项式系数。"""
    n = len(frame)
    r = np.array([np.sum(frame[i:] * frame[:n - i]) for i in range(order + 1)])
    if r[0] <= 1e-12:
        return None

    a = np.zeros(order + 1)
    a[0] = 1.0
    error = r[0]

    for i in range(1, order + 1):
        acc = r[i] + np.dot(a[1:i], r[i - 1:0:-1])
        k = -acc / max(error, 1e-12)
        if abs(k) >= 1.0:
            k = 0.999 * np.sign(k)

        a_old = a.copy()
        a[1:i] = a_old[1:i] + k * a_old[i - 1:0:-1]
        a[i] = k
        error *= 1.0 - k * k
        if error <= 1e-12:
            break

    return a


def extract_formant_q(y, sr):
    """
    提取共振峰 Q 值。

    优化点：LPC 根的带宽应由根半径 r 计算：
    bandwidth = -ln(r) * sr / pi，Q = formant_frequency / bandwidth。
    原来直接使用根的实部会使带宽不稳定，容易得到失真的 Q 值。
    """
    y_pre = lfilter([1, -0.97], [1], y)
    order = min(max(int(sr / 1000) + 4, 8), 20)
    q_vals = []

    for frame in iter_frames(y_pre, sr, frame_ms=40, hop_ms=20):
        if len(frame) <= order:
            continue

        a = lpc_coefficients(frame, order)
        if a is None:
            continue

        roots = np.roots(a)
        roots = roots[np.imag(roots) > 0]
        roots = roots[(np.abs(roots) > 0.05) & (np.abs(roots) < 0.9999)]
        if len(roots) == 0:
            continue

        angles = np.arctan2(np.imag(roots), np.real(roots))
        freqs = angles * sr / (2 * np.pi)
        bandwidths = -np.log(np.abs(roots)) * sr / np.pi

        for freq, bandwidth in zip(freqs, bandwidths):
            if 100.0 < freq < min(5000.0, sr / 2) and 5.0 < bandwidth < 2000.0:
                q = freq / bandwidth
                if 0.5 < q < 100.0:
                    q_vals.append(float(q))

    return float(np.median(q_vals)) if q_vals else 1.0


def extract_spectral_entropy(y, sr):
    nperseg = min(2048, len(y))
    if nperseg < 64:
        return 0.0

    _, _, sxx = spectrogram(y, sr, window="hann", nperseg=nperseg, noverlap=nperseg // 2)
    if sxx.size == 0:
        return 0.0

    s_avg = np.mean(sxx, axis=1)
    s_sum = np.sum(s_avg)
    if s_sum <= 0:
        return 0.0

    p = s_avg / s_sum
    p = p[p > 1e-12]
    entropy = -np.sum(p * np.log2(p))
    max_entropy = np.log2(len(p))
    return float(entropy / max_entropy) if max_entropy > 0 else 0.0


def extract_spectral_centroid(y, sr):
    nperseg = min(2048, len(y))
    if nperseg < 64:
        return 0.0

    freqs, _, sxx = spectrogram(y, sr, window="hann", nperseg=nperseg, noverlap=nperseg // 2)
    if sxx.size == 0:
        return 0.0

    s_avg = np.mean(sxx, axis=1)
    s_sum = np.sum(s_avg)
    if s_sum <= 0:
        return 0.0

    return float(np.sum(freqs * s_avg) / s_sum)


def extract_zcr(y):
    if len(y) < 2:
        return 0.0
    signs = np.sign(y)
    signs[signs == 0] = 1
    return float(np.sum(signs[1:] != signs[:-1]) / len(y))


def extract_all_features(filepath, apply_preprocess=False):
    y, sr = load_wav(filepath, sr_target=TARGET_SR)
    if apply_preprocess:
        y = preprocess_audio(y, sr)
    if len(y) / sr < 0.1:
        return None

    return np.array([
        extract_f0(y, sr),
        extract_hnr(y, sr),
        extract_formant_q(y, sr),
        extract_spectral_entropy(y, sr),
        extract_spectral_centroid(y, sr),
        extract_zcr(y),
    ], dtype=float)


def save_feature_plots(names, feature_matrix):
    os.makedirs(OUTPUT_DIR, exist_ok=True)

    fig, axes = plt.subplots(3, 2, figsize=(15, 11), dpi=150)
    axes = axes.ravel()
    colors = ["#4776b4", "#54a24b", "#e0a526", "#d75f4f", "#6b5b95", "#4c9da8"]

    for i, ax in enumerate(axes):
        ax.bar(names, feature_matrix[:, i], color=colors[i])
        ax.set_title(FEATURE_NAMES[i])
        ax.tick_params(axis="x", rotation=45, labelsize=8)
        ax.grid(axis="y", alpha=0.25)

    fig.suptitle("Galaxy Sound DSP Features", fontsize=16, fontweight="bold")
    fig.tight_layout(rect=[0, 0, 1, 0.97])
    all_features_path = os.path.join(OUTPUT_DIR, "galaxy_features.png")
    fig.savefig(all_features_path, bbox_inches="tight")
    plt.close(fig)

    fig, ax = plt.subplots(figsize=(12, 5), dpi=150)
    ax.bar(names, feature_matrix[:, 2], color="#d75f4f")
    ax.set_title("Resonance Peak Q Values")
    ax.set_ylabel("Q")
    ax.tick_params(axis="x", rotation=45, labelsize=9)
    ax.grid(axis="y", alpha=0.25)
    fig.tight_layout()
    q_path = os.path.join(OUTPUT_DIR, "galaxy_q_values.png")
    fig.savefig(q_path, bbox_inches="tight")
    plt.close(fig)

    return all_features_path, q_path


def main():
    if not os.path.isdir(INPUT_DIR):
        print(f"[!] 未找到输入目录: {INPUT_DIR}")
        return

    wav_files = sorted(f for f in os.listdir(INPUT_DIR) if f.lower().endswith(".wav"))
    if not wav_files:
        print(f"[!] 在 {INPUT_DIR} 中未找到 .wav 文件")
        return

    print("=" * 60)
    print("  星球声音 6 维 DSP 特征提取")
    print("  方法：numpy + scipy + matplotlib + csv")
    print(f"  文件数: {len(wav_files)}")
    print("=" * 60)

    rows = []
    feature_rows = []
    used_names = []

    for idx, filename in enumerate(wav_files, 1):
        filepath = os.path.join(INPUT_DIR, filename)
        print(f"\n[{idx:02d}/{len(wav_files):02d}] {filename}")

        features = extract_all_features(filepath)
        if features is None:
            print("          跳过：音频时长过短")
            continue

        used_names.append(filename)
        feature_rows.append(features)
        rows.append({
            "MP3文件名": filename,
            "基频(Hz)": f"{features[0]:.2f}",
            "谐波比": f"{features[1]:.4f}",
            "共振峰Q值": f"{features[2]:.4f}",
            "谱熵": f"{features[3]:.4f}",
            "频谱质心(Hz)": f"{features[4]:.2f}",
            "过零率": f"{features[5]:.6f}",
        })

        print(f"          基频={features[0]:.2f} Hz | 谐波比={features[1]:.4f} | Q={features[2]:.4f}")
        print(f"          谱熵={features[3]:.4f} | 频谱质心={features[4]:.2f} Hz | 过零率={features[5]:.6f}")

    with open(OUTPUT_CSV, "w", newline="", encoding="utf-8-sig") as f:
        writer = csv.DictWriter(f, fieldnames=CSV_FIELDNAMES)
        writer.writeheader()
        writer.writerows(rows)

    print(f"\n{'=' * 60}")
    print(f"[OK] 已处理 {len(rows)} 个文件")
    print(f"     CSV: {OUTPUT_CSV}")

    if feature_rows:
        feature_matrix = np.vstack(feature_rows)
        all_features_path, q_path = save_feature_plots(used_names, feature_matrix)
        print(f"     特征图: {all_features_path}")
        print(f"     Q值图: {q_path}")

        print("\n[*] 特征值范围：")
        for i, name in enumerate(FEATURE_NAMES):
            vals = feature_matrix[:, i]
            print(f"    {name:14s} min={np.min(vals):10.4f} max={np.max(vals):10.4f} mean={np.mean(vals):10.4f}")


if __name__ == "__main__":
    main()
