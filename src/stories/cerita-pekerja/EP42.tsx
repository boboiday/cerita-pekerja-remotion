import type { Caption } from "@remotion/captions";
import React from "react";
import { AbsoluteFill, Audio, Easing, interpolate, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Captions, type CapLine, Vignette } from "../../kit/Overlays";
import { lerpPose, SIT, STAND, Stick, StickDefs, walk, walkCycle, type Look, type Pose } from "../../kit/Stick";
import { C, FONT } from "../../kit/style";
import { Camera } from "../../kit/Camera";
import { KineticText } from "../../kit/KineticText";
import { CitySkylineBg, OfficeBg } from "../../kit/Backgrounds";


/**
 * EP42 — "Kerja Malam Tanpa Antar-Jemput" (24 fps, 1080x1920, 72,533 detik).
 * Format >60 detik (naskah 148 kata; pace 0,490 dtk/kata). Kirana, 24 th,
 * kasir minimarket 24 jam di Pekanbaru, 2 tahun kerja, gaji Rp3.800.000/
 * bulan, shift malam 23.00–07.00. Tiap malam jaga toko sendirian; jam 3
 * pagi pulang naik ojek online sendirian lewat jalan sepi dan gelap.
 * Tak sekalipun perusahaan memberi makan malam atau antar-jemput; manajer
 * Pak Anton: "Itu sudah risiko shift malam." Saksi Tania, rekan kasir
 * shift pagi, melihat Kirana pulang sendirian tiap pagi, tanpa makan dan
 * tanpa diantar.
 * Hukum: UU 27/2026 Pasal 114 ayat (3) — pemberi kerja yang mempekerjakan
 * pekerja/buruh perempuan antara pukul 23.00 sampai dengan pukul 07.00
 * wajib: (a) memberikan makanan dan minuman bergizi; (b) menyediakan
 * angkutan antar-jemput; dan (c) menjaga keamanan dan keselamatan selama
 * di tempat kerja. Pasal 280: keempat butir (a–d) semuanya mencerminkan
 * Pasal 114 ayat (2) huruf a–d; ayat (3) TIDAK ada di Pasal 280 — jadi
 * kartu hukum S07 TIDAK memuat klaim sanksi pidana. SEMUA VERBATIM, cek
 * ulang JDIH 6 Des 2026 ~08:35 WIB terhadap teks lengkap SALINAN UU
 * 27/2026 (LN 2026 (179), TLN 7222; JDIH BPK peraturan.bpk.go.id/
 * Details/359755) — NO MISMATCH. UU 27/2026 berlaku 28 Okt 2026
 * (mencabut UU 13/2003). JUJUR SOAL HUKUM: "melewati jalan yang sepi dan
 * gelap", "menata rak, menghitung uang di kasir" adalah dramatisasi
 * naratif, bukan bunyi pasal dan bukan fakta kasus nyata; episode TIDAK
 * mengklaim Kirana menuntut atau menang di pengadilan.
 * VO: 72,533 dtk (public/voice_over_ep42.mp3), Sulafat, 3 chunk
 * gemini-2.5-flash-preview-tts, 0x 429, trim pause max 0,4 dtk +
 * atempo 1.098. Kuota hari ini 3/10.
 * Word timings dari words42.json (faster-whisper small, 151 kata
 * terdengar) — teks caption DIKOREKSI (bukan verbatim): "sendirian," ->
 * "sendirian." + "Tak", "antar"+"jemput," -> "antar-jemput,", "Kirana"
 * -> "Kirana,", "mini"+"market" -> "minimarket", "pekan"+"baru." ->
 * "Pekanbaru.", "sebulan." -> "sebulan,", "Diap" -> "Tiap",
 * "sendirian," (S03) -> "sendirian", "menatarak," -> "menata"+"rak,",
 * "manager" -> "manajer", "toko" -> "toko,", "itu" -> "Itu", "Paniya,"
 * -> "Tania,", "kirana" -> "Kirana", "undang"+"-undang" ->
 * "Undang-Undang", "pasal" -> "Pasal", "3," -> "3:", "pagi," (S07)
 * -> "pagi", "jadua" -> "jadwal", "shift,"+"ya." -> "shiftnya.",
 * "Padahal," -> "Padahal", "nomor" -> "Nomor", "tahun" -> "Tahun",
 * "2026" -> "2026,"; digit dipertahankan (pola EP38/EP39/EP40/EP41):
 * "24", "3", "800", "11", "7", "27", "2026,", "114", "3:". Total 145
 * kata terkoreksi = 149 token narasi minus 1 em dash minus 3 kompresi
 * digit ("dua puluh empat"->"24", "delapan ratus"->"800").
 * 8 shot, batas frame dari word timing aktual:
 * 0/124/435/619/784/1008/1211/1629/1741.
 * GERAKAN (pola EP41, perintah Avenir 3 Des 18:38 WIB — "pake semua
 * skill motion yg lo punya"): motion-design (3 lapis gerak per shot,
 * easing directional, stagger, 1/3 rule) + stickman-motion (12 prinsip
 * Disney: idle napas, anticipation, follow-through, staging, arcs) +
 * stickman-video-director (3 beat per shot, match cut, gate 3 detik
 * pertama) + better-motion (ease-out enters, exit lebih pendek, stagger
 * 100ms, spring bounce 0) + explainer-video (pacing per beat: brisk
 * problem/stakes S01–S03/S05–S06, deliberate law S07, confident payoff
 * S08; VO-first, caption sinkron dari timing yang sama) + gsap (kurva
 * easing: power2.out, back.out, sine.inOut — diterapkan via
 * spring/interpolate Remotion) + animated-svg (reveal progresif kartu
 * hukum) + remotion-elements/markup/multimedia/interactivity (building
 * blocks kit) + diagram-animation (S07 law card focus+context — item
 * aktif penuh, lain diredupkan; S05 bubble kutipan spring) +
 * opus-prompts (referensi kinetic-type — kata muncul word-by-word
 * dengan spring ease-out-back mengikuti beat VO). rea-video TIDAK
 * DIPAKAI — untuk membedah video referensi, EP42 tidak punya video
 * referensi. YANG TIDAK DIPAKAI (alasan jelas):
 * claude-animated-shorts + inkbeat_shorts (3D, butuh GPU, gaya salah),
 * tgv-horor-twist-motion (tone horor salah), remotion-maps (tidak ada
 * shot peta). Setiap <Stick> dibungkus <Idle> — napas ±4px siklus 2
 * dtk (48 frame, sine easeInOut looping), miring ±1,2° di sekitar kaki;
 * latar ikut <BgDrift> berlawanan arah ±1px (parallax); kamera push-in
 * / tracking pelan tiap shot; KineticText pop spring (ease-out-back);
 * kartu hukum stagger 0/26/52/78; beat pose berubah di tengah S02
 * (lerpPose + ease-out), S03 (jalan ke rak + menata + hitung uang) dan
 * S05 (Kirana makin menunduk saat ditegur Anton); S07 Kirana menunjuk
 * kartu mengikuti narasi (pointY 0/1/2).
 * Karakter BARU (jangan pakai wajah Dedi/Rizky/Sari/Hadi/Rudi/Andi/
 * Fauzi/Intan/Lestari/Ardi/Fikri/Nina/Sugeng): Kirana (seragam merah
 * #c0241c + bun + name tag KIRANA), Tania (seragam teal #2e7d5b +
 * name tag TANIA), Pak Anton (setelan charcoal #3a3a44 + dasi merah +
 * kacamata + name tag ANTON). Gaya produksi EP31–EP41 (kit Stick,
 * chibi dikunci). Render: GitHub Actions.
 * Set: jalan malam Pekanbaru + minimarket 24 jam (versi malam digambar
 * inline — neon "MINIMARKET 24 JAM", jam 03.00) + ruang belakang toko
 * (OfficeBg night + papan JadwalShift) + depan minimarket pagi.
 */

