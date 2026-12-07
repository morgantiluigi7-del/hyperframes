import type { ChronoEngine } from "../core/ChronoEngine";
import type { AtmosphereEffectType, CameraMode, CameraPresetType, LightType } from "../core/types";
import { ATMOSPHERE_PRESETS } from "../presets/AtmospherePresets";
import { buildCameraPresetTracks, CAMERA_PRESETS } from "../presets/CameraPresets";
import { LIGHTING_PRESETS } from "../presets/LightingPresets";
import { nextId } from "../scene/ScenarioBuilder";

type RightTab = "object" | "camera" | "lighting" | "atmosphere";

const EFFECT_LABELS: Record<AtmosphereEffectType, string> = {
  fog: "Niebla Volumétrica",
  dust: "Polvo Ambiental",
  smoke: "Humo",
  rain: "Lluvia",
  snow: "Nieve",
  particles: "Partículas / Brasas",
  light_rays: "Rayos de Luz",
  clouds: "Nubes en Movimiento",
  leaves: "Hojas / Elementos",
  wind: "Viento",
  atmospheric_blur: "Desenfoque Atmosférico",
  film_grain: "Grano Cinematográfico",
  vignette: "Viñeta Atmosférica",
};

export class InspectorPanel {
  private container: HTMLElement;
  private engine: ChronoEngine;
  private activeTab: RightTab = "object";
  private presetDuration = 12;
  private presetSpeed = 1;
  private onChanged: () => void;

  constructor(container: HTMLElement, engine: ChronoEngine, onChanged: () => void) {
    this.container = container;
    this.engine = engine;
    this.onChanged = onChanged;
    this.render();
  }

  render(): void {
    this.container.innerHTML = "";

    const tabBar = document.createElement("div");
    tabBar.className = "tab-bar";
    const tabs: Array<{ id: RightTab; label: string }> = [
      { id: "object", label: "Objeto/Capa" },
      { id: "camera", label: "Cámara" },
      { id: "lighting", label: "Luces" },
      { id: "atmosphere", label: "Atmósfera" },
    ];
    tabs.forEach((t) => {
      const btn = document.createElement("button");
      btn.className = `tab-btn ${this.activeTab === t.id ? "active" : ""}`;
      btn.textContent = t.label;
      btn.onclick = () => {
        this.activeTab = t.id;
        this.render();
      };
      tabBar.appendChild(btn);
    });

    const scroll = document.createElement("div");
    scroll.className = "panel-scroll";

    if (this.activeTab === "object") this.renderObjectOrLayerTab(scroll);
    else if (this.activeTab === "camera") this.renderCameraTab(scroll);
    else if (this.activeTab === "lighting") this.renderLightingTab(scroll);
    else this.renderAtmosphereTab(scroll);

    this.container.append(tabBar, scroll);
  }

  private addNumericField(
    parent: HTMLElement,
    label: string,
    value: number,
    step: number,
    onChange: (val: number) => void,
    onKeyframe?: () => void,
  ): void {
    const row = document.createElement("div");
    row.className = onKeyframe ? "field-row-3" : "field-row";
    const lbl = document.createElement("span");
    lbl.className = "field-label";
    lbl.textContent = label;

    const input = document.createElement("input");
    input.type = "number";
    input.step = String(step);
    input.value = String(Number(value.toFixed(2)));
    input.onchange = () => {
      onChange(Number(input.value));
      this.engine.applySceneFrame(0, true);
      this.engine.recordSnapshot(`Editar ${label}`);
      this.onChanged();
    };

    row.append(lbl, input);
    if (onKeyframe) {
      const kfBtn = document.createElement("button");
      kfBtn.className = "btn btn-sm";
      kfBtn.title = `Añadir Keyframe para ${label}`;
      kfBtn.textContent = "◆";
      kfBtn.onclick = onKeyframe;
      row.appendChild(kfBtn);
    }
    parent.appendChild(row);
  }

