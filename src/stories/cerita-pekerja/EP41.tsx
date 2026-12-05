import type { Caption } from "@remotion/captions";
import React from "react";
import { AbsoluteFill, Audio, Easing, interpolate, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Captions, type CapLine, Vignette } from "../../kit/Overlays";
import { lerpPose, SIT, STAND, Stick, StickDefs, walk, walkCycle, type Look, type Pose } from "../../kit/Stick";
import { C, FONT } from "../../kit/style";
import { Camera } from "../../kit/Camera";
import { KineticText } from "../../kit/KineticText";
import { CitySkylineBg } from "../../kit/Backgrounds";


/**
 * EP41 — "Izin Melayat, Gaji Dipotong" (24 fps, 1080x1920, 72,535 detik).
 * Format >60 detik (naskah 148 kata; pace 0,490 dtk/kata). Fikri, 28 th,
 * admin gudang ekspedisi di Pontianak, 4 tahun kerja, gaji Rp4.200.000/bulan.
 * Ayah Fikri meninggal Selasa pagi; Fikri izin 2 hari urus pemakaman;
 * Jumat gajian slip berkurang 2 hari; HRD Pak Sugeng: "Izin duka bukan
 * hak. Yang dibayar cuma yang masuk kerja." Saksi Nina, rekan satu gudang,
 * melihat Fikri menyerahkan surat keterangan kematian (lengkap dan asli).
 * Hukum: UU 27/2026 Pasal 149 ayat (1) — upah tidak dibayar bila tidak
 * bekerja; ayat (2) huruf c — pengecualian: tidak masuk karena suami/
 * istri/anak/menantu/orang tua/mertua/anggota keluarga serumah meninggal
 * dunia, pemberi kerja WAJIB membayar upah; ayat (4) huruf f — orang
 * tua/mertua/suami/istri/anak/menantu meninggal = 2 hari; huruf g —
 * keluarga serumah meninggal = 1 hari; huruf a — menikah = 3 hari;
 * Pasal 289 ayat (1) — tidak membayar upah per Pasal 149 ayat (2)
 * dipidana penjara paling lama 4 tahun dan/atau denda paling banyak
 * kategori IV; Pasal 298 — sanksi pidana tidak menghilangkan kewajiban
 * membayar hak/ganti kerugian. SEMUA VERBATIM, cek ulang JDIH 5 Des
 * 2026 ~09:05 WIB terhadap teks lengkap UU 27/2026 (SALINAN LN 2026
 * (179), TLN 7222, JDIH BPK peraturan.bpk.go.id/Details/359755) — NO
 * MISMATCH, termasuk Pasal 289 ayat (1) yang sebelumnya hanya dari
 * sumber sekunder (law firm) dan kini TERKONFIRMASI verbatim.
 * UU 27/2026 berlaku 28 Okt 2026 (mencabut UU 13/2003). JUJUR SOAL
 * HUKUM: "naik bus malam, sampai rumah menjelang subuh", "memandikan,
 * menyalatkan, mengantar ke pemakaman", "tanpa pernah telat sekalipun"
 * adalah dramatisasi naratif, bukan bunyi pasal dan bukan fakta kasus
 * nyata; episode TIDAK mengklaim Fikri menuntut atau menang di pengadilan.
 * VO: 72,535 dtk (public/voice_over_ep41.mp3), Sulafat, 3 chunk
 * gemini-2.5-flash-preview-tts, 0x 429, trim pause max 0,4 dtk +
 * atempo 1.1175. Kuota hari ini 3/10.
 * Word timings dari words41.json (faster-whisper small, 146 kata
 * terdengar) — teks caption DIKOREKSI (bukan verbatim): "jita" ->
 * "juta", "menyelatkan," -> "menyalatkan,", "kepemakaman" -> "ke"+
 * "pemakaman", "undang"+"-undang" -> "Undang-Undang"/"undang-undang.",
 * "Fikri" setelah "dipotong." -> "Fikri,", "hak," -> "hak." + "Yang",
 * "149," -> "149:", "dibayar." -> "dibayar" + "dua", "penuh," ->
 * "penuh." + "Yang", "kasihan," -> "kasihan"; digit dipertahankan
 * (pola EP38/EP39/EP40): "27", "2026", "149:". Total 145 kata
 * terkoreksi = 148 kata narasi minus 3 em dash (bukan token Whisper).
 * 8 shot, batas frame dari word timing aktual:
 * 0/111/341/476/700/920/1130/1553/1741.
 * GERAKAN (pola EP40, perintah Avenir 3 Des 18:38 WIB — "pake semua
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
 * DIPAKAI — untuk membedah video referensi, EP41 tidak punya video
 * referensi. YANG TIDAK DIPAKAI (alasan jelas):
 * claude-animated-shorts + inkbeat_shorts (3D, butuh GPU, gaya salah),
 * tgv-horor-twist-motion (tone horor salah), remotion-maps (tidak ada
 * shot peta). Setiap <Stick> dibungkus <Idle> — napas ±4px siklus 2
 * dtk (48 frame, sine easeInOut looping), miring ±1,2° di sekitar kaki;
 * latar ikut <BgDrift> berlawanan arah ±1px (parallax); kamera push-in
 * / tracking pelan tiap shot; KineticText pop spring (ease-out-back);
 * kartu hukum stagger 0/26/52/78/104; beat pose berubah di tengah S02
 * (lerpPose + ease-out) dan S04 (Fikri makin menunduk saat "menenangkan
 * ibunya"); S07 Fikri menunjuk kartu mengikuti narasi (pointY 0/1/2).
 * Karakter BARU (jangan pakai wajah Dedi/Rizky/Sari/Hadi/Rudi/Andi/
 * Fauzi/Intan/Lestari/Ardi): Fikri (kemeja biru + name tag FIKRI), Nina
 * (bun ungu + name tag NINA), Pak Sugeng (setelan navy + kacamata +
 * name tag SUGENG), Ibu (bun, tanpa name tag). Gaya produksi EP31–EP40
 * (kit Stick, chibi dikunci). Render: GitHub Actions.
 * Set: gudang ekspedisi Pontianak (rak + meja admin + terminal bus
 * malam + rumah duka + ruang HRD + gerbang).
 */

