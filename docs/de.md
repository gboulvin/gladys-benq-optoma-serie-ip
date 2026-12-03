# BenQ / Optoma (série/IP)

Steuern Sie BenQ- und Optoma-Beamer im lokalen Netzwerk.

## Installation

1. Öffnen Sie in Gladys **Integrationen** und dann den Store für externe Integrationen.
2. Suchen Sie **BenQ / Optoma (série/IP)** und klicken Sie auf **Installieren**.
3. Warten Sie, bis der Container gestartet ist: Die Integration erscheint in der Liste.

## Konfiguration

Aktivieren Sie die Netzwerksteuerung des Projektors (oder schließen Sie eine Seriell-Ethernet-Bridge an den RS-232-Port an) und öffnen Sie den Tab **Konfiguration**:

- **Marke**: Optoma oder BenQ.
- **Adresse**: IP-Adresse oder Hostname des Projektors (oder der Bridge).
- **TCP-Port**: 23 für Optoma, meist 8000 bei einer BenQ-Seriell-Bridge.
- **Optoma-Projektor-ID**: die im Projektormenü eingestellte ID (Standard 0).
- **Aktualisierungsintervall**: wie oft gelesen wird (mindestens 60 s).

Klicken Sie auf **Verbindung testen**. Alles bleibt in Ihrem lokalen Netzwerk: keine Cloud, kein Konto.

## Verwendung

Fügen Sie das Gerät **Projektor** im Tab Erkennung hinzu. Es hat vier Funktionen: **Ein/Aus** und **Bild stumm** (steuerbar), **Eingang** und **Lampenstunden** (nur lesbar). Im Standby beantworten die meisten Modelle nur die Betriebsabfrage, die übrigen Werte behalten ihren letzten Zustand.

## Szenen und Dashboards

- **Auslöser**: _Projektor ein- oder ausgeschaltet_, _Eingang gewechselt_ und _Projektor nicht erreichbar_. Sie werden durch die Abfrage ausgelöst (z. B. Änderung per Fernbedienung), nie durch einen von Gladys gesendeten Befehl, sodass keine Szene in eine Schleife gerät.
- **Aktionen**: _Projektor ein- oder ausschalten_, _Projektor-Eingang wählen_ (HDMI 1, HDMI 2, VGA) und _Projektorstatus aktualisieren_.
- **Widget**: _Projektor_ zeigt Status, Eingang und Lampenstunden mit Schaltflächen für Ein/Aus und HDMI 1 oder 2.

Die Eingangscodes können je nach Modell abweichen: Schaltet ein Eingang nicht um, prüfen Sie das Protokollhandbuch Ihres Modells.

## Hilfe

Eine Frage oder ein Problem? Fragen Sie im [Gladys-Community-Forum](https://community.gladysassistant.com) oder öffnen Sie ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-benq-optoma-serie-ip/issues).
