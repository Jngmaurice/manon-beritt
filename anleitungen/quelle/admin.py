from bausteine import busy, cover, document, free, page, phone, pill, week_head

L = "Anleitung für Manon"

pages = [
    cover(
        "Anleitung für die Verwaltung",
        "Deine Beritt-Planung",
        "So trägst du deine freien Zeiten ein, lädst Besitzer ein und behältst alle Ritte im Blick – am Handy wie am Computer.",
        [
            "Anmelden &amp; App aufs Handy",
            "Erste Schritte (Checkliste)",
            "Benutzer anlegen",
            "Rechte erklärt",
            "Pferde anlegen",
            "Freie Zeiten eintragen",
            "Der Kalender",
            "Buchungen verwalten",
            "Nach dem Ritt",
            "Urlaub &amp; Krankheit",
            "Monatsübersicht &amp; Einstellungen",
            "Häufige Fragen",
        ],
    ),
    # ------------------------------------------------------------------ 2
    page(2, L, f"""
<p class="kicker">Schritt 1</p>
<h2>Anmelden &amp; App aufs Handy</h2>
<p class="lead">Die App läuft im Browser – du kannst sie aber wie eine normale App auf den Startbildschirm legen.</p>
<div class="grid-text-phone">
<div>
  <h3 style="margin-top:0">Anmelden</h3>
  <ol class="steps">
    <li>Öffne die Adresse deiner App im Browser.</li>
    <li>Benutzername: <b>Manon</b><br>(Groß- und Kleinschreibung ist egal)</li>
    <li>Dein <b>Passwort</b> eingeben und <span class="btnlike">Anmelden</span> tippen – fertig.</li>
  </ol>
  <div class="tip"><strong>Dein Konto hat alle Rechte.</strong> Nur du kannst Benutzer anlegen, Passwörter vergeben, freie Zeiten eintragen und alle Buchungen ändern. Dein Passwort änderst du unter <b>Verwaltung → Einstellungen</b>. Bitte gut merken – es gibt keine „Passwort vergessen“-Mail.</div>

  <h3>Auf den Startbildschirm legen</h3>
  <div class="card">
    <b>iPhone (Safari):</b> unten auf <i>Teilen</i> <span style="font-size:12pt">⬆︎</span> tippen → <i>Zum Home-Bildschirm</i> → <i>Hinzufügen</i>.
  </div>
  <div class="card">
    <b>Android (Chrome):</b> oben rechts auf <b>⋮</b> tippen → <i>App installieren</i> bzw. <i>Zum Startbildschirm hinzufügen</i>.
  </div>
  <p style="color:var(--muted)">Danach findest du das Hufeisen-Symbol auf deinem Startbildschirm. Du bleibst angemeldet und musst dich nicht jedes Mal neu einloggen.</p>
</div>
{phone('''
  <div style="text-align:center;padding:4mm 0 2mm;font-family:Fraunces;font-size:10pt;font-weight:600">Willkommen</div>
  <div class="lbl">Benutzername</div><div class="field">Manon</div>
  <div class="lbl">Passwort</div><div class="field">••••••••••</div>
  <div class="bigbtn" style="margin-bottom:8mm">Anmelden</div>
''', tab="Kalender", tabs=("Kalender", "Termine", "Pferde", "Verwaltung"))}
</div>
"""),
    # ------------------------------------------------------------------ 3
    page(3, L, """
<p class="kicker">Schritt 2</p>
<h2>Erste Schritte – deine Checkliste</h2>
<p class="lead">Die App startet ganz leer. In dieser Reihenfolge bist du in etwa 15 Minuten startklar.</p>
<div class="card" style="padding:7mm 8mm">
<ul class="check" style="font-size:11pt">
  <li><b>Einstellungen prüfen</b> – <i>Verwaltung → Einstellungen</i>: Pufferzeit zwischen zwei Ritten (z. B. 15 Minuten) und Absagefrist für Besitzer (Standard 24 Stunden).</li>
  <li><b>Benutzer anlegen</b> – <i>Verwaltung → Besitzer → Neuer Benutzer</i>: Name, Benutzername, Passwort, Farbe, Rechte.</li>
  <li><b>Pferde anlegen</b> – <i>Pferde → Pferd anlegen</i>: Besitzer wählen, Name, Stall und Besonderheiten.</li>
  <li><b>Freie Zeiten eintragen</b> – <i>Verwaltung → Freie Zeiten</i>, am besten als „jede Woche“.</li>
  <li><b>Zugangsdaten verschicken</b> – schick jedem Besitzer die Adresse der App, Benutzername und Passwort sowie die Anleitung (PDF „Anleitung für Pferdebesitzer“).</li>
</ul>
</div>

<h3>Vorlage zum Verschicken (z. B. per WhatsApp)</h3>
<div class="quote">Hallo! 🐴
Ab sofort kannst du deine Beritt-Termine direkt bei mir online eintragen:
👉 [Adresse der App]

Deine Zugangsdaten:
Benutzername: [Benutzername]
Passwort: [Passwort]

Das Passwort kannst du nach dem Anmelden unter „Termine“ selbst ändern.
Tipp: Leg dir die Seite auf den Startbildschirm, dann hast du sie wie eine App.

Liebe Grüße, Manon</div>

<div class="tip" style="margin-top:6mm"><strong>Gut zu wissen:</strong> Niemand kann sich selbst registrieren. Nur Personen, die du anlegst, kommen in die App. E-Mail-Adressen braucht niemand. Alles wird zentral gespeichert und erscheint sofort auf allen Handys.</div>
"""),
    # ------------------------------------------------------------------ 4
    page(4, L, """
<p class="kicker">Verwaltung → Besitzer</p>
<h2>Benutzer anlegen</h2>
<p class="lead">Jeder Besitzer bekommt eine eigene Farbe – so erkennst du im Kalender auf einen Blick, wer wann kommt.</p>
<ol class="steps">
  <li>Tippe auf <span class="btnlike">+ Neuer Benutzer</span>.</li>
  <li>Trage <b>Name</b>, <b>Benutzername</b> (z. B. „Sabine“) und ein <b>Passwort</b> (mind. 8 Zeichen) ein.</li>
  <li>Wähle eine <b>Farbe</b> (oder über „Eigene“ eine beliebige) und stelle die <b>Berechtigungen</b> ein.</li>
  <li><span class="btnlike">Benutzer anlegen</span> – die App zeigt dir die Zugangsdaten zum Weitergeben.</li>
  <li><b>Passwort vergessen?</b> Beim Benutzer auf <span class="btnlike light">Ändern</span> → <i>Neues Passwort vergeben</i> → <span class="btnlike light">Setzen</span>.</li>
</ol>

<h3>Die Berechtigungen</h3>
<div class="card">
<table class="perm">
  <tr><th>Schalter</th><th>An</th><th>Aus</th></tr>
  <tr><td>Darf buchen</td><td>Kann in deinen freien Zeiten Termine eintragen und eigene ändern.</td><td>Kann den Kalender nur ansehen.</td></tr>
  <tr><td>Darf selbst absagen</td><td>Kann eigene Termine bis zur Absagefrist absagen.</td><td>Absagen nur über dich.</td></tr>
  <tr><td>Sieht Namen anderer</td><td>Sieht bei fremden Terminen Besitzer und Pferd.</td><td>Fremde Termine erscheinen nur als „Belegt“.</td></tr>
  <tr><td>Zugang aktiv</td><td>Kann sich anmelden.</td><td>Gesperrt – z. B. wenn ein Pferd nicht mehr kommt. Alte Ritte bleiben erhalten.</td></tr>
</table>
</div>

<h3>Reihenfolge ändern</h3>
<p>Halte den Griff <b>⋮⋮</b> links neben einem Namen gedrückt und ziehe ihn nach oben oder unten. Die Reihenfolge gilt überall in der App (z. B. bei der Pferdeauswahl und in der Monatsübersicht).</p>
<div class="tip"><strong>Wichtig:</strong> Notizen der Besitzer zu ihren Buchungen sehen immer nur du und der jeweilige Besitzer selbst.</div>
"""),
    # ------------------------------------------------------------------ 5
    page(5, L, f"""
<p class="kicker">Pferde · Verwaltung → Freie Zeiten</p>
<h2>Pferde &amp; freie Zeiten</h2>
<p class="lead">Erst wenn ein Besitzer ein Pferd hat und du freie Zeiten eingetragen hast, kann gebucht werden.</p>
<div class="grid2">
<div>
  <h3 style="margin-top:0">Pferd anlegen</h3>
  <ol class="steps">
    <li><i>Pferde</i> → <span class="btnlike">+ Pferd anlegen</span></li>
    <li><b>Besitzer</b> wählen, <b>Name</b> und <b>Stall</b> eintragen.</li>
    <li>Unter <b>Besonderheiten beim Reiten</b> alles notieren, was wichtig ist – z. B. „schreckhaft bei Planen“, „nur Schritt“, Gebiss.</li>
  </ol>
  <p>Die Besonderheiten siehst du bei jeder Buchung, wenn du sie antippst. Pferde, die pausieren, stellst du auf <b>nicht aktiv</b> – dann können sie nicht gebucht werden.</p>
</div>
<div>
  <h3 style="margin-top:0">Freie Zeit eintragen</h3>
  <ol class="steps">
    <li><span class="btnlike">+ Eintragen</span> oder im Kalender bei einem Tag auf <b>+ Freie Zeit</b>.</li>
    <li>Datum, <b>von</b> und <b>bis</b> wählen, optional Ort und Notiz.</li>
    <li><b>Jede Woche wiederholen</b> einschalten, wenn die Zeit regelmäßig ist – z. B. <i>jeden Dienstag 14:00–18:00</i>.</li>
  </ol>
</div>
</div>

<h3>Einzelne Tage ändern</h3>
<p>Tippe im Kalender bei der Zeit auf <b>Ändern</b>. Bei wiederkehrenden Zeiten gilt die Änderung nur für diesen einen Tag. Dort kannst du auch <b>nur diesen Tag löschen</b> oder die <b>Serie ab diesem Tag beenden</b>.</p>

<div class="tip warn"><strong>Wenn schon Termine drin sind:</strong> Kürzt oder löschst du eine Zeit, in der schon gebucht wurde, zeigt dir die App vorher genau, wer betroffen ist. Erst wenn du <span class="btnlike" style="background:var(--danger)">Trotzdem fortfahren</span> tippst, werden diese Termine abgesagt. Die Besitzer sehen die Absage mit Grund unter „Meine Termine“.</div>

<h3>So entsteht die Buchbarkeit</h3>
<p>Die Besitzer buchen <b>innerhalb</b> deiner freien Zeit: Pferd, Startzeit (im Viertelstunden-Takt) und Dauer – 30, 45, 60 oder 90 Minuten. Der Rest des Zeitfensters bleibt für andere frei. Die eingestellte <b>Pufferzeit</b> hält die App zwischen zwei Terminen automatisch frei. Zwei Buchungen zur selben Zeit sind technisch ausgeschlossen – auch wenn zwei Leute gleichzeitig tippen.</p>
"""),
    # ------------------------------------------------------------------ 6
    page(6, L, f"""
<p class="kicker">Kalender</p>
<h2>Der Kalender</h2>
<p class="lead">Er öffnet immer die aktuelle Woche und springt jeden Montag um 0:00 Uhr von selbst weiter.</p>
<div class="grid-text-phone">
<div>
  <div class="card">
  <div class="legend">
    <span class="sw free"></span><span><b>Frei</b> – hier kann gebucht werden</span>
    <span class="sw other"></span><span><b>Gebucht</b> – in der Farbe des Besitzers, mit Name und Pferd</span>
    <span class="sw busy"></span><span><b>Belegt</b> – so sehen Besitzer ohne Namensrecht fremde Termine</span>
    <span class="sw block"></span><span><b>Urlaub / Krank</b> – gesperrter Tag</span>
  </div>
  </div>
  <ul style="padding-left:5mm;margin:0">
    <li style="margin-bottom:2mm"><b>‹ ›</b> blättern zwischen den Wochen. Zurück unbegrenzt, nach vorn höchstens zwei Wochen.</li>
    <li style="margin-bottom:2mm"><b>Heute</b> bringt dich zurück zur aktuellen Woche.</li>
    <li style="margin-bottom:2mm">Oben steht die <b>Kalenderwoche</b> und das Datum.</li>
    <li style="margin-bottom:2mm">Ein <b>✓</b> hinter der Uhrzeit heißt: <i>geritten</i>.</li>
    <li style="margin-bottom:2mm">Am Handy siehst du die Woche als Liste von Tagen, am Computer als sieben Spalten.</li>
    <li>Alles aktualisiert sich <b>live</b> – bucht jemand, siehst du es sofort.</li>
  </ul>
  <div class="tip"><strong>Du darfst mehr als die Besitzer:</strong> Du kannst auch weiter im Voraus planen und vergangene Ritte nachtragen.</div>
</div>
{phone(week_head() + '''
<div class="day"><div class="day-h">Dienstag, 12. Januar</div><div class="day-b"><div class="win">
  <div class="win-t">14:00–18:00 <span>Ändern</span></div>
  ''' + pill("14:00–15:00", "Sabine · Donnerwetter", "#6b8f71") + free("15:15–16:00") + pill("16:00–17:30", "Jonas · Balou", "#b5835a") + '''
</div></div></div>
<div class="day"><div class="day-h">Donnerstag, 14. Januar</div><div class="day-b"><div class="block">Urlaub – nicht verfügbar</div></div></div>
<div class="day"><div class="day-h">Samstag, 16. Januar</div><div class="day-b"><div class="win">
  <div class="win-t">10:00–14:00 <span>Ändern</span></div>
  ''' + free("10:00–14:00") + '''
</div></div></div>
''', tabs=("Kalender", "Termine", "Pferde", "Verwaltung"))}
</div>
"""),
    # ------------------------------------------------------------------ 7
    page(7, L, """
<p class="kicker">Kalender · Termine</p>
<h2>Buchungen verwalten</h2>
<p class="lead">Tippe einen Termin an – dann siehst du alle Details und die Besonderheiten des Pferdes.</p>
<div class="grid2">
<div class="card">
  <h3 style="margin-top:0">Selbst eintragen</h3>
  <p>Tippe auf ein grünes <b>Frei · Buchen</b>-Feld, wähle das Pferd (nach Besitzer sortiert), Dauer und Startzeit und tippe auf <span class="btnlike">Verbindlich buchen</span>.</p>
</div>
<div class="card">
  <h3 style="margin-top:0">Verschieben</h3>
  <p>Termin antippen → <span class="btnlike light">Verschieben</span>. Wähle einen anderen Tag der angezeigten Woche, eine neue Startzeit oder Dauer.</p>
</div>
<div class="card">
  <h3 style="margin-top:0">Absagen</h3>
  <p>Termin antippen → <span class="btnlike light">Absagen</span>, optional einen Grund angeben. Du kannst jederzeit absagen – auch nach Ablauf der Frist.</p>
</div>
<div class="card">
  <h3 style="margin-top:0">Alle Termine</h3>
  <p>Unter <b>Termine</b> findest du alle Buchungen als Liste: <i>Kommend</i>, <i>Vergangen</i> und <i>Abgesagt</i> – mit Gründen und Notizen.</p>
</div>
</div>

<p class="kicker" style="margin-top:6mm">Nach dem Ritt</p>
<h2 style="font-size:17pt">Als „geritten“ markieren</h2>
<ol class="steps" style="margin-top:3mm">
  <li>Den Termin im Kalender antippen.</li>
  <li>Unter <b>Notiz nach dem Ritt</b> kurz schreiben, wie es lief – z. B. <i>„Gut gelaufen, viel Schritt und Trab, rechte Hand etwas steif.“</i></li>
  <li><span class="btnlike">Als geritten markieren</span> tippen. Der Besitzer sieht deine Notiz sofort unter „Meine Termine“.</li>
</ol>
<div class="tip"><strong>Warteliste:</strong> Ist eine Zeit ausgebucht, können sich Besitzer auf die Warteliste setzen. Du siehst unter der Zeit, wer wartet. Sagt jemand ab, bekommen die Wartenden in der App den Hinweis „Es ist etwas frei geworden“ – wer zuerst bucht, bekommt den Platz.</div>
"""),
    # ------------------------------------------------------------------ 8
    page(8, L, """
<p class="kicker">Verwaltung</p>
<h2>Urlaub, Übersicht &amp; Einstellungen</h2>
<p class="lead">Alles, was du nicht täglich brauchst – aber wenn, dann schnell.</p>

<div class="card">
  <h3 style="margin-top:0">Urlaub &amp; Krankheit</h3>
  <p><i>Verwaltung → Urlaub &amp; Krankheit</i>: Art wählen (Urlaub, Krank, Sonstiges), <b>von</b> und <b>bis einschließlich</b> eintragen, <span class="btnlike">Tage sperren</span>. Gibt es an diesen Tagen schon Termine, zeigt die App sie dir vorher an. Nach deiner Bestätigung werden sie abgesagt und die Besitzer sehen den Grund („Manon ist im Urlaub“ bzw. „… leider krank“). Die Notiz im Feld bleibt nur für dich.</p>
</div>
<div class="card">
  <h3 style="margin-top:0">Monatsübersicht</h3>
  <p>Zeigt pro Besitzer und Pferd, wie viele Ritte im Monat <b>geritten</b>, noch <b>offen</b> oder <b>abgesagt</b> sind – inklusive gerittener Stunden. Praktisch für die Abrechnung. Mit ‹ › wechselst du den Monat.</p>
</div>
<div class="card">
  <h3 style="margin-top:0">Einstellungen</h3>
  <p><b>Pufferzeit:</b> Zeit zwischen zwei Terminen zum Umsatteln oder Fahren. <b>Absagefrist:</b> bis wie viele Stunden vorher Besitzer selbst ändern oder absagen dürfen (Standard 24 h). <b>Passwort ändern:</b> dein eigenes Passwort, ganz unten.</p>
</div>
<div class="card">
  <h3 style="margin-top:0">Termine im Handykalender</h3>
  <p>Unter <b>Termine</b> ganz unten auf <span class="btnlike">Kalender abonnieren</span> tippen. Alle Buchungen erscheinen dann automatisch im Kalender deines Handys und aktualisieren sich selbst.</p>
</div>
"""),
    # ------------------------------------------------------------------ 9
    page(9, L, """
<p class="kicker">Hilfe</p>
<h2>Häufige Fragen</h2>
<dl class="faq">
  <dt>Ein Besitzer kommt nicht rein.</dt>
  <dd>Prüfe unter <i>Besitzer</i> den Benutzernamen und ob der Zugang aktiv ist. Im Zweifel vergibst du beim Benutzer unter <i>Ändern</i> einfach ein neues Passwort.</dd>
  <dt>Ein Besitzer kann nicht buchen.</dt>
  <dd>Hat er ein <b>aktives Pferd</b>? Ist <b>„Darf buchen“</b> eingeschaltet? Liegt die Zeit mehr als zwei Wochen in der Zukunft oder in der Vergangenheit?</dd>
  <dt>Warum steht bei manchen Zeiten „frei“, aber man kann nicht buchen?</dt>
  <dd>Die Zeit liegt schon in der Vergangenheit – oder der freie Rest ist kürzer als 30 Minuten (inklusive Pufferzeit).</dd>
  <dt>Kann ich eine Absage rückgängig machen?</dt>
  <dd>Abgesagte Termine bleiben in der Liste stehen. Trag den Termin einfach neu ein – im Kalender über „Frei · Buchen“.</dd>
  <dt>Was passiert mit Terminen, wenn ich eine Sperre wieder aufhebe?</dt>
  <dd>Bereits abgesagte Termine kommen nicht automatisch zurück. Die Zeiten sind aber wieder buchbar.</dd>
  <dt>Ein Pferd kommt nicht mehr.</dt>
  <dd>Pferd auf „nicht aktiv“ stellen – ggf. auch den Besitzer deaktivieren. Die Monatsübersicht bleibt vollständig.</dd>
  <dt>Sehen die Besitzer, was andere ins Notizfeld schreiben?</dt>
  <dd>Nein. Notizen sehen nur du und der jeweilige Besitzer.</dd>
  <dt>Wird die Sommerzeit berücksichtigt?</dt>
  <dd>Ja. Eine Zeit wie „Dienstag 14:00 Uhr“ bleibt auch nach der Zeitumstellung 14:00 Uhr.</dd>
</dl>
<div class="tip" style="margin-top:8mm"><strong>Deine Zugangsdaten:</strong> Benutzername <b>Manon</b> – das Passwort kennst nur du. Gib es nicht weiter; jeder Besitzer bekommt von dir seinen eigenen Zugang.</div>
"""),
]

HTML = document("Anleitung für Manon – Manon Theobald Beritt", pages)