export const EP41_TOTAL = 1741; // 72,535 s @ 24 fps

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


/** Fikri: admin gudang ekspedisi — kemeja kerja biru + rambut pendek + name tag FIKRI. */
const FIKRI: Look = { body: "#3f6b9e", shortHair: "#1d1d1f", pants: "#2f3e5c", nameTag: "FIKRI" };

/** Nina: rekan satu gudang Fikri — baju ungu + bun + name tag NINA. */
const NINA: Look = { body: "#7a5a9e", bun: true, hair: "#1d1d1f", pants: "#1d1d1f", nameTag: "NINA" };

/** Pak Sugeng: HRD — setelan navy + kacamata + name tag SUGENG. */
const SUGENG: Look = { body: "#4a4a5e", shortHair: "#6b675f", glasses: true, pants: "#2f3e5c", nameTag: "SUGENG" };

/** Ibu Fikri: baju ungu tua + bun (tanpa name tag — figur minor). */
const IBU: Look = { body: "#8c6fae", bun: true, hair: "#5a5a5a", pants: "#1d1d1f" };

/** Slip gaji (S01/S05/S08a, dipegang Fikri). Titik (0,0) = tengah kertas. */
const SlipGaji: React.FC = () => (
  <g>
    <rect x={-60} y={-80} width={120} height={160} fill="#fdf8ea" stroke={C.ink} strokeWidth={5} />
    <rect x={-60} y={-80} width={120} height={36} fill="#c0241c" />
    <text x={0} y={-54} fontFamily={FONT.mono} fontWeight={800} fontSize={16} fill="#fdf8ea" textAnchor="middle">SLIP GAJI</text>
    <line x1={-44} y1={-28} x2={44} y2={-28} stroke={C.ink} strokeWidth={3} />
    <line x1={-44} y1={-6} x2={44} y2={-6} stroke={C.ink} strokeWidth={3} />
    <line x1={-44} y1={16} x2={20} y2={16} stroke={C.ink} strokeWidth={3} />
    <text x={0} y={58} fontFamily={FONT.mono} fontWeight={800} fontSize={22} fill="#c0241c" textAnchor="middle">-2 HARI</text>
  </g>
);

/** Surat keterangan kematian (S06, dipegang Fikri). Titik (0,0) = tengah kertas. */
const SuratKematian: React.FC = () => (
  <g>
    <rect x={-60} y={-80} width={120} height={160} fill="#fdf8ea" stroke={C.ink} strokeWidth={5} />
    <text x={0} y={-52} fontFamily={FONT.mono} fontWeight={800} fontSize={15} fill={C.ink} textAnchor="middle">SURAT</text>
    <text x={0} y={-30} fontFamily={FONT.mono} fontWeight={800} fontSize={15} fill={C.ink} textAnchor="middle">KEMATIAN</text>
    <line x1={-44} y1={-12} x2={44} y2={-12} stroke={C.ink} strokeWidth={3} />
    <line x1={-44} y1={10} x2={44} y2={10} stroke={C.ink} strokeWidth={3} />
    <line x1={-44} y1={32} x2={20} y2={32} stroke={C.ink} strokeWidth={3} />
    <circle cx={0} cy={58} r={16} fill="#c0241c" stroke={C.ink} strokeWidth={4} />
    <text x={0} y={64} fontFamily={FONT.mono} fontWeight={800} fontSize={14} fill="#fdf8ea" textAnchor="middle">✓</text>
  </g>
);

/** Bus malam (S03). Titik (0,0) = kiri bawah badan bus. */
const BusMalam: React.FC = () => (
  <g>
    <rect x={0} y={-150} width={420} height={150} rx={20} fill="#2f6db3" stroke={C.ink} strokeWidth={6} />
    <rect x={20} y={-130} width={90} height={60} rx={8} fill="#ffe9a8" stroke={C.ink} strokeWidth={4} />
    <rect x={130} y={-130} width={90} height={60} rx={8} fill="#ffe9a8" stroke={C.ink} strokeWidth={4} />
    <rect x={240} y={-130} width={90} height={60} rx={8} fill="#ffe9a8" stroke={C.ink} strokeWidth={4} />
    <rect x={350} y={-130} width={50} height={60} rx={8} fill="#bcd3e8" stroke={C.ink} strokeWidth={4} />
    <circle cx={80} cy={0} r={26} fill="#2f3e5c" stroke={C.ink} strokeWidth={5} />
    <circle cx={340} cy={0} r={26} fill="#2f3e5c" stroke={C.ink} strokeWidth={5} />
    <circle cx={410} cy={-70} r={16} fill="#ffe9a8" stroke={C.ink} strokeWidth={4} />
    <text x={210} y={-168} fontFamily={FONT.mono} fontWeight={800} fontSize={24} fill="#fdf8ea" textAnchor="middle">BUS MALAM</text>
  </g>
);

/** Keranda berbalut kain putih di atas dipan + 2 lilin (S04, rumah duka).
 * Titik (0,0) = tengah kain. Digambar hormat, tanpa detail grafis. */
