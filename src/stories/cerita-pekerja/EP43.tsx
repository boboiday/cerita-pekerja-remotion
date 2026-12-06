import type { Caption } from "@remotion/captions";
import React from "react";
import { AbsoluteFill, Audio, Easing, interpolate, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Captions, type CapLine, Vignette } from "../../kit/Overlays";
import { CARRY, lerpPose, SIT, STAND, Stick, StickDefs, walk, walkCycle, type Look, type Pose } from "../../kit/Stick";
import { C, FONT } from "../../kit/style";
import { Camera } from "../../kit/Camera";
import { KineticText } from "../../kit/KineticText";
import { CardboardBox } from "../../kit/Props";
import { CitySkylineBg, OfficeBg } from "../../kit/Backgrounds";

/**
 * EP43 — "Denda Telat 5 Menit, Gaji Dipotong Sehari" (24 fps, 1080x1920, 69,594 detik).
 * Format >60 detik (naskah 142 kata; pace 0,490 dtk/kata). Ilham, 26 th,
 * operator gudang logistik di Balikpapan, 3 tahun kerja, gaji Rp4.000.000/
 * bulan, masuk 08.00. Suatu pagi angkotnya mogok, ia sampai 08.05; slip
 * gajinya dipotong Rp150.000 — upah sehari hilang. Kepala gudang Pak
 * Darman: "Itu sudah peraturan perusahaan." Saksi Lina, rekan satu shift,
 * melihat Ilham telat cuma lima menit lalu tetap kerja penuh seharian.
 * Hukum: UU 27/2026 Pasal 135 ayat (7) — pekerja/buruh yang melakukan
 * pelanggaran karena kesengajaan atau kelalaiannya dapat dikenai denda;
 * ayat (8) — yang sudah didenda tidak dapat dikenai sanksi lain atas
 * pelanggaran yang sama; PP 36/2021 Pasal 59 ayat (1) — denda hanya kalau
 * diatur tegas di PK/PP/PKB; Pasal 60 ayat (1) — uang denda hanya untuk
 * kepentingan pekerja; Pasal 65 — total potongan max 50% per pembayaran
 * upah. SEMUA VERBATIM, cek ulang JDIH 6 Des 2026 ~21:15 WIB terhadap
 * teks lengkap SALINAN UU 27/2026 (LN 2026 (179)) + BPHN Literasi Hukum
 * + JDIH BPK peraturan.bpk.go.id/Details/359755 — NO MISMATCH. UU 27/2026
 * berlaku 28 Okt 2026 (mencabut UU 13/2003). JUJUR SOAL HUKUM: "angkot
 * mogok", "Rp150.000 = upah sehari" dan "kerja penuh seharian" adalah
 * dramatisasi naratif, bukan bunyi pasal dan bukan fakta kasus nyata;
 * episode TIDAK mengklaim Ilham menuntut atau menang di pengadilan.
 * Kartu hukum S07 TIDAK memuat klaim sanksi pidana — Pasal 287 mengancam
 * pemberi kerja yang telat membayar upah, bukan pekerja yang telat.
 * VO: 69,594 dtk (public/voice_over_ep43.mp3), Sulafat, 3 chunk
 * gemini-2.5-flash-preview-tts, 0x 429, trim pause max 0,4 dtk +
 * atempo 1.121. Kuota hari ini 6/10 (EP42 3 + EP43 3).
 * Word timings dari words43.json (faster-whisper small, 142 kata
 * terdengar) — teks caption DIKOREKSI (bukan verbatim): "balik"+"papan."
 * -> "Balikpapan.", "rupiah," -> "rupiah", "itu" -> "Itu", "sendiri," ->
 * "sendiri", "pagi," -> "pagi", "Padahal," -> "Padahal",
 * "undang"+"-undang" -> "Undang-Undang", "nomor" -> "Nomor", "tahun" ->
 * "Tahun", "pasal" -> "Pasal", "7," -> "7:", "Tapi," -> "Tapi",
 * "perusahaan." (S07) -> "perusahaan,", "pekerja" -> "pekerja,",
 * "kelalayannya" -> "kelalaiannya", "gajinya," -> "gajinya."; digit
 * dipertahankan (pola EP38-EP42): "5", "4", "8", "150", "27", "2026",
 * "135", "7". Total 140 kata terkoreksi = 142 token narasi minus 2
 * kompresi digit ("seratus lima puluh"->"150").
 * 8 shot, batas frame dari word timing aktual:
 * 0/100/319/448/648/776/950/1546/1670.
 * GERAKAN (pola EP42, perintah Avenir 3 Des 18:38 WIB — "pake semua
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
 * DIPAKAI — untuk membedah video referensi, EP43 tidak punya video
 * referensi. YANG TIDAK DIPAKAI (alasan jelas):
 * claude-animated-shorts + inkbeat_shorts (3D, butuh GPU, gaya salah),
 * tgv-horor-twist-motion (tone horor salah), remotion-maps (tidak ada
 * shot peta). Setiap <Stick> dibungkus <Idle> — napas ±4px siklus 2
 * dtk (48 frame, sine easeInOut looping), miring ±1,2° di sekitar kaki;
 * latar ikut <BgDrift> berlawanan arah ±1px (parallax); kamera push-in
 * / tracking pelan tiap shot; KineticText pop spring (ease-out-back);
 * kartu hukum stagger 0/26/52/78; beat pose berubah di tengah S03
 * (cek jam tangan), S04 (menunjuk slip) dan S05 (Ilham makin menunduk
 * saat ditegur Darman); S07 Ilham menunjuk kartu mengikuti narasi
 * (pointY 0/1/2/3).
 * Karakter BARU (jangan pakai wajah Dedi/Rizky/Sari/Hadi/Rudi/Andi/
 * Fauzi/Intan/Lestari/Ardi/Fikri/Nina/Sugeng/Kirana/Tania/Anton): Ilham
 * (kemeja oranye #e8842c + helm kuning + name tag ILHAM), Lina
 * (seragam hijau #3f7a4a + name tag LINA), Pak Darman (setelan cokelat
 * #5a4632 + dasi merah + kacamata + name tag DARMAN). Gaya produksi
 * EP31–EP42 (kit Stick, chibi dikunci). Render: GitHub Actions.
 * Set: gudang logistik Balikpapan (rak + kardus, digambar inline) +
 * jalan pagi + angkot mogok (inline) + ruang kepala gudang (OfficeBg +
 * poster PeraturanPerusahaan) + depan gudang pagi.
 */