export const EP42_TOTAL = 1741; // 72,533 s @ 24 fps

const FLOOR = 1400;

/** Gerakan idle (pola EP37/EP38): napas ±4px siklus 48 frame (~2 dtk,
 * sine = easeInOut looping) + miring badan ±1,2° di sekitar titik kaki
 * (x, FLOOR) supaya kaki tetap menapak. `phase` menggeser fase antar
 * karakter supaya tidak bergerak serempak. */
const Idle: React.FC<{ x: number; phase?: number; children: React.ReactNode }> = ({ x, phase = 0, children }) => {
  const frame = useCurrentFrame();
  const t = ((frame + phase) / 48) * Math.PI * 2;
  const bob = Math.sin(t) * 4;
  const tilt = Math.sin(t) * 1.2;
  return <g transform={`translate(0 ${bob.toFixed(2)}) rotate(${tilt.toFixed(2)} ${x} ${FLOOR})`}>{children}</g>;
};

/** Parallax latar: bergerak berlawanan arah dengan napas karakter,
 * ±1px — cukup untuk terasa hidup, terlalu kecil untuk membuka tepi
 * frame. */
const BgDrift: React.FC<{ phase?: number; children: React.ReactNode }> = ({ phase = 0, children }) => {
  const frame = useCurrentFrame();
  const t = ((frame + phase) / 48) * Math.PI * 2;
  const dy = -Math.sin(t) * 1;
  return <g transform={`translate(0 ${dy.toFixed(2)})`}>{children}</g>;
};

/** Word timings dari alignment (ms, absolut). startMs relatif ke awal shot. */
const timedCaptions = (words: [string, number, number][], lineStartMs: number): Caption[] =>
  words.map(([w, s, e], i) => ({
    text: (i ? " " : "") + w,
    startMs: Math.round(s - lineStartMs),
    endMs: Math.round(e - lineStartMs),
    timestampMs: Math.round((s + e) / 2 - lineStartMs),
    confidence: null,
  }));

/** SVG canvas dalam ruang piksel komposisi. */
const Canvas: React.FC<{ children?: React.ReactNode; bg?: string }> = ({ children, bg = "#1e2436" }) => {
  const { width, height } = useVideoConfig();
  return (
    <svg viewBox={`0 0 ${width} ${height}`} width="100%" height="100%" style={{ position: "absolute", inset: 0, background: bg }}>
      <StickDefs />
      {children}
    </svg>
  );
};




/** Jam dinding (S03). Titik (0,0) = tengah jam. */
const WallClock: React.FC = () => (
  <g>
    <circle cx={0} cy={0} r={52} fill="#fdf8ea" stroke={C.ink} strokeWidth={6} />
    <line x1={0} y1={0} x2={0} y2={-34} stroke={C.ink} strokeWidth={5} strokeLinecap="round" />
    <line x1={0} y1={0} x2={26} y2={12} stroke={C.ink} strokeWidth={5} strokeLinecap="round" />
    <circle cx={0} cy={0} r={6} fill="#c0241c" />
  </g>
);



/** Kirana: kasir minimarket 24 jam — seragam merah + bun + name tag KIRANA. */
const KIRANA: Look = { body: "#c0241c", bun: true, hair: "#1d1d1f", pants: "#2f3e5c", nameTag: "KIRANA" };

/** Tania: rekan kasir shift pagi — seragam teal + rambut pendek + name tag TANIA. */
const TANIA: Look = { body: "#2e7d5b", shortHair: "#3a2a1a", pants: "#1d1d1f", nameTag: "TANIA" };

/** Pak Anton: manajer toko — setelan charcoal + dasi merah + kacamata + name tag ANTON. */
const ANTON: Look = { body: "#3a3a44", tie: "#c0241c", shortHair: "#6b675f", glasses: true, pants: "#2f3e5c", nameTag: "ANTON" };

/** Pembeli tengah malam (S03, figur minor tanpa name tag). */
const PEMBELI: Look = { body: "#6b6f7a", shortHair: "#3a3a3f", pants: "#2f3e5c" };

/** Motor ojek online (S01/S04). Titik (0,0) = tengah bawah antara dua roda. */
const MotorOjek: React.FC = () => (
  <g>
    {/* roda belakang + depan */}
    <circle cx={-70} cy={0} r={30} fill="#2f3e5c" stroke={C.ink} strokeWidth={6} />
    <circle cx={-70} cy={0} r={12} fill="#8f969b" stroke={C.ink} strokeWidth={3} />
    <circle cx={70} cy={0} r={30} fill="#2f3e5c" stroke={C.ink} strokeWidth={6} />
    <circle cx={70} cy={0} r={12} fill="#8f969b" stroke={C.ink} strokeWidth={3} />
    {/* bodi motor */}
    <path d="M-70,-10 L-30,-70 L30,-70 L70,-10 L40,-10 L20,-50 L-20,-50 L-40,-10 Z" fill="#c0241c" stroke={C.ink} strokeWidth={5} />
    <rect x={-50} y={-92} width={90} height={26} rx={10} fill="#1d1d1f" stroke={C.ink} strokeWidth={4} />
    {/* setang + lampu depan */}
    <line x1={60} y1={-66} x2={86} y2={-96} stroke={C.ink} strokeWidth={6} strokeLinecap="round" />
    <circle cx={92} cy={-92} r={12} fill="#ffe9a8" stroke={C.ink} strokeWidth={4} />
    {/* kotak ojol di belakang */}
    <rect x={-118} y={-108} width={52} height={64} rx={8} fill="#2e7d5b" stroke={C.ink} strokeWidth={5} />
    <text x={-92} y={-68} fontFamily={FONT.mono} fontWeight={800} fontSize={20} fill="#fdf8ea" textAnchor="middle">OJOL</text>
  </g>
);