const Keranda: React.FC = () => (
  <g>
    {/* dipan kayu */}
    <rect x={-170} y={60} width={340} height={28} fill="#7a5a3a" stroke={C.ink} strokeWidth={5} />
    <line x1={-140} y1={88} x2={-140} y2={140} stroke={C.ink} strokeWidth={6} />
    <line x1={140} y1={88} x2={140} y2={140} stroke={C.ink} strokeWidth={6} />
    {/* kain putih berbalut */}
    <rect x={-150} y={-60} width={300} height={120} rx={14} fill="#f2ede4" stroke={C.ink} strokeWidth={5} />
    <line x1={-150} y1={-20} x2={150} y2={-20} stroke="#d8cfc0" strokeWidth={4} />
    <line x1={-150} y1={20} x2={150} y2={20} stroke="#d8cfc0" strokeWidth={4} />
    <line x1={0} y1={-60} x2={0} y2={60} stroke="#d8cfc0" strokeWidth={4} />
    {/* lilin */}
    <rect x={-210} y={20} width={18} height={60} fill="#fdf8ea" stroke={C.ink} strokeWidth={4} />
    <circle cx={-201} cy={8} r={10} fill="#e2a748" stroke={C.ink} strokeWidth={3} />
    <rect x={192} y={20} width={18} height={60} fill="#fdf8ea" stroke={C.ink} strokeWidth={4} />
    <circle cx={201} cy={8} r={10} fill="#e2a748" stroke={C.ink} strokeWidth={3} />
  </g>
);

/** Meja kerja (S02/S05): meja panjang + tumpukan resi. */
const Desk: React.FC = () => (
  <g>
    <rect x={90} y={1230} width={900} height={170} fill="#8a6b45" stroke={C.ink} strokeWidth={6} />
    <rect x={90} y={1230} width={900} height={24} fill="#6b4f30" />
  </g>
);

/** Monitor komputer di atas meja (S02). Titik (0,0) = dasar monitor. */
const Monitor: React.FC = () => (
  <g>
    <rect x={-70} y={-120} width={140} height={100} rx={8} fill="#2f3e5c" stroke={C.ink} strokeWidth={5} />
    <rect x={-58} y={-108} width={116} height={76} rx={4} fill="#9fc4e8" />
    <text x={0} y={-62} fontFamily={FONT.mono} fontWeight={800} fontSize={18} fill="#2f3e5c" textAnchor="middle">RESI</text>
    <rect x={-12} y={-20} width={24} height={20} fill="#2f3e5c" stroke={C.ink} strokeWidth={4} />
    <rect x={-50} y={0} width={100} height={10} fill="#2f3e5c" stroke={C.ink} strokeWidth={4} />
  </g>
);

/** Tumpukan resi/kertas di atas meja (S02). Titik (0,0) = tengah tumpukan. */
const ResiStack: React.FC = () => (
  <g>
    <rect x={-70} y={-18} width={140} height={36} fill="#fdf8ea" stroke={C.ink} strokeWidth={4} transform="rotate(-4)" />
    <rect x={-70} y={-30} width={140} height={36} fill="#e8e0cc" stroke={C.ink} strokeWidth={4} transform="rotate(3)" />
    <rect x={-70} y={-42} width={140} height={36} fill="#fdf8ea" stroke={C.ink} strokeWidth={4} transform="rotate(-2)" />
  </g>
);

/** Gudang ekspedisi Pontianak (digambar inline): rak-rak tinggi + kotak paket + lampu gantung. */
const WarehouseBg: React.FC = () => (
  <g>
    <rect x={0} y={0} width={1080} height={1400} fill="#d8c9a8" />
    {/* rak kiri + kanan */}
    {[60, 780].map((rx) => (
      <g key={rx}>
        <rect x={rx} y={180} width={240} height={1220} fill="#8a6b45" stroke={C.ink} strokeWidth={5} />
        {[380, 620, 860, 1100].map((sy) => (
          <rect key={sy} x={rx} y={sy} width={240} height={16} fill="#6b4f30" />
        ))}
        {[260, 500, 740, 980, 1220].map((by) => (
          <g key={by}>
            <rect x={rx + 24} y={by} width={86} height={64} fill="#b98a4a" stroke={C.ink} strokeWidth={4} />
            <rect x={rx + 130} y={by} width={86} height={64} fill="#a87a3e" stroke={C.ink} strokeWidth={4} />
          </g>
        ))}
      </g>
    ))}
    {/* lampu gantung */}
    <line x1={540} y1={0} x2={540} y2={120} stroke={C.ink} strokeWidth={5} />
    <circle cx={540} cy={150} r={34} fill="#ffd98a" stroke={C.ink} strokeWidth={5} />
    <circle cx={540} cy={150} r={90} fill="#ffd98a" opacity={0.12} />
    {/* lantai */}
    <rect x={0} y={1400} width={1080} height={520} fill="#b9a888" />
    <rect x={0} y={1400} width={1080} height={14} fill="#8a7a5a" />
  </g>
);

/** Meja admin gudang (S02): jendela gudang + rak kecil + meja. */
const SortTableBg: React.FC = () => (
  <g>
    <rect x={0} y={0} width={1080} height={1400} fill="#e0d3b0" />
    {/* jendela gudang */}
    <rect x={80} y={120} width={300} height={220} fill="#bcd3e8" stroke={C.ink} strokeWidth={5} />
    <line x1={230} y1={120} x2={230} y2={340} stroke={C.ink} strokeWidth={4} />
    <line x1={80} y1={230} x2={380} y2={230} stroke={C.ink} strokeWidth={4} />
    {/* rak kecil kanan */}
    <rect x={820} y={140} width={180} height={420} fill="#8a6b45" stroke={C.ink} strokeWidth={5} />
    {[240, 340, 440].map((sy) => (
      <rect key={sy} x={820} y={sy} width={180} height={14} fill="#6b4f30" />
    ))}
    {[180, 280, 380, 480].map((by) => (
      <rect key={by} x={845} y={by} width={60} height={50} fill="#b98a4a" stroke={C.ink} strokeWidth={4} />
    ))}
    {/* meja */}
    <rect x={90} y={1230} width={900} height={170} fill="#8a6b45" stroke={C.ink} strokeWidth={6} />
    <rect x={90} y={1230} width={900} height={24} fill="#6b4f30" />
    {/* lantai */}
    <rect x={0} y={1400} width={1080} height={520} fill="#b9a888" />
    <rect x={0} y={1400} width={1080} height={14} fill="#8a7a5a" />
  </g>
);