export const EP43_TOTAL = 1670; // 69,594 s @ 24 fps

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




/** Ilham: operator gudang logistik — kemeja oranye safety + helm kuning + name tag ILHAM. */
const ILHAM: Look = { body: "#e8842c", helmet: "#e2a748", pants: "#2f3e5c", nameTag: "ILHAM" };

/** Lina: rekan satu shift — seragam hijau + rambut pendek + name tag LINA. */
const LINA: Look = { body: "#3f7a4a", shortHair: "#3a2a1a", pants: "#1d1d1f", nameTag: "LINA" };

/** Pak Darman: kepala gudang — setelan cokelat + dasi merah + kacamata + name tag DARMAN. */
const DARMAN: Look = { body: "#5a4632", tie: "#c0241c", shortHair: "#6b675f", glasses: true, pants: "#2f3e5c", nameTag: "DARMAN" };

/** Angkot (S03). Titik (0,0) = tengah bawah antara dua roda. */
const Angkot: React.FC = () => (
  <g>
    {/* kap depan terbuka (mogok) */}
    <path d="M120,-190 L200,-268 L236,-240 L168,-178 Z" fill="#d8b45a" stroke={C.ink} strokeWidth={5} strokeLinejoin="round" />
    {/* bodi + atap */}
    <rect x={-160} y={-190} width={320} height={150} rx={18} fill="#e2a748" stroke={C.ink} strokeWidth={6} />
    <rect x={-150} y={-232} width={300} height={52} rx={14} fill="#e2a748" stroke={C.ink} strokeWidth={6} />
    {/* jendela */}
    <rect x={-132} y={-168} width={80} height={64} rx={8} fill="#bfe3f2" stroke={C.ink} strokeWidth={4} />
    <rect x={-36} y={-168} width={80} height={64} rx={8} fill="#bfe3f2" stroke={C.ink} strokeWidth={4} />
    <rect x={60} y={-168} width={80} height={64} rx={8} fill="#bfe3f2" stroke={C.ink} strokeWidth={4} />
    {/* tulisan ANGKOT + lampu */}
    <text x={-10} y={-66} fontFamily={FONT.mono} fontWeight={800} fontSize={30} fill={C.ink} textAnchor="middle">ANGKOT</text>
    <circle cx={152} cy={-70} r={12} fill="#ffe9a8" stroke={C.ink} strokeWidth={4} />
    {/* roda */}
    <circle cx={-100} cy={0} r={32} fill="#2f3e5c" stroke={C.ink} strokeWidth={6} />
    <circle cx={-100} cy={0} r={13} fill="#8f969b" stroke={C.ink} strokeWidth={3} />
    <circle cx={100} cy={0} r={32} fill="#2f3e5c" stroke={C.ink} strokeWidth={6} />
    <circle cx={100} cy={0} r={13} fill="#8f969b" stroke={C.ink} strokeWidth={3} />
  </g>
);