/** Uang tunai di kasir (S03, dipegang Kirana). Titik (0,0) = tengah tumpukan. */
const UangKasir: React.FC = () => (
  <g>
    <rect x={-56} y={-16} width={112} height={32} fill="#3f7a4a" stroke={C.ink} strokeWidth={4} transform="rotate(-4)" />
    <rect x={-56} y={-28} width={112} height={32} fill="#4a8a58" stroke={C.ink} strokeWidth={4} transform="rotate(3)" />
    <rect x={-56} y={-40} width={112} height={32} fill="#e2a748" stroke={C.ink} strokeWidth={4} transform="rotate(-2)" />
    <text x={0} y={6} fontFamily={FONT.mono} fontWeight={800} fontSize={20} fill={C.ink} textAnchor="middle">Rp</text>
  </g>
);

/** Jadwal shift di dinding (S05/S08a, dipegang/ditunjuk). Titik (0,0) = tengah papan. */
const JadwalShift: React.FC = () => (
  <g>
    <rect x={-110} y={-140} width={220} height={280} fill="#fdf8ea" stroke={C.ink} strokeWidth={6} />
    <rect x={-110} y={-140} width={220} height={44} fill="#c0241c" />
    <text x={0} y={-110} fontFamily={FONT.mono} fontWeight={800} fontSize={20} fill="#fdf8ea" textAnchor="middle">JADWAL SHIFT</text>
    <text x={0} y={-58} fontFamily={FONT.mono} fontWeight={700} fontSize={20} fill={C.ink} textAnchor="middle">KIRANA</text>
    <text x={0} y={-26} fontFamily={FONT.mono} fontWeight={800} fontSize={22} fill="#c0241c" textAnchor="middle">23.00-07.00</text>
    <line x1={-88} y1={0} x2={88} y2={0} stroke={C.ink} strokeWidth={3} />
    <text x={0} y={36} fontFamily={FONT.mono} fontWeight={700} fontSize={20} fill={C.ink} textAnchor="middle">TANIA</text>
    <text x={0} y={68} fontFamily={FONT.mono} fontWeight={800} fontSize={22} fill="#2e7d5b" textAnchor="middle">07.00-15.00</text>
    <text x={0} y={116} fontFamily={FONT.mono} fontWeight={700} fontSize={18} fill="#6b675f" textAnchor="middle">MINIMARKET</text>
  </g>
);

/** Minimarket tengah malam (S02/S03, digambar inline — versi malam: dinding
 * gelap, neon "MINIMARKET 24 JAM", rak, meja kasir, jam 03.00). */
const MinimarketNightBg: React.FC = () => (
  <g>
    <rect x={0} y={0} width={1080} height={1400} fill="#2a2438" />
    {/* lampu neon plafon */}
    <rect x={120} y={60} width={300} height={40} fill="#ffe9a8" stroke={C.ink} strokeWidth={5} />
    <rect x={660} y={60} width={300} height={40} fill="#ffe9a8" stroke={C.ink} strokeWidth={5} />
    {/* papan neon MINIMARKET 24 JAM */}
    <rect x={230} y={150} width={620} height={96} rx={10} fill="#c0241c" stroke={C.ink} strokeWidth={7} />
    <text x={540} y={214} fontFamily={FONT.mono} fontWeight={800} fontSize={48} fill="white" textAnchor="middle">MINIMARKET 24 JAM</text>
    {/* jam dinding 03.00 */}
    <g transform="translate(920,300)">
      <circle cx={0} cy={0} r={46} fill="#fdf8ea" stroke={C.ink} strokeWidth={5} />
      <line x1={0} y1={0} x2={30} y2={0} stroke={C.ink} strokeWidth={5} strokeLinecap="round" />
      <line x1={0} y1={0} x2={0} y2={-32} stroke={C.ink} strokeWidth={5} strokeLinecap="round" />
      <circle cx={0} cy={0} r={6} fill="#c0241c" />
    </g>
    {/* rak kanan: 2 unit + produk */}
    <g>
      <rect x={700} y={520} width={320} height={20} fill="#4a3a32" stroke={C.ink} strokeWidth={5} />
      <rect x={700} y={760} width={320} height={20} fill="#4a3a32" stroke={C.ink} strokeWidth={5} />
      <rect x={700} y={1000} width={320} height={20} fill="#4a3a32" stroke={C.ink} strokeWidth={5} />
      {[726, 786, 846, 906, 966].map((x, i) => (
        <rect key={x} x={x} y={440 + (i % 2) * 8} width={34} height={80} rx={8} fill={["#3f7a4a", "#28518b", "#c0241c", "#e2a748", "#8a5bb5"][i]} stroke={C.ink} strokeWidth={4} />
      ))}
      {[726, 806, 886, 966].map((x, i) => (
        <rect key={x} x={x} y={676} width={64} height={84} fill={["#e2a748", "#c0241c", "#28518b", "#3f7a4a"][i]} stroke={C.ink} strokeWidth={4} />
      ))}
      {[726, 786, 846, 906, 966].map((x, i) => (
        <circle key={x} cx={x + 17} cy={968} r={24} fill={["#8f969b", "#e2a748", "#c0241c", "#28518b", "#3f7a4a"][i]} stroke={C.ink} strokeWidth={4} />
      ))}
    </g>
    {/* pintu kaca kiri (gelap malam) */}
    <rect x={60} y={300} width={330} height={820} fill="#1e2436" stroke={C.ink} strokeWidth={7} />
    <line x1={225} y1={300} x2={225} y2={1120} stroke={C.ink} strokeWidth={5} />
    <line x1={60} y1={710} x2={390} y2={710} stroke={C.ink} strokeWidth={5} />
    <circle cx={330} cy={400} r={34} fill="#f5f2e8" stroke={C.ink} strokeWidth={4} />
    {/* meja kasir kiri-tengah + mesin kasir */}
    <rect x={60} y={1150} width={460} height={24} fill="#4a3a32" stroke={C.ink} strokeWidth={5} />
    <rect x={80} y={1174} width={420} height={226} fill="#3a2f28" />
    <rect x={120} y={1050} width={150} height={100} fill="#3a3a3f" stroke={C.ink} strokeWidth={5} />
    <rect x={136} y={1064} width={118} height={72} fill="#7fb3d5" stroke={C.ink} strokeWidth={3} />
    <text x={195} y={1110} fontFamily={FONT.mono} fontWeight={800} fontSize={26} fill={C.ink} textAnchor="middle">50.000</text>
    <rect x={300} y={1090} width={90} height={60} fill="#fdf8ea" stroke={C.ink} strokeWidth={4} />
    <rect x={420} y={1100} width={70} height={50} rx={8} fill="#c0241c" stroke={C.ink} strokeWidth={4} />
    <text x={455} y={1134} fontFamily={FONT.mono} fontWeight={800} fontSize={24} fill="white" textAnchor="middle">KASIR</text>
    {/* lantai */}
    <rect x={0} y={1400} width={1080} height={520} fill="#1c1826" />
    <rect x={0} y={1400} width={1080} height={14} fill="#0f0c16" />
  </g>
);

