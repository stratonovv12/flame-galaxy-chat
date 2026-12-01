import { describe, expect, it } from "vitest";
import { dockGesture, isConversationPath } from "@/lib/dock";
import { editProjectFile, readProject, resolveFilePath, validateProject } from "@/lib/workshop-project";

describe("navigation visibility rules", () => {
  it("hides navigation in conversation threads, not the chat list", () => {
    expect(isConversationPath("/chats/123")).toBe(true);
    expect(isConversationPath("/messages/123")).toBe(true);
    expect(isConversationPath("/chats")).toBe(false);
    expect(isConversationPath("/ai")).toBe(false);
  });
  it("collapses on a downward gesture", () => {
    expect(dockGesture({ x: 100, y: 100 }, { x: 103, y: 145 })).toBe("hide");
  });
  it("restores on an upward gesture", () => {
    expect(dockGesture({ x: 100, y: 100 }, { x: 103, y: 55 })).toBe("restore");
  });
  it("preserves horizontal navigation swipes", () => {
    expect(dockGesture({ x: 100, y: 100 }, { x: 180, y: 125 })).toBe(null);
    expect(dockGesture({ x: 100, y: 100 }, { x: 100, y: 110 })).toBe(null);
  });
});

describe("multi-file Workshop continuity", () => {
  it("keeps legacy source intact", () => {
    const source = "Existing app source";
    expect(readProject(source).files["index.html"]).toBe(source);
  });
  it("edits the selected file without losing other modules or the plan", () => {
    const project = validateProject({ flameProject: 1, plan: ["Keep state"], files: { "index.html": "existing", "src/state.js": "export let count=1", "styles.css": "existing styles" } });
    const updated = editProjectFile(project, "src/state.js", "export let count=2");
    expect(updated.files["src/state.js"]).toBe("export let count=2");
    expect(updated.files["styles.css"]).toBe("existing styles");
    expect(updated.plan).toEqual(["Keep state"]);
    expect(project.files["src/state.js"]).toBe("export let count=1");
  });
  it("rejects incomplete or unsafe AI project responses", () => {
    expect(() => validateProject({ flameProject: 1, files: { "src/main.js": "unfinished" } })).toThrow();
    expect(() => validateProject({ flameProject: 1, files: { "index.html": "existing", "../outside.js": "bad" } })).toThrow();
  });
  it("resolves nested modular imports without allowing an escape", () => {
    expect(resolveFilePath("src/ui/view.js", "../state.js")).toBe("src/state.js");
    expect(resolveFilePath("src/ui/view.js", "./card.js")).toBe("src/ui/card.js");
    expect(() => resolveFilePath("index.html", "../outside.js")).toThrow();
  });
});