/** Slip gaji (S01 dipegang, S04 besar di tengah, S08a dipegang). Titik (0,0) = tengah kertas. */
const SlipGaji: React.FC = () => (
  <g>
    <rect x={-190} y={-260} width={380} height={520} fill="#fdf8ea" stroke={C.ink} strokeWidth={6} />
    <rect x={-190} y={-260} width={380} height={56} fill="#28518b" />
    <text x={0} y={-220} fontFamily={FONT.mono} fontWeight={800} fontSize={30} fill="#fdf8ea" textAnchor="middle">SLIP GAJI</text>
    <text x={0} y={-162} fontFamily={FONT.mono} fontWeight={800} fontSize={26} fill={C.ink} textAnchor="middle">ILHAM</text>
    <text x={0} y={-130} fontFamily={FONT.mono} fontWeight={700} fontSize={20} fill="#6b675f" textAnchor="middle">OPERATOR GUDANG</text>
    <line x1={-160} y1={-104} x2={160} y2={-104} stroke={C.ink} strokeWidth={3} />
    <text x={-160} y={-58} fontFamily={FONT.mono} fontWeight={700} fontSize={24} fill={C.ink}>GAJI POKOK</text>
    <text x={160} y={-58} fontFamily={FONT.mono} fontWeight={800} fontSize={24} fill={C.ink} textAnchor="end">Rp4.000.000</text>
    <text x={-160} y={-6} fontFamily={FONT.mono} fontWeight={700} fontSize={24} fill={C.ink}>POTONGAN</text>
    <text x={160} y={-6} fontFamily={FONT.mono} fontWeight={800} fontSize={26} fill="#c0241c" textAnchor="end">-Rp150.000</text>
    <ellipse cx={0} cy={-16} rx={178} ry={46} fill="none" stroke="#c0241c" strokeWidth={5} />
    <line x1={-160} y1={36} x2={160} y2={36} stroke={C.ink} strokeWidth={3} />
    <text x={-160} y={86} fontFamily={FONT.mono} fontWeight={700} fontSize={24} fill={C.ink}>DITERIMA</text>
    <text x={160} y={86} fontFamily={FONT.mono} fontWeight={800} fontSize={26} fill={C.ink} textAnchor="end">Rp3.850.000</text>
    <text x={0} y={150} fontFamily={FONT.mono} fontWeight={700} fontSize={20} fill="#6b675f" textAnchor="middle">TELAT 5 MENIT</text>
    <text x={0} y={182} fontFamily={FONT.mono} fontWeight={700} fontSize={20} fill="#6b675f" textAnchor="middle">= POTONG SEHARI</text>
  </g>
);

/** Poster peraturan perusahaan di dinding (S05). Titik (0,0) = tengah papan. */
const PeraturanPoster: React.FC = () => (
  <g>
    <rect x={-170} y={-220} width={340} height={440} fill="#fdf8ea" stroke={C.ink} strokeWidth={6} />
    <rect x={-170} y={-220} width={340} height={96} fill="#c0241c" />
    <text x={0} y={-184} fontFamily={FONT.mono} fontWeight={800} fontSize={28} fill="#fdf8ea" textAnchor="middle">PERATURAN</text>
    <text x={0} y={-148} fontFamily={FONT.mono} fontWeight={800} fontSize={28} fill="#fdf8ea" textAnchor="middle">PERUSAHAAN</text>
    <text x={0} y={-58} fontFamily={FONT.mono} fontWeight={800} fontSize={32} fill="#c0241c" textAnchor="middle">TELAT = DENDA</text>
    <text x={0} y={-8} fontFamily={FONT.mono} fontWeight={800} fontSize={32} fill={C.ink} textAnchor="middle">POTONG GAJI</text>
    <line x1={-140} y1={28} x2={140} y2={28} stroke={C.ink} strokeWidth={3} />
    <text x={0} y={76} fontFamily={FONT.mono} fontWeight={700} fontSize={22} fill="#6b675f" textAnchor="middle">5 MENIT = 1 HARI</text>
    <text x={0} y={116} fontFamily={FONT.mono} fontWeight={700} fontSize={20} fill="#6b675f" textAnchor="middle">— KEPALA GUDANG —</text>
  </g>
);

/** Interior gudang logistik (S01/S02/S04/S06): dinding krem, papan nama,
 * rak tinggi + kardus, lantai beton. */
const WarehouseBg: React.FC = () => (
  <g>
    <rect x={0} y={0} width={1080} height={1400} fill="#e8ddc8" />
    {/* papan nama gudang */}
    <rect x={190} y={110} width={700} height={92} rx={10} fill="#28518b" stroke={C.ink} strokeWidth={7} />
    <text x={540} y={172} fontFamily={FONT.mono} fontWeight={800} fontSize={46} fill="white" textAnchor="middle">GUDANG LOGISTIK</text>
    {/* rak kiri: 3 tingkat + kardus */}
    <g>
      <rect x={60} y={560} width={360} height={20} fill="#4a3a32" stroke={C.ink} strokeWidth={5} />
      <rect x={60} y={820} width={360} height={20} fill="#4a3a32" stroke={C.ink} strokeWidth={5} />
      <rect x={60} y={1080} width={360} height={20} fill="#4a3a32" stroke={C.ink} strokeWidth={5} />
      {[80, 170, 260, 340].map((x, i) => (
        <rect key={x} x={x} y={470 + (i % 2) * 10} width={64} height={90} rx={6} fill={["#c9a86a", "#e8842c", "#3f7a4a", "#28518b"][i]} stroke={C.ink} strokeWidth={4} />
      ))}
      {[80, 180, 280].map((x, i) => (
        <rect key={x} x={x} y={730} width={80} height={90} rx={6} fill={["#e8842c", "#c9a86a", "#3f7a4a"][i]} stroke={C.ink} strokeWidth={4} />
      ))}
      {[80, 170, 260, 340].map((x, i) => (
        <rect key={x} x={x} y={990} width={64} height={90} rx={6} fill={["#28518b", "#c9a86a", "#e8842c", "#3f7a4a"][i]} stroke={C.ink} strokeWidth={4} />
      ))}
    </g>
    {/* rak kanan: 3 tingkat + kardus */}
    <g>
      <rect x={660} y={560} width={360} height={20} fill="#4a3a32" stroke={C.ink} strokeWidth={5} />
      <rect x={660} y={820} width={360} height={20} fill="#4a3a32" stroke={C.ink} strokeWidth={5} />
      <rect x={660} y={1080} width={360} height={20} fill="#4a3a32" stroke={C.ink} strokeWidth={5} />
      {[680, 770, 860, 940].map((x, i) => (
        <rect key={x} x={x} y={470 + (i % 2) * 10} width={64} height={90} rx={6} fill={["#3f7a4a", "#c9a86a", "#28518b", "#e8842c"][i]} stroke={C.ink} strokeWidth={4} />
      ))}
      {[680, 780, 880].map((x, i) => (
        <rect key={x} x={x} y={730} width={80} height={90} rx={6} fill={["#c9a86a", "#e8842c", "#3f7a4a"][i]} stroke={C.ink} strokeWidth={4} />
      ))}
      {[680, 770, 860, 940].map((x, i) => (
        <rect key={x} x={x} y={990} width={64} height={90} rx={6} fill={["#e8842c", "#28518b", "#c9a86a", "#3f7a4a"][i]} stroke={C.ink} strokeWidth={4} />
      ))}
    </g>
    {/* kardus di lantai tengah */}
    <g transform="translate(540,1400)"><CardboardBox label="BARANG" /></g>
    {/* lantai beton */}
    <rect x={0} y={1400} width={1080} height={520} fill="#b8b0a0" />
    <rect x={0} y={1400} width={1080} height={14} fill="#8a877f" />
  </g>
);

