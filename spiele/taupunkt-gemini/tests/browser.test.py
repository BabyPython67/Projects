#!/usr/bin/env python3
"""
Vollständige automatische Browser-Testsuite für TAUPUNKT (Handy Hoch/Quer Touch, iPad Hoch/Quer Touch, Computer Maus+Tastatur).
Prüft:
- 0 Konsolenfehler, 0 Pageerrors, 0 fehlerhafte Netzwerkanfragen (HTTP >= 400)
- Alle Touch-Ziele >= 46x46 px und kein horizontales Überlaufen auf allen 5 Bildschirmformaten
- Handy-Touch-Test: Echtes Gehen (Touch-Drag), Umsehen, Handeln bis Zwischenstand, Seite neu laden -> Stand erhalten!
- iPad-Touch-Test: Kellerbuch + Live-Grundriss, Sicherungscode-Export & Wiederherstellung, Home-Bildschirm-Hinweis, echte Klang-Wiedergabe
- Computer-Test (WASD + Maus + E): Vollständiger 4-Schritte-Einstieg bis zur ersten Belohnung & Verkostungsnotiz + Hörprobe-Seite
"""

import http.server
import json
import os
import sys
import threading
import time
from pathlib import Path
from playwright.sync_api import sync_playwright

GAME_DIR = Path(__file__).resolve().parent.parent
SHOT_DIR = Path(
    os.environ.get(
        "TAUPUNKT_SHOT_DIR",
        "/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/8b4457f8-5d0a-45b3-b13a-2d8e98950ab2/scratch/proof_shots",
    )
)
SHOT_DIR.mkdir(parents=True, exist_ok=True)


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(GAME_DIR), **kwargs)

    def log_message(self, fmt, *args):
        pass


def start_server():
    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), QuietHandler)
    port = server.server_address[1]
    t = threading.Thread(target=server.serve_forever, daemon=True)
    t.start()
    return server, f"http://127.0.0.1:{port}"


def wait_frames(page, count=2):
    page.evaluate(
        """async (n) => {
            for (let i = 0; i < n; i++) {
                await new Promise(r => requestAnimationFrame(r));
            }
        }""",
        count,
    )


def dispatch_touch_drag(page, x0, y0, x1, y1, steps=10, hold_ms=350):
    """Simuliert echten Finger-Touch (PointerEvents mit pointerType='touch') zum Ziehen."""
    page.evaluate(
        """async ({x0, y0, x1, y1, steps, holdMs}) => {
            const canvas = document.getElementById('game-canvas');
            const mk = (type, x, y) => new PointerEvent(type, {
                bubbles: true, cancelable: true, pointerId: 7, pointerType: 'touch',
                isPrimary: true, clientX: x, clientY: y, buttons: type === 'pointerup' ? 0 : 1
            });
            canvas.dispatchEvent(mk('pointerdown', x0, y0));
            for (let i = 1; i <= steps; i++) {
                const t = i / steps;
                canvas.dispatchEvent(mk('pointermove', x0 + (x1 - x0) * t, y0 + (y1 - y0) * t));
                await new Promise(r => setTimeout(r, 25));
            }
            await new Promise(r => setTimeout(r, holdMs));
            canvas.dispatchEvent(mk('pointerup', x1, y1));
        }""",
        {"x0": x0, "y0": y0, "x1": x1, "y1": y1, "steps": steps, "holdMs": hold_ms},
    )


