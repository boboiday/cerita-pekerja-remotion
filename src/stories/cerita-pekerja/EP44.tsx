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
 * EP44 — "Kontrak Kerja Tak Pernah Dikasih Salinannya" (24 fps, 1080x1920, 69,032 detik).
 * Format >60 detik (naskah 141 kata; pace 0,49 dtk/kata). Herman, 27 th,
 * operator gudang logistik di Padang, 2 tahun kerja, gaji Rp3.900.000/
 * bulan. Tanda tangan PKWT 2x, salinannya tak pernah dikasih; HRD Pak
 * Sigit: "Nanti kalau butuh, minta saja." Selisih lembur di slip gaji
 * tak bisa dibuktikan tanpa salinan kontrak. Saksi Rosa, rekan satu
 * shift, melihat Herman tanda tangan dua kali — dua-duanya dibawa HRD.
 * Hukum: UU 27/2026 Pasal 77 ayat (3) — perjanjian kerja dibuat paling
 * sedikit 2 rangkap yang berkekuatan hukum sama; ayat (4) — pemberi
 * kerja wajib memberikan 1 rangkap kepada pekerja. SEMUA VERBATIM, cek
 * 7 Des 2026 ~08:30 WIB terhadap teks lengkap SALINAN UU 27/2026
 * (LN 2026 (179)) berlabel JDIH BPK + metadata JDIH BPK
 * peraturan.bpk.go.id/Details/359755 + 5 sumber independen — NO
 * MISMATCH. UU 27/2026 berlaku 28 Okt 2026 (mencabut UU 13/2003).
 * JUJUR SOAL HUKUM: "gaji Rp3.900.000", "selisih lembur" dan "2x tanda
 * tangan" adalah dramatisasi naratif, bukan bunyi pasal dan bukan fakta
 * kasus nyata; episode TIDAK mengklaim Herman menuntut atau menang di
 * pengadilan. Kartu hukum S06 TIDAK memuat klaim sanksi pidana — Pasal
 * 77 TIDAK mengatur pidana (tidak ada pasal sanksi yang merujuk Pasal 77).
 * VO: 69,032 dtk (public/voice_over_ep44.mp3), Sulafat, 3 chunk
 * gemini-2.5-flash-preview-tts, 0x 429, trim pause max 0,4 dtk +
 * atempo (lihat vo-chunk files). Kuota hari ini: EP43 sudah pakai 3 req
 * (slot 05:30); EP44 3 req.
 * Word timings dari words44.json (faster-whisper small, 136 kata
 * terdengar) — teks caption DIKOREKSI (bukan verbatim): "kedua" -> "dua",
 * "ketangannya." -> "ke"+"tangannya.", "jutaun" -> "tahun,", "dislip" ->
 * "di"+"slip", "satupun" -> "satu"+"pun", "shif," -> "shift,", "kali."
 * -> "kali", "Dan," -> "dan", "dua"+"-duanya" -> "dua-duanya",
 * "Padahal," -> "Padahal", "undang"+"-undang" -> "Undang-Undang",
 * "nomor" -> "Nomor", "tahun" -> "Tahun", "pasal" -> "Pasal", "3," ->
 * "3:", "perjenjian" -> "perjanjian", "Hayat" -> "Ayat", "4," -> "4:",
 * "tapi," -> "tapi", "hari," -> "hari", "ikuti" -> "ikut", "juga." ->
 * "juga?"; digit dipertahankan (pola EP38-EP43): "27", "3", "900",
 * "2026", "77". Total 137 kata terkoreksi = 141 token narasi minus 1
 * em dash minus 3 kompresi digit ("dua puluh tujuh"->"27",
 * "sembilan ratus"->"900").
 * 8 shot, batas frame dari word timing aktual:
 * 0/143/386/627/862/1046/1450/1568/1657.
 * GERAKAN (pola EP42/EP43, perintah Avenir 3 Des 18:38 WIB — "pake semua
 * skill motion yg lo punya"): motion-design (3 lapis gerak per shot,
 * easing directional, stagger, 1/3 rule) + stickman-motion (12 prinsip
 * Disney: idle napas, anticipation, follow-through, staging, arcs) +
 * stickman-video-director (3 beat per shot, match cut, gate 3 detik
 * pertama) + better-motion (ease-out enters, exit lebih pendek, stagger
 * 100ms, spring bounce 0) + explainer-video (pacing per beat: brisk
 * problem/stakes S01–S05, deliberate law S06, confident payoff
 * S07–S08; VO-first, caption sinkron dari timing yang sama) + gsap
 * (kurva easing: power2.out, back.out, sine.inOut — diterapkan via
 * spring/interpolate Remotion) + animated-svg (reveal progresif kartu
 * hukum) + remotion-elements/markup/multimedia/interactivity (building
 * blocks kit) + diagram-animation (S06 law card focus+context — item
 * aktif penuh, lain diredupkan; S03 laci menutup, S05 Rosa mengangguk) +
 * opus-prompts (referensi kinetic-type — kata muncul word-by-word
 * dengan spring ease-out-back mengikuti beat VO). rea-video TIDAK
 * DIPAKAI — untuk membedah video referensi, EP44 tidak punya video
 * referensi. YANG TIDAK DIPAKAI (alasan jelas):
 * claude-animated-shorts + inkbeat_shorts (3D, butuh GPU, gaya salah),
 * tgv-horor-twist-motion (tone horor salah), remotion-maps (tidak ada
 * shot peta). Setiap <Stick> dibungkus <Idle> — napas ±4px siklus 2
 * dtk (48 frame, sine easeInOut looping), miring ±1,2° di sekitar kaki;
 * latar ikut <BgDrift> berlawanan arah ±1px (parallax); kamera push-in
 * / tracking pelan tiap shot; KineticText pop spring (ease-out-back);
 * kartu hukum stagger 0/26/52; beat pose berubah di tengah S03 (Sigit
 * menutup laci), S04 (menunjuk slip) dan S07 (Herman menegakkan bahu);
 * S05 Rosa mengangguk (headTilt sine); S06 Herman menunjuk kartu
 * mengikuti narasi (pointY 0/1/2).
 * PERBAIKAN VISUAL EP44 (catatan kosmetik EP42): kartu nama dipindah ke
 * area atas frame (y 250) — bersih dari lengan karakter, jalur jalan,
 * dan properti (di EP43 kartu di y 1300 dilewati karakter saat berjalan);
 * laci S03 dibuat menutup di bawah zona big text; slip S04 di kiri,
 * Herman di kanan, tanpa overlap.
 * Karakter BARU (jangan pakai wajah Dedi/Rizky/Sari/Hadi/Rudi/Andi/
 * Fauzi/Intan/Lestari/Ardi/Fikri/Nina/Sugeng/Kirana/Tania/Anton/Ilham/
 * Lina/Darman): Herman (kemeja biru baja #2f5d8a + name tag HERMAN),
 * Pak Sigit (setelan slate #37415a + dasi biru + kacamata + name tag
 * SIGIT), Rosa (seragam mauve #7a4a6b + name tag ROSA). Gaya produksi
 * EP31–EP43 (kit Stick, chibi dikunci). Render: GitHub Actions.
 * Set: gudang logistik Padang (rak + kardus, digambar inline) + ruang
 * HRD (OfficeBg + lemari arsip + jam dinding) + depan gudang pagi.
 */

export const EP44_TOTAL = 1657; // 69,032 s @ 24 fps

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





/** Herman: operator gudang logistik — kemeja biru baja + name tag HERMAN. */
const HERMAN: Look = { body: "#2f5d8a", shortHair: "#1d1d1f", pants: "#2f3e5c", nameTag: "HERMAN" };

/** Pak Sigit: kepala HRD — setelan slate + dasi biru + kacamata + name tag SIGIT. */
const SIGIT: Look = { body: "#37415a", tie: "#28518b", shortHair: "#6b675f", glasses: true, pants: "#1d1d1f", nameTag: "SIGIT" };

/** Rosa: rekan satu shift — seragam mauve + name tag ROSA. */
const ROSA: Look = { body: "#7a4a6b", shortHair: "#3a2a1a", pants: "#1d1d1f", nameTag: "ROSA" };

/** Map kontrak (S01 dipegang Sigit, S03 masuk laci). Titik (0,0) = tengah map. */
const MapKontrak: React.FC = () => (
  <g>
    <rect x={-110} y={-80} width={220} height={160} rx={10} fill="#d8b45a" stroke={C.ink} strokeWidth={6} />
    <rect x={-110} y={-80} width={220} height={34} rx={10} fill="#c0241c" />
    <rect x={-90} y={-110} width={90} height={34} rx={8} fill="#d8b45a" stroke={C.ink} strokeWidth={5} />
    <rect x={-88} y={-30} width={176} height={86} fill="#fdf8ea" stroke={C.ink} strokeWidth={4} />
    <text x={0} y={-40} fontFamily={FONT.mono} fontWeight={800} fontSize={26} fill={C.ink} textAnchor="middle">KONTRAK</text>
    <text x={0} y={22} fontFamily={FONT.mono} fontWeight={700} fontSize={20} fill="#6b675f" textAnchor="middle">PKWT • 2 RANGKAP</text>
  </g>
);

/** Slip gaji Herman (S04 besar di tengah, S07/S08a dipegang). Titik (0,0) = tengah kertas. */
const SlipGaji: React.FC = () => (
  <g>
    <rect x={-190} y={-260} width={380} height={520} fill="#fdf8ea" stroke={C.ink} strokeWidth={6} />
    <rect x={-190} y={-260} width={380} height={56} fill="#28518b" />
    <text x={0} y={-220} fontFamily={FONT.mono} fontWeight={800} fontSize={30} fill="#fdf8ea" textAnchor="middle">SLIP GAJI</text>
    <text x={0} y={-162} fontFamily={FONT.mono} fontWeight={800} fontSize={26} fill={C.ink} textAnchor="middle">HERMAN</text>
    <text x={0} y={-130} fontFamily={FONT.mono} fontWeight={700} fontSize={20} fill="#6b675f" textAnchor="middle">OPERATOR GUDANG</text>
    <line x1={-160} y1={-104} x2={160} y2={-104} stroke={C.ink} strokeWidth={3} />
    <text x={-160} y={-58} fontFamily={FONT.mono} fontWeight={700} fontSize={24} fill={C.ink}>GAJI POKOK</text>
    <text x={160} y={-58} fontFamily={FONT.mono} fontWeight={800} fontSize={24} fill={C.ink} textAnchor="end">Rp3.900.000</text>
    <text x={-160} y={-6} fontFamily={FONT.mono} fontWeight={700} fontSize={24} fill={C.ink}>LEMBUR</text>
    <text x={160} y={-6} fontFamily={FONT.mono} fontWeight={800} fontSize={26} fill="#c0241c" textAnchor="end">Rp450.000</text>
    <ellipse cx={0} cy={-16} rx={178} ry={46} fill="none" stroke="#c0241c" strokeWidth={5} />
    <line x1={-160} y1={36} x2={160} y2={36} stroke={C.ink} strokeWidth={3} />
    <text x={-160} y={86} fontFamily={FONT.mono} fontWeight={700} fontSize={24} fill={C.ink}>DITERIMA</text>
    <text x={160} y={86} fontFamily={FONT.mono} fontWeight={800} fontSize={26} fill={C.ink} textAnchor="end">Rp4.350.000</text>
    <text x={0} y={150} fontFamily={FONT.mono} fontWeight={700} fontSize={20} fill="#c0241c" textAnchor="middle">LEMBUR TAK COCOK</text>
    <text x={0} y={182} fontFamily={FONT.mono} fontWeight={700} fontSize={20} fill="#6b675f" textAnchor="middle">— SELISIH? —</text>
  </g>
);

/** Lemari arsip HRD (S03). Titik (0,0) = tengah bawah lemari. Laci atas
 * ("drawer" prop) digeser terpisah oleh Shot03 saat ditutup. */
const FilingCabinet: React.FC<{ drawerDx?: number }> = ({ drawerDx = 0 }) => (
  <g>
    <rect x={-180} y={-880} width={360} height={880} fill="#7a7568" stroke={C.ink} strokeWidth={6} />
    <rect x={-180} y={-880} width={360} height={60} fill="#5c564a" stroke={C.ink} strokeWidth={5} />
    {/* laci tengah + bawah (statis) */}
    <rect x={-150} y={-560} width={300} height={240} rx={8} fill="#9a938a" stroke={C.ink} strokeWidth={5} />
    <rect x={-40} y={-452} width={80} height={18} rx={9} fill={C.ink} />
    <rect x={-150} y={-280} width={300} height={240} rx={8} fill="#9a938a" stroke={C.ink} strokeWidth={5} />
    <rect x={-40} y={-172} width={80} height={18} rx={9} fill={C.ink} />
    {/* laci atas (bergerak saat ditutup) */}
    <g transform={`translate(${drawerDx},0)`}>
      <rect x={-150} y={-840} width={300} height={240} rx={8} fill="#b8b0a0" stroke={C.ink} strokeWidth={5} />
      <rect x={-40} y={-732} width={80} height={18} rx={9} fill={C.ink} />
      <text x={0} y={-668} fontFamily={FONT.mono} fontWeight={800} fontSize={24} fill={C.ink} textAnchor="middle">KONTRAK</text>
    </g>
  </g>
);

/** Interior gudang logistik (S02/S04/S05): dinding krem, papan nama,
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
        <rect key={x} x={x} y={470 + (i % 2) * 10} width={64} height={90} rx={6} fill={["#c9a86a", "#2f5d8a", "#7a4a6b", "#28518b"][i]} stroke={C.ink} strokeWidth={4} />
      ))}
      {[80, 180, 280].map((x, i) => (
        <rect key={x} x={x} y={730} width={80} height={90} rx={6} fill={["#2f5d8a", "#c9a86a", "#7a4a6b"][i]} stroke={C.ink} strokeWidth={4} />
      ))}
      {[80, 170, 260, 340].map((x, i) => (
        <rect key={x} x={x} y={990} width={64} height={90} rx={6} fill={["#28518b", "#c9a86a", "#2f5d8a", "#7a4a6b"][i]} stroke={C.ink} strokeWidth={4} />
      ))}
    </g>
    {/* rak kanan: 3 tingkat + kardus */}
    <g>
      <rect x={660} y={560} width={360} height={20} fill="#4a3a32" stroke={C.ink} strokeWidth={5} />
      <rect x={660} y={820} width={360} height={20} fill="#4a3a32" stroke={C.ink} strokeWidth={5} />
      <rect x={660} y={1080} width={360} height={20} fill="#4a3a32" stroke={C.ink} strokeWidth={5} />
      {[680, 770, 860, 940].map((x, i) => (
        <rect key={x} x={x} y={470 + (i % 2) * 10} width={64} height={90} rx={6} fill={["#7a4a6b", "#c9a86a", "#28518b", "#2f5d8a"][i]} stroke={C.ink} strokeWidth={4} />
      ))}
      {[680, 780, 880].map((x, i) => (
        <rect key={x} x={x} y={730} width={80} height={90} rx={6} fill={["#c9a86a", "#2f5d8a", "#7a4a6b"][i]} stroke={C.ink} strokeWidth={4} />
      ))}
      {[680, 770, 860, 940].map((x, i) => (
        <rect key={x} x={x} y={990} width={64} height={90} rx={6} fill={["#2f5d8a", "#28518b", "#c9a86a", "#7a4a6b"][i]} stroke={C.ink} strokeWidth={4} />
      ))}
    </g>
    {/* kardus di lantai tengah */}
    <g transform="translate(540,1400)"><CardboardBox label="BARANG" /></g>
    {/* lantai beton */}
    <rect x={0} y={1400} width={1080} height={520} fill="#b8b0a0" />
    <rect x={0} y={1400} width={1080} height={14} fill="#8a877f" />
  </g>
);