/** Ruang HRD (S05): dinding + pintu kantor + papan pengumuman. */
const OfficeBg: React.FC = () => (
  <g>
    <rect x={0} y={0} width={1080} height={1400} fill="#cfc4a8" />
    {/* pintu kantor kiri */}
    <rect x={60} y={700} width={220} height={700} fill="#7a5a3a" stroke={C.ink} strokeWidth={6} />
    <rect x={80} y={730} width={180} height={300} fill="#8a6b45" stroke={C.ink} strokeWidth={4} />
    <circle cx={250} cy={1080} r={12} fill="#e2a748" stroke={C.ink} strokeWidth={4} />
    {/* papan pengumuman */}
    <rect x={820} y={180} width={200} height={280} fill="#fdf8ea" stroke={C.ink} strokeWidth={5} />
    <line x1={845} y1={230} x2={995} y2={230} stroke={C.ink} strokeWidth={4} />
    <line x1={845} y1={280} x2={995} y2={280} stroke={C.ink} strokeWidth={3} />
    <line x1={845} y1={330} x2={960} y2={330} stroke={C.ink} strokeWidth={3} />
    <text x={910} y={420} fontFamily={FONT.mono} fontWeight={800} fontSize={24} fill={C.ink} textAnchor="middle">JADWAL</text>
    {/* lantai */}
    <rect x={0} y={1400} width={1080} height={520} fill="#b3a893" />
    <rect x={0} y={1400} width={1080} height={14} fill="#8a7a5a" />
  </g>
);

/** Rumah duka (S04): dinding hangat gelap + jendela bulan + lantai kayu. */
const RumahDukaBg: React.FC = () => (
  <g>
    <rect x={0} y={0} width={1080} height={1400} fill="#6b5a4a" />
    {/* jendela + bulan */}
    <rect x={820} y={140} width={200} height={280} fill="#2f3e5c" stroke={C.ink} strokeWidth={5} />
    <circle cx={920} cy={240} r={44} fill="#ffe9a8" stroke={C.ink} strokeWidth={4} />
    <line x1={920} y1={140} x2={920} y2={420} stroke={C.ink} strokeWidth={4} />
    <line x1={820} y1={280} x2={1020} y2={280} stroke={C.ink} strokeWidth={4} />
    {/* bingkai foto di dinding kiri */}
    <rect x={80} y={180} width={160} height={200} fill="#fdf8ea" stroke={C.ink} strokeWidth={5} />
    <circle cx={160} cy={260} r={44} fill="#8c8c94" stroke={C.ink} strokeWidth={4} />
    <rect x={100} y={320} width={120} height={14} fill="#6b675f" />
    {/* lantai */}
    <rect x={0} y={1400} width={1080} height={520} fill="#4a3a32" />
    <rect x={0} y={1400} width={1080} height={14} fill="#2a2019" />
  </g>
);

/** Kartu nama di meja: "FIKRI — ADMIN GUDANG". */
const NameCard: React.FC<{ name?: string; role?: string }> = ({ name = "FIKRI", role = "ADMIN GUDANG" }) => (
  <g>
    <rect x={0} y={0} width={190} height={64} rx={8} fill="#fdf8ea" stroke={C.ink} strokeWidth={4} />
    <text x={95} y={28} fontFamily={FONT.mono} fontWeight={800} fontSize={26} fill={C.ink} textAnchor="middle">{name}</text>
    <text x={95} y={52} fontFamily={FONT.mono} fontWeight={700} fontSize={19} fill="#6b675f" textAnchor="middle">{role}</text>
  </g>
);

/** Shot 1 (0–111): depan gudang ekspedisi Pontianak, senja. Fikri
 * (worried) menatap slip gaji di tangannya; big text. */
const Shot01: React.FC<{ dur: number }> = ({ dur }) => {
  return (
    <Camera dur={dur} move="push-in" amount={0.05} origin="50% 50%">
      <Canvas bg="#e8d5b0">
        <BgDrift phase={12}>
          <CitySkylineBg variant="dusk" />
        </BgDrift>
        <Idle x={540}>
          <Stick x={540} floor={FLOOR} scale={1.0} look={FIKRI} pose={{ ...STAND, armF: [0.55, 0.85], armB: [0.2, 0.4], lean: 0.12, headTilt: 0.18 }} mood="worried" lookAt={0.9} holdF={<g transform="translate(30,10) scale(0.55)"><SlipGaji /></g>} />
        </Idle>
      </Canvas>
      <KineticText words={["PULANG MELAYAT", "GAJI DIPOTONG?"]} at={60} stagger={3} top={420} fontSize={56} accent={["PULANG MELAYAT", "GAJI DIPOTONG?"]} />
    </Camera>
  );
};

/** Shot 2 (111–341): meja admin gudang. Fikri (determined) bekerja di
 * meja — beat pose meraih resi di frame relatif 80–110 (lerpPose +
 * ease-out); monitor + tumpukan resi; kartu nama; big text. */
const Shot02: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const beat =
    frame < 80 ? 0 : frame < 95 ? interpolate(frame, [80, 95], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })
    : frame < 100 ? 1 : frame < 110 ? interpolate(frame, [100, 110], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) : 0;
  const pose = lerpPose(SIT, { ...SIT, armF: [0.9, 0.3], armB: [0.2, 0.3], lean: 0.2, headTilt: 0.08 }, beat);
  return (
    <Camera dur={dur} move="tracking-right" amount={120} origin="50% 50%">
      <Canvas bg="#e0d3b0">
        <BgDrift phase={12}>
          <SortTableBg />
        </BgDrift>
        {/* monitor + tumpukan resi di atas meja */}
        <g transform="translate(830,1230)"><Monitor /></g>
        <g transform="translate(240,1200)"><ResiStack /></g>
        <rect x={0} y={1400} width={1080} height={520} fill="#b9a888" />
        <rect x={0} y={1400} width={1080} height={14} fill="#8a7a5a" />
        <Idle x={540}>
          <Stick x={540} floor={FLOOR} scale={1.0} look={FIKRI} pose={pose} mood="determined" lookAt={0.9} />
        </Idle>
        <g transform="translate(300,1330)">
          <NameCard />
        </g>
      </Canvas>
      <KineticText words={["4 TAHUN KERJA", "GAJI RP4,2 JT"]} at={60} stagger={3} top={420} fontSize={56} accent={["4 TAHUN KERJA", "GAJI RP4,2 JT"]} />
    </Camera>
  );
};