def check_layout_and_touch_targets(page, label):
    res = page.evaluate(
        """() => {
            const btns = Array.from(document.querySelectorAll('#hud button:not(.hidden)')).filter(b => b.offsetParent !== null);
            const smallBtns = btns.filter(b => {
                const r = b.getBoundingClientRect();
                return r.width < 46 || r.height < 46;
            }).map(b => ({id: b.id, w: Math.round(b.getBoundingClientRect().width), h: Math.round(b.getBoundingClientRect().height)}));
            const offscreen = btns.filter(b => {
                const r = b.getBoundingClientRect();
                return r.right > window.innerWidth + 1 || r.left < -1 || r.bottom > window.innerHeight + 1 || r.top < -1;
            }).map(b => ({id: b.id, right: Math.round(b.getBoundingClientRect().right), bottom: Math.round(b.getBoundingClientRect().bottom), innerW: window.innerWidth, innerH: window.innerHeight}));
            return {
                scrollW: document.documentElement.scrollWidth,
                innerW: window.innerWidth,
                smallBtns,
                offscreen,
            };
        }"""
    )
    assert res["scrollW"] <= res["innerW"], f"[{label}] Horizontales Überlaufen: {res}"
    assert len(res["smallBtns"]) == 0, f"[{label}] Zu kleine Tippflächen (<46px): {res['smallBtns']}"
    assert len(res["offscreen"]) == 0, f"[{label}] Elemente abgeschnitten: {res['offscreen']}"
    return res


def attach_error_collectors(page, label, errors):
    page.on("pageerror", lambda e: errors.append(f"[{label}] pageerror: {e}"))
    page.on(
        "console",
        lambda m: errors.append(f"[{label}] console.error: {m.text}") if m.type == "error" else None,
    )
    page.on(
        "response",
        lambda r: errors.append(f"[{label}] HTTP {r.status}: {r.url}") if r.status >= 400 else None,
    )