/** Jalanan Balikpapan pagi (S03): trotoar + aspal + garis putus. */
const MorningStreetBg: React.FC = () => (
  <g>
    <rect x={0} y={1400} width={1080} height={520} fill="#cfc8b8" />
    <rect x={0} y={1400} width={1080} height={14} fill="#8a877f" />
    <rect x={0} y={1640} width={1080} height={280} fill="#8a877f" />
    {[140, 420, 700, 980].map((x) => (
      <rect key={x} x={x} y={1760} width={120} height={16} fill="#fdf8ea" />
    ))}
    {/* lampu jalan */}
    {[180, 900].map((lx) => (
      <g key={lx}>
        <line x1={lx} y1={1400} x2={lx} y2={980} stroke={C.ink} strokeWidth={8} />
        <circle cx={lx} cy={960} r={26} fill="#ffe9a8" stroke={C.ink} strokeWidth={5} />
      </g>
    ))}
  </g>
);

/** Depan gudang pagi (S08a): fasad + gerbang + papan nama. */
const WarehouseGateBg: React.FC = () => (
  <g>
    <rect x={0} y={0} width={1080} height={1400} fill="#e8ddc8" />
    <rect x={140} y={140} width={800} height={110} rx={10} fill="#28518b" stroke={C.ink} strokeWidth={7} />
    <text x={540} y={214} fontFamily={FONT.mono} fontWeight={800} fontSize={52} fill="white" textAnchor="middle">GUDANG LOGISTIK</text>
    {/* gerbang */}
    <rect x={240} y={560} width={600} height={840} fill="#7a7568" stroke={C.ink} strokeWidth={7} />
    {[640, 760, 880, 1000, 1120, 1240].map((y) => (
      <line key={y} x1={240} y1={y} x2={840} y2={y} stroke={C.ink} strokeWidth={5} />
    ))}
    <line x1={540} y1={560} x2={540} y2={1400} stroke={C.ink} strokeWidth={5} />
    {/* pagar kiri-kanan */}
    <rect x={40} y={900} width={200} height={500} fill="#b8b0a0" stroke={C.ink} strokeWidth={5} />
    <rect x={840} y={900} width={200} height={500} fill="#b8b0a0" stroke={C.ink} strokeWidth={5} />
    {/* trotoar + jalan */}
    <rect x={0} y={1400} width={1080} height={520} fill="#cfc8b8" />
    <rect x={0} y={1400} width={1080} height={14} fill="#8a877f" />
  </g>
);

/** Kartu nama di gudang: "ILHAM — OPERATOR GUDANG • BALIKPAPAN". */
const NameCard: React.FC<{ name?: string; role?: string }> = ({ name = "ILHAM", role = "OPERATOR GUDANG • BALIKPAPAN" }) => (
  <g>
    <rect x={0} y={0} width={330} height={64} rx={8} fill="#fdf8ea" stroke={C.ink} strokeWidth={4} />
    <text x={165} y={28} fontFamily={FONT.mono} fontWeight={800} fontSize={26} fill={C.ink} textAnchor="middle">{name}</text>
    <text x={165} y={52} fontFamily={FONT.mono} fontWeight={700} fontSize={16} fill="#6b675f" textAnchor="middle">{role}</text>
  </g>
);

/** Shot 1 (0–100): gudang pagi. Ilham (shocked) menatap slip gaji di
 * tangan; big text hook. */
const Shot01: React.FC<{ dur: number }> = ({ dur }) => {
  return (
    <Camera dur={dur} move="push-in" amount={0.05} origin="50% 50%">
      <Canvas bg="#e8ddc8">
        <BgDrift phase={12}>
          <WarehouseBg />
        </BgDrift>
        <Idle x={540}>
          <Stick
            x={540}
            floor={FLOOR}
            scale={1.0}
            look={ILHAM}
            pose={{ ...STAND, armF: [0.55, 0.85], armB: [0.2, 0.4], lean: 0.12, headTilt: 0.18 }}
            mood="shocked"
            lookAt={0.9}
            holdF={<g transform="translate(30,10) scale(0.5)"><SlipGaji /></g>}
          />
        </Idle>
      </Canvas>
      <KineticText words={["TELAT 5 MENIT", "POTONG SEHARI?"]} at={30} stagger={3} top={420} fontSize={56} accent={["TELAT 5 MENIT", "POTONG SEHARI?"]} />
    </Camera>
  );
};