/** Depan gudang pagi (S07/S08a): fasad + gerbang + papan nama. */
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

/** Kartu nama di gudang: "HERMAN — OPERATOR GUDANG • PADANG".
 * PERBAIKAN VISUAL EP44 (catatan kosmetik EP42): kartu nama dipindah ke
 * area atas frame (y 250), bersih dari lengan karakter, jalur jalan,
 * dan properti — di EP43 kartu di y 1300 dilewati karakter saat berjalan. */
const NameCard: React.FC<{ name?: string; role?: string }> = ({ name = "HERMAN", role = "OPERATOR GUDANG • PADANG" }) => (
  <g>
    <rect x={0} y={0} width={330} height={64} rx={8} fill="#fdf8ea" stroke={C.ink} strokeWidth={4} />
    <text x={165} y={28} fontFamily={FONT.mono} fontWeight={800} fontSize={26} fill={C.ink} textAnchor="middle">{name}</text>
    <text x={165} y={52} fontFamily={FONT.mono} fontWeight={700} fontSize={16} fill="#6b675f" textAnchor="middle">{role}</text>
  </g>
);

/** Shot 1 (0–143): ruang HRD. Pak Sigit (stern) membawa pergi map
 * kontrak; Herman (shocked) tangan kosong menatap map itu; big text hook. */