/** Shot 3 (341–476): terminal bus malam. Fikri berjalan menuju bus
 * (walk pose, x 120 -> 600); bus malam parkir di kanan; big text. */
const Shot03: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const x = interpolate(frame, [0, 135], [120, 600], { extrapolateRight: "clamp" });
  return (
    <Camera dur={dur} move="tracking-right" amount={120} origin="50% 50%">
      <Canvas bg="#1e2436">
        <BgDrift phase={24}>
          <CitySkylineBg variant="night" />
        </BgDrift>
        <g transform="translate(640,1400)"><BusMalam /></g>
        <Stick
          x={x}
          floor={FLOOR}
          scale={0.95}
          look={FIKRI}
          pose={walk((x - 120) / walkCycle(0.9, 0.95), 0.9)}
          mood="sad"
        />
      </Canvas>
      <KineticText words={["AYAH MENINGGAL", "SELASA PAGI"]} at={60} stagger={3} top={420} fontSize={56} accent={["AYAH MENINGGAL", "SELASA PAGI"]} />
    </Camera>
  );
};

/** Shot 4 (476–700): rumah duka. Keranda berbalut kain putih di tengah;
 * Fikri menunduk di kiri, Ibu di kanan; big text. */
const Shot04: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const bow =
    frame < 185 ? 0 : frame < 200 ? interpolate(frame, [185, 200], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) : 1;
  const fikriPose = lerpPose(
    { ...STAND, armF: [0.3, 0.5], armB: [0.2, 0.4], lean: 0.15, headTilt: 0.2 },
    { ...STAND, armF: [0.3, 0.5], armB: [0.2, 0.4], lean: 0.28, headTilt: 0.32 },
    bow,
  );
  return (
    <Camera dur={dur} move="push-in" amount={0.05} origin="50% 50%">
      <Canvas bg="#6b5a4a">
        <BgDrift phase={12}>
          <RumahDukaBg />
        </BgDrift>
        <g transform="translate(540,1250)">
          <Keranda />
        </g>
        <rect x={0} y={1400} width={1080} height={520} fill="#4a3a32" />
        <rect x={0} y={1400} width={1080} height={14} fill="#2a2019" />
        <Idle x={300}>
          <Stick x={300} floor={FLOOR} scale={0.9} look={FIKRI} pose={fikriPose} mood="sad" lookAt={0.8} />
        </Idle>
        <Idle x={780} phase={24}>
          <Stick x={780} floor={FLOOR} scale={0.95} look={IBU} pose={{ ...STAND, armF: [0.3, 0.5], armB: [0.2, 0.4], lean: 0.1, headTilt: 0.15 }} mood="sad" lookAt={0.5} />
        </Idle>
      </Canvas>
      <KineticText words={["2 HARI", "URUS PEMAKAMAN"]} at={60} stagger={3} top={420} fontSize={56} accent={["2 HARI", "URUS PEMAKAMAN"]} />
    </Camera>
  );
};

/** Shot 5 (700–920): depan meja HRD. Pak Sugeng (angry) menunjuk slip
 * gaji di tangan Fikri (sad); bubble kutipan Sugeng muncul saat
 * "izin duka bukan hak" (rel 132); big text. */
const Shot05: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const bubble = frame < 132 ? 0 : spring({ frame: frame - 132, fps, config: { stiffness: 300, damping: 12 } });
  return (
    <Camera dur={dur} move="push-in" amount={0.05} origin="50% 50%">
      <Canvas bg="#cfc4a8">
        <BgDrift phase={12}>
          <OfficeBg />
        </BgDrift>
        <Desk />
        <rect x={0} y={1400} width={1080} height={520} fill="#b3a893" />
        <rect x={0} y={1400} width={1080} height={14} fill="#8a7a5a" />
        <Idle x={300}>
          <Stick x={300} floor={FLOOR} scale={0.9} look={FIKRI} pose={{ ...STAND, armF: [0.55, 0.85], armB: [0.2, 0.4], lean: 0.12, headTilt: 0.18 }} mood="sad" lookAt={0.8} holdF={<g transform="translate(30,10) scale(0.55)"><SlipGaji /></g>} />
        </Idle>
        <Idle x={720} phase={24}>
          <Stick x={720} floor={FLOOR} scale={1.05} look={SUGENG} pose={{ ...STAND, armF: [1.35, 0.12], armB: [0.2, 0.1], lean: 0.02, headTilt: -0.04 }} mood="angry" lookAt={0.5} />
        </Idle>
        {/* bubble kutipan Pak Sugeng */}
        {bubble > 0 ? (
          <g opacity={bubble} transform={`translate(790,630) scale(${Math.max(bubble, 0.01)}) translate(-790,-630)`}>
            <rect x={560} y={580} width={460} height={120} rx={18} fill="#fdf8ea" stroke={C.ink} strokeWidth={5} />
            <path d="M700,700 L730,790 L760,700 Z" fill="#fdf8ea" stroke={C.ink} strokeWidth={5} />
            <text x={790} y={632} fontFamily={FONT.mono} fontWeight={800} fontSize={34} fill={C.ink} textAnchor="middle">'Izin duka</text>
            <text x={790} y={676} fontFamily={FONT.mono} fontWeight={800} fontSize={34} fill="#c0241c" textAnchor="middle">bukan hak!'</text>
          </g>
        ) : null}
      </Canvas>
      <KineticText words={["IZIN DUKA =", "BUKAN HAK"]} at={60} stagger={3} top={420} fontSize={56} accent={["IZIN DUKA =", "BUKAN HAK"]} />
    </Camera>
  );
};