  private renderObjectOrLayerTab(root: HTMLElement): void {
    const scene = this.engine.activeScene;
    const objId = this.engine.selection.objectId;
    const obj = objId ? scene.objects.find((o) => o.id === objId) : undefined;

    if (obj) {
      const card = document.createElement("div");
      card.className = "section-card";
      card.innerHTML = `
        <div class="section-title">
          <span>Objeto: ${obj.name}</span>
          <button class="btn btn-sm btn-danger" id="obj-del">Eliminar</button>
        </div>
      `;
      card.querySelector("#obj-del")!.addEventListener("click", () => {
        this.engine.sceneManager.deleteObject(obj.id);
        this.engine.selectObject(null);
        this.engine.applySceneFrame(0, true);
        this.engine.recordSnapshot(`Eliminar ${obj.name}`);
        this.onChanged();
        this.render();
      });

      const addKf = (prop: string, val: number) => {
        this.engine.timeline.upsertKeyframe(
          scene,
          "object",
          obj.id,
          prop,
          this.engine.clock.currentTime,
          val,
        );
        this.engine.recordSnapshot(`Keyframe ${obj.name}.${prop}`);
      };

      this.addNumericField(
        card,
        "Posición X",
        obj.x,
        5,
        (v) => (obj.x = v),
        () => addKf("x", obj.x),
      );
      this.addNumericField(
        card,
        "Posición Y",
        obj.y,
        5,
        (v) => (obj.y = v),
        () => addKf("y", obj.y),
      );
      this.addNumericField(
        card,
        "Profundidad Z",
        obj.z,
        5,
        (v) => (obj.z = v),
        () => addKf("z", obj.z),
      );
      this.addNumericField(
        card,
        "Escala X",
        obj.scaleX,
        0.05,
        (v) => (obj.scaleX = v),
        () => addKf("scaleX", obj.scaleX),
      );
      this.addNumericField(
        card,
        "Escala Y",
        obj.scaleY,
        0.05,
        (v) => (obj.scaleY = v),
        () => addKf("scaleY", obj.scaleY),
      );
      this.addNumericField(
        card,
        "Rotación",
        obj.rotation,
        0.05,
        (v) => (obj.rotation = v),
        () => addKf("rotation", obj.rotation),
      );
      this.addNumericField(
        card,
        "Opacidad",
        obj.opacity,
        0.05,
        (v) => (obj.opacity = Math.max(0, Math.min(1, v))),
        () => addKf("opacity", obj.opacity),
      );
      this.addNumericField(
        card,
        "Desenfoque",
        obj.blur,
        0.5,
        (v) => (obj.blur = Math.max(0, v)),
        () => addKf("blur", obj.blur),
      );

      // Layer reassign
      const layerRow = document.createElement("div");
      layerRow.className = "field-row";
      layerRow.innerHTML = `<span class="field-label">Capa</span>`;
      const layerSel = document.createElement("select");
      scene.layers.forEach((l) => {
        const opt = document.createElement("option");
        opt.value = l.id;
        opt.textContent = l.name;
        opt.selected = l.id === obj.layerId;
        layerSel.appendChild(opt);
      });
      layerSel.onchange = () => {
        obj.layerId = layerSel.value;
        this.engine.applySceneFrame(0, true);
        this.engine.recordSnapshot("Mover de Capa");
        this.onChanged();
      };
      layerRow.appendChild(layerSel);
      card.appendChild(layerRow);

      // Tint
      const tintRow = document.createElement("div");
      tintRow.className = "field-row";
      tintRow.innerHTML = `<span class="field-label">Tinte Color</span><input type="color" value="${obj.tint}" />`;
      tintRow.querySelector("input")!.onchange = (e) => {
        obj.tint = (e.target as HTMLInputElement).value;
        this.engine.applySceneFrame(0, true);
        this.engine.recordSnapshot("Cambiar Tinte");
      };
      card.appendChild(tintRow);

      // Replace Asset
      const replaceRow = document.createElement("div");
      replaceRow.className = "field-row";
      replaceRow.innerHTML = `<span class="field-label">Sustituir Asset</span>`;
      const repSel = document.createElement("select");
      repSel.innerHTML = `<option value="">-- Elegir reemplazo --</option>`;
      this.engine.assetManager.getAll().forEach((a) => {
        const opt = document.createElement("option");
        opt.value = a.id;
        opt.textContent = a.name;
        repSel.appendChild(opt);
      });
      repSel.onchange = () => {
        const asset = this.engine.assetManager.getById(repSel.value);
        if (asset) {
          this.engine.sceneManager.replaceObjectAsset(obj.id, asset);
          this.engine.applySceneFrame(0, true);
          this.engine.recordSnapshot(`Sustituir con ${asset.name}`);
          this.onChanged();
          this.render();
        }
      };
      replaceRow.appendChild(repSel);
      card.appendChild(replaceRow);

      root.appendChild(card);
      return;
    }

    const layerId = this.engine.selection.layerId ?? scene.layers[0]?.id;
    const layer = scene.layers.find((l) => l.id === layerId);
    if (layer) {
      const card = document.createElement("div");
      card.className = "section-card";
      card.innerHTML = `<div class="section-title">Capa: ${layer.name}</div>`;
      const addKf = (prop: string, val: number) => {
        this.engine.timeline.upsertKeyframe(
          scene,
          "layer",
          layer.id,
          prop,
          this.engine.clock.currentTime,
          val,
        );
        this.engine.recordSnapshot(`Keyframe Capa.${prop}`);
      };
      this.addNumericField(
        card,
        "Posición X",
        layer.x,
        5,
        (v) => (layer.x = v),
        () => addKf("x", layer.x),
      );
      this.addNumericField(
        card,
        "Posición Y",
        layer.y,
        5,
        (v) => (layer.y = v),
        () => addKf("y", layer.y),
      );
      this.addNumericField(
        card,
        "Profundidad Z",
        layer.z,
        10,
        (v) => (layer.z = Math.max(10, v)),
        () => addKf("z", layer.z),
      );
      this.addNumericField(
        card,
        "Parallax",
        layer.parallaxSpeed,
        0.05,
        (v) => (layer.parallaxSpeed = v),
        () => addKf("parallaxSpeed", layer.parallaxSpeed),
      );
      this.addNumericField(
        card,
        "Opacidad",
        layer.opacity,
        0.05,
        (v) => (layer.opacity = Math.max(0, Math.min(1, v))),
        () => addKf("opacity", layer.opacity),
      );
      this.addNumericField(
        card,
        "Desenfoque",
        layer.blur,
        0.5,
        (v) => (layer.blur = Math.max(0, v)),
        () => addKf("blur", layer.blur),
      );

      const cacheRow = document.createElement("div");
      cacheRow.className = "field-row";
      cacheRow.innerHTML = `<span class="field-label">Caché Estática</span><input type="checkbox" ${layer.cacheAsStatic ? "checked" : ""} style="width:auto;" />`;
      cacheRow.querySelector("input")!.onchange = (e) => {
        layer.cacheAsStatic = (e.target as HTMLInputElement).checked;
        this.engine.applySceneFrame(0, true);
        this.engine.recordSnapshot("Caché de Capa");
      };
      card.appendChild(cacheRow);
      root.appendChild(card);
    }
  }