const Shot01: React.FC<{ dur: number }> = ({ dur }) => {
  return (
    <Camera dur={dur} move="push-in" amount={0.05} origin="50% 50%">
      <Canvas bg="#cfc4a8">
        <BgDrift phase={12}>
          <OfficeBg />
        </BgDrift>
        <rect x={0} y={1400} width={1080} height={520} fill="#7a7568" />
        <rect x={0} y={1400} width={1080} height={14} fill="#5c564a" />
        <Idle x={360}>
          <Stick
            x={360}
            floor={FLOOR}
            scale={1.0}
            look={HERMAN}
            pose={{ ...STAND, armF: [0.55, 0.85], armB: [0.2, 0.4], lean: 0.12, headTilt: 0.18 }}
            mood="shocked"
            lookAt={0.9}
          />
        </Idle>
        <Idle x={780} phase={24}>
          <Stick
            x={780}
            floor={FLOOR}
            scale={1.05}
            look={SIGIT}
            pose={{ ...STAND, armF: [0.55, 0.85], armB: [0.2, 0.1], lean: 0.02, headTilt: -0.04 }}
            mood="angry"
            lookAt={0.5}
            holdF={<g transform="translate(30,10) scale(0.7)"><MapKontrak /></g>}
          />
        </Idle>
      </Canvas>
      <KineticText words={["TANDA TANGAN 2X", "SALINAN 0"]} at={30} stagger={3} top={420} fontSize={56} accent={["TANDA TANGAN 2X", "SALINAN 0"]} />
    </Camera>
  );
};