/** Shot 6 (920–1130): gudang. Nina (worried) menunjuk Fikri yang
 * menyerahkan surat keterangan kematian; kartu nama Nina; big text. */
const Shot06: React.FC<{ dur: number }> = ({ dur }) => {
  return (
    <Camera dur={dur} move="push-in" amount={0.05} origin="50% 50%">
      <Canvas bg="#d8c9a8">
        <BgDrift phase={24}>
          <WarehouseBg />
        </BgDrift>
        <rect x={0} y={1400} width={1080} height={520} fill="#b9a888" />
        <rect x={0} y={1400} width={1080} height={14} fill="#8a7a5a" />
        <Idle x={780} phase={12}>
          <Stick x={780} floor={FLOOR} scale={0.95} look={FIKRI} pose={{ ...STAND, armF: [0.55, 0.85], armB: [0.2, 0.4], lean: 0.1, headTilt: 0.12 }} mood="sad" lookAt={0.6} holdF={<g transform="translate(30,10) scale(0.55)"><SuratKematian /></g>} />
        </Idle>
        <Idle x={380}>
          <Stick x={380} floor={FLOOR} scale={0.95} look={NINA} pose={{ ...STAND, armF: [1.2, 0.1], armB: [0.2, 0.3], lean: -0.02, headTilt: 0.12 }} mood="worried" lookAt={1} />
        </Idle>
        <g transform="translate(300,1330)">
          <NameCard name="NINA" role="REKAN GUDANG" />
        </g>
      </Canvas>
      <KineticText words={["NINA MELIHAT", "SENDIRI"]} at={60} stagger={3} top={420} fontSize={56} accent={["NINA MELIHAT", "SENDIRI"]} />
    </Camera>
  );
};

/** Item kartu hukum (diagram-animation: progressive reveal + focus +
 * context — item aktif penuh, yang lain diredupkan 0,45; dari frame 200
 * semua penuh; saat kalimat sanksi (rel 329+) item 5 difokuskan). */
const LawItem: React.FC<{ at: number; idx: number; children: React.ReactNode; big?: React.ReactNode }> = ({ at, idx, children, big }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (frame < at) return null;
  const s = spring({ frame: frame - at, fps, config: { stiffness: 300, damping: 14 } });
  const revealed = [0, 26, 52, 78, 104].filter((a) => frame >= a).length - 1;
  const dim = frame < 200 ? idx !== revealed : frame >= 329 ? idx !== 4 : false;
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

/** Shot 7 (1130–1553): kartu hukum. Kamera STATIS — kartu harus stabil
 * dan terbaca. Dimensi EP34–EP40 (left 400, top 60, width 620, font 28);
 * reveal 0/26/52/78/104. Fikri menunjuk kartu mengikuti narasi
 * (pointY 0 -> 1 di frame 200, -> 2 di frame 329 saat "Yang melanggar"
 * dibacakan). */
const Shot07: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const cardIn = frame < 4 ? 0 : spring({ frame: frame - 4, fps, config: { stiffness: 240, damping: 14 } });
  const pointY = frame < 200 ? 0 : frame < 329 ? 1 : 2;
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
            look={FIKRI}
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
        <div style={{ fontFamily: FONT.mono, fontWeight: 800, fontSize: 30, letterSpacing: 2, color: C.alertRed }}>UU 27/2026 PASAL 149 + 289</div>
        <div style={{ fontFamily: FONT.mono, fontWeight: 700, fontSize: 22, letterSpacing: 2, color: "#6b675f", marginTop: 6 }}>IZIN DUKA DIBAYAR</div>
        <div style={{ height: 4, background: C.ink, marginTop: 12, opacity: 0.85 }} />
        <LawItem at={0} idx={0}>
          Orang tua meninggal = 2 hari dibayar
          <div style={{ fontSize: 22, color: "#6b675f", marginTop: 4 }}>(Pasal 149 ayat 4 • orang tua meninggal)</div>
        </LawItem>
        <LawItem at={26} idx={1}>
          Suami/istri/anak/menantu = 2 hari
          <div style={{ fontSize: 22, color: "#6b675f", marginTop: 4 }}>(Pasal 149 ayat 4 • keluarga inti)</div>
        </LawItem>
        <LawItem at={52} idx={2}>
          Keluarga serumah meninggal = 1 hari
          <div style={{ fontSize: 22, color: "#6b675f", marginTop: 4 }}>(Pasal 149 ayat 4 • serumah)</div>
        </LawItem>
        <LawItem at={78} idx={3}>
          Menikah = 3 hari dibayar
          <div style={{ fontSize: 22, color: "#6b675f", marginTop: 4 }}>(Pasal 149 ayat 4 • menikah)</div>
        </LawItem>
        <LawItem at={104} idx={4}>
          Langgar = pidana max 4 tahun
          <div style={{ fontSize: 22, color: "#6b675f", marginTop: 4 }}>(Pasal 289 ayat 1 • + denda kategori IV)</div>
        </LawItem>
      </div>
    </AbsoluteFill>
  );
};

/** Shot 8a (0–40): Fikri jalan di depan gerbang gudang ekspedisi
 * Pontianak, siang terang. Nina berdiri di gerbang (napas Idle). Truk
 * kecil di latar. */
