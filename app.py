import json
import math
import os
import random
import urllib.error
import urllib.request
from flask import Flask, jsonify, request, send_from_directory
from dotenv import load_dotenv

load_dotenv()

app = Flask(__name__, static_folder=None)

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "").strip()
GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-2.5-flash").strip()


def comb_exact(n: int, k: int) -> int:
    if k < 0 or k > n:
        return 0
    return math.comb(n, k)


def normal_pdf(x: float, mu: float, sigma: float) -> float:
    return (1.0 / (sigma * math.sqrt(2.0 * math.pi))) * math.exp(
        -0.5 * ((x - mu) / sigma) ** 2
    )


def gamma_pdf(x: float, alpha: float, beta: float) -> float:
    if x <= 0:
        return 0.0
    return (x ** (alpha - 1.0) * math.exp(-x / beta)) / (
        math.gamma(alpha) * (beta ** alpha)
    )


def beta_pdf(x: float, alpha: float, beta: float) -> float:
    if x <= 0 or x >= 1:
        return 0.0
    log_b = math.lgamma(alpha) + math.lgamma(beta) - math.lgamma(alpha + beta)
    return math.exp(
        (alpha - 1.0) * math.log(x) + (beta - 1.0) * math.log(1.0 - x) - log_b
    )


def sample_distribution(dist: str, p: dict, mean_fallback: float) -> float:
    if dist == "binomial":
        n = max(1, int(round(float(p.get("n", 10)))))
        prob = min(1.0, max(0.0, float(p.get("p", 0.5))))
        return float(sum(1 for _ in range(n) if random.random() < prob))
    if dist == "hypergeometric":
        N = max(2, int(round(float(p.get("N", 20)))))
        K = min(N, max(0, int(round(float(p.get("K", 7))))))
        n = min(N, max(1, int(round(float(p.get("n", 5))))))
        s = 0
        cur_N, cur_K = N, K
        for _ in range(n):
            if cur_N > 0 and random.random() < (cur_K / cur_N):
                s += 1
                cur_K -= 1
            cur_N -= 1
        return float(s)
    if dist == "geometric":
        prob = min(0.999, max(0.001, float(p.get("p", 0.3))))
        k = 1
        while random.random() >= prob and k < 100:
            k += 1
        return float(k)
    if dist == "poisson":
        lam = max(0.01, float(p.get("lambda", 4)))
        L = math.exp(-lam)
        k = 0
        prod = 1.0
        while True:
            k += 1
            prod *= random.random()
            if prod <= L:
                break
        return float(k - 1)
    if dist == "normal":
        mu = float(p.get("mu", 0))
        sigma = max(0.01, float(p.get("sigma", 1)))
        return random.gauss(mu, sigma)
    if dist == "uniform":
        a = float(p.get("a", 0))
        b = float(p.get("b", 10))
        return random.uniform(a, b)
    if dist == "gamma":
        alpha = max(0.1, float(p.get("alpha", 2)))
        beta = max(0.01, float(p.get("beta", 2)))
        return random.gammavariate(alpha, beta)
    if dist == "beta":
        alpha = max(0.1, float(p.get("alpha", 2)))
        beta = max(0.1, float(p.get("beta", 5)))
        return random.betavariate(alpha, beta)
    return mean_fallback


@app.get("/")
def index():
    return send_from_directory(".", "index.html")

@app.get("/<any('app.js', 'style.css'):filename>")
def assets(filename):
    return send_from_directory(".", filename)


