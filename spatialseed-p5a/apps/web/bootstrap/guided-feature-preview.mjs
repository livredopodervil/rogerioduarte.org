import * as THREE from "three";
import { referenceOperationArguments } from "../../../packages/edit-tools/src/index.js?build=20260818-0054mx";
import { resolveConfiguredToolInvocation } from "../../../packages/editor-commands/src/EditorCommands.js";

const PREPARE = Object.freeze({
  "path.tube": "prepareTube", "path.sweep": "prepareSweep",
  "feature.sweep": "prepareSweep", "feature.extrude": "prepareExtrude",
  "feature.revolve": "prepareRevolve"
});

// Only confirmed editorial snapshots are observed. No document objects or history entries.
export class GuidedFeaturePreview {
  constructor({ renderer, geometryRegistry, workspace, facade, parameters, pathTools }) {
    Object.assign(this, { renderer, geometryRegistry, workspace, facade, parameters, pathTools });
    this.material = null;
    this.mesh = null;
    this.pending = null;
    this.listeners = new Set();
    this.result = Object.freeze({ ready: false, message: "Capture as entradas." });
  }
  subscribe(listener) {
    this.listeners.add(listener);
    listener(this.result);
    return () => this.listeners.delete(listener);
  }
  schedule() {
    if (this.disposed) return;
    if (!PREPARE[this.workspace.guidedToolId]) {
      if (this.pending !== null) cancelAnimationFrame(this.pending);
      this.pending = null;
      this.clear();
      return;
    }
    if (this.pending !== null) return;
    this.publish(false, "Atualizando prévia…");
    this.pending = requestAnimationFrame(() => {
      this.pending = null;
      this.refresh();
    });
  }
  refresh() {
    if (this.disposed) return;
    const state = this.workspace.status();
    const id = state.focusedToolId;
    if (!state.guided || !PREPARE[id]) return this.clear();
    const availability = this.facade.status({ toolId: id }).state;
    if (!availability.available || !state.ready) {
      return this.clear(availability.reason ?? state.reason ?? "Capture as entradas.");
    }
    try {
      const input = this.workspace.resolve(id);
      const args = referenceOperationArguments(id, { ...this.facade.getParameters(id), ...input });
      // Match EditorCommands.configured: resolve remembered native parameters too.
      const nativeId = id === "feature.sweep" ? "path.sweep" : id.startsWith("feature.") ? "path.sketch" : id;
      const { invocation } = resolveConfiguredToolInvocation(this.parameters, nativeId, args);
      const { creation } = this.pathTools[PREPARE[id]](invocation);
      const geometry = this.geometryRegistry.create(this.geometryRegistry.normalize(creation.geometry));
      if (!this.mesh) {
        this.material = new THREE.MeshBasicMaterial({ color: creation.color,
          transparent: true, opacity: 0.38, depthWrite: false, side: THREE.DoubleSide });
        this.mesh = new THREE.Mesh(geometry, this.material);
        this.mesh.name = "guided-reference-preview";
        this.mesh.raycast = () => {};
        this.renderer.scene.add(this.mesh);
      } else {
        this.mesh.geometry.dispose();
        this.mesh.geometry = geometry;
        this.material.color.set(creation.color);
      }
      this.mesh.position.fromArray(creation.position ?? [0, 0, 0]);
      this.mesh.quaternion.fromArray(creation.rotation ?? [0, 0, 0, 1]);
      this.mesh.visible = true;
      this.renderer.invalidateRender?.("guided-reference-preview");
      return this.publish(true, "Prévia pronta. Edite as referências ou confirme a criação.");
    } catch (error) {
      return this.clear(error?.message ?? String(error));
    }
  }
  publish(ready, message) {
    if (this.result.ready === ready && this.result.message === message) return this.result;
    this.result = Object.freeze({ ready, message });
    for (const listener of [...this.listeners]) listener(this.result);
    return this.result;
  }
  clear(message = "Capture as entradas.") {
    if (this.mesh) {
      this.mesh.removeFromParent();
      this.mesh.geometry.dispose();
      this.material.dispose();
      this.mesh = this.material = null;
      this.renderer.invalidateRender?.("guided-reference-preview-clear");
    }
    return this.publish(false, message);
  }
  dispose() {
    this.disposed = true;
    if (this.pending !== null) cancelAnimationFrame(this.pending);
    this.pending = null;
    this.listeners.clear();
    this.clear();
  }
}
