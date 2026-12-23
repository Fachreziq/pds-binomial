// Konfigurasi 8 Distribusi Probabilitas
const DISTRIBUTIONS = {
  binomial: {
    name: "Distribusi Binomial",
    type: "Diskrit",
    desc: "Menghitung peluang tepat k keberhasilan dari n percobaan Bernoulli independen dengan peluang sukses p.",
    formula: "P(X = k) = \\binom{n}{k} p^k (1-p)^{n-k}",
    params: [
      { id: "n", label: "Jumlah percobaan (n)", val: 10, min: 1, max: 50, step: 1 },
      { id: "p", label: "Peluang sukses (p)", val: 0.5, min: 0.01, max: 0.99, step: 0.01 },
      { id: "k", label: "Jumlah sukses dicari (k)", val: 5, min: 0, max: 50, step: 1 }
    ]
  },
  hypergeometric: {
    name: "Distribusi Hipergeometrik",
    type: "Diskrit",
    desc: "Peluang mendapatkan k sukses dari sampel berukuran n tanpa pengembalian dari populasi N berisi K sukses.",
    formula: "P(X = k) = \\frac{\\binom{K}{k}\\binom{N-K}{n-k}}{\\binom{N}{n}}",
    params: [
      { id: "N", label: "Ukuran populasi (N)", val: 20, min: 2, max: 100, step: 1 },
      { id: "K", label: "Total sukses di populasi (K)", val: 7, min: 1, max: 100, step: 1 },
      { id: "n", label: "Ukuran sampel (n)", val: 5, min: 1, max: 50, step: 1 },
      { id: "k", label: "Sukses dalam sampel (k)", val: 2, min: 0, max: 50, step: 1 }
    ]
  },
  geometric: {
    name: "Distribusi Geometrik",
    type: "Diskrit",
    desc: "Peluang keberhasilan pertama terjadi tepat pada percobaan ke-k.",
    formula: "P(X = k) = (1-p)^{k-1} p",
    params: [
      { id: "p", label: "Peluang sukses (p)", val: 0.3, min: 0.01, max: 0.99, step: 0.01 },
      { id: "k", label: "Percobaan ke-k", val: 3, min: 1, max: 30, step: 1 }
    ]
  },
  poisson: {
    name: "Distribusi Poisson",
    type: "Diskrit",
    desc: "Peluang terjadinya k kejadian dalam interval waktu/ruang tertentu dengan rata-rata λ.",
    formula: "P(X = k) = \\frac{\\lambda^k e^{-\\lambda}}{k!}",
    params: [
      { id: "lambda", label: "Rata-rata kejadian (λ)", val: 4, min: 0.1, max: 25, step: 0.1 },
      { id: "k", label: "Jumlah kejadian (k)", val: 3, min: 0, max: 30, step: 1 }
    ]
  },
  normal: {
    name: "Distribusi Normal",
    type: "Kontinu",
    desc: "Distribusi kontinu berbentuk lonceng simetris dengan rata-rata μ dan simpangan baku σ.",
    formula: "f(x) = \\frac{1}{\\sigma\\sqrt{2\\pi}} e^{-\\frac{1}{2}\\left(\\frac{x-\\mu}{\\sigma}\\right)^2}",
    params: [
      { id: "mu", label: "Mean (μ)", val: 0, min: -100, max: 100, step: 0.5 },
      { id: "sigma", label: "Simpangan baku (σ)", val: 1, min: 0.1, max: 50, step: 0.1 },
      { id: "x", label: "Nilai x", val: 0.5, min: -100, max: 100, step: 0.1 }
    ]
  },
  uniform: {
    name: "Distribusi Uniform Kontinu",
    type: "Kontinu",
    desc: "Setiap nilai dalam interval [a, b] memiliki kerapatan peluang yang sama.",
    formula: "f(x) = \\frac{1}{b-a}, \\quad a \\le x \\le b",
    params: [
      { id: "a", label: "Batas bawah (a)", val: 0, min: -100, max: 100, step: 0.5 },
      { id: "b", label: "Batas atas (b)", val: 10, min: -99, max: 200, step: 0.5 },
      { id: "x", label: "Nilai x", val: 4, min: -100, max: 200, step: 0.5 }
    ]
  },
  gamma: {
    name: "Distribusi Gamma",
    type: "Kontinu",
    desc: "Memodelkan waktu tunggu hingga α kejadian terjadi dengan parameter skala β.",
    formula: "f(x) = \\frac{x^{\\alpha-1} e^{-x/\\beta}}{\\Gamma(\\alpha)\\beta^\\alpha}",
    params: [
      { id: "alpha", label: "Shape (α)", val: 2, min: 0.5, max: 20, step: 0.5 },
      { id: "beta", label: "Scale (β)", val: 2, min: 0.1, max: 20, step: 0.1 },
      { id: "x", label: "Nilai x", val: 3, min: 0.1, max: 50, step: 0.1 }
    ]
  },
  beta: {
    name: "Distribusi Beta",
    type: "Kontinu",
    desc: "Distribusi kontinu pada interval [0, 1] yang sering dipakai untuk memodelkan proporsi atau peluang.",
    formula: "f(x) = \\frac{x^{\\alpha-1}(1-x)^{\\beta-1}}{B(\\alpha, \\beta)}",
    params: [
      { id: "alpha", label: "Parameter α", val: 2, min: 0.5, max: 20, step: 0.5 },
      { id: "beta", label: "Parameter β", val: 5, min: 0.5, max: 20, step: 0.5 },
      { id: "x", label: "Nilai x (0–1)", val: 0.3, min: 0.01, max: 0.99, step: 0.01 }
    ]
  }
};