const Shot08a: React.FC = () => {
  const frame = useCurrentFrame();
  const x = interpolate(frame, [0, 40], [120, 700], { extrapolateRight: "clamp" });
  return (
    <Camera dur={40} move="push-in" amount={0.03} origin="50% 50%">
      <Canvas bg="#f7f1e3">
        <CitySkylineBg variant="day" />
        <g>
          {/* truk kecil di latar */}
          <g transform="translate(150,790) scale(0.5)">
            <rect x={0} y={0} width={140} height={60} fill="#5a7a9e" stroke={C.ink} strokeWidth={6} />
            <rect x={140} y={14} width={60} height={46} fill="#7a9ec2" stroke={C.ink} strokeWidth={6} />
            <circle cx={40} cy={66} r={16} fill="#2f3e5c" stroke={C.ink} strokeWidth={5} />
            <circle cx={120} cy={66} r={16} fill="#2f3e5c" stroke={C.ink} strokeWidth={5} />
            <circle cx={175} cy={66} r={16} fill="#2f3e5c" stroke={C.ink} strokeWidth={5} />
          </g>
          <g transform="translate(760,810) scale(0.45)">
            <rect x={0} y={0} width={140} height={60} fill="#8a6b45" stroke={C.ink} strokeWidth={6} />
            <rect x={140} y={14} width={60} height={46} fill="#a8875e" stroke={C.ink} strokeWidth={6} />
            <circle cx={40} cy={66} r={16} fill="#2f3e5c" stroke={C.ink} strokeWidth={5} />
            <circle cx={120} cy={66} r={16} fill="#2f3e5c" stroke={C.ink} strokeWidth={5} />
            <circle cx={175} cy={66} r={16} fill="#2f3e5c" stroke={C.ink} strokeWidth={5} />
          </g>
          {/* gerbang gudang ekspedisi */}
          <rect x={90} y={980} width={900} height={420} fill="#d8cfc0" stroke={C.ink} strokeWidth={6} />
          <line x1={540} y1={980} x2={540} y2={1400} stroke={C.ink} strokeWidth={5} />
          <line x1={90} y1={1190} x2={990} y2={1190} stroke={C.ink} strokeWidth={5} />
          <rect x={90} y={920} width={900} height={60} rx={8} fill="#c0241c" stroke={C.ink} strokeWidth={5} />
          <text x={540} y={962} fontFamily={FONT.mono} fontWeight={800} fontSize={26} fill="#fdf8ea" textAnchor="middle">GUDANG EKSPEDISI PONTIANAK</text>
          {[140, 260, 380, 680, 800, 920].map((gx) => (
            <line key={gx} x1={gx} y1={1000} x2={gx} y2={1400} stroke={C.ink} strokeWidth={5} />
          ))}
        </g>
        <Idle x={880} phase={12}>
          <Stick
            x={880}
            floor={FLOOR}
            scale={0.95}
            look={NINA}
            pose={{ ...STAND, armF: [0.5, 0.4], armB: [0.2, 0.3], lean: -0.02, headTilt: 0.05 }}
            mood="hopeful"
            lookAt={0.5}
          />
        </Idle>
        <Stick
          x={x}
          floor={FLOOR}
          scale={0.95}
          look={FIKRI}
          pose={walk((x - 120) / walkCycle(0.9, 0.95), 0.9)}
          mood="hopeful"
          holdF={<g transform="translate(30,10) scale(0.5)"><SlipGaji /></g>}
        />
      </Canvas>
    </Camera>
  );
};

/** Shot 8b (0–148): end card — brand, kalimat penutup, pertanyaan diskusi, handle. */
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
        <div style={{ fontFamily: FONT.title, fontSize: 64, lineHeight: 1.25, color: C.capYellow, textShadow: "0 4px 12px rgba(0,0,0,0.6)" }}>Izin duka bukan belas kasihan.</div>
      </div>
      <div style={{ position: "absolute", top: 1060, width: "100%", textAlign: "center", transform: `scale(${q})`, opacity: q, padding: "0 70px" }}>
        <div style={{ fontFamily: FONT.title, fontSize: 62, lineHeight: 1.2, color: "white", textShadow: "0 4px 12px rgba(0,0,0,0.6)" }}>
          Di tempat kerjamu, izin dukamu dibayar nggak? Ceritain di komen.
        </div>
        <div style={{ fontFamily: FONT.mono, fontWeight: 800, fontSize: 44, color: C.capYellow, marginTop: 34 }}>@ceritapekerja_id</div>
      </div>
    </AbsoluteFill>
  );
};

/** Shot 8 (1553–1741): jalan di depan gerbang -> end card. */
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

