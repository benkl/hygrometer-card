export const STRINGS = {
  en: {
    card_name: "Hygrometer",
    card_description: "Compact temperature and humidity sparklines for one room or many.",
    no_rooms: "Add a room in the card editor.",
    temperature: "Temperature",
    humidity: "Humidity",
    cfg_layout: "Layout",
    layout_rows: "One row per room",
    layout_combined: "Combined chart",
    now: "now",
    cfg_palette: "Palette",
    palette_benkl: "benkl (Nordic data colours)",
    palette_vivid: "Vivid",
    palette_bright: "Bright",
    palette_pastel: "Pastel",
    palette_nordic: "Nordic",
    palette_warm_cool: "Warm & cool (temperature warm, humidity cool)",
    cfg_show_icons: "Show icons",
    cfg_icon: "Icon (default: area)",
    cfg_color: "Line colour (default: palette)",
    cfg_title: "Title (optional)",
    cfg_title_icon: "Title icon",
    cfg_hours: "Hours shown",
    cfg_shared_scale: "Same scale for all rooms",
    cfg_show_names: "Show room names",
    cfg_temperature_color: "Temperature colour",
    cfg_humidity_color: "Humidity colour",
    cfg_name: "Name (default: area)",
    cfg_temperature: "Temperature sensor",
    cfg_humidity: "Humidity sensor",
    rooms: "Rooms",
    room: "Room",
    add_room: "Add room",
    add_all: "Add all hygrometers",
    remove: "Remove",
    move_up: "Move up",
  },
  de: {
    card_name: "Hygrometer",
    card_description: "Kompakte Temperatur- und Feuchtigkeitskurven für einen oder viele Räume.",
    no_rooms: "Im Karteneditor einen Raum hinzufügen.",
    temperature: "Temperatur",
    humidity: "Feuchtigkeit",
    cfg_layout: "Darstellung",
    layout_rows: "Eine Zeile pro Raum",
    layout_combined: "Gemeinsames Diagramm",
    now: "jetzt",
    cfg_palette: "Farbpalette",
    palette_benkl: "benkl (nordische Datenfarben)",
    palette_vivid: "Kräftig",
    palette_bright: "Leuchtend",
    palette_pastel: "Pastell",
    palette_nordic: "Nordisch",
    palette_warm_cool: "Warm & kühl (Temperatur warm, Feuchtigkeit kühl)",
    cfg_show_icons: "Symbole anzeigen",
    cfg_icon: "Symbol (Standard: Bereich)",
    cfg_color: "Linienfarbe (Standard: Palette)",
    cfg_title: "Titel (optional)",
    cfg_title_icon: "Titelsymbol",
    cfg_hours: "Angezeigte Stunden",
    cfg_shared_scale: "Gleiche Skala für alle Räume",
    cfg_show_names: "Raumnamen anzeigen",
    cfg_temperature_color: "Farbe Temperatur",
    cfg_humidity_color: "Farbe Feuchtigkeit",
    cfg_name: "Name (Standard: Bereich)",
    cfg_temperature: "Temperatursensor",
    cfg_humidity: "Feuchtigkeitssensor",
    rooms: "Räume",
    room: "Raum",
    add_room: "Raum hinzufügen",
    add_all: "Alle Hygrometer hinzufügen",
    remove: "Entfernen",
    move_up: "Nach oben",
  },
  fr: {
    card_name: "Hygromètre",
    card_description: "Courbes compactes de température et d’humidité pour une ou plusieurs pièces.",
    no_rooms: "Ajoutez une pièce dans l’éditeur de carte.",
    temperature: "Température",
    humidity: "Humidité",
    cfg_layout: "Disposition",
    layout_rows: "Une ligne par pièce",
    layout_combined: "Graphique commun",
    now: "maintenant",
    cfg_palette: "Palette",
    palette_benkl: "benkl (couleurs nordiques)",
    palette_vivid: "Vive",
    palette_bright: "Lumineuse",
    palette_pastel: "Pastel",
    palette_nordic: "Nordique",
    palette_warm_cool: "Chaud & froid (température chaude, humidité froide)",
    cfg_show_icons: "Afficher les icônes",
    cfg_icon: "Icône (par défaut : zone)",
    cfg_color: "Couleur de ligne (par défaut : palette)",
    cfg_title: "Titre (facultatif)",
    cfg_title_icon: "Icône du titre",
    cfg_hours: "Heures affichées",
    cfg_shared_scale: "Même échelle pour toutes les pièces",
    cfg_show_names: "Afficher le nom des pièces",
    cfg_temperature_color: "Couleur température",
    cfg_humidity_color: "Couleur humidité",
    cfg_name: "Nom (par défaut : zone)",
    cfg_temperature: "Capteur de température",
    cfg_humidity: "Capteur d’humidité",
    rooms: "Pièces",
    room: "Pièce",
    add_room: "Ajouter une pièce",
    add_all: "Ajouter tous les hygromètres",
    remove: "Supprimer",
    move_up: "Monter",
  },
};

export function languageOf(hass) {
  const language = hass?.locale?.language || hass?.language || globalThis.navigator?.language || "en";
  return String(language).split("-")[0];
}

export function t(hass, key) {
  return (STRINGS[languageOf(hass)] ?? STRINGS.en)[key] ?? STRINGS.en[key] ?? key;
}

const numberFormats = new Map();
export function formatNumber(hass, value, decimals) {
  const lang = hass?.locale?.language || "en";
  const key = `${lang}|${decimals}`;
  if (!numberFormats.has(key)) {
    numberFormats.set(
      key,
      new Intl.NumberFormat(lang, { minimumFractionDigits: decimals, maximumFractionDigits: decimals }),
    );
  }
  return numberFormats.get(key).format(value);
}

export function formatTime(hass, ms) {
  const lang = hass?.locale?.language || "en";
  const h12 = hass?.locale?.time_format === "12";
  return new Date(ms).toLocaleTimeString(lang, {
    hour: "2-digit",
    minute: "2-digit",
    ...(hass?.locale?.time_format && hass.locale.time_format !== "language" ? { hour12: h12 } : {}),
  });
}