/** Shot 2 (143–386): dalam gudang. Herman (determined) WALKING CYCLE
 * menyeberang gudang membawa kardus; kartu nama di atas (bersih dari
 * lengan/jalur jalan — perbaikan EP44); big text. */
const Shot02: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const x = interpolate(frame, [0, 243], [150, 880], { extrapolateRight: "clamp" });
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
          look={HERMAN}
          pose={walk((x - 150) / walkCycle(0.9, 0.95), 0.9)}
          mood="determined"
          lookAt={0.9}
          holdF={<g transform="translate(30,10) scale(0.55)"><CardboardBox label="BARANG" /></g>}
        />
        <g transform="translate(60,250)">
          <NameCard />
        </g>
      </Canvas>
      <KineticText words={["2 TAHUN KERJA", "GAJI 3,9 JT"]} at={60} stagger={3} top={420} fontSize={56} accent={["2 TAHUN KERJA", "GAJI 3,9 JT"]} />
    </Camera>
  );
};

/** Shot 3 (386–627): ruang HRD. Pak Sigit (stern) memasukkan map kontrak
 * ke laci lemari arsip lalu menutup laci (laci geser 60->0, frame 60-100;
 * map menghilang ke dalam laci); Herman menatap dari depan meja; big text. */
const Shot03: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const drawerDx = frame < 60 ? 60 : frame < 100 ? interpolate(frame, [60, 100], [60, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) : 0;
  const folderIn = frame < 40 ? 1 : frame < 80 ? interpolate(frame, [40, 80], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) : 0;
  const folderX = frame < 40 ? 660 : frame < 80 ? interpolate(frame, [40, 80], [660, 740], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) : 740;
  const pose = lerpPose(
    { ...STAND, armF: [1.2, 0.1], armB: [0.2, 0.1], lean: 0.06, headTilt: 0.05 },
    { ...STAND, armF: [0.3, 0.5], armB: [0.2, 0.1], lean: 0.02, headTilt: -0.04 },
    frame < 60 ? 0 : frame < 90 ? interpolate(frame, [60, 90], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) : 1,
  );
  return (
    <Camera dur={dur} move="push-in" amount={0.05} origin="50% 50%">
      <Canvas bg="#cfc4a8">
        <BgDrift phase={12}>
          <OfficeBg />
        </BgDrift>
        <g transform="translate(140,300)">
          <WallClock />
        </g>
        <rect x={0} y={1400} width={1080} height={520} fill="#7a7568" />
        <rect x={0} y={1400} width={1080} height={14} fill="#5c564a" />
        <g transform="translate(880,1400)">
          <FilingCabinet drawerDx={drawerDx} />
        </g>
        {folderIn > 0 ? (
          <g opacity={folderIn} transform={`translate(${folderX},720) scale(0.55)`}>
            <MapKontrak />
          </g>
        ) : null}
        <Idle x={280}>
          <Stick x={280} floor={FLOOR} scale={0.95} look={HERMAN} pose={{ ...STAND, armF: [0.3, 0.5], armB: [0.2, 0.4], lean: 0.1, headTilt: 0.15 }} mood="worried" lookAt={0.8} />
        </Idle>
        <Idle x={560} phase={24}>
          <Stick x={560} floor={FLOOR} scale={1.05} look={SIGIT} pose={pose} mood="angry" lookAt={0.5} />
        </Idle>
      </Canvas>
      <KineticText words={["DISIMPAN PERUSAHAAN"]} at={60} stagger={3} top={420} fontSize={56} accent={["DISIMPAN PERUSAHAAN"]} />
    </Camera>
  );
};

