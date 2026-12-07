import type { ChronoEngine } from "../core/ChronoEngine";
import type { AssetCategory, LayerCategory, ScenarioPresetType } from "../core/types";
import { buildScenarioScene, SCENARIO_DESCRIPTORS } from "../scene/ScenarioBuilder";

type LeftTab = "assets" | "scenarios" | "layers";

const CATEGORY_LABELS: Record<AssetCategory | "all", string> = {
  all: "Todas las categorías",
  architecture: "Arquitectura",
  streets: "Calles y Terreno",
  nature: "Naturaleza",
  lighting: "Farolas e Iluminación",
  characters_silhouettes: "Siluetas y Personajes",
  vehicles: "Vehículos de Época",
  interiors: "Interiores",
  industrial_war: "Industria y Guerra",
  sky_backgrounds: "Fondos y Montañas",
  imported: "Imágenes Importadas",
};

export class LeftSidebar {
  private container: HTMLElement;
  private engine: ChronoEngine;
  private activeTab: LeftTab = "assets";
  private assetFilter = "";
  private categoryFilter: AssetCategory | "all" = "all";
  private selectedGroupIds = new Set<string>();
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
    const tabs: Array<{ id: LeftTab; label: string }> = [
      { id: "assets", label: "Assets" },
      { id: "scenarios", label: "Escenarios" },
      { id: "layers", label: "Capas / Obj" },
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

    if (this.activeTab === "assets") this.renderAssetsTab(scroll);
    else if (this.activeTab === "scenarios") this.renderScenariosTab(scroll);
    else this.renderLayersAndObjectsTab(scroll);

    this.container.append(tabBar, scroll);
  }

  private renderAssetsTab(root: HTMLElement): void {
    // Import card
    const importCard = document.createElement("div");
    importCard.className = "section-card";
    importCard.innerHTML = `
      <div class="section-title">Importar PNG / JPG / WebP</div>
      <input type="file" id="asset-file-input" accept="image/png,image/jpeg,image/webp" multiple style="font-size:11px;" />
      <div style="font-size:10.5px;color:var(--text-muted);">Soporta transparencia alfa. Clic en cualquier asset para añadirlo a la escena.</div>
    `;
    const fileInput = importCard.querySelector<HTMLInputElement>("#asset-file-input")!;
    fileInput.onchange = async () => {
      if (!fileInput.files?.length) return;
      for (const file of Array.from(fileInput.files)) {
        try {
          const asset = await this.engine.assetManager.importImageFile(file, "imported");
          const obj = this.engine.sceneManager.addObjectFromAsset(
            asset,
            this.engine.selection.layerId ?? undefined,
          );
          this.engine.selectObject(obj.id);
          this.engine.recordSnapshot(`Importar ${asset.name}`);
        } catch (err) {
          alert((err as Error).message);
        }
      }
      this.engine.applySceneFrame(0, true);
      this.onChanged();
      this.render();
    };
    root.appendChild(importCard);

    // Search & category filter
    const filterCard = document.createElement("div");
    filterCard.className = "section-card";
    const search = document.createElement("input");
    search.type = "text";
    search.placeholder = "Buscar asset...";
    search.value = this.assetFilter;
    search.oninput = () => {
      this.assetFilter = search.value;
      renderGrid();
    };

    const catSelect = document.createElement("select");
    (Object.keys(CATEGORY_LABELS) as Array<AssetCategory | "all">).forEach((k) => {
      const opt = document.createElement("option");
      opt.value = k;
      opt.textContent = CATEGORY_LABELS[k];
      opt.selected = this.categoryFilter === k;
      catSelect.appendChild(opt);
    });
    catSelect.onchange = () => {
      this.categoryFilter = catSelect.value as AssetCategory | "all";
      renderGrid();
    };
    filterCard.append(search, catSelect);
    root.appendChild(filterCard);

    const grid = document.createElement("div");
    grid.className = "asset-grid";
    root.appendChild(grid);

    const renderGrid = () => {
      grid.innerHTML = "";
      const q = this.assetFilter.trim().toLowerCase();
      const items = this.engine.assetManager.getAll().filter((a) => {
        if (this.categoryFilter !== "all" && a.category !== this.categoryFilter) return false;
        if (!q) return true;
        return a.name.toLowerCase().includes(q) || a.tags.some((t) => t.toLowerCase().includes(q));
      });

      items.forEach((asset) => {
        const card = document.createElement("div");
        card.className = "asset-card";
        card.title = "Clic para añadir a la escena";
        card.innerHTML = `
          <span class="asset-tag">${asset.source === "image" ? "IMG" : asset.defaultType}</span>
          <strong style="font-size:11px;line-height:1.25;">${asset.name}</strong>
          <span style="font-size:10px;color:var(--text-muted);">${asset.width}×${asset.height}</span>
        `;
        card.onclick = () => {
          const obj = this.engine.sceneManager.addObjectFromAsset(
            asset,
            this.engine.selection.layerId ?? undefined,
            0,
            280,
          );
          this.engine.selectObject(obj.id);
          this.engine.applySceneFrame(0, true);
          this.engine.recordSnapshot(`Añadir ${asset.name}`);
          this.onChanged();
        };
        grid.appendChild(card);
      });
    };

    renderGrid();
  }