// Fungsi Matematika Bantu
function logGamma(z) {
  const p = [
    676.5203681218851, -1259.1392167224028, 771.32342877765313,
    -176.61502916214059, 12.507343278686905, -0.13857109526572012,
    9.9843695780195716e-6, 1.5056327351493116e-7
  ];
  if (z < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * z)) - logGamma(1 - z);
  z -= 1;
  let x = 0.99999999999980993;
  for (let i = 0; i < p.length; i++) x += p[i] / (z + i + 1);
  const t = z + p.length - 0.5;
  return 0.5 * Math.log(2 * Math.PI) + (z + 0.5) * Math.log(t) - t + Math.log(x);
}

function gammaFunc(z) {
  return Math.exp(logGamma(z));
}

function factorial(n) {
  if (n <= 1) return 1;
  let res = 1;
  for (let i = 2; i <= n; i++) res *= i;
  return res;
}

function comb(n, k) {
  if (k < 0 || k > n) return 0;
  return Math.round(Math.exp(logGamma(n + 1) - logGamma(k + 1) - logGamma(n - k + 1)));
}

function normalPdf(x, mu, sigma) {
  return (1 / (sigma * Math.sqrt(2 * Math.PI))) * Math.exp(-0.5 * Math.pow((x - mu) / sigma, 2));
}

function gammaPdf(x, alpha, beta) {
  if (x <= 0) return 0;
  return (Math.pow(x, alpha - 1) * Math.exp(-x / beta)) / (gammaFunc(alpha) * Math.pow(beta, alpha));
}

function betaPdf(x, alpha, beta) {
  if (x <= 0 || x >= 1) return 0;
  const B = (gammaFunc(alpha) * gammaFunc(beta)) / gammaFunc(alpha + beta);
  return (Math.pow(x, alpha - 1) * Math.pow(1 - x, beta - 1)) / B;
}

Chart.defaults.font.family = "Plus Jakarta Sans, system-ui, sans-serif";
Chart.defaults.color = "#717171";
Chart.defaults.borderColor = "#e5e7eb";

// State Global
let currentDist = "binomial";
let lastCalc = null;
let distChart = null;
let simChart = null;
let simTimer = null;
let simData = { labels: [], counts: [], total: 0 };