/** Shot 4 (627–862): meja gudang. Slip gaji besar di tengah, Herman
 * (worried) menunjuk angka lembur yang dilingkari merah; big text. */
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
          <Stick x={820} floor={FLOOR} scale={1.0} look={HERMAN} pose={pose} mood="worried" lookAt={0.3} />
        </Idle>
      </Canvas>
      <KineticText words={["SELISIH LEMBUR", "TAK ADA BUKTI"]} at={60} stagger={3} top={420} fontSize={56} accent={["SELISIH LEMBUR", "TAK ADA BUKTI"]} />
    </Camera>
  );
};

/** Shot 5 (862–1046): dalam gudang, shift pagi. Rosa (worried) bicara ke
 * Herman sambil mengangguk pelan; Herman tetap bekerja menata kardus
 * (walking pelan); kartu nama Rosa di atas (perbaikan EP44); big text. */
const Shot05: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const x = interpolate(frame, [0, 184], [150, 480], { extrapolateRight: "clamp" });
  const nod = Math.sin((frame / 48) * Math.PI * 2) * 0.1;
  return (
    <Camera dur={dur} move="tracking-right" amount={60} origin="50% 50%">
      <Canvas bg="#e8ddc8">
        <BgDrift phase={24}>
          <WarehouseBg />
        </BgDrift>
        <Idle x={780} phase={12}>
          <Stick x={780} floor={FLOOR} scale={0.95} look={ROSA} pose={{ ...STAND, armF: [1.2, 0.1], armB: [0.2, 0.3], lean: -0.02, headTilt: nod }} mood="worried" lookAt={1} />
        </Idle>
        <Stick
          x={x}
          floor={FLOOR}
          scale={0.95}
          look={HERMAN}
          pose={walk((x - 150) / walkCycle(0.9, 0.95), 0.9)}
          mood="determined"
          lookAt={0.9}
          holdF={<g transform="translate(30,10) scale(0.55)"><CardboardBox label="BARANG" /></g>}
        />
        <g transform="translate(690,250)">
          <NameCard name="ROSA" role="REKAN SATU SHIFT" />
        </g>
      </Canvas>
      <KineticText words={["ROSA MELIHAT", "2X TANDATANGAN"]} at={60} stagger={3} top={420} fontSize={56} accent={["ROSA MELIHAT", "2X TANDATANGAN"]} />
    </Camera>
  );
};