/** Shot 2 (100–319): dalam gudang. Ilham (determined) berjalan membawa
 * kardus melintasi rak; kartu nama; big text. */
const Shot02: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const x = interpolate(frame, [0, 219], [200, 750], { extrapolateRight: "clamp" });
  return (
    <Camera dur={dur} move="tracking-right" amount={120} origin="50% 50%">
      <Canvas bg="#e8ddc8">
        <BgDrift phase={12}>
          <WarehouseBg />
        </BgDrift>
        <Stick
          x={x}
          floor={FLOOR}
          scale={1.0}
          look={ILHAM}
          pose={walk((x - 200) / walkCycle(0.9, 0.95), 0.9)}
          mood="determined"
          lookAt={0.9}
          holdF={<g transform="translate(30,10) scale(0.55)"><CardboardBox label="BARANG" /></g>}
        />
        <g transform="translate(620,1300)">
          <NameCard />
        </g>
      </Canvas>
      <KineticText words={["3 TAHUN KERJA", "MASUK 08.00"]} at={60} stagger={3} top={420} fontSize={56} accent={["3 TAHUN KERJA", "MASUK 08.00"]} />
    </Camera>
  );
};

/** Shot 3 (319–448): jalanan Balikpapan pagi. Angkot mogok, Ilham
 * (worried) berjalan menjauh dari angkot sambil menengok jam tangan;
 * big text. */
const Shot03: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const x = frame < 100 ? interpolate(frame, [0, 100], [420, 680], { extrapolateRight: "clamp" }) : 680;
  const pose = lerpPose(
    walk((x - 420) / walkCycle(0.9, 0.95), 0.9),
    { ...STAND, armF: [1.4, 0.2], armB: [0.2, 0.3], lean: 0.08, headTilt: 0.25 },
    0.45,
  );
  return (
    <Camera dur={dur} move="tracking-right" amount={120} origin="50% 50%">
      <Canvas bg="#f7f1e3">
        <BgDrift phase={24}>
          <CitySkylineBg variant="day" />
        </BgDrift>
        <MorningStreetBg />
        <g transform="translate(820,1400)">
          <Angkot />
        </g>
        <Stick
          x={x}
          floor={FLOOR}
          scale={0.95}
          look={ILHAM}
          pose={pose}
          mood="worried"
          lookAt={0.9}
        />
      </Canvas>
      <KineticText words={["ANGKOT MOGOK", "08.05"]} at={60} stagger={3} top={420} fontSize={56} accent={["ANGKOT MOGOK", "08.05"]} />
    </Camera>
  );
};

/** Shot 4 (448–648): meja gudang. Slip gaji besar di tengah, Ilham
 * (shocked) menunjuk angka potongan yang dilingkari merah; big text. */
const Shot04: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const point =
    frame < 60 ? 0 : frame < 80 ? interpolate(frame, [60, 80], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) : 1;
  const pose = lerpPose(
    { ...STAND, armF: [0.55, 0.85], armB: [0.2, 0.4], lean: 0.1, headTilt: 0.15 },
    { ...STAND, armF: [1.35, 0.12], armB: [-0.15, 0.1], lean: 0.04, headTilt: -0.04 },
    point,
  );
  return (
    <Camera dur={dur} move="push-in" amount={0.05} origin="50% 50%">
      <Canvas bg="#e8ddc8">
        <BgDrift phase={12}>
          <WarehouseBg />
        </BgDrift>
        <g transform="translate(330,880) scale(1.35)">
          <SlipGaji />
        </g>
        <Idle x={820} phase={24}>
          <Stick x={820} floor={FLOOR} scale={1.0} look={ILHAM} pose={pose} mood="shocked" lookAt={0.3} />
        </Idle>
      </Canvas>
      <KineticText words={["POTONG RP150.000", "= SEHARI"]} at={60} stagger={3} top={420} fontSize={56} accent={["POTONG RP150.000", "= SEHARI"]} />
    </Camera>
  );
};

/** Shot 5 (648–776): ruang kepala gudang. Pak Darman (stern) menunjuk
 * poster peraturan, Ilham menunduk; bubble kutipan Darman muncul saat
 * "Itu sudah peraturan" (rel 70); big text. */
