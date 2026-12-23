// ENGINE-START
// Made by gen.py. Do not edit.
const RATES = {"checked": "2026-12-23", "yearly": {"2025": {"EUR": 0.9370347, "USD": 0.83065179, "GBP": 1.09382235}}, "monthly": {"2026": {"EUR": [0.943, 0.9391, 0.9246, 0.9166, 0.9295, 0.9261, 0.928, 0.9328, 0.9439, 0.9507, 0.9428, 0.9305], "USD": [0.808, 0.8037, 0.7808, 0.7897, 0.7973, 0.7921, 0.8024, 0.8175, 0.8184, 0.8218, 0.8381, 0.8376], "GBP": [1.0767, 1.0813, 1.0635, 1.057, 1.0689, 1.0696, 1.0736, 1.0913, 1.1029, 1.1085, 1.1118, 1.1138]}}};
// Tables of the Federal Tax Administration, read by the local server (server.mjs) on this computer. Empty when the page is opened as a file.
const CANTON_DATA = globalThis.FRANKLI_DATA || { checked: null, communes: {}, years: {}, communeWealth: {}, communeIndex: {} };
// Communes: [official number, name, other name, then the rate for each year]
const COMMUNES = CANTON_DATA.communes, COMMUNE_YEARS = [2025, 2026];
