import { HygrometerCard, VERSION } from "./card.js";
import { HygrometerCardEditor } from "./editor.js";
import { t } from "./i18n.js";

/*
 * Wait for Home Assistant's app shell before defining elements: on recent
 * versions it installs a scoped custom-element registry, and elements defined
 * before that are invisible to dashboards.
 */
async function register() {
  for (let i = 0; i < 600 && !window.customElements.get("home-assistant") && document.querySelector("home-assistant"); i++) {
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
  const registry = window.customElements;
  if (!registry.get("hygrometer-card")) registry.define("hygrometer-card", HygrometerCard);
  if (!registry.get("hygrometer-card-editor")) registry.define("hygrometer-card-editor", HygrometerCardEditor);
}
register();

window.customCards = window.customCards || [];
if (!window.customCards.some((c) => c.type === "hygrometer-card")) {
  window.customCards.push({
    type: "hygrometer-card",
    name: t(undefined, "card_name"),
    description: t(undefined, "card_description"),
    preview: true,
    documentationURL: "https://github.com/benkl/hygrometer-card",
  });
}

console.info(
  `%c benkl %c hygrometer ${VERSION} `,
  "background:#17222e;color:#fff;font-weight:600;border-radius:3px 0 0 3px",
  "background:#e0b44f;color:#17222e;border-radius:0 3px 3px 0",
);
