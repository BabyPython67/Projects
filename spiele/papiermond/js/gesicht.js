// Welches Gesicht ein Land hat. Die ersten acht sind eigene Orte mit eigenen Farben, Höhen, Pflanzen und Tönen.
// Danach mischen sich diese Teile jede Runde anders, so sieht auch das zwölfte Land aus wie keines davor.
const ORTE = 8;
export function gesichtVon(nr) {
  const i = Math.max(0, (nr || 1) - 1), n = i % ORTE, r = Math.floor(i / ORTE), teil = k => (n + r * k) % ORTE;
  return { farbe: teil(3), grat: teil(5), busch: teil(6), bluete: teil(7), ton: teil(2) };
}
// Der Name sagt, was man sieht: was am Boden steht und welche Form die Höhen haben
const BODEN = ['Gras', 'Schilf', 'Farn', 'Dorn', 'Tang', 'Stein', 'Stern', 'Korallen'], HOEHE = ['hügel', 'kuppen', 'wald', 'felsen', 'inseln', 'zinnen', 'bögen', 'säulen'];
export const ortsname = nr => { const g = gesichtVon(nr); return BODEN[g.busch] + HOEHE[g.grat]; };
