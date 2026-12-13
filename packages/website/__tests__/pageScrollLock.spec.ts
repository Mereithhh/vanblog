import { expect, it } from "vitest";
import { lockPageScroll } from "../utils/pageScrollLock";

it("restores the original overflow only after the last overlay closes", () => {
  const root = { style: { overflow: "clip auto" } };
  const closeMenu = lockPageScroll(root);
  const closeSearch = lockPageScroll(root);
  expect(root.style.overflow).toBe("hidden");
  closeMenu();
  closeMenu();
  expect(root.style.overflow).toBe("hidden");
  closeSearch();
  expect(root.style.overflow).toBe("clip auto");
  root.style.overflow = "";
  lockPageScroll(root)();
  expect(root.style.overflow).toBe("");
});
