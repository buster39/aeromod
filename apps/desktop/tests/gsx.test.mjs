import assert from "node:assert/strict";
import test from "node:test";
import { findProfile, indexProfiles } from "../src/features/addons/gsx.ts";

test("matches ICAO tokens across case, spaces, hyphens and underscores", () => {
  for (const [id, file] of [
    ["flytampa-airport-eham-amsterdam", "EHAM-test.INI"],
    ["vendor-airport-lipz-venice", "Aerosoft LIPZ-Alpha.ini"],
    ["vendor_EDDM", "eddm-Sw2026.ini"],
    ["airport-ebbr", "ebbr_aerosoft_v2.ini"],
    ["ek1288-ooms-aerial", "OOMS.ini"],
    ["drzewieckidesign-airport-epgd-gdansk-lech-walesa", "epgd-p_3pwv.ini"],
  ]) {
    assert.equal(findProfile(id, indexProfiles([file])), file);
  }
});

test("rejects partial codes, companion scripts and backup files", () => {
  const profiles = indexProfiles([
    "eddm-Sw2026.py",
    "eddm-Sw2026_handler.py",
    "eddm.ini.bak",
    "xeddm.ini",
    "eddm1.ini",
    "EDDF-Aerosoft.ini",
  ]);
  assert.equal(findProfile("airport-eddm", profiles), undefined);
  assert.equal(findProfile("vendor-eddf2", profiles), undefined);
});

test("prefers the explicit airport code over unrelated tokens", () => {
  const profiles = indexProfiles(["EDDF-GSX-EDDM.ini"]);
  assert.equal(findProfile("eddf-airport-eddm", profiles), undefined);
  assert.equal(findProfile("airport-eddm", profiles), undefined);
});

test("distinguishes disabled detection from an empty directory", () => {
  assert.equal(indexProfiles(null), null);
  assert.equal(indexProfiles([]).size, 0);
});
