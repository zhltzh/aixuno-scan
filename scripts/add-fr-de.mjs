// One-shot generator: add fr/de locales to Aixuno Scan.
// - Rewrites head SEO (lang/title/desc/canonical/hreflang/og/JSON-LD) for fr/de pages
// - Replaces prose bodies with translations
// - Extends lang-switch buttons on every existing page (en/zh/ja/ko)
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const BASE = 'https://scan.aixuno.com';

// page slug -> { fr: {title, desc, body}, de: {...} }
// body: HTML inside <section class="prose-page">; null = keep English body (runtime i18n)
const PAGES = {
  index: {
    fr: {
      title: 'Scanner de documents en ligne gratuit — local, sans envoi | Aixuno Scan',
      desc: 'Transformez vos photos de téléphone en scans professionnels : détection des bords, filtres, OCR et PDF, 100% local, gratuit, sans inscription.',
      body: null,
      ldName: 'Scanner de documents en ligne gratuit | Aixuno Scan',
    },
    de: {
      title: 'Kostenloser Online-Dokumentenscanner — lokal, ohne Upload | Aixuno Scan',
      desc: 'Handyfotos in professionelle Scans verwandeln: Kantenerkennung, Filter, OCR und PDF, 100% lokal, kostenlos, ohne Anmeldung.',
      body: null,
      ldName: 'Kostenloser Online-Dokumentenscanner | Aixuno Scan',
    },
  },
  about: {
    fr: {
      title: 'À propos | Aixuno Scan',
      desc: 'À propos d’Aixuno Scan — un scanner de documents gratuit et local-first qui tourne entièrement dans votre navigateur. Membre de l’écosystème Aixuno.',
      body: `<h1>À propos d’Aixuno Scan</h1>
        <p class="updated">Dernière mise à jour : novembre 2026</p>
        <p>Aixuno Scan est un scanner de documents en ligne gratuit qui tourne entièrement dans votre navigateur. Il transforme les photos de téléphone en scans nets et professionnels — détection automatique des bords, correction de perspective, filtres d’amélioration et OCR sur l’appareil — sans jamais envoyer vos fichiers à un serveur.</p>
        <h2>Pourquoi local-first</h2>
        <p>Les documents scannés sont souvent les fichiers les plus sensibles : contrats, pièces d’identité, dossiers médicaux, notes de cours. Nous pensons qu’un scanner ne devrait jamais vous demander de les confier. C’est pourquoi chaque étape — détection, filtrage, OCR et création du PDF — se déroule sur votre appareil.</p>
        <h2>L’écosystème Aixuno</h2>
        <p>Aixuno Scan fait partie de la famille d’outils Aixuno : convertisseur Markdown, outils d’image Pixkit, compression de fichiers, utilitaires PDF, détourage IA, restauration de vieilles photos et suppression de filigrane vidéo. Chaque outil est gratuit, sans compte, et traite vos fichiers localement dès que la tâche le permet.</p>`,
    },
    de: {
      title: 'Über uns | Aixuno Scan',
      desc: 'Über Aixuno Scan — ein kostenloser, lokal arbeitender Dokumentenscanner, der vollständig im Browser läuft. Teil des Aixuno-Ökosystems.',
      body: `<h1>Über Aixuno Scan</h1>
        <p class="updated">Zuletzt aktualisiert: November 2026</p>
        <p>Aixuno Scan ist ein kostenloser Online-Dokumentenscanner, der vollständig in Ihrem Browser läuft. Er verwandelt Handyfotos in knackige, professionelle Scans — automatische Kantenerkennung, Perspektivkorrektur, Verbesserungsfilter und OCR auf dem Gerät — und Ihre Dateien werden nie auf einen Server hochgeladen.</p>
        <h2>Warum lokal zuerst</h2>
        <p>Gescannte Dokumente sind oft die sensibelsten Dateien: Verträge, Ausweise, Krankenakten, Vorlesungsnotizen. Unserer Ansicht nach sollte ein Scanner diese niemals verlangen. Deshalb geschieht jeder Schritt — Erkennung, Filter, OCR und PDF-Erstellung — auf Ihrem Gerät.</p>
        <h2>Das Aixuno-Ökosystem</h2>
        <p>Aixuno Scan ist Teil der Aixuno-Werkzeugfamilie: Markdown-Konverter, Pixkit-Bildwerkzeuge, Dateikomprimierung, PDF-Utilities, KI-Freisteller, Restaurierung alter Fotos und Wasserzeichen-Entfernung. Jedes Tool ist kostenlos, ohne Konto, und verarbeitet Ihre Dateien lokal, wann immer die Aufgabe es erlaubt.</p>`,
    },
  },
  contact: {
    fr: {
      title: 'Nous contacter | Aixuno Scan',
      desc: 'Écrivez à l’équipe Aixuno Scan : questions, retours ou idées de partenariat.',
      body: `<h1>Nous contacter</h1>
        <p class="updated">Dernière mise à jour : novembre 2026</p>
        <p>Nous lisons chaque message et répondons généralement sous quelques jours.</p>
        <h2>E-mail</h2>
        <p><a href="mailto:hello@aixuno.com">hello@aixuno.com</a></p>
        <h2>Retours</h2>
        <p>Un bug repéré, une idée de fonction ? Indiquez le navigateur et l’appareil utilisés et joignez si possible un scan d’exemple — merci d’éviter les documents privés ou sensibles.</p>`,
    },
    de: {
      title: 'Kontakt | Aixuno Scan',
      desc: 'Schreiben Sie dem Aixuno Scan Team: Fragen, Feedback oder Kooperationsideen.',
      body: `<h1>Kontakt</h1>
        <p class="updated">Zuletzt aktualisiert: November 2026</p>
        <p>Wir lesen jede Nachricht und antworten meist innerhalb weniger Tage.</p>
        <h2>E-Mail</h2>
        <p><a href="mailto:hello@aixuno.com">hello@aixuno.com</a></p>
        <h2>Feedback</h2>
        <p>Fehler gefunden oder Feature-Idee? Nennen Sie uns Browser und Gerät und hängen Sie nach Möglichkeit einen Beispiel-Scan an — bitte keine privaten oder sensiblen Dokumente senden.</p>`,
    },
  },
  privacy: {
    fr: {
      title: 'Politique de confidentialité | Aixuno Scan',
      desc: 'Confidentialité d’Aixuno Scan — vos documents sont traités entièrement sur votre appareil. Aucun envoi, aucun compte, aucun suivi de vos fichiers.',
      body: `<h1>Politique de confidentialité</h1>
        <p class="updated">Dernière mise à jour : novembre 2026</p>
        <h2>Vos documents restent sur votre appareil</h2>
        <p>Aixuno Scan n’a aucun serveur recevant vos fichiers. Chaque étape — détection des bords, correction de perspective, filtres, OCR et création du PDF — tourne localement dans votre onglet. Vos scans ne quittent jamais votre appareil.</p>
        <h2>Ce que nous stockons</h2>
        <ul>
          <li>Votre préférence de langue, enregistrée dans le localStorage du navigateur. Elle ne quitte jamais votre appareil.</li>
          <li>Les modèles OCR peuvent être mis en cache par votre navigateur, pour un fonctionnement hors ligne après le premier chargement.</li>
        </ul>
        <h2>Ce que nous ne faisons pas</h2>
        <ul>
          <li>Nous n’envoyons, ne stockons ni ne consultons vos documents ou scans.</li>
          <li>Nous n’exigeons ni compte, ni inscription, ni informations personnelles.</li>
          <li>Nous ne suivons pas le contenu de vos documents et n’en dressons aucun profil.</li>
        </ul>
        <h2>Analytique</h2>
        <p>Si des statistiques d’usage agrégées et anonymes sont activées, elles ne comptent que des vues de pages — jamais le contenu des documents, les noms de fichiers ou les images scannées.</p>
        <h2>Contact</h2>
        <p>Des questions sur cette politique ? Écrivez à <a href="mailto:hello@aixuno.com">hello@aixuno.com</a>.</p>`,
    },
    de: {
      title: 'Datenschutzerklärung | Aixuno Scan',
      desc: 'Datenschutz bei Aixuno Scan — Ihre Dokumente werden vollständig auf Ihrem Gerät verarbeitet. Keine Uploads, keine Konten, kein Tracking Ihrer Dateien.',
      body: `<h1>Datenschutzerklärung</h1>
        <p class="updated">Zuletzt aktualisiert: November 2026</p>
        <h2>Ihre Dokumente bleiben auf Ihrem Gerät</h2>
        <p>Aixuno Scan hat keinen Server, der Ihre Dateien empfängt. Jeder Schritt — Kantenerkennung, Perspektivkorrektur, Filter, OCR und PDF-Erstellung — läuft lokal in Ihrem Browser-Tab. Ihre Scans verlassen Ihr Gerät nie.</p>
        <h2>Was wir speichern</h2>
        <ul>
          <li>Ihre Sprachwahl, im localStorage des Browsers. Sie verlässt Ihr Gerät nie.</li>
          <li>OCR-Modelle kann Ihr Browser zwischenspeichern, damit das Tool nach dem ersten Laden offline funktioniert.</li>
        </ul>
        <h2>Was wir nicht tun</h2>
        <ul>
          <li>Wir laden weder Dokumente noch Scans hoch, speichern oder betrachten sie.</li>
          <li>Wir verlangen weder Konten noch Anmeldungen noch persönliche Daten.</li>
          <li>Wir verfolgen nicht den Inhalt Ihrer Dokumente und erstellen daraus keine Profile.</li>
        </ul>
        <h2>Analytik</h2>
        <p>Falls aggregierte, anonyme Nutzungsstatistiken aktiviert sind, zählen sie nur Seitenaufrufe — niemals Dokumentinhalte, Dateinamen oder Scan-Bilder.</p>
        <h2>Kontakt</h2>
        <p>Fragen zu dieser Erklärung? Schreiben Sie an <a href="mailto:hello@aixuno.com">hello@aixuno.com</a>.</p>`,
    },
  },
  terms: {
    fr: {
      title: 'Conditions d’utilisation | Aixuno Scan',
      desc: 'Conditions d’utilisation d’Aixuno Scan — scan local et gratuit, fourni en l’état.',
      body: `<h1>Conditions d’utilisation</h1>
        <p class="updated">Dernière mise à jour : novembre 2026</p>
        <h2>1. Le service</h2>
        <p>Aixuno Scan est un scanner de documents gratuit dans le navigateur, fourni « en l’état », sans garantie d’aucune sorte. Nous pouvons modifier, suspendre ou interrompre tout ou partie du service à tout moment.</p>
        <h2>2. Votre contenu</h2>
        <p>Vos documents sont traités sur votre appareil et ne nous sont jamais transmis. Vous conservez tous les droits sur tout ce que vous scannez, exportez ou créez avec l’outil. Nous ne revendiquons aucune propriété sur votre contenu.</p>
        <h2>3. Usage acceptable</h2>
        <p>Vous acceptez de ne pas utiliser Aixuno Scan pour traiter des contenus auxquels vous n’avez pas droit, ni pour enfreindre une loi applicable. L’usage automatisé abusif du site ou les tentatives de perturbation de sa disponibilité sont interdits.</p>
        <h2>4. Limitation de responsabilité</h2>
        <p>Dans la mesure permise par la loi, Aixuno n’est pas responsable des dommages, pertes de données ou préjudices liés à l’utilisation ou à l’impossibilité d’utiliser ce service. Conservez toujours vos propres sauvegardes des documents importants.</p>
        <h2>5. Modifications</h2>
        <p>Nous pouvons mettre à jour ces conditions ponctuellement. La poursuite de l’utilisation du service après l’entrée en vigueur des modifications vaut acceptation des conditions révisées.</p>`,
    },
    de: {
      title: 'Nutzungsbedingungen | Aixuno Scan',
      desc: 'Nutzungsbedingungen von Aixuno Scan — kostenloses, lokales Scannen, wie besehen bereitgestellt.',
      body: `<h1>Nutzungsbedingungen</h1>
        <p class="updated">Zuletzt aktualisiert: November 2026</p>
        <h2>1. Der Dienst</h2>
        <p>Aixuno Scan ist ein kostenloser Browser-Dokumentenscanner, der „wie besehen“ und ohne jegliche Gewährleistung bereitgestellt wird. Wir können den Dienst jederzeit ganz oder teilweise ändern, aussetzen oder einstellen.</p>
        <h2>2. Ihre Inhalte</h2>
        <p>Ihre Dokumente werden auf Ihrem Gerät verarbeitet und nie an uns übertragen. Sie behalten sämtliche Rechte an allem, was Sie scannen, exportieren oder mit dem Tool erstellen. Wir erheben kein Eigentum an Ihren Inhalten.</p>
        <h2>3. Zulässige Nutzung</h2>
        <p>Sie verpflichten sich, Aixuno Scan nicht für Inhalte zu nutzen, zu denen Sie kein Recht haben, und kein geltendes Recht zu verletzen. Automatisierter Missbrauch der Seite oder Versuche, ihre Verfügbarkeit zu stören, sind untersagt.</p>
        <h2>4. Haftungsbeschränkung</h2>
        <p>Soweit gesetzlich zulässig haftet Aixuno nicht für Schäden, Datenverluste oder Verluste aus der Nutzung oder Unmöglichkeit der Nutzung dieses Dienstes. Bewahren Sie eigene Sicherungen wichtiger Dokumente auf.</p>
        <h2>5. Änderungen</h2>
        <p>Wir können diese Bedingungen gelegentlich aktualisieren. Die fortgesetzte Nutzung nach Inkrafttreten von Änderungen gilt als Annahme der überarbeiteten Bedingungen.</p>`,
    },
  },
  disclaimer: {
    fr: {
      title: 'Avertissement | Aixuno Scan',
      desc: 'Avertissement d’Aixuno Scan — qualité du scan, précision OCR et documents juridiques.',
      body: `<h1>Avertissement</h1>
        <p class="updated">Dernière mise à jour : novembre 2026</p>
        <h2>Qualité du scan</h2>
        <p>La détection automatique des bords, la correction de perspective et les filtres sont des algorithmes au mieux-effort. Les résultats dépendent de l’éclairage, de la qualité de l’appareil et de l’état du document. Vérifiez toujours le résultat avant de vous fier à un scan.</p>
        <h2>Précision de l’OCR</h2>
        <p>L’OCR sur l’appareil est une commodité puissante, mais pas parfaite. Le texte reconnu peut contenir des erreurs, surtout pour l’écriture manuscrite, les pages à faible contraste ou les polices inhabituelles. Relisez les résultats OCR avant de les utiliser dans un contexte juridique, financier ou académique.</p>
        <h2>Pas un conseil juridique</h2>
        <p>Rien sur ce site ne constitue un conseil juridique. Si vous scannez des contrats, des pièces d’identité ou d’autres documents à valeur juridique, consultez un professionnel qualifié sur les exigences qui s’appliquent à vous.</p>
        <h2>Liens externes</h2>
        <p>Les liens vers d’autres outils Aixuno ou des sites tiers sont fournis par commodité. Nous ne sommes pas responsables du contenu ou des pratiques des sites externes.</p>`,
    },
    de: {
      title: 'Haftungsausschluss | Aixuno Scan',
      desc: 'Hinweise zu Aixuno Scan — Scanqualität, OCR-Genauigkeit und rechtliche Dokumente.',
      body: `<h1>Haftungsausschluss</h1>
        <p class="updated">Zuletzt aktualisiert: November 2026</p>
        <h2>Scanqualität</h2>
        <p>Automatische Kantenerkennung, Perspektivkorrektur und Verbesserungsfilter sind Algorithmen nach bestem Bemühen. Ergebnisse hängen von Beleuchtung, Kameraqualität und Dokumentzustand ab. Prüfen Sie die Ausgabe immer, bevor Sie sich auf einen Scan verlassen.</p>
        <h2>OCR-Genauigkeit</h2>
        <p>OCR auf dem Gerät ist ein praktisches Hilfsmittel, aber nicht perfekt. Erkannter Text kann Fehler enthalten, besonders bei Handschrift, kontrastarmen Seiten oder ungewöhnlichen Schriften. Korrekturlesen Sie OCR-Ergebnisse, bevor Sie sie in rechtlichen, finanziellen oder akademischen Kontexten verwenden.</p>
        <h2>Keine Rechtsberatung</h2>
        <p>Nichts auf dieser Seite stellt Rechtsberatung dar. Wenn Sie Verträge, Ausweisdokumente oder andere rechtsbedeutsame Papiere scannen, ziehen Sie einen qualifizierten Fachmann zu den für Sie geltenden Anforderungen hinzu.</p>
        <h2>Externe Links</h2>
        <p>Links zu anderen Aixuno-Tools oder Drittanbieter-Seiten dienen der Bequemlichkeit. Wir sind nicht für Inhalt oder Praktiken externer Seiten verantwortlich.</p>`,
    },
  },
  changelog: {
    fr: {
      title: 'Journal des modifications | Aixuno Scan',
      desc: 'Les nouveautés d’Aixuno Scan — notes de version et mises à jour.',
      body: `<h1>Journal des modifications</h1>
        <p class="updated">Dernière mise à jour : novembre 2026</p>
        <h2>Novembre 2026</h2>
        <ul>
          <li>Ajout de la barre de navigation inter-sites Aixuno, pour rejoindre chaque outil de l’écosystème depuis n’importe quelle page.</li>
          <li>Ajout de l’interface française/allemande et de l’OCR coréen.</li>
          <li>Ajout des pages À propos, Contact, Confidentialité, Conditions, Avertissement et Journal.</li>
          <li>Retrait de l’entrée « AI Tools » retirée et mise à jour de tous les liens de l’écosystème.</li>
        </ul>
        <h2>Première version</h2>
        <ul>
          <li>Détection automatique des bords avec ajustement manuel des coins.</li>
          <li>Cinq filtres d’amélioration, dont Couleur magique et N&B.</li>
          <li>OCR sur l’appareil pour l’anglais et le chinois simplifié.</li>
          <li>Export PDF multipage, PNG et ZIP — tout traité localement.</li>
          <li>Capture photo et support mobile complet.</li>
        </ul>`,
    },
    de: {
      title: 'Änderungsprotokoll | Aixuno Scan',
      desc: 'Neuigkeiten bei Aixuno Scan — Versionshinweise und Updates.',
      body: `<h1>Änderungsprotokoll</h1>
        <p class="updated">Letztes Update: November 2026</p>
        <h2>November 2026</h2>
        <ul>
          <li>Die Aixuno-übergreifende Navigationsleiste wurde hinzugefügt — von jeder Seite zu jedem Tool des Ökosystems.</li>
          <li>Französische/deutsche Oberfläche und koreanische OCR-Unterstützung hinzugefügt.</li>
          <li>Seiten „Über uns“, „Kontakt“, „Datenschutz“, „Nutzungsbedingungen“, „Haftungsausschluss“ und „Änderungsprotokoll“ hinzugefügt.</li>
          <li>Der entfernte „AI Tools“-Eintrag wurde gestrichen und alle Ökosystem-Links aktualisiert.</li>
        </ul>
        <h2>Erstveröffentlichung</h2>
        <ul>
          <li>Automatische Kantenerkennung mit manueller Ecken-Feinjustage.</li>
          <li>Fünf Verbesserungsfilter, darunter Magische Farbe und S&W.</li>
          <li>OCR auf dem Gerät für Englisch und vereinfachtes Chinesisch.</li>
          <li>Mehrseitiger PDF-, PNG- und ZIP-Export — alles lokal verarbeitet.</li>
          <li>Kameraaufnahme und vollständige mobile Unterstützung.</li>
        </ul>`,
    },
  },
  'guides/index': {
    fr: {
      title: 'Guides de numérisation — scan téléphone, OCR, ombres, PDF multipage',
      desc: 'Guides pratiques d’Aixuno Scan : numériser du papier en PDF au téléphone, convertir les scans en texte avec l’OCR, scanner des cartes d’identité, supprimer les ombres, fusionner les pages.',
      body: `<nav class="breadcrumb" aria-label="Fil d’Ariane">
          <a href="../index.html">Accueil</a>
          <span aria-hidden="true">›</span>
          <span>Guides</span>
        </nav>
        <h1>Guides de numérisation</h1>
        <p class="updated">Mis à jour en novembre 2026 · 5 guides</p>
        <p class="lead">
          Transformer du papier en vrai scan avec un téléphone dépend rarement de l’appli — ce qui compte, c’est l’éclairage, le cadrage, le choix du filtre et l’organisation du fichier. Chacun de ces cinq guides part d’un cas réel, déroule le flux étape par étape et explique quoi faire quand ça déraille. Lisez-en un, puis ouvrez le scanner et essayez ; la plupart des gens sont à l’aise en dix minutes.
        </p>
        <div class="guide-grid">
          <a class="eco-card" href="../../guides/paper-to-pdf-scan.html">
            <strong>Numériser des documents papier en PDF au téléphone</strong>
            <span class="eco-desc">Le flux complet de la prise de vue à l’export, plus trois détails qui rendent un scan professionnel.</span>
            <span class="eco-go">Lire →</span>
          </a>
          <a class="eco-card" href="../../guides/ocr-editable-text.html">
            <strong>Convertir un scan en texte modifiable avec l’OCR</strong>
            <span class="eco-desc">Pourquoi les PDF image ne se copient pas, et cinq façons d’améliorer la précision de l’OCR.</span>
            <span class="eco-go">Lire →</span>
          </a>
          <a class="eco-card" href="../../guides/scan-id-card.html">
            <strong>Scanner une carte d’identité au téléphone</strong>
            <span class="eco-desc">Éviter les reflets du plastifié, fusionner correctement les deux faces, partager les pièces d’identité en sécurité.</span>
            <span class="eco-go">Lire →</span>
          </a>
          <a class="eco-card" href="../../guides/remove-shadow-clear.html">
            <strong>Supprimer les ombres d’un scan</strong>
            <span class="eco-desc">D’où viennent les ombres, comment les éviter à la prise de vue, et quel filtre utiliser.</span>
            <span class="eco-go">Lire →</span>
          </a>
          <a class="eco-card" href="../../guides/multi-page-pdf.html">
            <strong>Scanner plusieurs pages en un seul PDF</strong>
            <span class="eco-desc">Capture par lot, correction page à page, filtres cohérents et tailles de fichiers raisonnables.</span>
            <span class="eco-go">Lire →</span>
          </a>
        </div>`,
    },
    de: {
      title: 'Anleitungen zum Scannen — Handy-Scan, OCR, Schatten, mehrseitiges PDF',
      desc: 'Praktische Anleitungen von Aixuno Scan: Papier am Handy als PDF scannen, Scans per OCR in Text umwandeln, Ausweise scannen, Schatten entfernen, Seiten zusammenführen.',
      body: `<nav class="breadcrumb" aria-label="Brotkrumen">
          <a href="../index.html">Startseite</a>
          <span aria-hidden="true">›</span>
          <span>Anleitungen</span>
        </nav>
        <h1>Anleitungen zum Scannen</h1>
        <p class="updated">Aktualisiert November 2026 · 5 Anleitungen</p>
        <p class="lead">
          Papier per Handy in einen richtigen Scan zu verwandeln, liegt selten an der App — entscheidend sind Beleuchtung, Ausschnitt, Filterwahl und Dateiorganisation. Jede dieser fünf Anleitungen nimmt ein reales Szenario, geht den Workflow Schritt für Schritt durch und erklärt, was bei Problemen zu tun ist. Lesen Sie eine, öffnen Sie dann den Scanner und probieren Sie es aus; die meisten sind in zehn Minuten sicher.
        </p>
        <div class="guide-grid">
          <a class="eco-card" href="../../guides/paper-to-pdf-scan.html">
            <strong>Papierdokumente am Handy als PDF scannen</strong>
            <span class="eco-desc">Der komplette Ablauf von Aufnahme bis Export, plus drei Details, die einen Scan professionell wirken lassen.</span>
            <span class="eco-go">Lesen →</span>
          </a>
          <a class="eco-card" href="../../guides/ocr-editable-text.html">
            <strong>Einen Scan per OCR in editierbaren Text umwandeln</strong>
            <span class="eco-desc">Warum reine Bild-PDFs nicht kopierbar sind, und fünf Wege zur besseren OCR-Genauigkeit.</span>
            <span class="eco-go">Lesen →</span>
          </a>
          <a class="eco-card" href="../../guides/scan-id-card.html">
            <strong>Ausweiskarte mit dem Handy scannen</strong>
            <span class="eco-desc">Glanzreflexe vermeiden, beide Seiten korrekt zusammenführen und Ausweisdokumente sicher teilen.</span>
            <span class="eco-go">Lesen →</span>
          </a>
          <a class="eco-card" href="../../guides/remove-shadow-clear.html">
            <strong>Schatten aus einem Scan entfernen</strong>
            <span class="eco-desc">Woher Schatten kommen, wie man sie bei der Aufnahme vermeidet und welcher Filter hilft.</span>
            <span class="eco-go">Lesen →</span>
          </a>
          <a class="eco-card" href="../../guides/multi-page-pdf.html">
            <strong>Mehrere Seiten in ein PDF scannen</strong>
            <span class="eco-desc">Stapelaufnahme, Korrektur pro Seite, einheitliche Filter und sinnvolle Dateigrößen.</span>
            <span class="eco-go">Lesen →</span>
          </a>
        </div>`,
    },
  },
};

