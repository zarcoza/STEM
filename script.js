// ===== 1. STRUKTUR DATA: Array of Objects =====
const HARI_EFEKTIF = 22;
const TARIF_PER_M3 = 8000; // ubah sesuai tarif air sekolah

// Data awal hanya CONTOH. Ganti dengan hasil pengukuran kelompokmu.
let dataFasilitasAir = [
  { id: 1, namaFasilitas: "Wudu Masjid",     kategori: "Wudu",        debitLiterPerMenit: 6, durasiMenit: 1.5, frekuensiHarian: 2, jumlahPengguna: 150 },
  { id: 2, namaFasilitas: "Toilet Lantai 1", kategori: "Toilet",      debitLiterPerMenit: 5, durasiMenit: 1,   frekuensiHarian: 2, jumlahPengguna: 120 },
  { id: 3, namaFasilitas: "Wastafel Kantin", kategori: "Cuci Tangan", debitLiterPerMenit: 4, durasiMenit: 0.5, frekuensiHarian: 3, jumlahPengguna: 200 },
  { id: 4, namaFasilitas: "Keran Taman",     kategori: "Taman",       debitLiterPerMenit: 8, durasiMenit: 10,  frekuensiHarian: 1, jumlahPengguna: 1 }
];
let idBerikutnya = 5;

const TIPS_KATEGORI = {
  "Wudu": "Pasang keran beraerator dan tutup keran saat menggosok atau membasuh.",
  "Toilet": "Periksa kebocoran tangki flush dan gunakan flush hemat air.",
  "Cuci Tangan": "Pasang keran tuas tekan atau sensor agar air tidak mengalir terus.",
  "Kantin": "Cuci piring dengan wadah penampung, bukan dengan keran mengalir.",
  "Taman": "Siram pagi atau sore hari dan manfaatkan air hasil takaran.",
  "Lainnya": "Periksa kebocoran dan batasi bukaan keran."
};
const WARNA_DONUT = ["#1e6fd9", "#4fb4ff", "#0a3a8c", "#7fd1ff", "#5b7bd5", "#a3c4ff"];

// ===== 2. HELPER =====
const $ = (id) => document.getElementById(id);
const angka = (n, d = 2) => Number(n).toLocaleString("id-ID", { maximumFractionDigits: d });
const kurangGerak = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Ubah teks "1,5" / "1.5" / "1.000,5" menjadi angka. Kosong/salah -> NaN
function parseAngka(teks) {
  let s = String(teks).trim().replace(/\s/g, "");
  if (s === "") return NaN;
  if (s.includes(",")) s = s.replace(/\./g, "").replace(",", "."); // koma = desimal
  return Number(s);
}

// Cegah NaN & negatif
function amankan(nilai) {
  const n = parseAngka(nilai);
  return Number.isFinite(n) && n >= 0 ? n : 0;
}

