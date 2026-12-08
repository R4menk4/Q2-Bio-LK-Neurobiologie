# Die elektrische Nervenzelle

Interaktive Simulation für den Biologie-LK Q2 nach der Einstiegsdoppelstunde zum Rückziehreflex. In der Reihenplanung gehört sie zu den Blöcken über Ruhepotenzial und Aktionspotenzial. Die Datei [index.html](index.html) lässt sich direkt im Browser öffnen. Die Simulation läuft lokal und benötigt weder Installation noch Netzwerkzugriff.

## Erkundungen

- **Motoneuron.** Bauteile im Schema anwählen und ihre Aufgaben zuordnen.
- **Spannung messen.** Die Messelektrode frei mit Maus, Touch oder Pfeiltasten verschieben. Die Bezugselektrode bleibt in der Außenlösung.
- **Biomembran.** Phospholipide, Ionenkanal und Transporter in der Lipiddoppelschicht vergleichen.
- **Ionenverteilung.** Erst die Diffusion ungeladener Teilchen in zwei gleich großen Kammern beobachten und bei Bedarf das Tempo reduzieren. Anschließend K⁺-Kanäle öffnen und Konzentrationen, gegenläufige Triebkräfte und Ladungstrennung vor dem Öffnen, im Verlauf und im K⁺-Gleichgewicht vergleichen.
- **Ruhepotenzial.** K⁺-Konzentration außen und relative Na⁺-Durchlässigkeit ändern. Ionenströme und Membranpotenzial vergleichen.
- **Aktionspotenzial.** Einen Strompuls unterschiedlicher Stärke auslösen, einen zweiten Puls mit variablem Abstand setzen und Kanalblockaden untersuchen. Nach dem Lauf lässt sich die Darstellung entlang der gemessenen Kurve zurückspulen. Der Erkundungsauftrag erklärt automatisch die Phase am gewählten Zeitpunkt.
- Die Versuchsbereiche enthalten kurze Arbeitsaufträge mit einer aufklappbaren Erklärung.

Die interaktive Veränderung einzelner Parameter ist von [PhET Transport an Membranen](https://phet.colorado.edu/de/simulations/membrane-transport) und vom vorhandenen Lotka-Volterra-Lernprogramm des Kurses angeregt. Darstellung und Aufgaben sind für diese Einheit entwickelt.

## Darstellung und Rechenmodelle

- **Spannungsmessung.** Das Experiment nutzt einen vereinfachten Querschnitt des ruhenden Axons mit dem Modellwert −70 mV. Die Spannung wird als Differenz zwischen Messspitze und feststehender Bezugselektrode angezeigt. [Hodgkin und Huxley (1939)](https://doi.org/10.1038/144710a0)
- **Biomembran.** Die Zeichnung hebt Phospholipide, einen Kanal und einen Transporter hervor. Weitere Bestandteile sind ausgeblendet. [Singer und Nicolson (1972)](https://pubmed.ncbi.nlm.nih.gov/4333397/)
- **Diffusion.** Ungeladene Teilchen bewegen sich mit wechselnder Richtung in zwei gleich großen Kammern. Die Teilchenzahlen stammen aus der Animation. Zeit und Größe sind schematisch.
- **Ionenverteilung.** Das Experiment startet bei 0 mV und lässt nach dem Öffnen nur K⁺ passieren. Die Pfeile vergleichen den Beitrag des Konzentrationsgefälles und den Beitrag der Spannung zur elektrochemischen Triebkraft. Die Konzentrationsänderungen werden für zwei gleich große Volumina und eine angenommene Membrankapazität von 3 F pro Liter Innenvolumen aus der Ladungstrennung berechnet. Der zeitliche Verlauf ist veranschaulichend. A⁻ steht für weitere negative Ladungen. [Hodgkin und Katz (1949)](https://doi.org/10.1113/jphysiol.1949.sp004310) · [Cole und Curtis (1941)](https://doi.org/10.1085/jgp.25.1.29)
- **Ruhepotenzial.** Die Goldman-Hodgkin-Katz-Gleichung berechnet hier das Potenzial aus den Konzentrationen und Durchlässigkeiten für Na⁺ und K⁺. Chlorid ist ausgeblendet. Die Ionenverteilung bleibt bei jeder Einstellung konstant. In lebenden Zellen erhält die Natrium-Kalium-Pumpe die Konzentrationsgradienten langfristig. Die Kurve nähert sich dem berechneten Wert mit einer festgelegten Zeitkonstante. [Hodgkin und Katz (1949)](https://doi.org/10.1113/jphysiol.1949.sp004310)
- **Aktionspotenzial.** Der Versuch berechnet einen einzelnen Membranabschnitt nach dem Hodgkin-Huxley-Modell des Tintenfisch-Riesenaxons. Die Leitfähigkeiten ändern sich mit Spannung und Zeit. Die Kanalblockaden sind idealisiert. Die K⁺-Blockade senkt die maximale spannungsabhängige K⁺-Leitfähigkeit um 25 %. Die Einstellungen zum Ruhepotenzial gelten nur in diesem Versuchsbereich. [Hodgkin und Huxley (1952)](https://doi.org/10.1113/jphysiol.1952.sp004764)
- **Darstellung.** Die Ionen und Kanäle sind schematisch gezeichnet. Im K⁺-Versuch zeigen bewegte Teilchen am Kanal die Durchtritte in beide Richtungen qualitativ an. In den übrigen Versuchen zeigen sie die Richtung und grobe Stärke des Nettostroms. Im Aktionspotenzial-Modus sind kleine Hintergrundströme und Leckkanäle nicht eingezeichnet. Öffnung, Richtungspfeil und Teilchen verwenden denselben schematischen Kanalzustand; die verzögerte K⁺-Öffnung und das allmähliche Schließen bleiben sichtbar. Die Darstellungsgrenzen verändern die berechnete Spannungskurve nicht. Die Reizstärke ist im Modell die Stärke eines für eine Millisekunde eingespritzten Stroms.

Die Erkundungen greifen den [Kernlehrplan Biologie NRW](https://lehrplannavigator.nrw.de/system/files/media/document/file/gost_klp_bi_2022_06_07_0.pdf#page=43), Kapitel 2.3.2, auf. Im Zentrum stehen Hypothesen zum Ruhepotenzial, die Erklärung von Potenzialkurven und der Zusammenhang zwischen Bau und Funktion der Membran.