const pathFor = (slug) => (slug === 'index' ? 'index.html' : `${slug}.html`);
const urlFor = (lang, slug) => {
  const p = pathFor(slug);
  return lang === 'en' ? `${BASE}/${p}` : `${BASE}/${lang}/${p}`;
};

const hreflangOf = (lang) =>
  lang === 'zh' ? 'zh-CN' : lang === 'ko' ? 'ko-KR' : lang === 'fr' ? 'fr' : lang === 'de' ? 'de' : lang;

function buildHreflangBlock(slug) {
  const langs = ['en', 'zh', 'ja', 'ko', 'fr', 'de'];
  return langs
    .map((l) => `    <link rel="alternate" hreflang="${hreflangOf(l)}" href="${urlFor(l, slug)}" />`)
    .join('\n') + `\n    <link rel="alternate" hreflang="x-default" href="${urlFor('en', slug)}" />`;
}

function rewriteHead(html, lang, slug, cfg) {
  let out = html;
  const pagePath = pathFor(slug);
  const canonical = urlFor(lang, slug);
  const htmlLang = lang === 'fr' ? 'fr' : lang === 'de' ? 'de' : lang;
  out = out.replace(/<html lang="[^"]*"/, `<html lang="${htmlLang}"`);
  out = out.replace(/<title>[^<]*<\/title>/, `<title>${cfg.title}</title>`);
  out = out.replace(/(<meta\s+name="description"\s+content=")[^"]*(")/, `$1${cfg.desc}$2`);
  out = out.replace(/<link rel="canonical" href="[^"]*" \/>/, `<link rel="canonical" href="${canonical}" />`);
  // replace whole hreflang block (from first alternate to x-default line)
  out = out.replace(
    /<link rel="alternate" hreflang="[^"]*" href="[^"]*" \/>(\s*\n\s*<link rel="alternate" hreflang="[^"]*" href="[^"]*" \/>)*\s*\n\s*<link rel="alternate" hreflang="x-default" href="[^"]*" \/>/,
    buildHreflangBlock(slug)
  );
  out = out.replace(/(<meta property="og:url" content=")[^"]*(")/, `$1${canonical}$2`);
  if (cfg.desc) out = out.replace(/(<meta property="og:description" content=")[^"]*(")/, `$1${cfg.desc}$2`);
  if (cfg.ldName) out = out.replace(/"name":"[^"]*"/, `"name":"${cfg.ldName}"`);
  out = out.replace(/"inLanguage":"[a-zA-Z-]*"/, `"inLanguage":"${htmlLang}"`);
  out = out.replace(/"url":"https:\/\/scan\.aixuno\.com[^"]*"/, (m0) => m0); // URLs stay
  return out;
}

function rewriteLangSwitch(html, pageLang, slug) {
  // pageLang = the language directory this page lives in ('en' = root)
  const langs = ['en', 'zh', 'ja', 'ko', 'fr', 'de'];
  const label = { en: 'EN', zh: '中文', ja: '日本語', ko: '한국어', fr: 'Français', de: 'Deutsch' };
  const isGuides = slug === 'guides/index';
  const pagePath = pathFor(slug);
  const hrefFor = (l) => {
    if (l === pageLang) return isGuides ? './index.html' : `./${pagePath}`;
    if (l === 'en') {
      // en pages live at the root
      return isGuides ? `../../${pagePath}` : `../${pagePath}`;
    }
    if (pageLang === 'en') {
      return `../${l}/${pagePath}`;
    }
    return isGuides ? `../../${l}/${pagePath}` : `../${l}/${pagePath}`;
  };
  const buttons = langs
    .map((l) => {
      const active = l === pageLang ? ' active' : '';
      const current = l === pageLang ? ' aria-current="page"' : '';
      return `          <a class="lang-btn${active}" href="${hrefFor(l)}" hreflang="${hreflangOf(l)}"${current}>${label[l]}</a>`;
    })
    .join('\n');
  return html.replace(
    /(<div class="lang-switch" id="lang-switch" role="group" aria-label="[^"]*">)[\s\S]*?(<\/div>)/,
    `$1\n${buttons}\n        $2`
  );
}

function applyBody(html, body) {
  return html.replace(/(<section class="prose-page">)[\s\S]*?(<\/section>)/, `$1\n        ${body}\n      $2`);
}

// --- 1) generate fr/de pages ---
for (const [slug, cfgs] of Object.entries(PAGES)) {
  const src = readFileSync(join(root, pathFor(slug)), 'utf8');
  for (const lang of ['fr', 'de']) {
    const cfg = cfgs[lang];
    let out = rewriteHead(src, lang, slug, cfg);
    if (cfg.body) out = applyBody(out, cfg.body);
    out = rewriteLangSwitch(out, lang, slug);
    const dest = join(root, lang, pathFor(slug));
    const dir = dirname(dest);
    if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
    writeFileSync(dest, out);
    console.log(`written ${lang}/${pathFor(slug)}`);
  }
}

// --- 2) extend hreflang + lang-switch on existing pages ---
const EXISTING = [
  ...Object.keys(PAGES).map((s) => ({ lang: 'en', slug: s })),
  ...['zh', 'ja', 'ko'].flatMap((l) =>
    ['index', 'about', 'contact', 'privacy', 'terms', 'disclaimer', 'changelog', 'guides/index'].map((s) => ({ lang: l, slug: s }))
  ),
];
for (const { lang, slug } of EXISTING) {
  const file = join(root, lang === 'en' ? pathFor(slug) : join(lang, pathFor(slug)));
  if (!existsSync(file)) { console.log(`skip missing ${file}`); continue; }
  let html = readFileSync(file, 'utf8');
  const before = html;
  html = html.replace(
    /<link rel="alternate" hreflang="[^"]*" href="[^"]*" \/>(\s*\n\s*<link rel="alternate" hreflang="[^"]*" href="[^"]*" \/>)*\s*\n\s*<link rel="alternate" hreflang="x-default" href="[^"]*" \/>/,
    buildHreflangBlock(slug)
  );
  html = rewriteLangSwitch(html, lang, slug);
  if (html !== before) {
    writeFileSync(file, html);
    console.log(`updated ${lang === 'en' ? '' : lang + '/'}${pathFor(slug)}`);
  }
}
console.log('done');