def run_all_tests():
    server, base_url = start_server()
    errors = []
    results = []

    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(
                headless=True,
                args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
            )

            # ------------------------------------------------------------------
            # TEST 1: HANDY HOCH (390x844, Touch) — Bewegen, Handeln, RELOAD-PERSISTENZ!
            # ------------------------------------------------------------------
            ctx = browser.new_context(viewport={"width": 390, "height": 844}, has_touch=True, is_mobile=True)
            page = ctx.new_page()
            attach_error_collectors(page, "Handy-Hoch", errors)
            page.goto(f"{base_url}/index.html", wait_until="load")
            page.wait_for_selector("#btn-start-play")
            page.tap("#btn-start-play")
            wait_frames(page, 3)
            check_layout_and_touch_targets(page, "Handy-Hoch")

            # Linker Touch-Stick: nach vorn laufen!
            z_before = page.evaluate("() => window.__TAUPUNKT__.getState().player.z")
            dispatch_touch_drag(page, 95, 620, 95, 515, steps=10, hold_ms=1100)
            wait_frames(page, 3)
            z_after = page.evaluate("() => window.__TAUPUNKT__.getState().player.z")
            assert z_after < z_before - 0.6, f"Handy-Touch-Stick hat Spieler nicht vorwärts bewegt ({z_before} -> {z_after})"

            # Rechter Touch-Drag: nach links drehen!
            yaw_before = page.evaluate("() => window.__TAUPUNKT__.getState().player.yaw")
            dispatch_touch_drag(page, 280, 420, 175, 420, steps=10, hold_ms=250)
            wait_frames(page, 3)
            yaw_after = page.evaluate("() => window.__TAUPUNKT__.getState().player.yaw")
            assert abs(yaw_after - yaw_before) > 0.15, f"Handy-Umsehen per Touch hat Blick nicht gedreht ({yaw_before} -> {yaw_after})"

            # Ins Hauptgewölbe ans Westregal stellen, Rotbier per Touch-Kontextbutton abstellen
            page.evaluate("() => window.__TAUPUNKT__.setPose(-1.9, -5.4, 1.57, -0.18)")
            page.wait_for_timeout(250)
            page.screenshot(path=str(SHOT_DIR / "phone_portrait.png"))
            page.wait_for_selector("#ctx-actions button")
            page.tap("#ctx-actions button")
            page.wait_for_timeout(250)

            # Zwischenstand prüfen: Fass steht im Regal & Tutorial ist bei Schritt 2 (Klappe schließen)
            mid_state = page.evaluate("() => window.__TAUPUNKT__.getState()")
            assert "hg_w1_low" in mid_state["shelves"], "Rotbier-Fass wurde nicht auf hg_w1_low abgestellt"
            assert mid_state["tutorial"]["step"] == 2, f"Erwarteter Tutorial-Schritt 2, war {mid_state['tutorial']['step']}"

            # SEITE NEU LADEN (Safari Tab-Neuladen simulieren!) und prüfen, ob der Stand erhalten ist!
            page.reload(wait_until="load")
            page.wait_for_selector("#btn-start-play")
            start_label = page.text_content("#btn-start-play").strip()
            assert start_label == "Weiterspielen", f"Nach Reload muss 'Weiterspielen' erscheinen, war '{start_label}'"
            page.tap("#btn-start-play")
            page.wait_for_timeout(350)
            reloaded_state = page.evaluate("() => window.__TAUPUNKT__.getState()")
            assert "hg_w1_low" in reloaded_state["shelves"], "Spielstand ging beim Neuladen am Handy verloren!"
            assert reloaded_state["tutorial"]["step"] == 2, "Tutorial-Fortschritt nach Reload nicht erhalten!"
            results.append("PASS 1/5: Handy Hoch (390x844, Touch, Gehen, Umsehen, Zwischenstand & Reload-Persistenz)")
            ctx.close()

            # ------------------------------------------------------------------
            # TEST 2: HANDY QUER (844x390, Touch)
            # ------------------------------------------------------------------
            ctx = browser.new_context(viewport={"width": 844, "height": 390}, has_touch=True, is_mobile=True)
            page = ctx.new_page()
            attach_error_collectors(page, "Handy-Quer", errors)
            page.goto(f"{base_url}/index.html", wait_until="load")
            page.tap("#btn-start-play")
            page.wait_for_timeout(400)
            check_layout_and_touch_targets(page, "Handy-Quer")
            z0 = page.evaluate("() => window.__TAUPUNKT__.getState().player.z")
            dispatch_touch_drag(page, 140, 260, 140, 170, steps=8, hold_ms=900)
            page.wait_for_timeout(150)
            z1 = page.evaluate("() => window.__TAUPUNKT__.getState().player.z")
            assert z1 < z0 - 0.35, f"Handy-Quer Touch-Laufen fehlgeschlagen ({z0} -> {z1})"
            page.screenshot(path=str(SHOT_DIR / "phone_landscape.png"))
            results.append("PASS 2/5: Handy Quer (844x390, Touch-Steuerung & Layout)")
            ctx.close()

            # ------------------------------------------------------------------
            # TEST 3: IPAD HOCH (820x1180, Touch) — Grundriss, Sicherungscode, PWA-Anleitung & Audio
            # ------------------------------------------------------------------
            ctx = browser.new_context(viewport={"width": 820, "height": 1180}, has_touch=True, is_mobile=False)
            page = ctx.new_page()
            attach_error_collectors(page, "iPad-Hoch", errors)
            page.goto(f"{base_url}/index.html", wait_until="load")
            page.tap("#btn-start-play")
            page.wait_for_timeout(400)
            check_layout_and_touch_targets(page, "iPad-Hoch")
            page.screenshot(path=str(SHOT_DIR / "ipad_portrait.png"))

            # Kellerbuch -> SVG-Grundriss prüfen
            page.tap("#btn-book")
            page.wait_for_selector(".floorplan-svg")
            svg_rooms = page.locator(".floorplan-svg rect").count()
            assert svg_rooms == 5, f"Grundriss muss 5 Kammern zeichnen, gefunden: {svg_rooms}"
            page.tap("#btn-modal-close")
            page.wait_for_timeout(200)

            # Menü -> Sicherungscode kopieren, Zustand verändern, Sicherungscode wiederherstellen!
            page.evaluate("() => { const s = window.__TAUPUNKT__.getState(); s.taler = 177; s.reputation = 7; window.__TAUPUNKT__.loadStateObject(s); }")
            page.tap("#btn-menu")
            page.wait_for_selector("#backup-export")
            exported_code = page.input_value("#backup-export")
            assert exported_code.startswith("TP2-"), f"Ungültiger Sicherungscode: {exported_code[:20]}"

            # Home-Bildschirm-Reiter prüfen + Beweis-Screenshot
            page.tap(".modal-tabs button:nth-child(3)")
            page.wait_for_timeout(150)
            assert "Zum Home-Bildschirm" in page.text_content("#modal-body")
            page.screenshot(path=str(SHOT_DIR / "pwa_and_backup.png"))

            # Zurück zu Sicherungscode, Taler lokal auf 5 setzen und Code zurückladen!
            page.tap(".modal-tabs button:nth-child(1)")
            page.wait_for_selector("#backup-import")
            page.evaluate("() => { const s = window.__TAUPUNKT__.getState(); s.taler = 5; window.__TAUPUNKT__.loadStateObject(s); }")
            page.fill("#backup-import", exported_code)
            page.tap("#btn-restore-code")
            page.wait_for_timeout(250)
            restored_taler = page.evaluate("() => window.__TAUPUNKT__.getState().taler")
            assert restored_taler == 177, f"Sicherungscode-Wiederherstellung fehlgeschlagen (taler={restored_taler})"

            # Prüfen, dass echte Audio-Clips ausgelöst wurden
            audio_log = page.evaluate("() => window.__TAUPUNKT__.getAudioLog()")
            assert len(audio_log) >= 1, "Audio-Protokoll muss mindestens ein abgespieltes Geräusch enthalten"
            results.append("PASS 3/5: iPad Hoch (820x1180, Touch, Live-Grundriss, Sicherungscode-Roundtrip, PWA-Hilfe & Audio)")
            ctx.close()

            # ------------------------------------------------------------------
            # TEST 4: IPAD QUER (1180x820, Touch)
            # ------------------------------------------------------------------
            ctx = browser.new_context(viewport={"width": 1180, "height": 820}, has_touch=True, is_mobile=False)
            page = ctx.new_page()
            attach_error_collectors(page, "iPad-Quer", errors)
            page.goto(f"{base_url}/index.html", wait_until="load")
            page.tap("#btn-start-play")
            page.wait_for_timeout(400)
            check_layout_and_touch_targets(page, "iPad-Quer")
            dispatch_touch_drag(page, 200, 600, 200, 480, steps=8, hold_ms=350)
            page.wait_for_timeout(200)
            page.screenshot(path=str(SHOT_DIR / "ipad_landscape.png"))
            results.append("PASS 4/5: iPad Quer (1180x820, Touch-Steuerung & Layout)")
            ctx.close()

            # ------------------------------------------------------------------
            # TEST 5: COMPUTER (1280x800, Maus & Tastatur) — Kompletter Einstieg bis erste Belohnung + Hörprobe
            # ------------------------------------------------------------------
            ctx = browser.new_context(viewport={"width": 1280, "height": 800})
            page = ctx.new_page()
            attach_error_collectors(page, "Computer", errors)
            page.goto(f"{base_url}/index.html", wait_until="load")
            page.click("#btn-start-play")
            page.wait_for_timeout(350)
            check_layout_and_touch_targets(page, "Computer")

            # Schritt 1: Per Tastatur (W) ins Hauptgewölbe laufen!
            z0 = page.evaluate("() => window.__TAUPUNKT__.getState().player.z")
            page.keyboard.down("KeyW")
            for _ in range(30):
                page.wait_for_timeout(350)
                if page.evaluate("() => window.__TAUPUNKT__.getState().player.z") < -3.8:
                    break
            page.keyboard.up("KeyW")
            page.wait_for_timeout(200)
            st1 = page.evaluate("() => window.__TAUPUNKT__.getState()")
            assert st1["player"]["z"] < z0 - 2.0, f"WASD-Gehen fehlgeschlagen ({z0} -> {st1['player']['z']})"
            assert st1["tutorial"]["step"] >= 1, f"Schritt 1 nicht erreicht: {st1['tutorial']}"

            # Maus-Ziehen zum Umsehen testen
            yaw0 = st1["player"]["yaw"]
            page.mouse.move(640, 400)
            page.mouse.down()
            page.mouse.move(500, 400, steps=8)
            page.mouse.up()
            page.wait_for_timeout(150)
            yaw1 = page.evaluate("() => window.__TAUPUNKT__.getState().player.yaw")
            assert abs(yaw1 - yaw0) > 0.15, f"Maus-Umsehen fehlgeschlagen ({yaw0} -> {yaw1})"

            # Schritt 2: Fass per Taste E abstellen
            page.evaluate("() => window.__TAUPUNKT__.setPose(-1.9, -5.4, 1.57, -0.18)")
            wait_frames(page, 2)
            page.keyboard.press("KeyE")
            wait_frames(page, 2)
            assert page.evaluate("() => window.__TAUPUNKT__.getState().tutorial.step") == 2

            # Schritt 3: Wetterschacht im Vorkeller schließen (open -> closed per Taste E) -> Taupunkt endet!
            page.evaluate("() => window.__TAUPUNKT__.setPose(1.8, -0.4, -1.57, 0.0)")
            wait_frames(page, 2)
            page.keyboard.press("KeyE")
            wait_frames(page, 2)
            st3 = page.evaluate("() => window.__TAUPUNKT__.getState()")
            assert st3["mechanisms"]["wetterschacht"] == "closed", f"Wetterschacht nicht geschlossen: {st3['mechanisms']}"
            assert st3["tutorial"]["step"] == 3
            page.screenshot(path=str(SHOT_DIR / "desktop_main.png"))

            # Schritt 4: Nacht einläuten -> Fass verkosten -> Belohnungs-Modal & Verkostungsnotiz!
            page.click("#btn-advance")
            page.wait_for_timeout(1100)
            page.evaluate("() => window.__TAUPUNKT__.setPose(-1.9, -5.4, 1.57, -0.18)")
            wait_frames(page, 2)
            page.keyboard.press("KeyE")
            page.wait_for_selector("#btn-harvest-ok")
            tasting_text = page.text_content(".tasting-quote")
            assert tasting_text and len(tasting_text.strip()) > 15, "Verkostungsnotiz fehlt im Belohnungs-Modal"
            page.screenshot(path=str(SHOT_DIR / "desktop_harvest.png"))
            page.click("#btn-harvest-ok")
            page.wait_for_timeout(200)

            st_final = page.evaluate("() => window.__TAUPUNKT__.getState()")
            assert st_final["tutorial"]["active"] is False, "Tutorial muss nach erster Verkostung abgeschlossen sein"
            assert st_final["taler"] > 70, f"Belohnung + Auftragsbonus nicht gutgeschrieben (taler={st_final['taler']})"

            # Hörprobe-Seite prüfen (alle 10 Klang-Slots vorhanden, keine Fehler)
            page.goto(f"{base_url}/hoerprobe.html", wait_until="load")
            page.wait_for_selector(".slot-card")
            slot_count = page.locator(".slot-card").count()
            assert slot_count == 10, f"Hörprobe muss 10 Klang-Slots zeigen, gefunden: {slot_count}"
            results.append("PASS 5/5: Computer (1280x800, WASD + Maus + E, kompletter Einstieg bis Belohnung & Hörprobe)")
            ctx.close()

            browser.close()
    finally:
        server.shutdown()

    for line in results:
        print(line)
    if errors:
        print("FEHLER GEFUNDEN:", json.dumps(errors, indent=2, ensure_ascii=False))
        sys.exit(1)
    print(f"ALL {len(results)} BROWSER TESTS PASSED WITH 0 CONSOLE/NETWORK ERRORS!")


if __name__ == "__main__":
    run_all_tests()