/** Item kartu hukum (diagram-animation: progressive reveal + focus +
 * context — item aktif penuh, yang lain diredupkan 0,45; dari frame 200
 * semua penuh. 3 item, stagger 0/26/52. TANPA sanksi pidana — Pasal 77
 * tidak mengatur pidana. */
const LawItem: React.FC<{ at: number; idx: number; children: React.ReactNode; big?: React.ReactNode }> = ({ at, idx, children, big }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (frame < at) return null;
  const s = spring({ frame: frame - at, fps, config: { stiffness: 300, damping: 14 } });
  const revealed = [0, 26, 52].filter((a) => frame >= a).length - 1;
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

/** Shot 6 (1046–1450): kartu hukum. Kamera STATIS — kartu harus stabil
 * dan terbaca. Dimensi EP34–EP43 (left 400, top 60, width 620, font 28);
 * reveal 0/26/52. Herman menunjuk kartu mengikuti narasi
 * (pointY 0 -> 1 di frame 200, -> 2 di frame 320). */
const Shot06: React.FC = () => {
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
            look={HERMAN}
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
        <div style={{ fontFamily: FONT.mono, fontWeight: 800, fontSize: 30, letterSpacing: 2, color: C.alertRed }}>UU 27/2026 PASAL 77</div>
        <div style={{ fontFamily: FONT.mono, fontWeight: 700, fontSize: 22, letterSpacing: 2, color: "#6b675f", marginTop: 6 }}>PERJANJIAN KERJA — 2 RANGKAP</div>
        <div style={{ height: 4, background: C.ink, marginTop: 12, opacity: 0.85 }} />
        <LawItem at={0} idx={0}>
          Perjanjian kerja dibuat paling sedikit 2 rangkap yang berkekuatan hukum sama
          <div style={{ fontSize: 22, color: "#6b675f", marginTop: 4 }}>(Pasal 77 ayat 3)</div>
        </LawItem>
        <LawItem at={26} idx={1}>
          Pemberi kerja WAJIB memberikan 1 rangkap kepada pekerja
          <div style={{ fontSize: 22, color: "#6b675f", marginTop: 4 }}>(Pasal 77 ayat 4)</div>
        </LawItem>
        <LawItem at={52} idx={2}>
          <span style={{ color: "#c0241c", fontWeight: 800 }}>ARTINYA: </span>
          Tanpa salinan, pekerja tak bisa membuktikan apa yang dulu disepakati.
        </LawItem>
      </div>
    </AbsoluteFill>
  );
};

/** Shot 7 (1450–1568): depan gudang pagi. Herman (determined -> hopeful)
 * berdiri tegak memegang slip gaji, bahu ditegakkan; big text. */
const Shot07: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const straighten = frame < 60 ? interpolate(frame, [0, 60], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) : 1;
  const pose = lerpPose(
    { ...STAND, armF: [0.55, 0.85], armB: [0.2, 0.4], lean: 0.12, headTilt: 0.1 },
    { ...STAND, armF: [0.55, 0.85], armB: [0.2, 0.4], lean: 0.02, headTilt: -0.02 },
    straighten,
  );
  return (
    <Camera dur={dur} move="tracking-left" amount={60} origin="50% 50%">
      <Canvas bg="#f7f1e3">
        <WarehouseGateBg />
        <Idle x={540}>
          <Stick
            x={540}
            floor={FLOOR}
            scale={1.0}
            look={HERMAN}
            pose={pose}
            mood="hopeful"
            lookAt={0.9}
            holdF={<g transform="translate(30,10) scale(0.5)"><SlipGaji /></g>}
          />
        </Idle>
      </Canvas>
      <KineticText words={["KONTRAK DITAHAN", "HAKMU IKUT DITAHAN"]} at={30} stagger={3} top={420} fontSize={56} accent={["KONTRAK DITAHAN", "HAKMU IKUT DITAHAN"]} />
    </Camera>
  );
};