/** Jalanan malam Pekanbaru (S01/S04): jalan aspal + garis putus + lampu jalan. */
const NightStreetBg: React.FC = () => (
  <g>
    <rect x={0} y={1400} width={1080} height={520} fill="#171a26" />
    <rect x={0} y={1400} width={1080} height={14} fill="#0f0c16" />
    {[140, 420, 700, 980].map((x) => (
      <rect key={x} x={x} y={1640} width={120} height={16} fill="#e2a748" opacity={0.85} />
    ))}
    {/* lampu jalan kiri + kanan */}
    {[180, 900].map((lx) => (
      <g key={lx}>
        <line x1={lx} y1={1400} x2={lx} y2={980} stroke={C.ink} strokeWidth={8} />
        <circle cx={lx} cy={960} r={26} fill="#ffe9a8" stroke={C.ink} strokeWidth={5} />
        <circle cx={lx} cy={960} r={70} fill="#ffe9a8" opacity={0.12} />
      </g>
    ))}
  </g>
);

/** Depan minimarket pagi (S06/S08a): etalase + papan nama + pintu kaca terang. */
const StorefrontDayBg: React.FC = () => (
  <g>
    <rect x={0} y={0} width={1080} height={1400} fill="#f7f1e3" />
    {/* papan nama */}
    <rect x={140} y={140} width={800} height={110} rx={10} fill="#c0241c" stroke={C.ink} strokeWidth={7} />
    <text x={540} y={214} fontFamily={FONT.mono} fontWeight={800} fontSize={52} fill="white" textAnchor="middle">MINIMARKET 24 JAM</text>
    {/* etalase kaca + pintu */}
    <rect x={90} y={330} width={900} height={790} fill="#bfe3f2" stroke={C.ink} strokeWidth={7} />
    <line x1={540} y1={330} x2={540} y2={1120} stroke={C.ink} strokeWidth={5} />
    <line x1={90} y1={720} x2={990} y2={720} stroke={C.ink} strokeWidth={5} />
    <circle cx={880} cy={420} r={44} fill="#ffe9a8" stroke={C.ink} strokeWidth={4} />
    {/* rak terlihat dari kaca */}
    {[420, 560].map((ry) => (
      <rect key={ry} x={140} y={ry} width={340} height={18} fill="#6b4a38" stroke={C.ink} strokeWidth={4} />
    ))}
    {[160, 220, 280, 340, 400].map((x, i) => (
      <rect key={x} x={x} y={470} width={34} height={70} rx={6} fill={["#3f7a4a", "#28518b", "#c0241c", "#e2a748", "#8a5bb5"][i]} stroke={C.ink} strokeWidth={3} />
    ))}
    {/* trotoar + jalan */}
    <rect x={0} y={1400} width={1080} height={520} fill="#cfc8b8" />
    <rect x={0} y={1400} width={1080} height={14} fill="#8a877f" />
    <rect x={0} y={1640} width={1080} height={280} fill="#8a877f" />
    {[140, 420, 700, 980].map((x) => (
      <rect key={x} x={x} y={1760} width={120} height={16} fill="#fdf8ea" />
    ))}
  </g>
);

/** Kartu nama di meja: "KIRANA — KASIR • PEKANBARU". */
const NameCard: React.FC<{ name?: string; role?: string }> = ({ name = "KIRANA", role = "KASIR • PEKANBARU" }) => (
  <g>
    <rect x={0} y={0} width={230} height={64} rx={8} fill="#fdf8ea" stroke={C.ink} strokeWidth={4} />
    <text x={115} y={28} fontFamily={FONT.mono} fontWeight={800} fontSize={26} fill={C.ink} textAnchor="middle">{name}</text>
    <text x={115} y={52} fontFamily={FONT.mono} fontWeight={700} fontSize={18} fill="#6b675f" textAnchor="middle">{role}</text>
  </g>
);

/** Shot 1 (0–124): jalan sepi Pekanbaru dini hari. Ojek melaju pergi ke
 * kanan (rel 0–90), Kirana (worried) menatap jalan gelap; big text. */
const Shot01: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const bikeX = interpolate(frame, [0, 90], [300, 1150], { extrapolateRight: "clamp" });
  return (
    <Camera dur={dur} move="push-in" amount={0.05} origin="50% 50%">
      <Canvas bg="#1e2436">
        <BgDrift phase={12}>
          <CitySkylineBg variant="night" />
        </BgDrift>
        <NightStreetBg />
        {/* ojek pergi + pengemudi */}
        <g transform={`translate(${bikeX},1400)`}>
          <MotorOjek />
          <Stick x={-10} floor={0} scale={0.85} look={{ body: "#2e7d5b", helmet: "#e2a748", pants: "#1d1d1f" }} pose={{ ...SIT, armF: [1.1, 0.2], armB: [0.9, 0.2], lean: 0.25, headTilt: 0 }} />
        </g>
        <Idle x={540}>
          <Stick x={540} floor={FLOOR} scale={1.0} look={KIRANA} pose={{ ...STAND, armF: [0.55, 0.85], armB: [0.2, 0.4], lean: 0.12, headTilt: 0.18 }} mood="worried" lookAt={0.9} />
        </Idle>
      </Canvas>
      <KineticText words={["PULANG SENDIRIAN", "JAM 3 PAGI"]} at={60} stagger={3} top={420} fontSize={56} accent={["PULANG SENDIRIAN", "JAM 3 PAGI"]} />
    </Camera>
  );
};