@app.post("/api/calculate")
def calculate_api():
    payload = request.get_json(silent=True) or {}
    dist = payload.get("distribusi", "binomial")
    p = payload.get("parameter") or {}

    main_val = 0.0
    mean = 0.0
    variance = 0.0
    steps = []
    labels = []
    data = []
    highlight_idx = -1
    is_discrete = True

    if dist == "binomial":
        n = max(1, int(round(float(p.get("n", 10)))))
        prob = min(0.9999, max(0.0001, float(p.get("p", 0.5))))
        k = max(0, min(n, int(round(float(p.get("k", 5))))))
        c = comb_exact(n, k)
        main_val = c * (prob ** k) * ((1.0 - prob) ** (n - k))
        mean = n * prob
        variance = n * prob * (1.0 - prob)
        steps = [
            "Rumus umum Binomial: P(X = k) = C(n, k) × p^k × (1 - p)^(n - k)",
            f"Substitusi parameter: n = {n}, p = {prob}, k = {k}",
            f"Hitung kombinasi: C({n}, {k}) = {c}",
            f"Peluang sukses & gagal: {prob}^{k} = {prob**k:.6f}, (1 - {prob})^{n-k} = {(1-prob)**(n-k):.6f}",
            f"Hasil akhir: P(X = {k}) = {main_val:.6f}",
        ]
        for i in range(n + 1):
            labels.append(str(i))
            data.append(comb_exact(n, i) * (prob ** i) * ((1.0 - prob) ** (n - i)))
        highlight_idx = k

    elif dist == "hypergeometric":
        N = max(2, int(round(float(p.get("N", 20)))))
        K = max(0, min(N, int(round(float(p.get("K", 7))))))
        n = max(1, min(N, int(round(float(p.get("n", 5))))))
        k = max(0, min(n, int(round(float(p.get("k", 2))))))
        main_val = (comb_exact(K, k) * comb_exact(N - K, n - k)) / comb_exact(N, n)
        mean = n * (K / N)
        variance = mean * (1.0 - K / N) * ((N - n) / max(1, N - 1))
        steps = [
            "Rumus umum Hipergeometrik: P(X = k) = [C(K, k) × C(N-K, n-k)] / C(N, n)",
            f"Substitusi: N={N}, K={K}, n={n}, k={k}",
            f"Hasil akhir: P(X = {k}) = {main_val:.6f}",
        ]
        min_k = max(0, n - (N - K))
        max_k = min(n, K)
        for i in range(min_k, max_k + 1):
            labels.append(str(i))
            data.append((comb_exact(K, i) * comb_exact(N - K, n - i)) / comb_exact(N, n))
            if i == k:
                highlight_idx = len(labels) - 1

    elif dist == "geometric":
        prob = min(0.9999, max(0.0001, float(p.get("p", 0.3))))
        k = max(1, int(round(float(p.get("k", 3)))))
        main_val = ((1.0 - prob) ** (k - 1)) * prob
        mean = 1.0 / prob
        variance = (1.0 - prob) / (prob * prob)
        steps = [
            "Rumus umum Geometrik: P(X = k) = (1 - p)^(k - 1) × p",
            f"Substitusi: p = {prob}, k = {k}",
            f"Hasil akhir: P(X = {k}) = {main_val:.6f}",
        ]
        limit = max(12, k + 5)
        for i in range(1, limit + 1):
            labels.append(str(i))
            data.append(((1.0 - prob) ** (i - 1)) * prob)
            if i == k:
                highlight_idx = i - 1

    elif dist == "poisson":
        lam = max(0.01, float(p.get("lambda", 4)))
        k = max(0, int(round(float(p.get("k", 3)))))
        main_val = ((lam ** k) * math.exp(-lam)) / math.factorial(k)
        mean = lam
        variance = lam
        steps = [
            "Rumus umum Poisson: P(X = k) = (λ^k × e^(-λ)) / k!",
            f"Substitusi: λ = {lam}, k = {k}",
            f"Hasil akhir: P(X = {k}) = {main_val:.6f}",
        ]
        limit = max(15, int(math.ceil(lam + 4 * math.sqrt(lam))))
        for i in range(limit + 1):
            labels.append(str(i))
            data.append(((lam ** i) * math.exp(-lam)) / math.factorial(i))
            if i == k:
                highlight_idx = i

    elif dist == "normal":
        is_discrete = False
        mu = float(p.get("mu", 0))
        sigma = max(0.01, float(p.get("sigma", 1)))
        x = float(p.get("x", 0.5))
        main_val = normal_pdf(x, mu, sigma)
        mean = mu
        variance = sigma * sigma
        z = (x - mu) / sigma
        steps = [
            "Rumus kerapatan peluang Normal: f(x) = [1 / (σ√2π)] × exp(-0.5 × ((x - μ) / σ)²)",
            f"Skor-z: z = ({x} - {mu}) / {sigma} = {z:.4f}",
            f"Hasil akhir: f({x}) = {main_val:.6f}",
        ]
        for i in range(-30, 31):
            xv = mu + (i / 8.0) * sigma
            labels.append(f"{xv:.2f}")
            data.append(normal_pdf(xv, mu, sigma))

    elif dist == "uniform":
        is_discrete = False
        a = float(p.get("a", 0))
        b = float(p.get("b", 10))
        x = float(p.get("x", 4))
        main_val = (1.0 / (b - a)) if (b > a and a <= x <= b) else 0.0
        mean = (a + b) / 2.0
        variance = ((b - a) ** 2) / 12.0
        steps = [
            "Rumus Uniform Kontinu: f(x) = 1 / (b - a) untuk a ≤ x ≤ b",
            f"Substitusi: a = {a}, b = {b}, x = {x}",
            f"Hasil akhir: f({x}) = {main_val:.6f}",
        ]
        pad = (b - a) * 0.2 or 1.0
        for i in range(41):
            xv = (a - pad) + ((b - a + 2 * pad) * i) / 40.0
            labels.append(f"{xv:.2f}")
            data.append((1.0 / (b - a)) if (b > a and a <= xv <= b) else 0.0)

    elif dist == "gamma":
        is_discrete = False
        alpha = max(0.1, float(p.get("alpha", 2)))
        beta = max(0.01, float(p.get("beta", 2)))
        x = float(p.get("x", 3))
        main_val = gamma_pdf(x, alpha, beta)
        mean = alpha * beta
        variance = alpha * beta * beta
        steps = [
            "Rumus Gamma: f(x) = [x^(α-1) × e^(-x/β)] / [Γ(α) × β^α]",
            f"Substitusi: α = {alpha}, β = {beta}, x = {x}",
            f"Hasil akhir: f({x}) = {main_val:.6f}",
        ]
        max_x = max(x * 2.0, mean + 4.0 * math.sqrt(variance))
        for i in range(1, 41):
            xv = (max_x * i) / 40.0
            labels.append(f"{xv:.2f}")
            data.append(gamma_pdf(xv, alpha, beta))

    elif dist == "beta":
        is_discrete = False
        alpha = max(0.1, float(p.get("alpha", 2)))
        beta = max(0.1, float(p.get("beta", 5)))
        x = float(p.get("x", 0.3))
        main_val = beta_pdf(x, alpha, beta)
        mean = alpha / (alpha + beta)
        variance = (alpha * beta) / (((alpha + beta) ** 2) * (alpha + beta + 1.0))
        steps = [
            "Rumus Beta: f(x) = [x^(α-1) × (1-x)^(β-1)] / B(α, β)",
            f"Substitusi: α = {alpha}, β = {beta}, x = {x}",
            f"Hasil akhir: f({x}) = {main_val:.6f}",
        ]
        for i in range(1, 40):
            xv = i / 40.0
            labels.append(f"{xv:.2f}")
            data.append(beta_pdf(xv, alpha, beta))

    return jsonify({
        "is_discrete": is_discrete,
        "hasil": round(main_val, 6),
        "mean": round(mean, 4),
        "varians": round(variance, 4),
        "steps": steps,
        "labels": labels,
        "data": data,
        "highlight_idx": highlight_idx,
    })


