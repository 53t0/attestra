import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import * as THREE from "three";
import { useI18n } from "@/client/lib/i18n";
import { useTheme } from "@/client/lib/theme";

type DocKind = "id_card" | "diploma" | "transcript";

function buildDocumentTexture(kind: DocKind, isDark: boolean): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 640;
  canvas.height = 420;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return new THREE.CanvasTexture(canvas);
  }

  const paper = isDark ? "#0f172a" : "#ffffff";
  const ink = isDark ? "#e2e8f0" : "#0f172a";
  const muted = isDark ? "#475569" : "#cbd5e1";
  const subtle = isDark ? "#1e293b" : "#f1f5f9";
  const teal = "#0f766e";
  const emerald = "#10b981";
  const amber = "#f59e0b";

  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = isDark ? "#334155" : "#cbd5e1";
  ctx.lineWidth = 6;
  ctx.strokeRect(10, 10, canvas.width - 20, canvas.height - 20);

  if (kind === "id_card") {
    // Top civic header bar
    ctx.fillStyle = teal;
    ctx.fillRect(24, 24, canvas.width - 48, 54);

    ctx.fillStyle = "#ffffff";
    ctx.font = "700 20px sans-serif";
    ctx.fillText("IDENTITY CARD  •  VERIFIED RECORD", 44, 58);

    // Portrait frame on left
    ctx.fillStyle = subtle;
    ctx.fillRect(40, 104, 148, 186);
    ctx.strokeStyle = muted;
    ctx.lineWidth = 3;
    ctx.strokeRect(40, 104, 148, 186);

    // Silhouette head + shoulders inside portrait
    ctx.fillStyle = isDark ? "#64748b" : "#94a3b8";
    ctx.beginPath();
    ctx.arc(114, 162, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(114, 266, 54, Math.PI, 0);
    ctx.fill();

    // Highlighted Name bounding box
    ctx.fillStyle = isDark ? "rgba(16,185,129,0.16)" : "rgba(16,185,129,0.12)";
    ctx.fillRect(214, 104, 382, 54);
    ctx.strokeStyle = emerald;
    ctx.lineWidth = 3;
    ctx.strokeRect(214, 104, 382, 54);

    ctx.fillStyle = ink;
    ctx.font = "700 21px sans-serif";
    ctx.fillText("ELENA VANCE", 230, 139);

    // Structured ID lines
    ctx.fillStyle = muted;
    ctx.fillRect(216, 178, 250, 16);
    ctx.fillRect(216, 208, 310, 14);
    ctx.fillRect(216, 236, 210, 14);
    ctx.fillRect(216, 264, 276, 14);

    // Security chip & MRZ bottom lines
    ctx.fillStyle = amber;
    ctx.fillRect(520, 238, 66, 48);
    ctx.fillStyle = subtle;
    ctx.fillRect(40, 326, canvas.width - 80, 16);
    ctx.fillRect(40, 354, canvas.width - 120, 16);
  } else if (kind === "diploma") {
    // Ornamental inner border
    ctx.strokeStyle = teal;
    ctx.lineWidth = 3;
    ctx.strokeRect(28, 28, canvas.width - 56, canvas.height - 56);

    // Crest emblem at top center
    ctx.fillStyle = teal;
    ctx.beginPath();
    ctx.arc(320, 80, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(320, 80, 11, 0, Math.PI * 2);
    ctx.fill();

    // Centered diploma lines
    ctx.fillStyle = muted;
    ctx.fillRect(190, 124, 260, 14);

    // Highlighted graduate name + degree box
    ctx.fillStyle = isDark ? "rgba(16,185,129,0.16)" : "rgba(16,185,129,0.12)";
    ctx.fillRect(136, 154, 368, 86);
    ctx.strokeStyle = emerald;
    ctx.lineWidth = 3;
    ctx.strokeRect(136, 154, 368, 86);

    ctx.fillStyle = ink;
    ctx.font = "700 22px serif";
    ctx.fillText("ELENA VANCE, B.Sc.", 212, 188);
    ctx.font = "600 17px sans-serif";
    ctx.fillStyle = teal;
    ctx.fillText("Computer Science  •  First Class", 188, 220);

    ctx.fillStyle = muted;
    ctx.fillRect(160, 262, 320, 12);
    ctx.fillRect(200, 286, 240, 12);

    // Official rosette seal + signature bar
    ctx.fillStyle = emerald;
    ctx.beginPath();
    ctx.arc(132, 338, 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = ink;
    ctx.fillRect(408, 344, 156, 3);
    ctx.fillStyle = muted;
    ctx.fillRect(428, 356, 116, 10);
  } else {
    // Transcript header
    ctx.fillStyle = subtle;
    ctx.fillRect(32, 30, canvas.width - 64, 48);
    ctx.fillStyle = ink;
    ctx.font = "700 19px sans-serif";
    ctx.fillText("ACADEMIC TRANSCRIPT", 48, 61);

    // Course table rows
    for (let r = 0; r < 5; r++) {
      const y = 100 + r * 36;
      ctx.fillStyle = r % 2 === 0 ? subtle : paper;
      ctx.fillRect(36, y, canvas.width - 72, 28);
      ctx.fillStyle = muted;
      ctx.fillRect(48, y + 8, 92, 12);
      ctx.fillRect(162, y + 8, 250, 12);
      ctx.fillStyle = teal;
      ctx.fillRect(524, y + 7, 52, 14);
    }

    // Highlighted GPA callout footer
    ctx.fillStyle = isDark ? "rgba(16,185,129,0.2)" : "rgba(16,185,129,0.14)";
    ctx.fillRect(334, 306, 268, 66);
    ctx.strokeStyle = emerald;
    ctx.lineWidth = 3;
    ctx.strokeRect(334, 306, 268, 66);

    ctx.fillStyle = ink;
    ctx.font = "700 24px sans-serif";
    ctx.fillText("GPA: 3.62 / 4.00", 362, 348);

    ctx.fillStyle = muted;
    ctx.fillRect(44, 322, 220, 14);
    ctx.fillRect(44, 348, 170, 14);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

export function DocumentMeshCanvas() {
  const containerRef = useRef<HTMLDivElement>(null);
  const { theme } = useTheme();
  const { locale } = useI18n();
  const en = locale === "en";

  const [paused, setPaused] = useState(false);
  const pausedRef = useRef(false);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const isDark = theme === "dark";
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    const scene = new THREE.Scene();

    const width = container.clientWidth || 500;
    const height = container.clientHeight || 420;

    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 100);
    camera.position.set(0, 0.65, 6.4);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    container.appendChild(renderer.domElement);

    const ambient = new THREE.AmbientLight(0xffffff, isDark ? 1.5 : 1.75);
    scene.add(ambient);
    const keyLight = new THREE.DirectionalLight(0x14b8a6, 1.4);
    keyLight.position.set(4, 7, 5);
    scene.add(keyLight);
    const fillLight = new THREE.DirectionalLight(0x94a3b8, 0.8);
    fillLight.position.set(-4, -2, 4);
    scene.add(fillLight);

    const rootGroup = new THREE.Group();
    rootGroup.rotation.set(0.32, -0.36, 0);
    scene.add(rootGroup);

    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.Material[] = [];
    const textures: THREE.Texture[] = [];

    const sheetSpecs: Array<{
      kind: DocKind;
      y: number;
      w: number;
      h: number;
      edge: number;
      offsetX: number;
    }> = [
      { kind: "id_card", y: 0.86, w: 2.55, h: 1.66, edge: 0x10b981, offsetX: -0.1 },
      { kind: "diploma", y: 0.0, w: 2.75, h: 1.82, edge: 0x0f766e, offsetX: 0.06 },
      { kind: "transcript", y: -0.86, w: 2.9, h: 1.94, edge: 0x0d9488, offsetX: -0.04 },
    ];

    const sheets: THREE.Group[] = [];
    const sideColor = isDark ? 0x1e293b : 0xe2e8f0;

    for (const spec of sheetSpecs) {
      const sheetGroup = new THREE.Group();
      sheetGroup.position.set(spec.offsetX, spec.y, 0);

      const tex = buildDocumentTexture(spec.kind, isDark);
      textures.push(tex);

      const boxGeo = new THREE.BoxGeometry(spec.w, 0.04, spec.h);
      const sideMat = new THREE.MeshStandardMaterial({
        color: sideColor,
        roughness: 0.5,
      });
      const topMat = new THREE.MeshStandardMaterial({
        map: tex,
        roughness: 0.35,
        metalness: 0.02,
      });
      const meshMats = [sideMat, sideMat, topMat, sideMat, sideMat, sideMat];
      const mesh = new THREE.Mesh(boxGeo, meshMats);
      sheetGroup.add(mesh);

      const edgesGeo = new THREE.EdgesGeometry(boxGeo);
      const edgesMat = new THREE.LineBasicMaterial({
        color: spec.edge,
        transparent: true,
        opacity: 0.85,
      });
      const edges = new THREE.LineSegments(edgesGeo, edgesMat);
      sheetGroup.add(edges);

      geometries.push(boxGeo, edgesGeo);
      materials.push(sideMat, topMat, edgesMat);

      rootGroup.add(sheetGroup);
      sheets.push(sheetGroup);
    }

    // Vertical cross-check beams linking extracted fields across the 3 documents
    const beamOffsets = [
      [-0.55, -0.18],
      [0.62, 0.24],
    ];
    for (const [bx, bz] of beamOffsets) {
      const cylGeo = new THREE.CylinderGeometry(0.014, 0.014, 1.76, 12);
      const cylMat = new THREE.MeshBasicMaterial({
        color: 0x10b981,
        transparent: true,
        opacity: 0.45,
      });
      const beam = new THREE.Mesh(cylGeo, cylMat);
      beam.position.set(bx, 0, bz);
      rootGroup.add(beam);

      const nodeGeo = new THREE.SphereGeometry(0.055, 14, 14);
      const nodeMat = new THREE.MeshBasicMaterial({ color: 0x10b981 });
      for (const sy of [0.88, 0.02, -0.84]) {
        const node = new THREE.Mesh(nodeGeo, nodeMat);
        node.position.set(bx, sy, bz);
        rootGroup.add(node);
      }
      geometries.push(cylGeo, nodeGeo);
      materials.push(cylMat, nodeMat);
    }

    // Sweeping horizontal verification scanner plane
    const scanGeo = new THREE.PlaneGeometry(3.35, 2.35);
    const scanMat = new THREE.MeshBasicMaterial({
      color: 0x14b8a6,
      transparent: true,
      opacity: isDark ? 0.16 : 0.12,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const scanPlane = new THREE.Mesh(scanGeo, scanMat);
    scanPlane.rotation.x = Math.PI / 2;
    rootGroup.add(scanPlane);

    const scanEdgeGeo = new THREE.EdgesGeometry(scanGeo);
    const scanEdgeMat = new THREE.LineBasicMaterial({
      color: 0x0d9488,
      transparent: true,
      opacity: 0.9,
    });
    const scanEdge = new THREE.LineSegments(scanEdgeGeo, scanEdgeMat);
    scanPlane.add(scanEdge);
    geometries.push(scanGeo, scanEdgeGeo);
    materials.push(scanMat, scanEdgeMat);

    let targetRotX = 0.32;
    let targetRotY = -0.36;

    const handlePointerMove = (e: PointerEvent) => {
      if (pausedRef.current || reducedMotion) return;
      const rect = container.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      targetRotY = -0.36 + nx * 0.24;
      targetRotX = 0.32 + ny * 0.15;
    };

    container.addEventListener("pointermove", handlePointerMove);

    const resizeObserver = new ResizeObserver(() => {
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (!w || !h) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    let rafId = 0;
    let elapsed = 0;
    let lastTime = performance.now();

    const animate = (now: number) => {
      const dt = (now - lastTime) / 1000;
      lastTime = now;

      if (!reducedMotion && !pausedRef.current) {
        elapsed += dt;
        scanPlane.position.y = Math.sin(elapsed * 1.1) * 1.02;
        sheets.forEach((s, idx) => {
          s.position.y =
            sheetSpecs[idx].y + Math.sin(elapsed * 0.85 + idx * 0.9) * 0.035;
        });
        rootGroup.rotation.y +=
          (targetRotY + Math.sin(elapsed * 0.25) * 0.07 - rootGroup.rotation.y) *
          0.06;
        rootGroup.rotation.x += (targetRotX - rootGroup.rotation.x) * 0.06;
      }

      renderer.render(scene, camera);
      rafId = requestAnimationFrame(animate);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      container.removeEventListener("pointermove", handlePointerMove);
      textures.forEach((t) => t.dispose());
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [theme]);

  return (
    <div className="relative">
      <div
        ref={containerRef}
        aria-hidden="true"
        className="h-[340px] sm:h-[400px] w-full"
      />
      <button
        type="button"
        onClick={() => setPaused((p) => !p)}
        aria-pressed={paused}
        aria-label={
          paused
            ? en
              ? "Resume 3D document scan animation"
              : "Lanjutkan animasi pemindaian 3D"
            : en
              ? "Pause 3D document scan animation"
              : "Jeda animasi pemindaian 3D"
        }
        className="absolute bottom-2.5 right-2.5 inline-flex min-h-[44px] items-center gap-1.5 rounded-md border border-slate-200 bg-white/90 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-white dark:border-slate-700 dark:bg-slate-900/90 dark:text-slate-200 dark:hover:bg-slate-800"
      >
        {paused ? (
          <Play aria-hidden="true" className="h-3 w-3" />
        ) : (
          <Pause aria-hidden="true" className="h-3 w-3" />
        )}
        <span>{paused ? (en ? "Play" : "Putar") : en ? "Pause" : "Jeda"}</span>
      </button>
    </div>
  );
}