/** Shot 2 (124–435): dalam minimarket 24 jam tengah malam. Kirana
 * (determined) duduk di kasir — beat pose meraih barang di frame relatif
 * 80–110 (lerpPose + ease-out); kartu nama; big text. */
const Shot02: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const beat =
    frame < 80 ? 0 : frame < 95 ? interpolate(frame, [80, 95], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })
    : frame < 100 ? 1 : frame < 110 ? interpolate(frame, [100, 110], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) : 0;
  const pose = lerpPose(SIT, { ...SIT, armF: [0.9, 0.3], armB: [0.2, 0.3], lean: 0.2, headTilt: 0.08 }, beat);
  return (
    <Camera dur={dur} move="tracking-right" amount={120} origin="50% 50%">
      <Canvas bg="#2a2438">
        <BgDrift phase={12}>
          <MinimarketNightBg />
        </BgDrift>
        <Idle x={300}>
          <Stick x={300} floor={FLOOR} scale={1.0} look={KIRANA} pose={pose} mood="determined" lookAt={0.9} />
        </Idle>
        <g transform="translate(620,1300)">
          <NameCard />
        </g>
      </Canvas>
      <KineticText words={["2 TAHUN KERJA", "SHIFT 23.00–07.00"]} at={60} stagger={3} top={420} fontSize={56} accent={["2 TAHUN KERJA", "SHIFT 23.00–07.00"]} />
    </Camera>
  );
};

/** Shot 3 (435–619): minimarket tengah malam. Kirana (tired) melayani
 * pembeli di kasir, lalu berjalan ke rak menata barang, lalu menghitung
 * uang; big text. */
const Shot03: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const x = frame < 100 ? interpolate(frame, [0, 100], [300, 680], { extrapolateRight: "clamp" }) : 680;
  const arrange =
    frame < 60 ? 0 : frame < 75 ? interpolate(frame, [60, 75], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })
    : frame < 90 ? 1 : frame < 100 ? interpolate(frame, [90, 100], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) : 0;
  const pose = frame < 100
    ? lerpPose(walk((x - 300) / walkCycle(0.9, 0.95), 0.9), { ...STAND, armF: [1.3, 0.1], armB: [0.2, 0.3], lean: 0.05, headTilt: -0.05 }, arrange)
    : { ...STAND, armF: [0.55, 0.85], armB: [0.2, 0.4], lean: 0.15, headTilt: 0.2 };
  return (
    <Camera dur={dur} move="tracking-right" amount={120} origin="50% 50%">
      <Canvas bg="#2a2438">
        <BgDrift phase={24}>
          <MinimarketNightBg />
        </BgDrift>
        {/* pembeli di kasir */}
        <Idle x={880} phase={24}>
          <Stick x={880} floor={FLOOR} scale={0.95} look={PEMBELI} pose={{ ...STAND, armF: [0.5, 0.4], armB: [0.2, 0.3], lean: 0.05, headTilt: 0.05 }} lookAt={0.3} />
        </Idle>
        <Stick
          x={x}
          floor={FLOOR}
          scale={0.95}
          look={KIRANA}
          pose={pose}
          mood="tired"
          lookAt={0.9}
          holdF={frame >= 110 ? <g transform="translate(30,10) scale(0.55)"><UangKasir /></g> : undefined}
        />
      </Canvas>
      <KineticText words={["JAGA SENDIRIAN", "SEMALAMAN"]} at={60} stagger={3} top={420} fontSize={56} accent={["JAGA SENDIRIAN", "SEMALAMAN"]} />
    </Camera>
  );
};

/** Shot 4 (619–784): jalanan dini hari. Kirana (worried) naik ojek
 * sendirian — motor + penumpang melaju kanan ke kiri; big text. */
const Shot04: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const bx = interpolate(frame, [0, 165], [1150, -150], { extrapolateRight: "clamp" });
  return (
    <Camera dur={dur} move="tracking-left" amount={120} origin="50% 50%">
      <Canvas bg="#1e2436">
        <BgDrift phase={12}>
          <CitySkylineBg variant="night" />
        </BgDrift>
        <NightStreetBg />
        <g transform={`translate(${bx},1400)`}>
          <MotorOjek />
          <Stick x={-10} floor={0} scale={0.85} look={{ body: "#2e7d5b", helmet: "#e2a748", pants: "#1d1d1f" }} pose={{ ...SIT, armF: [1.1, 0.2], armB: [0.9, 0.2], lean: 0.25, headTilt: 0 }} />
          {/* napas penumpang manual (Idle tidak bisa dipakai di dalam grup
              ter-translate — titik putarnya (x, FLOOR) global) */}
          <g transform={`translate(0 ${(Math.sin(((frame + 12) / 48) * Math.PI * 2) * 3).toFixed(2)})`}>
            <Stick x={-70} floor={0} scale={0.85} look={KIRANA} pose={{ ...SIT, armF: [0.9, 0.3], armB: [0.7, 0.3], lean: 0.15, headTilt: 0.12 }} mood="worried" lookAt={0.9} />
          </g>
        </g>
      </Canvas>
      <KineticText words={["JAM 3 PAGI", "NAIK OJEK SENDIRI"]} at={60} stagger={3} top={420} fontSize={56} accent={["JAM 3 PAGI", "NAIK OJEK SENDIRI"]} />
    </Camera>
  );
};

/** Shot 5 (784–1008): ruang belakang toko. Pak Anton (stern/angry)
 * menunjuk jadwal shift, Kirana menunduk; bubble kutipan Anton muncul
 * saat "Itu sudah risiko" (rel 174); big text. */