  private renderCameraTab(root: HTMLElement): void {
    const scene = this.engine.activeScene;
    const cam = scene.camera;

    const card = document.createElement("div");
    card.className = "section-card";
    card.innerHTML = `<div class="section-title">Cámara Cinematográfica 2.5D</div>`;

    const modeRow = document.createElement("div");
    modeRow.className = "field-row";
    modeRow.innerHTML = `<span class="field-label">Modo Cámara</span>`;
    const modeSel = document.createElement("select");
    const modes: Array<{ id: CameraMode; label: string }> = [
      { id: "cinematic", label: "Cinematográfica 2.5D" },
      { id: "isometric", label: "Isométrica" },
      { id: "lateral", label: "Lateral" },
      { id: "zenithal", label: "Cenital" },
      { id: "street_level", label: "Nivel de Calle" },
    ];
    modes.forEach((m) => {
      const opt = document.createElement("option");
      opt.value = m.id;
      opt.textContent = m.label;
      opt.selected = cam.mode === m.id;
      modeSel.appendChild(opt);
    });
    modeSel.onchange = () => {
      this.engine.cameraSystem.setMode(cam, modeSel.value as CameraMode);
      this.engine.applySceneFrame(0, true);
      this.engine.recordSnapshot("Cambiar Modo Cámara");
      this.onChanged();
    };
    modeRow.appendChild(modeSel);
    card.appendChild(modeRow);

    const addKf = (prop: string, val: number) => {
      this.engine.timeline.upsertKeyframe(
        scene,
        "camera",
        "camera",
        prop,
        this.engine.clock.currentTime,
        val,
      );
      this.engine.recordSnapshot(`Keyframe Cámara.${prop}`);
    };

    this.addNumericField(
      card,
      "Pan X",
      cam.x,
      10,
      (v) => (cam.x = v),
      () => addKf("x", cam.x),
    );
    this.addNumericField(
      card,
      "Pan Y",
      cam.y,
      10,
      (v) => (cam.y = v),
      () => addKf("y", cam.y),
    );
    this.addNumericField(
      card,
      "Travelling Z",
      cam.z,
      10,
      (v) => (cam.z = v),
      () => addKf("z", cam.z),
    );
    this.addNumericField(
      card,
      "Zoom",
      cam.zoom,
      0.05,
      (v) => (cam.zoom = Math.max(0.2, v)),
      () => addKf("zoom", cam.zoom),
    );
    this.addNumericField(
      card,
      "Orbital",
      cam.orbitAngle,
      0.03,
      (v) => (cam.orbitAngle = v),
      () => addKf("orbitAngle", cam.orbitAngle),
    );
    this.addNumericField(
      card,
      "Inclinación",
      cam.tilt,
      0.03,
      (v) => (cam.tilt = v),
      () => addKf("tilt", cam.tilt),
    );
    this.addNumericField(
      card,
      "Fuerza Parallax",
      cam.parallaxStrength,
      0.1,
      (v) => (cam.parallaxStrength = Math.max(0, v)),
    );
    this.addNumericField(
      card,
      "Perspectiva FOV",
      cam.fovScale,
      0.1,
      (v) => (cam.fovScale = Math.max(0.1, v)),
    );

    // Object tracking
    const trackRow = document.createElement("div");
    trackRow.className = "field-row";
    trackRow.innerHTML = `<span class="field-label">Seguir Objeto</span>`;
    const trackSel = document.createElement("select");
    trackSel.innerHTML = `<option value="">Ninguno</option>`;
    scene.objects.forEach((o) => {
      const opt = document.createElement("option");
      opt.value = o.id;
      opt.textContent = o.name;
      opt.selected = cam.targetObjectId === o.id;
      trackSel.appendChild(opt);
    });
    trackSel.onchange = () => {
      cam.targetObjectId = trackSel.value || null;
      this.engine.applySceneFrame(0, true);
      this.engine.recordSnapshot("Seguimiento Cámara");
    };
    trackRow.appendChild(trackSel);
    card.appendChild(trackRow);

    // Depth of Field
    const dofRow = document.createElement("div");
    dofRow.className = "field-row";
    dofRow.innerHTML = `<span class="field-label">Prof. Campo (DOF)</span><input type="checkbox" ${cam.dofEnabled ? "checked" : ""} style="width:auto;" />`;
    dofRow.querySelector("input")!.onchange = (e) => {
      cam.dofEnabled = (e.target as HTMLInputElement).checked;
      this.engine.applySceneFrame(0, true);
      this.engine.recordSnapshot("Alternar DOF");
    };
    card.appendChild(dofRow);
    this.addNumericField(
      card,
      "Foco Z (DOF)",
      cam.dofFocusZ,
      20,
      (v) => (cam.dofFocusZ = v),
      () => addKf("dofFocusZ", cam.dofFocusZ),
    );
    root.appendChild(card);

    // Camera Presets
    const presetCard = document.createElement("div");
    presetCard.className = "section-card";
    presetCard.innerHTML = `
      <div class="section-title">Presets Cinematográficos</div>
      <div class="field-row"><span class="field-label">Duración (s)</span><input type="number" id="cp-dur" value="${this.presetDuration}" min="2" max="120" /></div>
      <div class="field-row"><span class="field-label">Velocidad</span><input type="number" id="cp-spd" value="${this.presetSpeed}" min="0.2" max="3" step="0.1" /></div>
    `;
    presetCard.querySelector<HTMLInputElement>("#cp-dur")!.onchange = (e) => {
      this.presetDuration = Math.max(2, Number((e.target as HTMLInputElement).value));
    };
    presetCard.querySelector<HTMLInputElement>("#cp-spd")!.onchange = (e) => {
      this.presetSpeed = Math.max(0.2, Number((e.target as HTMLInputElement).value));
    };

    CAMERA_PRESETS.forEach((p) => {
      const btn = document.createElement("button");
      btn.className = "btn";
      btn.style.justifyContent = "space-between";
      btn.innerHTML = `<span>${p.name}</span><span style="font-size:10px;color:var(--accent);">Aplicar</span>`;
      btn.title = p.description;
      btn.onclick = () => {
        scene.duration = this.presetDuration;
        this.engine.clock.duration = this.presetDuration;
        // Replace camera tracks with preset tracks
        scene.tracks = scene.tracks.filter((t) => t.targetType !== "camera");
        const newTracks = buildCameraPresetTracks(
          p.id as CameraPresetType,
          this.presetDuration,
          this.presetSpeed,
        );
        scene.tracks.push(...newTracks);
        this.engine.clock.seek(0);
        this.engine.applySceneFrame(0, true);
        this.engine.bus.emit("tracks:changed", undefined);
        this.engine.recordSnapshot(`Preset Cámara: ${p.name}`);
        this.onChanged();
      };
      presetCard.appendChild(btn);
    });
    root.appendChild(presetCard);
  }