function escapeHTML(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

// Animasi angka berjalan (count-up)
function animasi(el, target, format) {
  const dari = el._nilai || 0;
  el._nilai = target;
  cancelAnimationFrame(el._raf);
  if (kurangGerak) { el.textContent = format(target); return; }
  const mulai = performance.now();
  const durasi = 700;
  function langkah(now) {
    const p = Math.min(1, (now - mulai) / durasi);
    const e = 1 - Math.pow(1 - p, 3);
    el.textContent = format(dari + (target - dari) * e);
    if (p < 1) el._raf = requestAnimationFrame(langkah);
  }
  el._raf = requestAnimationFrame(langkah);
}

// Notifikasi kecil
function toast(pesan, error = false) {
  const el = document.createElement("div");
  el.className = "toast" + (error ? " err" : "");
  el.textContent = pesan;
  $("toasts").appendChild(el);
  setTimeout(() => {
    el.classList.add("keluar");
    setTimeout(() => el.remove(), 300);
  }, 2600);
}

// Isi warna slider sesuai posisi
function isiSlider(slider) {
  const min = Number(slider.min), max = Number(slider.max), val = Number(slider.value);
  slider.style.setProperty("--pct", ((val - min) / (max - min)) * 100 + "%");
}

// ===== 3. RUMUS =====
// V = Q x t x f x n
function hitungVolume(item, faktorDebit = 1, kurangDurasi = 0) {
  const t = Math.max(0, item.durasiMenit - kurangDurasi);
  return item.debitLiterPerMenit * faktorDebit * t * item.frekuensiHarian * item.jumlahPengguna;
}

function totalHarian(faktorDebit = 1, kurangDurasi = 0, kategori = "Semua") {
  let total = 0;
  for (const item of dataFasilitasAir) { // looping
    const kena = kategori === "Semua" || item.kategori === kategori;
    total += hitungVolume(item, kena ? faktorDebit : 1, kena ? kurangDurasi : 0);
  }
  return total;
}

const keBulanM3 = (liter) => (liter * HARI_EFEKTIF) / 1000;

// ===== 4. PERCABANGAN: status efisiensi =====
function tentukanStatus(persen) {
  if (persen >= 40) return { label: "Boros", kelas: "boros" };
  else if (persen >= 25) return { label: "Waspada", kelas: "waspada" };
  else return { label: "Aman", kelas: "aman" };
}

function cariTerboros() {
  let maks = null;
  for (const item of dataFasilitasAir) {
    if (maks === null || hitungVolume(item) > hitungVolume(maks)) maks = item;
  }
  return maks;
}

// ===== 5. RENDER =====
function render() {
  const total = totalHarian();
  const tb = cariTerboros();
  const ada = tb && total > 0;

  animasi($("totalHarian"), total, (v) => angka(v, 0) + " L");
  animasi($("totalBulanan"), keBulanM3(total), (v) => angka(v) + " m³");
  animasi($("biaya"), keBulanM3(total) * TARIF_PER_M3, (v) => "Rp " + angka(v, 0));
  $("terboros").textContent = ada ? tb.namaFasilitas : "-";

  renderInsight(tb, total, ada);
  renderFilter();
  renderTabel(total, tb);
  renderGrafik(total);
  renderDonut(total);
  renderLinear(total);
  renderSimulasi();
}

function renderInsight(tb, total, ada) {
  if (!ada) {
    $("insight").textContent = "💡 Tambahkan data fasilitas untuk melihat rekomendasi.";
    return;
  }
  const persen = (hitungVolume(tb) / total) * 100;
  const st = tentukanStatus(persen);
  const tip = TIPS_KATEGORI[tb.kategori] || TIPS_KATEGORI["Lainnya"];
  $("insight").textContent = `💡 ${tb.namaFasilitas} memakai ${angka(persen, 1)}% dari total air (status: ${st.label}). Saran: ${tip}`;
}

function renderTabel(total, tb) {
  const filter = $("filterKategori").value;
  const kata = $("cari").value.trim().toLowerCase();
  let html = "";
  let no = 1;
  for (const item of dataFasilitasAir) {
    if (filter !== "Semua" && item.kategori !== filter) continue;
    if (kata && !item.namaFasilitas.toLowerCase().includes(kata)) continue;
    const v = hitungVolume(item);
    const persen = total > 0 ? (v / total) * 100 : 0;
    const st = tentukanStatus(persen);
    const top = tb && total > 0 && item.id === tb.id ? "top" : "";
    html += `<tr class="${top}">
      <td>${no++}</td><td>${escapeHTML(item.namaFasilitas)}</td><td>${escapeHTML(item.kategori)}</td>
      <td>${angka(item.debitLiterPerMenit)}</td><td>${angka(item.durasiMenit)}</td>
      <td>${angka(item.frekuensiHarian)}</td><td>${angka(item.jumlahPengguna)}</td>
      <td><b>${angka(v)}</b></td>
      <td><span class="badge ${st.kelas}">${st.label}</span></td>
      <td><button class="hapus" data-id="${item.id}" title="Hapus">🗑️</button></td>
    </tr>`;
  }
  $("isiTabel").innerHTML = html || `<tr><td colspan="10" class="kosong">Belum ada data yang cocok.</td></tr>`;
}

function renderGrafik(total) {
  const maks = Math.max(0, ...dataFasilitasAir.map((d) => hitungVolume(d)));
  let html = "";
  for (const item of dataFasilitasAir) {
    const v = hitungVolume(item);
    const lebar = maks > 0 ? (v / maks) * 100 : 0;
    const st = tentukanStatus(total > 0 ? (v / total) * 100 : 0);
    html += `<div class="bar-item">
      <div class="bar-top"><span>${escapeHTML(item.namaFasilitas)}</span><span>${angka(v)} L</span></div>
      <div class="bar-bg"><div class="bar-fill ${st.kelas}" data-lebar="${lebar}"></div></div>
    </div>`;
  }
  $("grafik").innerHTML = html || "<p class='hint'>Belum ada data.</p>";
  // animasikan lebar setelah elemen dibuat
  requestAnimationFrame(() => {
    document.querySelectorAll("#grafik .bar-fill").forEach((el) => { el.style.width = el.dataset.lebar + "%"; });
  });
}

function renderDonut(total) {
  const perKategori = {};
  for (const item of dataFasilitasAir) {
    perKategori[item.kategori] = (perKategori[item.kategori] || 0) + hitungVolume(item);
  }
  const nama = Object.keys(perKategori);
  let acc = 0;
  const stops = [];
  let legend = "";
  nama.forEach((k, i) => {
    const warna = WARNA_DONUT[i % WARNA_DONUT.length];
    const persen = total > 0 ? (perKategori[k] / total) * 100 : 0;
    stops.push(`${warna} ${acc}% ${acc + persen}%`);
    acc += persen;
    legend += `<li><i style="background:${warna}"></i>${escapeHTML(k)} <b>${angka(persen, 1)}%</b></li>`;
  });
  $("donut").style.background = total > 0 ? `conic-gradient(${stops.join(",")})` : "";
  $("donutTotal").textContent = angka(total, 0);
  $("legendDonut").innerHTML = legend || "<li class='hint'>Belum ada data.</li>";
}

function renderLinear(total) {
  const m = total;
  const c = amankan($("nilaiC").value);
  $("persamaan").textContent = `f(x) = ${angka(m)}x + ${angka(c)}`;
  $("gradien").textContent = `Gradien (m) = ${angka(m)} L/hari → makin besar, makin boros`;
  $("f22").textContent = `f(${HARI_EFEKTIF}) = ${angka(m * HARI_EFEKTIF + c)} L (satu bulan)`;
}

function renderFilter() {
  const kategoriAda = [...new Set(dataFasilitasAir.map((d) => d.kategori))];
  isiOpsi($("filterKategori"), ["Semua", ...kategoriAda]);
  isiOpsi($("simKategori"), ["Semua", ...kategoriAda]);
}

function isiOpsi(select, daftar) {
  const dipilih = select.value;
  select.innerHTML = daftar.map((k) => `<option value="${escapeHTML(k)}">${escapeHTML(k)}</option>`).join("");
  if (daftar.includes(dipilih)) select.value = dipilih;
}

// ===== 6. SIMULASI WHAT-IF =====
function renderSimulasi() {
  isiSlider($("simDebit"));
  isiSlider($("simDurasi"));
  const turunDebit = amankan($("simDebit").value);
  const kurangDurasi = amankan($("simDurasi").value);
  const kategori = $("simKategori").value || "Semua";
  $("labelDebit").textContent = angka(turunDebit, 0) + "%";
  $("labelDurasi").textContent = angka(kurangDurasi, 1) + " menit";

  const awal = keBulanM3(totalHarian());
  const baru = keBulanM3(totalHarian(1 - turunDebit / 100, kurangDurasi, kategori));
  const hemat = awal > 0 ? ((awal - baru) / awal) * 100 : 0;

  $("simAwal").textContent = angka(awal) + " m³";
  $("simBaru").textContent = angka(baru) + " m³";
  $("simHemat").textContent = angka(hemat, 1) + "%";

  $("barAwal").style.width = awal > 0 ? "100%" : "0%";
  $("barBaru").style.width = awal > 0 ? (baru / awal) * 100 + "%" : "0%";

  if (hemat >= 20) $("tips").textContent = "🎉 Hebat! Penghematan besar. Pertahankan kebiasaan ini.";
  else if (hemat > 0) $("tips").textContent = "👍 Lumayan. Coba kombinasikan debit dan durasi untuk hasil lebih besar.";
  else $("tips").textContent = "Geser slider untuk melihat hasil penghematan.";
}

// ===== 7. EVENT =====
$("btnHitungQ").addEventListener("click", () => {
  const vol = parseAngka($("volWadah").value);
  const waktu = parseAngka($("waktuIsi").value);
  const hasil = $("hasilQ");
  if (!Number.isFinite(vol) || !Number.isFinite(waktu) || vol <= 0 || waktu <= 0) {
    hasil.textContent = "Isi volume & waktu dengan angka > 0";
    toast("Volume dan waktu harus angka lebih dari 0", true);
    return;
  }
  const q = (vol / waktu) * 60;
  hasil.textContent = `Q = ${angka(q)} L/menit`;
  hasil.classList.remove("pop");
  void hasil.offsetWidth; // restart animasi
  hasil.classList.add("pop");
  $("debit").value = q.toFixed(2).replace(".", ","); // otomatis masuk ke form
  toast("Debit dimasukkan ke form tambah fasilitas");
});

$("formFasilitas").addEventListener("submit", (e) => {
  e.preventDefault();
  const nama = $("nama").value.trim();
  const q = parseAngka($("debit").value);
  const t = parseAngka($("durasi").value);
  const f = parseAngka($("frek").value);
  const n = parseAngka($("pengguna").value);

  if (!nama || [q, t, f, n].some((x) => !Number.isFinite(x) || x < 0)) {
    $("pesanError").textContent = "Semua kolom harus diisi angka valid (tidak negatif). Desimal boleh pakai koma.";
    e.target.classList.remove("shake");
    void e.target.offsetWidth;
    e.target.classList.add("shake");
    return;
  }
  $("pesanError").textContent = "";
  dataFasilitasAir.push({
    id: idBerikutnya++,
    namaFasilitas: nama,
    kategori: $("kategori").value,
    debitLiterPerMenit: q,
    durasiMenit: t,
    frekuensiHarian: f,
    jumlahPengguna: n
  });
  e.target.reset();
  render();
  toast(`✅ ${nama} ditambahkan`);
});

$("isiTabel").addEventListener("click", (e) => {
  const btn = e.target.closest(".hapus");
  if (!btn) return;
  dataFasilitasAir = dataFasilitasAir.filter((d) => d.id !== Number(btn.dataset.id));
  render();
  toast("Fasilitas dihapus");
});

["filterKategori", "cari", "nilaiC"].forEach((id) => $(id).addEventListener("input", render));
["simDebit", "simDurasi", "simKategori"].forEach((id) => $(id).addEventListener("input", renderSimulasi));

$("btnReset").addEventListener("click", () => {
  $("simDebit").value = 0;
  $("simDurasi").value = 0;
  $("simKategori").value = "Semua";
  renderSimulasi();
  toast("Simulasi direset");
});

// ===== 8. TEMA GELAP/TERANG =====
function setTema(tema) {
  document.documentElement.setAttribute("data-theme", tema);
  $("tema").textContent = tema === "dark" ? "☀️" : "🌙";
}
try { setTema(localStorage.getItem("aquacek-tema") || "light"); } catch (err) { setTema("light"); }

$("tema").addEventListener("click", () => {
  const baru = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
  setTema(baru);
  try { localStorage.setItem("aquacek-tema", baru); } catch (err) { /* abaikan */ }
});

// ===== 9. ANIMASI SAAT SCROLL =====
const elemenReveal = document.querySelectorAll(".reveal");
if ("IntersectionObserver" in window) {
  const pengamat = new IntersectionObserver((daftar) => {
    daftar.forEach((d) => {
      if (d.isIntersecting) { d.target.classList.add("show"); pengamat.unobserve(d.target); }
    });
  }, { threshold: 0.12 });
  elemenReveal.forEach((el) => pengamat.observe(el));
} else {
  elemenReveal.forEach((el) => el.classList.add("show"));
}

render();