/** Shot 8a (0–40): Herman + Rosa jalan di depan gudang, pagi terang.
 * Herman memegang slip gaji. */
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
            look={ROSA}
            pose={{ ...STAND, armF: [0.5, 0.4], armB: [0.2, 0.3], lean: -0.02, headTilt: 0.05 }}
            mood="hopeful"
            lookAt={0.5}
          />
        </Idle>
        <Stick
          x={x}
          floor={FLOOR}
          scale={0.95}
          look={HERMAN}
          pose={walk((x - 120) / walkCycle(0.9, 0.95), 0.9)}
          mood="hopeful"
          holdF={<g transform="translate(30,10) scale(0.5)"><SlipGaji /></g>}
        />
      </Canvas>
      <KineticText words={["KONTRAKMU PERNAH", "DITAHAN JUGA?"]} at={4} stagger={3} top={420} fontSize={56} accent={["KONTRAKMU PERNAH", "DITAHAN JUGA?"]} />
    </Camera>
  );
};

/** Shot 8b (0–49): end card — brand, kalimat penutup, pertanyaan diskusi,
 * handle. Pola fix EP42: font pertanyaan 46px + <br/> eksplisit +
 * boxSizing border-box supaya tidak terpotong di tepi frame. */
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
        <div style={{ fontFamily: FONT.title, fontSize: 64, lineHeight: 1.25, color: C.capYellow, textShadow: "0 4px 12px rgba(0,0,0,0.6)" }}>Kontrak yang ditahan, hakmu ikut ditahan.</div>
      </div>
      <div style={{ position: "absolute", top: 1060, width: "100%", textAlign: "center", transform: `scale(${q})`, opacity: q, padding: "0 70px", boxSizing: "border-box" }}>
        <div style={{ fontFamily: FONT.title, fontSize: 46, lineHeight: 1.25, color: "white", textShadow: "0 4px 12px rgba(0,0,0,0.6)" }}>
          Kontrakmu pernah ditahan juga?<br />Ceritain di komen.
        </div>
        <div style={{ fontFamily: FONT.mono, fontWeight: 800, fontSize: 44, color: C.capYellow, marginTop: 34 }}>@ceritapekerja_id</div>
      </div>
    </AbsoluteFill>
  );
};

/** Shot 8 (1568–1657): jalan di depan gudang -> end card. */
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