const Shot05: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const bubble = frame < 174 ? 0 : spring({ frame: frame - 174, fps, config: { stiffness: 300, damping: 12 } });
  const bow =
    frame < 100 ? 0 : frame < 115 ? interpolate(frame, [100, 115], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) : 1;
  const kiranaPose = lerpPose(
    { ...STAND, armF: [0.3, 0.5], armB: [0.2, 0.4], lean: 0.12, headTilt: 0.15 },
    { ...STAND, armF: [0.3, 0.5], armB: [0.2, 0.4], lean: 0.28, headTilt: 0.32 },
    bow,
  );
  return (
    <Camera dur={dur} move="push-in" amount={0.05} origin="50% 50%">
      <Canvas bg="#cfc4a8">
        <BgDrift phase={12}>
          <OfficeBg night />
        </BgDrift>
        <g transform="translate(880,420) scale(0.85)">
          <JadwalShift />
        </g>
        <rect x={0} y={1400} width={1080} height={520} fill="#7a7568" />
        <rect x={0} y={1400} width={1080} height={14} fill="#5c564a" />
        <Idle x={300}>
          <Stick x={300} floor={FLOOR} scale={0.9} look={KIRANA} pose={kiranaPose} mood="sad" lookAt={0.8} />
        </Idle>
        <Idle x={720} phase={24}>
          <Stick x={720} floor={FLOOR} scale={1.05} look={ANTON} pose={{ ...STAND, armF: [1.35, 0.12], armB: [0.2, 0.1], lean: 0.02, headTilt: -0.04 }} mood="angry" lookAt={0.5} />
        </Idle>
        {/* bubble kutipan Pak Anton */}
        {bubble > 0 ? (
          <g opacity={bubble} transform={`translate(790,630) scale(${Math.max(bubble, 0.01)}) translate(-790,-630)`}>
            <rect x={560} y={580} width={460} height={120} rx={18} fill="#fdf8ea" stroke={C.ink} strokeWidth={5} />
            <path d="M700,700 L730,790 L760,700 Z" fill="#fdf8ea" stroke={C.ink} strokeWidth={5} />
            <text x={790} y={632} fontFamily={FONT.mono} fontWeight={800} fontSize={34} fill={C.ink} textAnchor="middle">'Itu risiko</text>
            <text x={790} y={676} fontFamily={FONT.mono} fontWeight={800} fontSize={34} fill="#c0241c" textAnchor="middle">shift malam!'</text>
          </g>
        ) : null}
      </Canvas>
      <KineticText words={["ITU RISIKO", "SHIFT MALAM"]} at={60} stagger={3} top={420} fontSize={56} accent={["ITU RISIKO", "SHIFT MALAM"]} />
    </Camera>
  );
};

/** Shot 6 (1008–1211): depan minimarket pagi. Tania (worried) menyapa
 * Kirana (tired) yang berjalan pulang; kartu nama Tania; big text. */
const Shot06: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const x = interpolate(frame, [0, 203], [150, 520], { extrapolateRight: "clamp" });
  return (
    <Camera dur={dur} move="push-in" amount={0.05} origin="50% 50%">
      <Canvas bg="#f7f1e3">
        <BgDrift phase={24}>
          <StorefrontDayBg />
        </BgDrift>
        <Idle x={780} phase={12}>
          <Stick x={780} floor={FLOOR} scale={0.95} look={TANIA} pose={{ ...STAND, armF: [1.2, 0.1], armB: [0.2, 0.3], lean: -0.02, headTilt: 0.12 }} mood="worried" lookAt={1} />
        </Idle>
        <Stick
          x={x}
          floor={FLOOR}
          scale={0.95}
          look={KIRANA}
          pose={walk((x - 150) / walkCycle(0.9, 0.95), 0.9)}
          mood="tired"
          lookAt={0.9}
        />
        <g transform="translate(660,1330)">
          <NameCard name="TANIA" role="KASIR SHIFT PAGI" />
        </g>
      </Canvas>
      <KineticText words={["TANIA MELIHAT", "SENDIRI"]} at={60} stagger={3} top={420} fontSize={56} accent={["TANIA MELIHAT", "SENDIRI"]} />
    </Camera>
  );
};

/** Item kartu hukum (diagram-animation: progressive reveal + focus +
 * context — item aktif penuh, yang lain diredupkan 0,45; dari frame 200
 * semua penuh. 4 item, stagger 0/26/52/78. TANPA sanksi pidana. */
const LawItem: React.FC<{ at: number; idx: number; children: React.ReactNode; big?: React.ReactNode }> = ({ at, idx, children, big }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (frame < at) return null;
  const s = spring({ frame: frame - at, fps, config: { stiffness: 300, damping: 14 } });
  const revealed = [0, 26, 52, 78].filter((a) => frame >= a).length - 1;
  const dim = frame < 200 ? idx !== revealed : false;
  return (
    <div style={{ display: "flex", alignItems: "flex-start", gap: 18, marginTop: 18, transform: `scale(${interpolate(s, [0, 1], [0.9, 1])})`, opacity: s * (dim ? 0.45 : 1) }}>
      <div style={{ flexShrink: 0, width: 50, height: 50, borderRadius: "50%", background: "#c0241c", color: "white", fontFamily: FONT.title, fontSize: 34, display: "flex", alignItems: "center", justifyContent: "center", marginTop: 2 }}>✓</div>
      <div style={{ fontFamily: FONT.mono, fontWeight: 700, fontSize: 28, lineHeight: 1.25, color: C.ink }}>
        {children}
        {big}
      </div>
    </div>
  );
};

/** Shot 7 (1211–1629): kartu hukum. Kamera STATIS — kartu harus stabil
 * dan terbaca. Dimensi EP34–EP41 (left 400, top 60, width 620, font 28);
 * reveal 0/26/52/78. Kirana menunjuk kartu mengikuti narasi
 * (pointY 0 -> 1 di frame 200, -> 2 di frame 320). */