// Render Menu & Form
function selectDist(key) {
  currentDist = key;
  stopSimulation();
  const cfg = DISTRIBUTIONS[key];
  document.querySelectorAll(".menu-item").forEach((el) => {
    el.classList.toggle("active", el.dataset.dist === key);
  });
  document.getElementById("distType").textContent = cfg.type;
  document.getElementById("distTitle").textContent = cfg.name;
  document.getElementById("distDesc").textContent = cfg.desc;

  if (window.katex) {
    katex.render(cfg.formula, document.getElementById("formulaGeneral"), { displayMode: true });
  } else {
    document.getElementById("formulaGeneral").textContent = cfg.formula;
  }

  const form = document.getElementById("paramForm");
  form.innerHTML = cfg.params
    .map(
      (p) => `
      <div class="field">
        <label for="param-${p.id}">${p.label}</label>
        <input id="param-${p.id}" type="number" value="${p.val}" min="${p.min}" max="${p.max}" step="${p.step}" />
      </div>`
    )
    .join("");

  document.getElementById("aiOutput").classList.add("hidden");
  calculate();
}

function getParams() {
  const cfg = DISTRIBUTIONS[currentDist];
  const values = {};
  cfg.params.forEach((p) => {
    values[p.id] = parseFloat(document.getElementById(`param-${p.id}`).value);
  });
  return values;
}

async function calculate() {
  const p = getParams();
  const cfg = DISTRIBUTIONS[currentDist];

  try {
    const res = await fetch("/api/calculate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ distribusi: currentDist, parameter: p })
    });
    const out = await res.json();
    if (!res.ok) throw new Error(out.error || "Gagal menghitung di backend");

    document.getElementById("mainResult").textContent = Number(out.hasil).toFixed(6);
    document.getElementById("statMean").textContent = Number(out.mean).toFixed(4);
    document.getElementById("statVar").textContent = Number(out.varians).toFixed(4);
    document.getElementById("stepsList").innerHTML = (out.steps || []).map((s) => `<li>${s}</li>`).join("");

    lastCalc = {
      distribusi: cfg.name,
      tipe: cfg.type,
      parameter: p,
      hasil: out.hasil,
      mean: out.mean,
      varians: out.varians,
      is_discrete: out.is_discrete
    };

    renderMainChart(out.labels, out.data, out.is_discrete, out.highlight_idx);
    resetSimulation(out.labels, out.is_discrete);
  } catch (err) {
    document.getElementById("stepsList").innerHTML = `<li>Error backend Python: ${err.message}</li>`;
  }
}

function renderMainChart(labels, data, isDiscrete, highlightIdx) {
  const ctx = document.getElementById("distChart").getContext("2d");
  if (distChart) distChart.destroy();
  const colors = data.map((_, i) => (i === highlightIdx ? "#f7d046" : "#222222"));
  distChart = new Chart(ctx, {
    type: isDiscrete ? "bar" : "line",
    data: {
      labels,
      datasets: [
        {
          label: isDiscrete ? "P(X = k)" : "f(x)",
          data,
          backgroundColor: isDiscrete ? colors : "rgba(247, 208, 70, 0.3)",
          borderColor: "#222222",
          borderWidth: 2,
          fill: !isDiscrete,
          tension: 0.35,
          pointRadius: isDiscrete ? 0 : 1
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } }
    }
  });
}

// Simulasi Monte Carlo
function sampleOnce() {
  const p = getParams();
  if (currentDist === "binomial") {
    let s = 0;
    for (let i = 0; i < Math.round(p.n); i++) if (Math.random() < p.p) s++;
    return s;
  }
  if (currentDist === "geometric") {
    let k = 1;
    while (Math.random() >= p.p && k < 100) k++;
    return k;
  }
  if (currentDist === "poisson") {
    const L = Math.exp(-p.lambda);
    let k = 0, prod = 1;
    do { k++; prod *= Math.random(); } while (prod > L);
    return k - 1;
  }
  if (currentDist === "uniform") {
    return p.a + Math.random() * (p.b - p.a);
  }
  if (currentDist === "normal") {
    const u1 = Math.random() || 1e-9;
    const u2 = Math.random();
    const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
    return p.mu + p.sigma * z;
  }
  if (currentDist === "hypergeometric") {
    let N = Math.round(p.N), K = Math.round(p.K), n = Math.round(p.n), s = 0;
    for (let i = 0; i < n; i++) {
      if (Math.random() < K / N) { s++; K--; }
      N--;
    }
    return s;
  }
  // Gamma & Beta fallback approximation using accept/reject / ratio
  return Number(document.getElementById("statMean").textContent);
}