export const EP44: React.FC = () => {
  const caps: CapLine[] = [
    { start: 0, end: 143, words: timedCaptions([["Herman", 0, 380], ["tanda", 380, 900], ["tangan", 900, 1240], ["kontrak", 1240, 1660], ["dua", 1660, 2020], ["kali,", 2020, 2380], ["tapi", 2640, 3240], ["salinannya", 3240, 4040], ["tak", 4040, 4260], ["pernah", 4260, 4520], ["sampai", 4520, 4940], ["ke", 4940, 5300], ["tangannya.", 5300, 5660]], 0), yellow: ["TANDA", "SALINAN"] },
    { start: 143, end: 386, words: timedCaptions([["Herman,", 5960, 6500], ["27", 6960, 7420], ["tahun,", 7420, 8140], ["operator", 8140, 8820], ["gudang", 8820, 9360], ["logistik", 9360, 10020], ["di", 10020, 10200], ["Padang.", 10200, 10620], ["Dua", 10960, 11200], ["tahun", 11200, 11540], ["ia", 11540, 11800], ["kerja", 11800, 12140], ["di", 12140, 12260], ["sana,", 12260, 12500], ["gaji", 13040, 13320], ["3", 13320, 13640], ["juta", 13640, 14040], ["900", 14040, 14420], ["ribu", 14420, 15160], ["sebulan.", 15160, 15740]], 5960), yellow: ["PADANG", "GAJI"] },
    { start: 386, end: 627, words: timedCaptions([["Setiap", 16100, 16660], ["tanda", 16660, 16900], ["tangan,", 16900, 17680], ["HRD", 18020, 18480], ["bilang", 18480, 18800], ["kontraknya", 18800, 19500], ["disimpan", 19500, 19960], ["perusahaan.", 19960, 20880], ["Nanti", 21240, 21680], ["kalau", 21680, 21960], ["butuh,", 21960, 22520], ["minta", 22700, 23000], ["saja,", 23000, 23440], ["kata", 23960, 24140], ["Pak", 24140, 24360], ["Sigit,", 24360, 24820], ["kepala", 25180, 25440], ["HRD.", 25440, 26120]], 16100), yellow: ["HRD", "SIGIT"] },
    { start: 627, end: 862, words: timedCaptions([["Suatu", 26120, 26720], ["hari", 26720, 27160], ["ada", 27620, 27860], ["selisih", 27860, 28380], ["lembur", 28380, 28720], ["di", 28720, 28940], ["slip", 28940, 29160], ["gajinya", 29160, 29560], ["bulan", 29560, 29920], ["itu.", 29920, 30220], ["Herman", 30580, 30920], ["mau", 30920, 31220], ["membuktikan", 31220, 31800], ["hitungannya,", 31800, 32400], ["tapi", 32840, 33240], ["ia", 33640, 33780], ["tak", 33780, 33940], ["punya", 33940, 34180], ["satu", 34180, 34350], ["pun", 34350, 34520], ["salinan", 34520, 35100], ["kontrak.", 35100, 35500]], 26120), yellow: ["LEMBUR", "KONTRAK"] },
    { start: 862, end: 1046, words: timedCaptions([["Rosa,", 35900, 36240], ["rekan", 36880, 37140], ["satu", 37140, 37480], ["shift,", 37480, 37860], ["melihat", 38260, 38580], ["sendiri", 38580, 38920], ["Herman", 38920, 39380], ["tanda", 39380, 39720], ["tangan", 39720, 40080], ["dua", 40080, 40240], ["kali", 40240, 40540], ["dan", 40980, 41280], ["dua-duanya", 41640, 42240], ["dibawa", 42240, 42700], ["HRD.", 42700, 43300]], 35900), yellow: ["ROSA", "DUA-DUANYA"] },
    { start: 1046, end: 1450, words: timedCaptions([["Padahal", 43600, 44360], ["Undang-Undang", 44520, 45120], ["Nomor", 45120, 45440], ["27", 45440, 45980], ["Tahun", 45980, 46640], ["2026,", 46640, 47820], ["Pasal", 48260, 48680], ["77", 48680, 49180], ["ayat", 49180, 49860], ["3:", 49860, 50160], ["perjanjian", 50660, 51160], ["kerja", 51160, 51580], ["dibuat", 51580, 52040], ["paling", 52040, 52340], ["sedikit", 52340, 52780], ["dua", 52780, 53080], ["rangkap", 53080, 53560], ["yang", 53560, 53960], ["berkekuatan", 53960, 54560], ["hukum", 54560, 54960], ["sama.", 54960, 55240], ["Ayat", 55240, 56040], ["4:", 56040, 56360], ["pemberi", 56620, 57120], ["kerja", 57120, 57480], ["wajib", 57480, 57920], ["memberikan", 57920, 58380], ["satu", 58380, 58740], ["rangkap", 58740, 59200], ["kepada", 59200, 59460], ["pekerja.", 59460, 60400]], 43600), yellow: ["PASAL", "77"] },
    { start: 1450, end: 1568, words: timedCaptions([["Herman", 60420, 60780], ["menyimpan", 60780, 61420], ["slip", 61420, 61640], ["gajinya.", 61640, 62160], ["Kontrak", 62640, 62980], ["yang", 62980, 63100], ["ditahan,", 63100, 63600], ["hakmu", 63960, 64320], ["ikut", 64320, 64640], ["tahan.", 64640, 65060]], 60420), yellow: ["KONTRAK", "HAKMU"] },
    { start: 1568, end: 1657, words: timedCaptions([["Kontrakmu", 65340, 65980], ["pernah", 65980, 66200], ["ditahan", 66200, 66560], ["juga?", 66560, 66860], ["Cerita", 67440, 67840], ["di", 67840, 67980], ["kolom", 67980, 68220], ["komentar.", 68220, 68620]], 65340), yellow: ["KONTRAKMU", "KOMENTAR"] },
  ];
  return (
    <AbsoluteFill style={{ background: "black" }}>
      <Audio src={staticFile("voice_over_ep44.mp3")} />
      <Sequence durationInFrames={143}>
        <Shot01 dur={143} />
      </Sequence>
      <Sequence from={143} durationInFrames={243}>
        <Shot02 dur={243} />
      </Sequence>
      <Sequence from={386} durationInFrames={241}>
        <Shot03 dur={241} />
      </Sequence>
      <Sequence from={627} durationInFrames={235}>
        <Shot04 dur={235} />
      </Sequence>
      <Sequence from={862} durationInFrames={184}>
        <Shot05 dur={184} />
      </Sequence>
      <Sequence from={1046} durationInFrames={404}>
        <Shot06 dur={404} />
      </Sequence>
      <Sequence from={1450} durationInFrames={118}>
        <Shot07 dur={118} />
      </Sequence>
      <Sequence from={1568}>
        <Shot08 dur={89} />
      </Sequence>
      <Vignette strength={0.5} />
      <Captions lines={caps} />
    </AbsoluteFill>
  );
};