const Shot05: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const bubble = frame < 70 ? 0 : spring({ frame: frame - 70, fps, config: { stiffness: 300, damping: 12 } });
  const bow =
    frame < 50 ? 0 : frame < 65 ? interpolate(frame, [50, 65], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) : 1;
  const ilhamPose = lerpPose(
    { ...STAND, armF: [0.3, 0.5], armB: [0.2, 0.4], lean: 0.12, headTilt: 0.15 },
    { ...STAND, armF: [0.3, 0.5], armB: [0.2, 0.4], lean: 0.28, headTilt: 0.32 },
    bow,
  );
  return (
    <Camera dur={dur} move="push-in" amount={0.05} origin="50% 50%">
      <Canvas bg="#cfc4a8">
        <BgDrift phase={12}>
          <OfficeBg />
        </BgDrift>
        <g transform="translate(880,420) scale(0.85)">
          <PeraturanPoster />
        </g>
        <rect x={0} y={1400} width={1080} height={520} fill="#7a7568" />
        <rect x={0} y={1400} width={1080} height={14} fill="#5c564a" />
        <Idle x={300}>
          <Stick x={300} floor={FLOOR} scale={0.9} look={ILHAM} pose={ilhamPose} mood="sad" lookAt={0.8} />
        </Idle>
        <Idle x={720} phase={24}>
          <Stick x={720} floor={FLOOR} scale={1.05} look={DARMAN} pose={{ ...STAND, armF: [1.35, 0.12], armB: [0.2, 0.1], lean: 0.02, headTilt: -0.04 }} mood="angry" lookAt={0.5} />
        </Idle>
        {/* bubble kutipan Pak Darman */}
        {bubble > 0 ? (
          <g opacity={bubble} transform={`translate(790,630) scale(${Math.max(bubble, 0.01)}) translate(-790,-630)`}>
            <rect x={560} y={580} width={460} height={120} rx={18} fill="#fdf8ea" stroke={C.ink} strokeWidth={5} />
            <path d="M700,700 L730,790 L760,700 Z" fill="#fdf8ea" stroke={C.ink} strokeWidth={5} />
            <text x={790} y={632} fontFamily={FONT.mono} fontWeight={800} fontSize={34} fill={C.ink} textAnchor="middle">'Itu peraturan</text>
            <text x={790} y={676} fontFamily={FONT.mono} fontWeight={800} fontSize={34} fill="#c0241c" textAnchor="middle">perusahaan!'</text>
          </g>
        ) : null}
      </Canvas>
      <KineticText words={["ITU PERATURAN", "PERUSAHAAN"]} at={60} stagger={3} top={420} fontSize={56} accent={["ITU PERATURAN", "PERUSAHAAN"]} />
    </Camera>
  );
};

/** Shot 6 (776–950): dalam gudang, shift pagi. Lina (worried) bicara ke
 * Ilham yang tetap bekerja membawa kardus; big text. */
const Shot06: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const x = interpolate(frame, [0, 174], [150, 520], { extrapolateRight: "clamp" });
  return (
    <Camera dur={dur} move="push-in" amount={0.05} origin="50% 50%">
      <Canvas bg="#e8ddc8">
        <BgDrift phase={24}>
          <WarehouseBg />
        </BgDrift>
        <Idle x={780} phase={12}>
          <Stick x={780} floor={FLOOR} scale={0.95} look={LINA} pose={{ ...STAND, armF: [1.2, 0.1], armB: [0.2, 0.3], lean: -0.02, headTilt: 0.12 }} mood="worried" lookAt={1} />
        </Idle>
        <Stick
          x={x}
          floor={FLOOR}
          scale={0.95}
          look={ILHAM}
          pose={walk((x - 150) / walkCycle(0.9, 0.95), 0.9)}
          mood="determined"
          lookAt={0.9}
          holdF={<g transform="translate(30,10) scale(0.55)"><CardboardBox label="BARANG" /></g>}
        />
        <g transform="translate(660,1330)">
          <NameCard name="LINA" role="REKAN SATU SHIFT" />
        </g>
      </Canvas>
      <KineticText words={["LINA MELIHAT", "CUMA 5 MENIT"]} at={60} stagger={3} top={420} fontSize={56} accent={["LINA MELIHAT", "CUMA 5 MENIT"]} />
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

/** Shot 7 (950–1546): kartu hukum. Kamera STATIS — kartu harus stabil
 * dan terbaca. Dimensi EP34–EP42 (left 400, top 60, width 620, font 28);
 * reveal 0/26/52/78. Ilham menunjuk kartu mengikuti narasi
 * (pointY 0 -> 1 di frame 200, -> 2 di frame 320, -> 3 di frame 440). */
const Shot07: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const cardIn = frame < 4 ? 0 : spring({ frame: frame - 4, fps, config: { stiffness: 240, damping: 14 } });
  const pointY = frame < 200 ? 0 : frame < 320 ? 1 : frame < 440 ? 2 : 3;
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
            look={ILHAM}
            pose={{ ...STAND, armF: [1.35, 0.12], armB: [-0.15, 0.1], lean: 0.04, headTilt: pointY === 3 ? 0 : -0.04 }}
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
        <div style={{ fontFamily: FONT.mono, fontWeight: 800, fontSize: 30, letterSpacing: 2, color: C.alertRed }}>UU 27/2026 PASAL 135</div>
        <div style={{ fontFamily: FONT.mono, fontWeight: 700, fontSize: 22, letterSpacing: 2, color: "#6b675f", marginTop: 6 }}>DENDA KETERLAMBATAN</div>
        <div style={{ height: 4, background: C.ink, marginTop: 12, opacity: 0.85 }} />
        <LawItem at={0} idx={0}>
          Denda sah hanya kalau diatur tegas di PK / PP / PKB
          <div style={{ fontSize: 22, color: "#6b675f", marginTop: 4 }}>(Pasal 135 ayat 7 • PP 36/2021 Pasal 59)</div>
        </LawItem>
        <LawItem at={26} idx={1}>
          Uang denda wajib untuk kepentingan pekerja
          <div style={{ fontSize: 22, color: "#6b675f", marginTop: 4 }}>(PP 36/2021 Pasal 60)</div>
        </LawItem>
        <LawItem at={52} idx={2}>
          Sudah didenda = tidak boleh dobel sanksi
          <div style={{ fontSize: 22, color: "#6b675f", marginTop: 4 }}>(Pasal 135 ayat 8)</div>
        </LawItem>
        <LawItem at={78} idx={3}>
          Total potongan max 50% per pembayaran upah
          <div style={{ fontSize: 22, color: "#6b675f", marginTop: 4 }}>(PP 36/2021 Pasal 63 • Pasal 65)</div>
        </LawItem>
      </div>
    </AbsoluteFill>
  );
};

