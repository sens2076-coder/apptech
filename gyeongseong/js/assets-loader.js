// 경성 독립투사 3D — 에셋 오버라이드 로더 (드롭인 .glb / .ogg 지원)
//
// 기본 빌드는 절차적 리그(rigs.js)와 Web Audio 합성(audio.js)만으로 동작하며
// 어떤 네트워크 요청도 하지 않습니다.
//
// 나중에 외부 DCC/생성 파이프라인 결과물을 끼워 넣으려면:
//   1) index.html에서 <script>window.GYEONGSEONG_ASSETS = { manifest: 'assets/manifest.json' };</script>
//      를 script type="module" 앞에 추가하거나, URL에 ?assets=1 을 붙입니다.
//   2) assets/manifest.json 예시:
//      {
//        "models": {
//          "hero":   "assets/models/hero.glb",      // Mixamo/TRELLIS/Blender 리깅 캐릭터
//          "guard":  "assets/models/guard.glb",
//          "bossA":  "assets/models/boss_guard.glb",
//          "bossB":  "assets/models/boss_military.glb",
//          "sedan":  "assets/models/sedan.glb",
//          "patrol": "assets/models/patrol.glb",
//          "tram":   "assets/models/tram.glb"
//        },
//        "audio": {
//          "rain":   "assets/audio/rain.ogg",       // Sonniss / MOSS 생성 음원
//          "slash1": "assets/audio/slash1.ogg",
//          "slash2": "assets/audio/slash2.ogg",
//          "slash3": "assets/audio/slash3.ogg",
//          "gun":    "assets/audio/gun.ogg",
//          "crate":  "assets/audio/crate.ogg",
//          "thud":   "assets/audio/thud.ogg",
//          "bell":   "assets/audio/bell.ogg",
//          "engine": "assets/audio/engine_loop.ogg"
//        }
//      }
//   3) 슬롯별로 파일이 없으면 조용히 절차적 버전으로 폴백합니다(게임 중단 없음).
//
// 이 환경(계정·로컬 GPU·Blender GUI 없음)에서는 TRELLIS/Higgsfield/Mixamo/Sonniss/MOSS
// 에셋을 생성·다운로드하지 않았고, 로더는 이 드롭인 경로만 제공합니다.

export class AssetsLoader {
  constructor(THREE) {
    this.THREE = THREE;
    this.models = {};
    this.audio = {};
    this.manifest = null;
    this.enabled = false;
    this.errors = [];
  }

  async init() {
    if (typeof window === 'undefined') return;
    const cfg = window.GYEONGSEONG_ASSETS;
    let useAssets = !!cfg;
    try { if (!useAssets && new URLSearchParams(location.search).has('assets')) useAssets = true; } catch (e) {}
    if (!useAssets) return;
    const url = (cfg && cfg.manifest) || 'assets/manifest.json';
    try {
      const res = await fetch(url);
      if (!res.ok) return;
      this.manifest = await res.json();
    } catch (e) { this.errors.push('manifest: ' + e.message); return; }

    const m = (this.manifest && this.manifest.models) || {};
    const slots = Object.keys(m);
    if (slots.length) {
      try {
        const GLTFLoader = await this._loadGltfLoader();
        const loader = new GLTFLoader();
        await Promise.all(slots.map((slot) => new Promise((resolve) => {
          loader.load(m[slot], (gltf) => { this.models[slot] = gltf.scene || gltf.scenes[0]; resolve(); },
            undefined, (err) => { this.errors.push(slot + ': ' + (err && err.message ? err.message : 'load error')); resolve(); });
        })));
      } catch (e) { this.errors.push('GLTFLoader: ' + e.message); }
    }
    const a = (this.manifest && this.manifest.audio) || {};
    Object.keys(a).forEach((k) => { this.audio[k] = a[k]; });
    this.enabled = true;
  }

  async _loadGltfLoader() {
    // three 0.170 예제 GLTFLoader (importmap의 'three'로 해석됨). 로더가 실제로 필요할 때만 내려받는다.
    const mod = await import('https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/loaders/GLTFLoader.js');
    return mod.GLTFLoader;
  }

  // 슬롯에 .glb가 있으면 복제본을, 없으면 null을 돌려준다. 호출부는 null이면 절차적 리그를 그대로 사용.
  model(slot) {
    const src = this.models[slot];
    if (!src) return null;
    const inst = src.clone(true);
    inst.traverse(function (o) { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    return inst;
  }

  audioUrl(slot) { return this.audio[slot] || null; }

  status() {
    return { enabled: this.enabled, models: Object.keys(this.models), audio: Object.keys(this.audio), errors: this.errors.slice() };
  }
}