export const EP41: React.FC = () => {
  const caps: CapLine[] = [
    { start: 0, end: 111, words: timedCaptions([["Fikri", 0, 680], ["pulang", 680, 1200], ["melayat", 1200, 1760], ["ayahnya.", 1760, 2320], ["Gajinya", 2840, 3300], ["tetap", 3300, 3720], ["dipotong.", 3720, 4240]], 0), yellow: ["MELAYAT", "DIPOTONG"] },
    { start: 111, end: 341, words: timedCaptions([["Fikri,", 4640, 5100], ["admin", 5100, 5440], ["gudang", 5440, 5920], ["ekspedisi", 5920, 6540], ["di", 6540, 6680], ["Pontianak.", 6680, 7220], ["Empat", 7560, 7860], ["tahun", 7860, 8220], ["ia", 8220, 8480], ["kerja", 8480, 8820], ["di", 8820, 8960], ["sana,", 8960, 9200], ["gaji", 9760, 10080], ["empat", 10080, 10420], ["juta", 10420, 10720], ["dua", 10720, 10920], ["ratus", 10920, 11200], ["ribu", 11200, 11480], ["sebulan,", 11480, 11980], ["tanpa", 12260, 12680], ["pernah", 12680, 12920], ["telat", 12920, 13260], ["sekalipun.", 13260, 13780]], 4640), yellow: ["PONTIANAK", "SEKALIPUN"] },
    { start: 341, end: 476, words: timedCaptions([["Selasa", 14220, 14640], ["pagi,", 14640, 15140], ["ayahnya", 15500, 15900], ["meninggal.", 15900, 16360], ["Fikri", 16880, 17220], ["naik", 17220, 17460], ["bus", 17460, 17660], ["malam", 17660, 18120], ["sampai", 18120, 18660], ["rumah", 18660, 19040], ["menjelang", 19040, 19440], ["subuh.", 19440, 19820]], 14220), yellow: ["MENINGGAL", "SUBUH"] },
    { start: 476, end: 700, words: timedCaptions([["Dua", 19820, 20440], ["hari", 20440, 20900], ["ia", 20900, 21420], ["mengurus", 21420, 21920], ["pemakaman", 21920, 22400], ["ayahnya,", 22400, 23000], ["memandikan,", 23620, 24260], ["menyalatkan,", 24720, 25440], ["mengantar", 25880, 26360], ["ke", 26360, 26710], ["pemakaman", 26710, 27060], ["sambil", 27060, 27900], ["menenangkan", 27900, 28400], ["ibunya.", 28400, 28780]], 19820), yellow: ["PEMAKAMAN", "IBUNYA"] },
    { start: 700, end: 920, words: timedCaptions([["Jumat", 29180, 29620], ["gajian,", 29620, 30120], ["slipnya", 30660, 31040], ["berkurang", 31040, 31540], ["dua", 31540, 31700], ["hari.", 31700, 32080], ["Pak", 32520, 32700], ["Sugeng", 32700, 33020], ["dari", 33020, 33240], ["HRD", 33240, 33760], ["bilang,", 33760, 34060], ["izin", 34700, 34960], ["duka", 34960, 35280], ["bukan", 35280, 35500], ["hak.", 35500, 35880], ["Yang", 36360, 36460], ["dibayar", 36460, 36960], ["cuma", 36960, 37180], ["yang", 37180, 37360], ["masuk", 37360, 37560], ["kerja.", 37560, 37980]], 29180), yellow: ["SLIPNYA", "BUKAN"] },
    { start: 920, end: 1130, words: timedCaptions([["Nina,", 38340, 38700], ["rekan", 39040, 39320], ["satu", 39320, 39600], ["gudang", 39600, 39880], ["Fikri,", 39880, 40260], ["melihat", 40700, 41020], ["sendiri", 41020, 41340], ["Fikri", 41340, 41880], ["menyerahkan", 41880, 42460], ["surat", 42460, 42720], ["keterangan", 42720, 43120], ["kematian", 43120, 43560], ["ayahnya", 43560, 44120], ["ke", 44120, 44280], ["HRD,", 44280, 44860], ["padahal", 45160, 45720], ["suratnya", 45720, 46180], ["lengkap", 46180, 46560], ["dan", 46560, 46720], ["asli.", 46720, 47100]], 38340), yellow: ["SURAT", "ASLI"] },
    { start: 1130, end: 1553, words: timedCaptions([["Padahal,", 47100, 48320], ["Undang-Undang", 48480, 49140], ["nomor", 49140, 49460], ["27", 49460, 49880], ["tahun", 49880, 50660], ["2026", 50660, 51780], ["pasal", 51780, 52620], ["149:", 52620, 53940], ["pekerja", 54400, 54980], ["yang", 54980, 55160], ["tidak", 55160, 55340], ["masuk", 55340, 55680], ["karena", 55680, 55960], ["orang", 55960, 56260], ["tua", 56260, 56460], ["meninggal", 56460, 56860], ["dunia,", 56860, 57300], ["upahnya", 57720, 58100], ["tetap", 58100, 58440], ["wajib", 58440, 58760], ["dibayar", 58760, 59220], ["dua", 59760, 59960], ["hari", 59960, 60180], ["penuh.", 60180, 60480], ["Yang", 60820, 61040], ["melanggar", 61040, 61560], ["bisa", 61560, 62100], ["dipidana", 62100, 62640], ["sampai", 62640, 63120], ["empat", 63120, 63540], ["tahun.", 63540, 63780]], 47100), yellow: ["PASAL", "149"] },
    { start: 1553, end: 1741, words: timedCaptions([["Fikri", 64700, 65120], ["menyimpan", 65120, 65520], ["slip", 65520, 65760], ["gaji", 65760, 66140], ["dan", 66140, 66460], ["surat", 66460, 66820], ["kematiannya.", 66820, 67440], ["Izin", 68240, 68600], ["duka", 68600, 68920], ["bukan", 68920, 69200], ["belas", 69200, 69540], ["kasihan", 69540, 69960], ["itu", 70380, 70620], ["hakmu", 70620, 71060], ["yang", 71060, 71300], ["diatur", 71300, 71680], ["undang-undang.", 71680, 72320]], 64700), yellow: ["BELAS", "HAKMU"] },
  ];
  return (
    <AbsoluteFill style={{ background: "black" }}>
      <Audio src={staticFile("voice_over_ep41.mp3")} />
      <Sequence durationInFrames={111}>
        <Shot01 dur={111} />
      </Sequence>
      <Sequence from={111} durationInFrames={230}>
        <Shot02 dur={230} />
      </Sequence>
      <Sequence from={341} durationInFrames={135}>
        <Shot03 dur={135} />
      </Sequence>
      <Sequence from={476} durationInFrames={224}>
        <Shot04 dur={224} />
      </Sequence>
      <Sequence from={700} durationInFrames={220}>
        <Shot05 dur={220} />
      </Sequence>
      <Sequence from={920} durationInFrames={210}>
        <Shot06 dur={210} />
      </Sequence>
      <Sequence from={1130} durationInFrames={423}>
        <Shot07 />
      </Sequence>
      <Sequence from={1553}>
        <Shot08 dur={188} />
      </Sequence>
      <Vignette strength={0.5} />
      <Captions lines={caps} />
    </AbsoluteFill>
  );
};