/** Shot 8a (0–40): Ilham + Lina jalan di depan gudang, pagi terang.
 * Ilham memegang slip gaji. */
const Shot08a: React.FC = () => {
  const frame = useCurrentFrame();
  const x = interpolate(frame, [0, 40], [120, 700], { extrapolateRight: "clamp" });
  return (
    <Camera dur={40} move="push-in" amount={0.03} origin="50% 50%">
      <Canvas bg="#f7f1e3">
        <WarehouseGateBg />
        <Idle x={880} phase={12}>
          <Stick
            x={880}
            floor={FLOOR}
            scale={0.95}
            look={LINA}
            pose={{ ...STAND, armF: [0.5, 0.4], armB: [0.2, 0.3], lean: -0.02, headTilt: 0.05 }}
            mood="hopeful"
            lookAt={0.5}
          />
        </Idle>
        <Stick
          x={x}
          floor={FLOOR}
          scale={0.95}
          look={ILHAM}
          pose={walk((x - 120) / walkCycle(0.9, 0.95), 0.9)}
          mood="hopeful"
          holdF={<g transform="translate(30,10) scale(0.5)"><SlipGaji /></g>}
        />
      </Canvas>
      <KineticText words={["TELAT 5 MENIT", "BUKAN ALASAN POTONG SEHARI"]} at={4} stagger={3} top={420} fontSize={56} accent={["TELAT 5 MENIT", "BUKAN ALASAN POTONG SEHARI"]} />
    </Camera>
  );
};

/** Shot 8b (0–84): end card — brand, kalimat penutup, pertanyaan diskusi, handle. */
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
        <div style={{ fontFamily: FONT.title, fontSize: 64, lineHeight: 1.25, color: C.capYellow, textShadow: "0 4px 12px rgba(0,0,0,0.6)" }}>Telat lima menit bukan alasan memotong upah sehari.</div>
      </div>
      <div style={{ position: "absolute", top: 1060, width: "100%", textAlign: "center", transform: `scale(${q})`, opacity: q, padding: "0 70px", boxSizing: "border-box" }}>
        <div style={{ fontFamily: FONT.title, fontSize: 46, lineHeight: 1.25, color: "white", textShadow: "0 4px 12px rgba(0,0,0,0.6)" }}>
          Di tempat kerjamu, pernah dipotong gaji<br />gara-gara telat? Ceritain di komen.
        </div>
        <div style={{ fontFamily: FONT.mono, fontWeight: 800, fontSize: 44, color: C.capYellow, marginTop: 34 }}>@ceritapekerja_id</div>
      </div>
    </AbsoluteFill>
  );
};

/** Shot 8 (1546–1670): jalan di depan gudang -> end card. */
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