function resetSimulation(labels, isDiscrete) {
  stopSimulation();
  simData = {
    labels: labels || simData.labels,
    counts: new Array((labels || simData.labels).length).fill(0),
    total: 0
  };
  document.getElementById("simCount").textContent = "0";
  const ctx = document.getElementById("simChart").getContext("2d");
  if (simChart) simChart.destroy();
  simChart = new Chart(ctx, {
    type: "bar",
    data: {
      labels: simData.labels,
      datasets: [
        {
          label: "Frekuensi Relatif",
          data: simData.counts,
          backgroundColor: "#717171",
          borderColor: "#717171",
          borderWidth: 1, borderRadius: 6
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: false,
      plugins: { legend: { display: false } }
    }
  });
}

function startSimulation() {
  if (simTimer || !lastCalc) return;
  document.getElementById("btnSimStart").disabled = true;
  document.getElementById("btnSimPause").disabled = false;
  simTimer = setInterval(async () => {
    try {
      const res = await fetch("/api/simulate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          distribusi: currentDist,
          parameter: getParams(),
          labels: simData.labels,
          is_discrete: lastCalc.is_discrete,
          batch: 5,
          mean: lastCalc.mean
        })
      });
      const out = await res.json();
      if (!res.ok) return;
      (out.indices || []).forEach((idx) => {
        if (idx >= 0 && idx < simData.counts.length) simData.counts[idx]++;
        simData.total++;
      });
      simChart.data.datasets[0].data = simData.counts.map((c) => (simData.total ? c / simData.total : 0));
      simChart.update();
      document.getElementById("simCount").textContent = String(simData.total);
    } catch (_) {}
  }, 120);
}

function stopSimulation() {
  if (simTimer) {
    clearInterval(simTimer);
    simTimer = null;
  }
  document.getElementById("btnSimStart").disabled = false;
  document.getElementById("btnSimPause").disabled = true;
}

// Integrasi Backend AI
async function generateAICase() {
  if (!lastCalc) return;
  const statusEl = document.getElementById("aiStatus");
  const outEl = document.getElementById("aiOutput");
  statusEl.classList.remove("hidden");
  outEl.classList.add("hidden");
  statusEl.textContent = "Menghubungi backend AI...";

  try {
    const res = await fetch("/api/generate-case", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(lastCalc)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Gagal memanggil API");

    document.getElementById("aiSummary").textContent = data.rangkuman || "-";
    document.getElementById("aiCase").textContent = data.soal_studi_kasus || "-";
    document.getElementById("aiExplanation").textContent = data.pembahasan || "-";
    statusEl.classList.add("hidden");
    outEl.classList.remove("hidden");
  } catch (err) {
    statusEl.textContent = `Gagal terhubung ke server backend AI (${err.message}). Pastikan python app.py sudah dijalankan.`;
  }
}

// Event Listeners
document.querySelectorAll(".menu-item").forEach((btn) => {
  btn.addEventListener("click", () => selectDist(btn.dataset.dist));
});
document.getElementById("btnHitung").addEventListener("click", calculate);
document.getElementById("btnSimStart").addEventListener("click", startSimulation);
document.getElementById("btnSimPause").addEventListener("click", stopSimulation);
document.getElementById("btnSimReset").addEventListener("click", () => resetSimulation());
document.getElementById("btnGenerateAI").addEventListener("click", generateAICase);

window.addEventListener("DOMContentLoaded", () => selectDist("binomial"));