  private renderLightingTab(root: HTMLElement): void {
    const scene = this.engine.activeScene;
    const L = scene.lighting;

    // Presets
    const presetCard = document.createElement("div");
    presetCard.className = "section-card";
    presetCard.innerHTML = `<div class="section-title">Presets de Iluminación</div>`;
    LIGHTING_PRESETS.forEach((p) => {
      const btn = document.createElement("button");
      btn.className = "btn btn-sm";
      btn.textContent = p.name;
      btn.title = p.description;
      btn.onclick = () => {
        scene.lighting = p.apply(scene.lighting);
        this.engine.applySceneFrame(0, true);
        this.engine.recordSnapshot(`Iluminación: ${p.name}`);
        this.render();
      };
      presetCard.appendChild(btn);
    });
    root.appendChild(presetCard);

    const card = document.createElement("div");
    card.className = "section-card";
    card.innerHTML = `<div class="section-title">Luz Global y Ciclo Día/Noche</div>`;

    const addKf = (prop: string, val: number) => {
      this.engine.timeline.upsertKeyframe(
        scene,
        "lighting",
        "lighting",
        prop,
        this.engine.clock.currentTime,
        val,
      );
      this.engine.recordSnapshot(`Keyframe Luz.${prop}`);
    };

    this.addNumericField(
      card,
      "Hora (0-24h)",
      L.timeOfDay,
      0.5,
      (v) => (L.timeOfDay = v),
      () => addKf("timeOfDay", L.timeOfDay),
    );
    const cycleRow = document.createElement("div");
    cycleRow.className = "field-row";
    cycleRow.innerHTML = `<span class="field-label">Ciclo Auto</span><input type="checkbox" ${L.dayNightAutoCycle ? "checked" : ""} style="width:auto;" />`;
    cycleRow.querySelector("input")!.onchange = (e) => {
      L.dayNightAutoCycle = (e.target as HTMLInputElement).checked;
    };
    card.appendChild(cycleRow);

    this.addNumericField(
      card,
      "Luz Ambiental",
      L.ambientIntensity,
      0.05,
      (v) => (L.ambientIntensity = Math.max(0.05, Math.min(1, v))),
      () => addKf("ambientIntensity", L.ambientIntensity),
    );
    this.addNumericField(
      card,
      "Intensidad Sol",
      L.sunIntensity,
      0.05,
      (v) => (L.sunIntensity = Math.max(0, v)),
      () => addKf("sunIntensity", L.sunIntensity),
    );
    this.addNumericField(
      card,
      "Ángulo Sol",
      L.sunAngle,
      5,
      (v) => (L.sunAngle = v),
      () => addKf("sunAngle", L.sunAngle),
    );
    this.addNumericField(
      card,
      "Viñeta",
      L.vignetteIntensity,
      0.05,
      (v) => (L.vignetteIntensity = Math.max(0, Math.min(1, v))),
      () => addKf("vignetteIntensity", L.vignetteIntensity),
    );
    this.addNumericField(
      card,
      "Opac. Sombras",
      L.shadowGlobalOpacity,
      0.05,
      (v) => (L.shadowGlobalOpacity = Math.max(0, Math.min(1, v))),
    );

    const ambColRow = document.createElement("div");
    ambColRow.className = "field-row";
    ambColRow.innerHTML = `<span class="field-label">Color Ambiente</span><input type="color" value="${L.ambientColor}" />`;
    ambColRow.querySelector("input")!.onchange = (e) => {
      L.ambientColor = (e.target as HTMLInputElement).value;
      this.engine.applySceneFrame(0, true);
    };
    card.appendChild(ambColRow);
    root.appendChild(card);

    // Point / Warm / Cool / Rim lights list
    const lightsCard = document.createElement("div");
    lightsCard.className = "section-card";
    lightsCard.innerHTML = `
      <div class="section-title">
        <span>Fuentes de Luz (${L.lights.length})</span>
        <button class="btn btn-sm btn-primary" id="btn-add-light">+ Luz</button>
      </div>
    `;
    lightsCard.querySelector("#btn-add-light")!.addEventListener("click", () => {
      L.lights.push({
        id: nextId("light"),
        name: `Luz Puntual ${L.lights.length + 1}`,
        type: "interior_warm" as LightType,
        x: 0,
        y: 0,
        z: 100,
        color: "#ffbe66",
        intensity: 1.0,
        radius: 220,
        angle: 0,
        enabled: true,
        flicker: 0.15,
      });
      this.engine.applySceneFrame(0, true);
      this.engine.recordSnapshot("Añadir Luz");
      this.render();
    });

    L.lights.forEach((lt, idx) => {
      const box = document.createElement("div");
      box.className = "list-item";
      box.style.flexDirection = "column";
      box.style.alignItems = "stretch";
      box.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <label style="display:flex;align-items:center;gap:6px;">
            <input type="checkbox" ${lt.enabled ? "checked" : ""} style="width:auto;" />
            <strong>${lt.name}</strong>
          </label>
          <button class="btn btn-sm btn-danger">✕</button>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:4px;margin-top:4px;">
          <input type="number" class="lx" value="${lt.x}" title="X" />
          <input type="number" class="ly" value="${lt.y}" title="Y" />
          <input type="color" class="lcol" value="${lt.color}" />
        </div>
      `;
      box.querySelector('input[type="checkbox"]')!.addEventListener("change", (e) => {
        lt.enabled = (e.target as HTMLInputElement).checked;
        this.engine.applySceneFrame(0, true);
      });
      box.querySelector(".btn-danger")!.addEventListener("click", () => {
        L.lights.splice(idx, 1);
        this.engine.applySceneFrame(0, true);
        this.render();
      });
      box.querySelector<HTMLInputElement>(".lx")!.onchange = (e) => {
        lt.x = Number((e.target as HTMLInputElement).value);
        this.engine.applySceneFrame(0, true);
      };
      box.querySelector<HTMLInputElement>(".ly")!.onchange = (e) => {
        lt.y = Number((e.target as HTMLInputElement).value);
        this.engine.applySceneFrame(0, true);
      };
      box.querySelector<HTMLInputElement>(".lcol")!.onchange = (e) => {
        lt.color = (e.target as HTMLInputElement).value;
        this.engine.applySceneFrame(0, true);
      };
      lightsCard.appendChild(box);
    });
    root.appendChild(lightsCard);
  }

  private renderAtmosphereTab(root: HTMLElement): void {
    const scene = this.engine.activeScene;

    const presetCard = document.createElement("div");
    presetCard.className = "section-card";
    presetCard.innerHTML = `<div class="section-title">Presets Atmosféricos</div>`;
    ATMOSPHERE_PRESETS.forEach((p) => {
      const btn = document.createElement("button");
      btn.className = "btn btn-sm";
      btn.textContent = p.name;
      btn.title = p.description;
      btn.onclick = () => {
        scene.atmosphere = p.build();
        this.engine.applySceneFrame(0, true);
        this.engine.recordSnapshot(`Atmósfera: ${p.name}`);
        this.render();
      };
      presetCard.appendChild(btn);
    });
    root.appendChild(presetCard);

    (Object.keys(EFFECT_LABELS) as AtmosphereEffectType[]).forEach((key) => {
      const eff = scene.atmosphere[key];
      const card = document.createElement("div");
      card.className = "section-card";
      card.innerHTML = `
        <div class="section-title">
          <label style="display:flex;align-items:center;gap:6px;cursor:pointer;">
            <input type="checkbox" ${eff.enabled ? "checked" : ""} style="width:auto;" />
            <span>${EFFECT_LABELS[key]}</span>
          </label>
          <input type="color" value="${eff.color}" style="width:36px;height:20px;" />
        </div>
      `;
      card.querySelector<HTMLInputElement>('input[type="checkbox"]')!.onchange = (e) => {
        eff.enabled = (e.target as HTMLInputElement).checked;
        this.engine.applySceneFrame(0, true);
        this.engine.recordSnapshot(`Toggle ${EFFECT_LABELS[key]}`);
      };
      card.querySelector<HTMLInputElement>('input[type="color"]')!.onchange = (e) => {
        eff.color = (e.target as HTMLInputElement).value;
        this.engine.applySceneFrame(0, true);
      };

      if (eff.enabled) {
        const addKf = (prop: string, val: number) => {
          this.engine.timeline.upsertKeyframe(
            scene,
            "atmosphere",
            key,
            prop,
            this.engine.clock.currentTime,
            val,
          );
        };
        this.addNumericField(
          card,
          "Intensidad",
          eff.intensity,
          0.05,
          (v) => (eff.intensity = Math.max(0, Math.min(1, v))),
          () => addKf("intensity", eff.intensity),
        );
        this.addNumericField(
          card,
          "Velocidad",
          eff.speed,
          0.1,
          (v) => (eff.speed = Math.max(0, v)),
        );
        this.addNumericField(card, "Tamaño", eff.size, 0.1, (v) => (eff.size = Math.max(0.1, v)));
        this.addNumericField(
          card,
          "Densidad",
          eff.density,
          0.05,
          (v) => (eff.density = Math.max(0, Math.min(1, v))),
        );
        this.addNumericField(
          card,
          "Opacidad",
          eff.opacity,
          0.05,
          (v) => (eff.opacity = Math.max(0, Math.min(1, v))),
          () => addKf("opacity", eff.opacity),
        );
      }
      root.appendChild(card);
    });
  }
}