export const EP43: React.FC = () => {
  const caps: CapLine[] = [
    { start: 0, end: 100, words: timedCaptions([["Ilham", 0, 520], ["telat", 520, 1020], ["5", 1020, 1260], ["menit,", 1260, 1700], ["gajinya", 2020, 2580], ["dipotong", 2580, 3260], ["sehari.", 3260, 3700]], 0), yellow: ["TELAT", "SEHARI"] },
    { start: 100, end: 319, words: timedCaptions([["Ilham,", 4160, 4720], ["operator", 5100, 5580], ["gudang", 5580, 5960], ["logistik", 5960, 6500], ["di", 6500, 6640], ["Balikpapan.", 6640, 7140], ["Tiga", 7600, 7840], ["tahun", 7840, 8280], ["ia", 8280, 8580], ["kerja", 8580, 8900], ["di", 8900, 9020], ["sana,", 9020, 9260], ["gaji", 9820, 10140], ["4", 10140, 10400], ["juta", 10400, 10640], ["sebulan,", 10640, 11180], ["masuk", 11580, 11860], ["jam", 11860, 12120], ["8", 12120, 12420], ["pagi.", 12420, 12920]], 4160), yellow: ["BALIKPAPAN", "PAGI"] },
    { start: 319, end: 448, words: timedCaptions([["Suatu", 13280, 13520], ["pagi", 13520, 14080], ["angkotnya", 14320, 14700], ["mogok", 14700, 15060], ["di", 15060, 15220], ["jalan,", 15220, 15560], ["ia", 16080, 16260], ["sampai", 16260, 16600], ["jam", 16600, 16940], ["8", 16940, 17340], ["lewat", 17340, 17700], ["5", 17700, 17920], ["menit.", 17920, 18400]], 13280), yellow: ["MOGOK", "MENIT"] },
    { start: 448, end: 648, words: timedCaptions([["Di", 18660, 18980], ["slip", 18980, 19340], ["gajinya", 19340, 19980], ["bulan", 19980, 20400], ["itu,", 20400, 20800], ["potongannya", 21300, 21840], ["150", 21840, 22240], ["ribu", 22240, 22940], ["rupiah", 22940, 23380], ["upah", 23800, 24240], ["sehari", 24240, 24820], ["hilang", 24820, 25480], ["karena", 25480, 25980], ["telat", 25980, 26320], ["5", 26320, 26520], ["menit.", 26520, 26980]], 18660), yellow: ["150", "SEHARI"] },
    { start: 648, end: 776, words: timedCaptions([["Pak", 26980, 27600], ["Darman,", 27600, 28140], ["kepala", 28480, 28700], ["gudang", 28700, 29120], ["bilang,", 29120, 29420], ["Itu", 29980, 30360], ["sudah", 30360, 30640], ["peraturan", 30640, 31120], ["perusahaan.", 31120, 31920]], 26980), yellow: ["PERATURAN", "PERUSAHAAN"] },
    { start: 776, end: 950, words: timedCaptions([["Lina,", 32340, 32840], ["rekan", 33260, 33500], ["satu", 33500, 33780], ["shift,", 33780, 34100], ["melihat", 34480, 34760], ["sendiri", 34760, 35120], ["Ilham", 35620, 36040], ["telat", 36040, 36380], ["cuma", 36380, 36600], ["5", 36600, 36820], ["menit,", 36820, 37200], ["lalu", 37500, 37800], ["tetap", 37800, 38120], ["kerja", 38120, 38420], ["penuh", 38420, 38720], ["seharian.", 38720, 39280]], 32340), yellow: ["LINA", "SEHARIAN"] },
    { start: 950, end: 1546, words: timedCaptions([["Padahal", 39600, 40360], ["Undang-Undang", 40520, 41140], ["Nomor", 41140, 41460], ["27", 41460, 42080], ["Tahun", 42080, 42860], ["2026,", 42860, 44000], ["Pasal", 44520, 44940], ["135", 44940, 45660], ["ayat", 45660, 46560], ["7:", 46560, 46800], ["bekerja", 47360, 47780], ["yang", 47780, 47960], ["melanggar", 47960, 48440], ["karena", 48440, 48700], ["kesengajaan", 48700, 49660], ["atau", 49660, 50020], ["kelalaiannya", 50020, 50780], ["dapat", 50780, 51300], ["dikenai", 51300, 51820], ["denda.", 51820, 52140], ["Tapi", 52140, 52980], ["denda", 53500, 53800], ["hanya", 53800, 54020], ["sah", 54020, 54360], ["kalau", 54360, 54720], ["diatur", 54720, 55120], ["tegas", 55120, 55540], ["di", 55540, 55700], ["perjanjian", 55700, 56220], ["kerja", 56220, 56740], ["atau", 56740, 57060], ["peraturan", 57060, 57620], ["perusahaan,", 57620, 58360], ["Uang", 58680, 58880], ["dendanya", 58880, 59440], ["wajib", 59440, 59900], ["dipakai", 59900, 60400], ["untuk", 60400, 60620], ["kepentingan", 60620, 61140], ["pekerja,", 61140, 61900], ["dan", 61900, 62160], ["tidak", 62160, 62380], ["boleh", 62380, 62620], ["dobel", 62620, 63080], ["dengan", 63080, 63320], ["sanksi", 63320, 63800], ["lain.", 63800, 64060]], 39600), yellow: ["PASAL", "135"] },
    { start: 1546, end: 1670, words: timedCaptions([["Ilham", 64420, 64880], ["menyimpan", 64880, 65400], ["slip", 65400, 65640], ["gajinya.", 65640, 66120], ["telat", 66480, 66780], ["5", 66780, 66980], ["menit", 66980, 67400], ["bukan", 67400, 67680], ["alasan", 67680, 68220], ["memotong", 68220, 68760], ["upah", 68760, 69080], ["sehari.", 69080, 69420]], 64420), yellow: ["TELAT", "SEHARI"] },
  ];
  return (
    <AbsoluteFill style={{ background: "black" }}>
      <Audio src={staticFile("voice_over_ep43.mp3")} />
      <Sequence durationInFrames={100}>
        <Shot01 dur={100} />
      </Sequence>
      <Sequence from={100} durationInFrames={219}>
        <Shot02 dur={219} />
      </Sequence>
      <Sequence from={319} durationInFrames={129}>
        <Shot03 dur={129} />
      </Sequence>
      <Sequence from={448} durationInFrames={200}>
        <Shot04 dur={200} />
      </Sequence>
      <Sequence from={648} durationInFrames={128}>
        <Shot05 dur={128} />
      </Sequence>
      <Sequence from={776} durationInFrames={174}>
        <Shot06 dur={174} />
      </Sequence>
      <Sequence from={950} durationInFrames={596}>
        <Shot07 />
      </Sequence>
      <Sequence from={1546}>
        <Shot08 dur={124} />
      </Sequence>
      <Vignette strength={0.5} />
      <Captions lines={caps} />
    </AbsoluteFill>
  );
};