const Shot07: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const cardIn = frame < 4 ? 0 : spring({ frame: frame - 4, fps, config: { stiffness: 240, damping: 14 } });
  const pointY = frame < 200 ? 0 : frame < 320 ? 1 : 2;
  return (
    <AbsoluteFill style={{ background: "#1e2436" }}>
      <svg viewBox="0 0 1080 1920" width="100%" height="100%" style={{ position: "absolute", inset: 0 }}>
        <StickDefs />
        <rect x={0} y={1400} width={1080} height={520} fill="#171a26" />
        <Idle x={250}>
          <Stick
            x={250}
            floor={FLOOR}
            scale={0.95}
            look={KIRANA}
            pose={{ ...STAND, armF: [1.35, 0.12], armB: [-0.15, 0.1], lean: 0.04, headTilt: pointY === 2 ? 0 : -0.04 }}
            mood="determined"
            lookAt={1}
          />
        </Idle>
      </svg>
      <div
        style={{
          position: "absolute", left: 400, top: 60, width: 620, background: C.paper, border: `5px solid ${C.ink}`,
          boxShadow: "10px 12px 0 rgba(0,0,0,0.45)", padding: "20px 32px 24px", transform: `scale(${cardIn})`, opacity: cardIn,
        }}
      >
        <div style={{ fontFamily: FONT.mono, fontWeight: 800, fontSize: 30, letterSpacing: 2, color: C.alertRed }}>UU 27/2026 PASAL 114</div>
        <div style={{ fontFamily: FONT.mono, fontWeight: 700, fontSize: 22, letterSpacing: 2, color: "#6b675f", marginTop: 6 }}>KERJA MALAM PEREMPUAN</div>
        <div style={{ height: 4, background: C.ink, marginTop: 12, opacity: 0.85 }} />
        <LawItem at={0} idx={0}>
          Makanan + minuman bergizi
          <div style={{ fontSize: 22, color: "#6b675f", marginTop: 4 }}>(Pasal 114 ayat 3 • huruf a)</div>
        </LawItem>
        <LawItem at={26} idx={1}>
          Angkutan antar-jemput
          <div style={{ fontSize: 22, color: "#6b675f", marginTop: 4 }}>(Pasal 114 ayat 3 • huruf b)</div>
        </LawItem>
        <LawItem at={52} idx={2}>
          Jaminan keamanan di tempat kerja
          <div style={{ fontSize: 22, color: "#6b675f", marginTop: 4 }}>(Pasal 114 ayat 3 • huruf c)</div>
        </LawItem>
        <LawItem at={78} idx={3}>
          Berlaku 23.00–07.00
          <div style={{ fontSize: 22, color: "#6b675f", marginTop: 4 }}>(Pasal 114 ayat 3 • pekerja perempuan)</div>
        </LawItem>
      </div>
    </AbsoluteFill>
  );
};

/** Shot 8a (0–40): Kirana jalan di depan minimarket, pagi terang.
 * Tania berdiri di depan toko (napas Idle). */
const Shot08a: React.FC = () => {
  const frame = useCurrentFrame();
  const x = interpolate(frame, [0, 40], [120, 700], { extrapolateRight: "clamp" });
  return (
    <Camera dur={40} move="push-in" amount={0.03} origin="50% 50%">
      <Canvas bg="#f7f1e3">
        <StorefrontDayBg />
        <Idle x={880} phase={12}>
          <Stick
            x={880}
            floor={FLOOR}
            scale={0.95}
            look={TANIA}
            pose={{ ...STAND, armF: [0.5, 0.4], armB: [0.2, 0.3], lean: -0.02, headTilt: 0.05 }}
            mood="hopeful"
            lookAt={0.5}
          />
        </Idle>
        <Stick
          x={x}
          floor={FLOOR}
          scale={0.95}
          look={KIRANA}
          pose={walk((x - 120) / walkCycle(0.9, 0.95), 0.9)}
          mood="hopeful"
          holdF={<g transform="translate(30,10) scale(0.5)"><JadwalShift /></g>}
        />
      </Canvas>
      <KineticText words={["KERJA MALAM", "HAK TETAP JALAN"]} at={4} stagger={3} top={420} fontSize={56} accent={["KERJA MALAM", "HAK TETAP JALAN"]} />
    </Camera>
  );
};

/** Shot 8b (0–72): end card — brand, kalimat penutup, pertanyaan diskusi, handle. */
const Shot08b: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const title = frame < 2 ? 0 : spring({ frame: frame - 2, fps, config: { stiffness: 260, damping: 13 } });
  const line = frame < 18 ? 0 : spring({ frame: frame - 18, fps, config: { stiffness: 260, damping: 13 } });
  const q = frame < 36 ? 0 : spring({ frame: frame - 36, fps, config: { stiffness: 260, damping: 13 } });
  return (
    <AbsoluteFill style={{ background: "#1e2436", alignItems: "center" }}>
      <div style={{ position: "absolute", top: 480, width: "100%", textAlign: "center", transform: `scale(${title})`, opacity: title }}>
        <div style={{ fontFamily: FONT.title, fontSize: 118, color: "white", textShadow: "0 6px 16px rgba(0,0,0,0.8)" }}>CERITA PEKERJA</div>
        <div style={{ fontFamily: FONT.mono, fontWeight: 700, fontSize: 30, letterSpacing: 3, color: "#c9c4b4", marginTop: 16 }}>SETIAP PEKERJA PUNYA CERITA</div>
      </div>
      <div style={{ position: "absolute", top: 780, width: "100%", textAlign: "center", transform: `scale(${line})`, opacity: line, padding: "0 60px" }}>
        <div style={{ fontFamily: FONT.title, fontSize: 64, lineHeight: 1.25, color: C.capYellow, textShadow: "0 4px 12px rgba(0,0,0,0.6)" }}>Kerja malam bukan berarti hakmu ikut gelap.</div>
      </div>
      <div style={{ position: "absolute", top: 1060, width: "100%", textAlign: "center", transform: `scale(${q})`, opacity: q, padding: "0 70px", boxSizing: "border-box" }}>
        <div style={{ fontFamily: FONT.title, fontSize: 46, lineHeight: 1.25, color: "white", textShadow: "0 4px 12px rgba(0,0,0,0.6)" }}>
          Di tempat kerjamu, shift malammu<br />dikasih makan dan antar-jemput nggak?<br />Ceritain di komen.
        </div>
        <div style={{ fontFamily: FONT.mono, fontWeight: 800, fontSize: 44, color: C.capYellow, marginTop: 34 }}>@ceritapekerja_id</div>
      </div>
    </AbsoluteFill>
  );
};

/** Shot 8 (1629–1741): jalan di depan minimarket -> end card. */
const Shot08: React.FC<{ dur: number }> = () => (
  <>
    <Sequence durationInFrames={40}>
      <Shot08a />
    </Sequence>
    <Sequence from={40}>
      <Shot08b />
    </Sequence>
  </>
);

// __CAPS__