@app.post("/api/simulate")
def simulate_api():
    payload = request.get_json(silent=True) or {}
    dist = payload.get("distribusi", "binomial")
    p = payload.get("parameter") or {}
    labels = payload.get("labels") or []
    is_discrete = bool(payload.get("is_discrete", True))
    batch = min(50, max(1, int(payload.get("batch", 5))))
    mean_fallback = float(payload.get("mean", 0))

    samples = [sample_distribution(dist, p, mean_fallback) for _ in range(batch)]
    indices = []
    for val in samples:
        if is_discrete:
            key = str(int(round(val)))
            indices.append(labels.index(key) if key in labels else -1)
        else:
            best_i = -1
            best_d = float("inf")
            for i, lbl in enumerate(labels):
                try:
                    d = abs(float(lbl) - val)
                except ValueError:
                    continue
                if d < best_d:
                    best_d = d
                    best_i = i
            indices.append(best_i)

    return jsonify({"indices": indices, "count": len(samples)})


@app.post("/api/generate-case")
def generate_case():
    if not GEMINI_API_KEY:
        return jsonify({"error": "GEMINI_API_KEY belum diisi di file .env"}), 500

    payload = request.get_json(silent=True) or {}
    distribusi = payload.get("distribusi", "Distribusi Probabilitas")
    parameter = payload.get("parameter", {})
    hasil = payload.get("hasil", 0)
    mean = payload.get("mean", 0)
    varians = payload.get("varians", 0)

    prompt = f"""
Kamu adalah dosen statistika. Berdasarkan perhitungan berikut:
- Distribusi: {distribusi}
- Parameter: {json.dumps(parameter, ensure_ascii=False)}
- Hasil probabilitas/densitas: {hasil}
- Mean: {mean}
- Varians: {varians}

Buatlah respons JSON valid (tanpa markdown code block) dengan format persis:
{{
  "rangkuman": "Penjelasan intuitif 2-3 kalimat tentang arti hasil perhitungan tersebut dalam bahasa Indonesia.",
  "soal_studi_kasus": "Satu soal cerita studi kasus nyata yang menggunakan angka parameter persis seperti di atas.",
  "pembahasan": "Pembahasan singkat yang menghubungkan soal dengan hasil perhitungan {hasil}."
}}
"""

    url = (
        f"https://generativelanguage.googleapis.com/v1beta/models/"
        f"{GEMINI_MODEL}:generateContent?key={GEMINI_API_KEY}"
    )

    body = json.dumps({
        "contents": [{"parts": [{"text": prompt}]}],
        "generationConfig": {"responseMimeType": "application/json"},
    }).encode("utf-8")

    req = urllib.request.Request(
        url,
        data=body,
        headers={"Content-Type": "application/json"},
        method="POST",
    )

    try:
        with urllib.request.urlopen(req, timeout=30) as resp:
            raw_resp = resp.read().decode("utf-8")
            parsed_resp = json.loads(raw_resp)

        candidates = parsed_resp.get("candidates") or []
        parts = (candidates[0].get("content") or {}).get("parts") or [] if candidates else []
        raw_text = parts[0].get("text", "{}") if parts else "{}"
        result = json.loads(raw_text)
        return jsonify(result)
    except urllib.error.HTTPError as e:
        detail = e.read().decode("utf-8", errors="replace")
        return jsonify({"error": f"HTTP {e.code} dari Gemini API: {detail}"}), 502
    except Exception as exc:
        return jsonify({"error": str(exc)}), 500


if __name__ == "__main__":
    port = int(os.getenv("PORT", "3000"))
    print(f"Backend Python ProbLab AI berjalan di http://127.0.0.1:{port}")
    app = Flask(__name__, static_folder="public", static_url_path="")