  private renderScenariosTab(root: HTMLElement): void {
    // Active Project Scenes
    const scenesCard = document.createElement("div");
    scenesCard.className = "section-card";
    scenesCard.innerHTML = `<div class="section-title"><span>Escenas del Proyecto</span><button class="btn btn-sm" id="btn-dup-scene">Duplicar</button></div>`;
    scenesCard.querySelector("#btn-dup-scene")?.addEventListener("click", () => {
      const copy = this.engine.sceneManager.duplicateActiveScene();
      this.engine.applySceneFrame(0, true);
      this.engine.recordSnapshot(`Duplicar ${copy.name}`);
      this.onChanged();
      this.render();
    });

    const activeId = this.engine.activeScene.id;
    this.engine.sceneManager.getScenes().forEach((s) => {
      const row = document.createElement("div");
      row.className = `list-item ${s.id === activeId ? "selected" : ""}`;
      row.innerHTML = `<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${s.name}</span><span style="color:var(--text-muted);font-size:10px;">${s.duration}s</span>`;
      row.onclick = () => {
        this.engine.sceneManager.setActiveScene(s.id);
        this.engine.selectObject(null);
        this.engine.applySceneFrame(0, true);
        this.onChanged();
        this.render();
      };
      scenesCard.appendChild(row);
    });
    root.appendChild(scenesCard);

    // Modular Scenario Builder (all 14 historical archetypes)
    const builderCard = document.createElement("div");
    builderCard.className = "section-card";
    builderCard.innerHTML = `<div class="section-title">Constructor de Escenarios 2.5D</div>`;

    SCENARIO_DESCRIPTORS.forEach((desc) => {
      const item = document.createElement("div");
      item.className = "list-item";
      item.style.flexDirection = "column";
      item.style.alignItems = "flex-start";
      item.innerHTML = `
        <div style="display:flex;width:100%;justify-content:space-between;align-items:center;">
          <strong>${desc.name}</strong>
          <button class="btn btn-sm btn-primary">Generar</button>
        </div>
        <span style="font-size:10.5px;color:var(--text-muted);">${desc.description}</span>
      `;
      item.querySelector("button")!.onclick = (e) => {
        e.stopPropagation();
        const created = buildScenarioScene(desc.id as ScenarioPresetType);
        this.engine.sceneManager.addScene(created, true);
        this.engine.selectObject(null);
        this.engine.applySceneFrame(0, true);
        this.engine.recordSnapshot(`Crear Escenario ${desc.name}`);
        this.onChanged();
        this.render();
      };
      builderCard.appendChild(item);
    });
    root.appendChild(builderCard);
  }