export const EP42: React.FC = () => {
  const caps: CapLine[] = [
    { start: 0, end: 124, words: timedCaptions([["Kirana", 0, 440], ["pulang", 440, 960], ["shift", 960, 1200], ["malam", 1200, 1660], ["sendirian.", 1660, 2300], ["Tak", 2520, 2860], ["ada", 2860, 3040], ["antar-jemput,", 3040, 3760], ["tak", 4180, 4260], ["ada", 4260, 4460], ["makan.", 4460, 4720]], 0), yellow: ["PULANG", "SENDIRIAN"] },
    { start: 124, end: 435, words: timedCaptions([["Kirana,", 5180, 5720], ["kasir", 5720, 6500], ["minimarket", 6500, 7060], ["24", 7060, 7540], ["jam", 7540, 8100], ["di", 8100, 8320], ["Pekanbaru.", 8320, 8820], ["Dua", 9240, 9460], ["tahun", 9460, 9860], ["ia", 9860, 10160], ["kerja", 10160, 10520], ["di", 10520, 10640], ["sana,", 10640, 10900], ["gaji", 11480, 11780], ["3", 11780, 12140], ["juta", 12140, 12520], ["800", 12520, 12900], ["ribu", 12900, 13480], ["sebulan,", 13480, 13980], ["shift", 14320, 14560], ["malam", 14560, 15120], ["dari", 15120, 15560], ["jam", 15560, 15780], ["11", 15780, 16160], ["sampai", 16160, 16860], ["jam", 16860, 17160], ["7", 17160, 17340], ["pagi.", 17340, 17800]], 5180), yellow: ["PEKANBARU", "PAGI"] },
    { start: 435, end: 619, words: timedCaptions([["Tiap", 18120, 18420], ["malam", 18420, 19020], ["ia", 19020, 19460], ["jaga", 19460, 19780], ["toko", 19780, 20080], ["sendirian", 20080, 20800], ["melayani", 21220, 21720], ["pembeli,", 21720, 22400], ["menata", 22820, 23180], ["rak,", 23180, 23540], ["menghitung", 23940, 24280], ["uang", 24280, 24680], ["di", 24680, 24840], ["kasir.", 24840, 25340]], 18120), yellow: ["SENDIRIAN", "KASIR"] },
    { start: 619, end: 784, words: timedCaptions([["Jam", 25800, 25980], ["3", 25980, 26220], ["pagi,", 26220, 27120], ["ia", 27160, 27420], ["pulang", 27420, 27820], ["naik", 27820, 28080], ["ojek", 28080, 28360], ["online", 28360, 28720], ["sendirian,", 28720, 29440], ["melewati", 29440, 30380], ["jalan", 30380, 30740], ["yang", 30740, 30960], ["sepi", 30960, 31500], ["dan", 31500, 31700], ["gelap.", 31700, 32100]], 25800), yellow: ["OJEK", "GELAP"] },
    { start: 784, end: 1008, words: timedCaptions([["Tak", 32660, 32940], ["sekalipun", 32940, 33580], ["perusahaan", 33580, 34340], ["memberinya", 34340, 34760], ["makan", 34760, 35040], ["malam", 35040, 35620], ["atau", 35620, 36000], ["antar-jemput.", 36000, 36760], ["Pak", 37320, 37580], ["Anton,", 37580, 37900], ["manajer", 38240, 38460], ["toko,", 38460, 38920], ["bilang,", 38920, 39280], ["Itu", 39900, 40240], ["sudah", 40240, 40520], ["risiko", 40520, 40960], ["shift", 40960, 41120], ["malam.", 41120, 41620]], 32660), yellow: ["RISIKO", "MALAM"] },
    { start: 1008, end: 1211, words: timedCaptions([["Tania,", 41980, 42640], ["rekan", 43060, 43320], ["kasir", 43320, 43780], ["shift", 43780, 44000], ["pagi,", 44000, 44540], ["melihat", 45020, 45460], ["sendiri", 45460, 45780], ["Kirana", 45780, 46320], ["pulang", 46320, 46680], ["sendirian", 46680, 47240], ["tiap", 47240, 47580], ["pagi,", 47580, 48000], ["tanpa", 48300, 48660], ["makan", 48660, 49060], ["dan", 49060, 49540], ["tanpa", 49540, 49900], ["diantar.", 49900, 50460]], 41980), yellow: ["TANIA", "SENDIRIAN"] },
    { start: 1211, end: 1629, words: timedCaptions([["Padahal", 50460, 51540], ["Undang-Undang", 51940, 52600], ["Nomor", 52600, 52860], ["27", 52860, 53420], ["Tahun", 53420, 54140], ["2026,", 54140, 55260], ["Pasal", 55260, 56140], ["114", 56140, 57000], ["ayat", 57000, 57420], ["3:", 57420, 57720], ["pekerja", 58240, 58660], ["perempuan", 58660, 59100], ["yang", 59100, 59280], ["bekerja", 59280, 59720], ["pukul", 59720, 60000], ["11", 60000, 60300], ["malam", 60300, 60780], ["sampai", 60780, 61060], ["7", 61060, 61300], ["pagi", 61300, 61960], ["wajib", 62220, 62580], ["diberi", 62580, 62920], ["makanan", 62920, 63340], ["dan", 63340, 63580], ["minuman", 63580, 63900], ["bergizi,", 63900, 64440], ["angkutan", 64920, 65320], ["antar-jemput,", 65320, 66120], ["dan", 66440, 66480], ["jaminan", 66480, 66940], ["keamanan.", 66940, 67580]], 50460), yellow: ["PASAL", "114"] },
    { start: 1629, end: 1741, words: timedCaptions([["Kirana", 67860, 68260], ["menyimpan", 68260, 68700], ["jadwal", 68700, 69000], ["shiftnya.", 69000, 69420], ["Kerja", 69780, 70100], ["malam", 70100, 70520], ["bukan", 70520, 70920], ["berarti", 70920, 71400], ["hakmu", 71400, 71800], ["ikut", 71800, 72100], ["gelap.", 72100, 72440]], 67860), yellow: ["HAKMU", "GELAP"] },
  ];
  return (
    <AbsoluteFill style={{ background: "black" }}>
      <Audio src={staticFile("voice_over_ep42.mp3")} />
      <Sequence durationInFrames={124}>
        <Shot01 dur={124} />
      </Sequence>
      <Sequence from={124} durationInFrames={311}>
        <Shot02 dur={311} />
      </Sequence>
      <Sequence from={435} durationInFrames={184}>
        <Shot03 dur={184} />
      </Sequence>
      <Sequence from={619} durationInFrames={165}>
        <Shot04 dur={165} />
      </Sequence>
      <Sequence from={784} durationInFrames={224}>
        <Shot05 dur={224} />
      </Sequence>
      <Sequence from={1008} durationInFrames={203}>
        <Shot06 dur={203} />
      </Sequence>
      <Sequence from={1211} durationInFrames={418}>
        <Shot07 />
      </Sequence>
      <Sequence from={1629}>
        <Shot08 dur={112} />
      </Sequence>
      <Vignette strength={0.5} />
      <Captions lines={caps} />
    </AbsoluteFill>
  );
};
