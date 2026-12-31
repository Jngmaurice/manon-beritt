import { describe, expect, it } from "vitest";
import { loginEmail, normalizeUsername, passwordError, usernameError } from "@/lib/username";

describe("Benutzernamen", () => {
  it("ist unabhängig von Groß-/Kleinschreibung und Leerzeichen", () => {
    expect(normalizeUsername(" Manon ")).toBe("manon");
    expect(normalizeUsername("MANON")).toBe("manon");
    expect(loginEmail("Manon")).toBe(loginEmail("manon"));
  });
  it("wandelt Umlaute und Leerzeichen um", () => {
    expect(normalizeUsername("Lea Müller")).toBe("lea.mueller");
    expect(normalizeUsername("Jörg Weiß")).toBe("joerg.weiss");
  });
  it("prüft Länge von Name und Passwort", () => {
    expect(usernameError("a")).not.toBeNull();
    expect(usernameError("Manon")).toBeNull();
    expect(passwordError("kurz")).not.toBeNull();
    expect(passwordError("lang-genug")).toBeNull();
  });
});