  private renderLayersAndObjectsTab(root: HTMLElement): void {
    const scene = this.engine.activeScene;

    // Layers section
    const layerCard = document.createElement("div");
    layerCard.className = "section-card";
    layerCard.innerHTML = `<div class="section-title"><span>Capas 2.5D (${scene.layers.length})</span><button class="btn btn-sm" id="btn-add-layer">+ Capa</button></div>`;
    layerCard.querySelector("#btn-add-layer")?.addEventListener("click", () => {
      const layer = this.engine.sceneManager.addLayer(
        `Capa Extra ${scene.layers.length + 1}`,
        "midground" as LayerCategory,
        240,
        0.65,
      );
      this.engine.selectLayer(layer.id);
      this.engine.applySceneFrame(0, true);
      this.engine.recordSnapshot("Añadir Capa");
      this.onChanged();
      this.render();
    });

    const sortedLayers = [...scene.layers].sort((a, b) => b.renderOrder - a.renderOrder);
    sortedLayers.forEach((layer) => {
      const row = document.createElement("div");
      row.className = `list-item ${this.engine.selection.layerId === layer.id && !this.engine.selection.objectId ? "selected" : ""}`;
      row.innerHTML = `
        <div style="display:flex;flex-direction:column;min-width:0;flex:1;">
          <span style="font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${layer.name}</span>
          <span style="font-size:10px;color:var(--text-muted);">Z:${layer.z} · Px:${layer.parallaxSpeed.toFixed(2)}</span>
        </div>
        <div style="display:flex;gap:4px;">
          <button class="btn btn-sm vis-btn" title="Visibilidad">${layer.visible ? "👁" : "🚫"}</button>
        </div>
      `;
      row.onclick = () => {
        this.engine.selectLayer(layer.id);
        this.onChanged();
        this.render();
      };
      row.querySelector(".vis-btn")!.addEventListener("click", (e) => {
        e.stopPropagation();
        layer.visible = !layer.visible;
        this.engine.applySceneFrame(0, true);
        this.engine.recordSnapshot("Alternar Visibilidad Capa");
        this.render();
      });
      layerCard.appendChild(row);
    });
    root.appendChild(layerCard);

    // Objects section
    const objCard = document.createElement("div");
    objCard.className = "section-card";
    objCard.innerHTML = `
      <div class="section-title">
        <span>Objetos (${scene.objects.length})</span>
        <button class="btn btn-sm" id="btn-group-objs" title="Agrupar marcados">Agrupar</button>
      </div>
    `;
    objCard.querySelector("#btn-group-objs")?.addEventListener("click", () => {
      if (this.selectedGroupIds.size < 2) {
        alert("Marca al menos 2 objetos con la casilla para agruparlos.");
        return;
      }
      const grp = this.engine.sceneManager.groupObjects(Array.from(this.selectedGroupIds));
      this.selectedGroupIds.clear();
      if (grp) {
        this.engine.selectObject(grp.id);
        this.engine.applySceneFrame(0, true);
        this.engine.recordSnapshot("Agrupar Objetos");
      }
      this.onChanged();
      this.render();
    });

    const sortedObjs = [...scene.objects].sort((a, b) => a.z - b.z);
    sortedObjs.forEach((obj) => {
      const row = document.createElement("div");
      row.className = `list-item ${this.engine.selection.objectId === obj.id ? "selected" : ""}`;
      const checked = this.selectedGroupIds.has(obj.id) ? "checked" : "";
      row.innerHTML = `
        <input type="checkbox" class="grp-chk" ${checked} style="width:auto;" />
        <div style="display:flex;flex-direction:column;min-width:0;flex:1;">
          <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${obj.parentId ? "↳ " : ""}${obj.name}</span>
          <span style="font-size:10px;color:var(--text-muted);">${obj.type} · Z:${obj.z}</span>
        </div>
        <button class="btn btn-sm dup-btn" title="Duplicar">⧉</button>
      `;
      row.querySelector(".grp-chk")?.addEventListener("click", (e) => {
        e.stopPropagation();
        const chk = e.target as HTMLInputElement;
        if (chk.checked) this.selectedGroupIds.add(obj.id);
        else this.selectedGroupIds.delete(obj.id);
      });
      row.querySelector(".dup-btn")?.addEventListener("click", (e) => {
        e.stopPropagation();
        const copy = this.engine.sceneManager.duplicateObject(obj.id);
        if (copy) {
          this.engine.selectObject(copy.id);
          this.engine.applySceneFrame(0, true);
          this.engine.recordSnapshot(`Duplicar ${obj.name}`);
          this.onChanged();
          this.render();
        }
      });
      row.onclick = () => {
        this.engine.selectObject(obj.id);
        this.onChanged();
        this.render();
      };
      objCard.appendChild(row);
    });
    root.appendChild(objCard);
  }
}
