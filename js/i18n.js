// ViralCity AI — interface translations (25 languages) with a small shared dictionary.
// Covers the app shell (bottom navigation), Videos, Statistics, Accounts, Settings, trends,
// series, publication statuses and common messages. French is the fallback.
export const LANGUAGES = [
  { code: 'fr', name: 'Français' }, { code: 'en', name: 'English' }, { code: 'es', name: 'Español' }, { code: 'de', name: 'Deutsch' },
  { code: 'it', name: 'Italiano' }, { code: 'pt', name: 'Português' }, { code: 'nl', name: 'Nederlands' }, { code: 'pl', name: 'Polski' },
  { code: 'ro', name: 'Română' }, { code: 'sv', name: 'Svenska' }, { code: 'da', name: 'Dansk' }, { code: 'fi', name: 'Suomi' },
  { code: 'cs', name: 'Čeština' }, { code: 'hu', name: 'Magyar' }, { code: 'el', name: 'Ελληνικά' }, { code: 'tr', name: 'Türkçe' },
  { code: 'ru', name: 'Русский' }, { code: 'uk', name: 'Українська' }, { code: 'ar', name: 'العربية' }, { code: 'hi', name: 'हिन्दी' },
  { code: 'id', name: 'Bahasa Indonesia' }, { code: 'ja', name: '日本語' }, { code: 'ko', name: '한국어' }, { code: 'zh', name: '中文' },
  { code: 'no', name: 'Norsk' }
];
const STORE_KEY = 'viralcity_lang';
const DICT = {};

DICT.fr = {
  videos: 'Vidéos', stats: 'Statistiques', create: 'Créer', accounts: 'Comptes', settings: 'Paramètres',
  watch: 'Regarder', resume: 'Reprendre', download: 'Télécharger', save: 'Enregistrer', cancel: 'Annuler', close: 'Fermer', loading: 'Chargement…', error: 'Erreur', refresh: 'Actualiser', open: 'Ouvrir',
  videosTitle: 'Bibliothèque', videosLead: 'Retrouve tes vidéos, tes brouillons, tes personnages et tes projets.', noVideos: 'Aucune vidéo pour le moment.', publish: 'Publier', schedule: 'Programmer', platforms: 'Plateformes', caption: 'Légende', dateTime: 'Date et heure', published: 'Publiée', scheduled: 'Programmée', pending: 'En attente', paused: 'En pause', failed: 'Erreur',
  statsTitle: 'Statistiques', statsLead: 'Performances réelles des vidéos publiées sur tes comptes connectés.', noStats: 'Aucune statistique disponible.', views: 'Vues', likes: 'J’aime', comments: 'Commentaires', shares: 'Partages',
  accountsTitle: 'Comptes et publications', accountsLead: 'Connecte tes réseaux, gère ton calendrier et tes séries.', connect: 'Connecter', disconnect: 'Déconnecter', connected: 'Connecté', notConfigured: 'Non configuré', calendar: 'Calendrier', upcoming: 'À venir', series: 'Séries et sagas', newSeries: 'Nouvelle série', episodes: 'Épisodes', frequency: 'Fréquence', createSeries: 'Créer la série', noSeries: 'Aucune série pour le moment.', episode: 'Épisode', status: 'Statut', date: 'Date', pause: 'Mettre en pause', resumeAction: 'Relancer',
  settingsTitle: 'Paramètres', settingsLead: 'Langue de l’interface et état des services.', language: 'Langue', services: 'Services',
  trendsTitle: 'Tendances', trendsLead: 'Sujets populaires réels et idées de vidéos courtes.', createFromTrend: 'Créer une vidéo à partir de cette tendance', home: 'Accueil', ctaCreate: 'Créer ma vidéo'
};
DICT.en = {
  videos: 'Videos', stats: 'Statistics', create: 'Create', accounts: 'Accounts', settings: 'Settings',
  watch: 'Watch', resume: 'Resume', download: 'Download', save: 'Save', cancel: 'Cancel', close: 'Close', loading: 'Loading…', error: 'Error', refresh: 'Refresh', open: 'Open',
  videosTitle: 'My videos', videosLead: 'Find, watch, schedule and publish your 3D videos.', noVideos: 'No videos yet.', publish: 'Publish', schedule: 'Schedule', platforms: 'Platforms', caption: 'Caption', dateTime: 'Date and time', published: 'Published', scheduled: 'Scheduled', pending: 'Pending', paused: 'Paused', failed: 'Error',
  statsTitle: 'Statistics', statsLead: 'Real performance of videos published on your connected accounts.', noStats: 'No statistics yet.', views: 'Views', likes: 'Likes', comments: 'Comments', shares: 'Shares',
  accountsTitle: 'Accounts and publishing', accountsLead: 'Connect your networks, manage your calendar and your series.', connect: 'Connect', disconnect: 'Disconnect', connected: 'Connected', notConfigured: 'Not configured', calendar: 'Calendar', upcoming: 'Upcoming', series: 'Series and sagas', newSeries: 'New series', episodes: 'Episodes', frequency: 'Frequency', createSeries: 'Create series', noSeries: 'No series yet.', episode: 'Episode', status: 'Status', date: 'Date', pause: 'Pause', resumeAction: 'Resume',
  settingsTitle: 'Settings', settingsLead: 'Interface language and service status.', language: 'Language', services: 'Services',
  trendsTitle: 'Trends', trendsLead: 'Real popular topics and short video ideas.', createFromTrend: 'Create a video from this trend', home: 'Home', ctaCreate: 'Create my video'
};
DICT.es = {
  videos: 'Vídeos', stats: 'Estadísticas', create: 'Crear', accounts: 'Cuentas', settings: 'Ajustes',
  watch: 'Ver', resume: 'Reanudar', download: 'Descargar', save: 'Guardar', cancel: 'Cancelar', close: 'Cerrar', loading: 'Cargando…', error: 'Error', refresh: 'Actualizar', open: 'Abrir',
  videosTitle: 'Mis vídeos', videosLead: 'Encuentra, mira, programa y publica tus vídeos 3D.', noVideos: 'Aún no hay vídeos.', publish: 'Publicar', schedule: 'Programar', platforms: 'Plataformas', caption: 'Texto', dateTime: 'Fecha y hora', published: 'Publicado', scheduled: 'Programado', pending: 'Pendiente', paused: 'En pausa', failed: 'Error',
  statsTitle: 'Estadísticas', statsLead: 'Rendimiento real de los vídeos publicados en tus cuentas conectadas.', noStats: 'Aún no hay estadísticas.', views: 'Vistas', likes: 'Me gusta', comments: 'Comentarios', shares: 'Compartidos',
  accountsTitle: 'Cuentas y publicaciones', accountsLead: 'Conecta tus redes, gestiona tu calendario y tus series.', connect: 'Conectar', disconnect: 'Desconectar', connected: 'Conectado', notConfigured: 'No configurado', calendar: 'Calendario', upcoming: 'Próximos', series: 'Series y sagas', newSeries: 'Nueva serie', episodes: 'Episodios', frequency: 'Frecuencia', createSeries: 'Crear serie', noSeries: 'Aún no hay series.', episode: 'Episodio', status: 'Estado', date: 'Fecha', pause: 'Pausar', resumeAction: 'Reanudar',
  settingsTitle: 'Ajustes', settingsLead: 'Idioma de la interfaz y estado de los servicios.', language: 'Idioma', services: 'Servicios',
  trendsTitle: 'Tendencias', trendsLead: 'Temas populares reales e ideas de vídeos cortos.', createFromTrend: 'Crear un vídeo con esta tendencia', home: 'Inicio', ctaCreate: 'Crear mi vídeo'
};
DICT.de = {
  videos: 'Videos', stats: 'Statistiken', create: 'Erstellen', accounts: 'Konten', settings: 'Einstellungen',
  watch: 'Ansehen', resume: 'Fortsetzen', download: 'Herunterladen', save: 'Speichern', cancel: 'Abbrechen', close: 'Schließen', loading: 'Wird geladen…', error: 'Fehler', refresh: 'Aktualisieren', open: 'Öffnen',
  videosTitle: 'Meine Videos', videosLead: 'Finde, sieh dir deine 3D-Videos an, plane sie und veröffentliche sie.', noVideos: 'Noch keine Videos.', publish: 'Veröffentlichen', schedule: 'Planen', platforms: 'Plattformen', caption: 'Beschriftung', dateTime: 'Datum und Uhrzeit', published: 'Veröffentlicht', scheduled: 'Geplant', pending: 'Ausstehend', paused: 'Pausiert', failed: 'Fehler',
  statsTitle: 'Statistiken', statsLead: 'Echte Leistung der auf deinen verbundenen Konten veröffentlichten Videos.', noStats: 'Noch keine Statistiken.', views: 'Aufrufe', likes: 'Gefällt mir', comments: 'Kommentare', shares: 'Geteilt',
  accountsTitle: 'Konten und Veröffentlichungen', accountsLead: 'Verbinde deine Netzwerke, verwalte Kalender und Serien.', connect: 'Verbinden', disconnect: 'Trennen', connected: 'Verbunden', notConfigured: 'Nicht konfiguriert', calendar: 'Kalender', upcoming: 'Demnächst', series: 'Serien und Sagas', newSeries: 'Neue Serie', episodes: 'Folgen', frequency: 'Häufigkeit', createSeries: 'Serie erstellen', noSeries: 'Noch keine Serien.', episode: 'Folge', status: 'Status', date: 'Datum', pause: 'Pausieren', resumeAction: 'Fortsetzen',
  settingsTitle: 'Einstellungen', settingsLead: 'Sprache der Oberfläche und Dienststatus.', language: 'Sprache', services: 'Dienste',
  trendsTitle: 'Trends', trendsLead: 'Echte aktuelle Themen und Ideen für Kurzvideos.', createFromTrend: 'Video zu diesem Trend erstellen', home: 'Start', ctaCreate: 'Mein Video erstellen'
};

export function getLang() {
  try {
    const saved = localStorage.getItem(STORE_KEY);
    if (saved && DICT[saved]) return saved;
    // Interface en français par défaut ; une autre langue se choisit dans Paramètres.
    return 'fr';
  } catch (e) { return 'fr'; }
}
export function setLang(code) {
  const lang = DICT[code] ? code : 'fr';
  try { localStorage.setItem(STORE_KEY, lang); } catch (e) {}
  return lang;
}
export function t(key, lang = getLang()) {
  const d = DICT[lang] || DICT.fr;
  return d[key] ?? DICT.fr[key] ?? key;
}
export function applyI18n(root = document) {
  const lang = getLang();
  const rtl = lang === 'ar';
  try { document.documentElement.lang = lang; document.documentElement.dir = rtl ? 'rtl' : 'ltr'; } catch (e) {}
  root.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n, lang); });
  root.querySelectorAll('[data-i18n-placeholder]').forEach(el => { el.setAttribute('placeholder', t(el.dataset.i18nPlaceholder, lang)); });
  root.querySelectorAll('[data-i18n-aria]').forEach(el => { el.setAttribute('aria-label', t(el.dataset.i18nAria, lang)); });
  root.querySelectorAll('[data-i18n-title]').forEach(el => { el.setAttribute('title', t(el.dataset.i18nTitle, lang)); });
  return lang;
}
export function tpl(key, vars = {}, lang = getLang()) { return t(key, lang).replace(/\{(\w+)\}/g, (m, k) => vars[k] ?? m); }
export { DICT };
Object.assign(DICT, {
  it: {
    videos: 'Video', stats: 'Statistiche', create: 'Crea', accounts: 'Account', settings: 'Impostazioni',
    watch: 'Guarda', resume: 'Riprendi', download: 'Scarica', save: 'Salva', cancel: 'Annulla', close: 'Chiudi', loading: 'Caricamento…', error: 'Errore', refresh: 'Aggiorna', open: 'Apri',
    videosTitle: 'I miei video', videosLead: 'Trova, guarda, programma e pubblica i tuoi video 3D.', noVideos: 'Nessun video per ora.', publish: 'Pubblica', schedule: 'Programma', platforms: 'Piattaforme', caption: 'Didascalia', dateTime: 'Data e ora', published: 'Pubblicato', scheduled: 'Programmato', pending: 'In attesa', paused: 'In pausa', failed: 'Errore',
    statsTitle: 'Statistiche', statsLead: 'Risultati reali dei video pubblicati sui tuoi account collegati.', noStats: 'Nessuna statistica disponibile.', views: 'Visualizzazioni', likes: 'Mi piace', comments: 'Commenti', shares: 'Condivisioni',
    accountsTitle: 'Account e pubblicazioni', accountsLead: 'Collega i tuoi social, gestisci calendario e serie.', connect: 'Collega', disconnect: 'Scollega', connected: 'Collegato', notConfigured: 'Non configurato', calendar: 'Calendario', upcoming: 'In arrivo', series: 'Serie e saghe', newSeries: 'Nuova serie', episodes: 'Episodi', frequency: 'Frequenza', createSeries: 'Crea serie', noSeries: 'Nessuna serie per ora.', episode: 'Episodio', status: 'Stato', date: 'Data', pause: 'Metti in pausa', resumeAction: 'Riprendi',
    settingsTitle: 'Impostazioni', settingsLead: 'Lingua dell’interfaccia e stato dei servizi.', language: 'Lingua', services: 'Servizi',
    trendsTitle: 'Tendenze', trendsLead: 'Argomenti popolari reali e idee per video brevi.', createFromTrend: 'Crea un video da questa tendenza', home: 'Home', ctaCreate: 'Crea il mio video'
  },
  pt: {
    videos: 'Vídeos', stats: 'Estatísticas', create: 'Criar', accounts: 'Contas', settings: 'Definições',
    watch: 'Ver', resume: 'Retomar', download: 'Transferir', save: 'Guardar', cancel: 'Cancelar', close: 'Fechar', loading: 'A carregar…', error: 'Erro', refresh: 'Atualizar', open: 'Abrir',
    videosTitle: 'Os meus vídeos', videosLead: 'Encontra, vê, agenda e publica os teus vídeos 3D.', noVideos: 'Ainda não há vídeos.', publish: 'Publicar', schedule: 'Agendar', platforms: 'Plataformas', caption: 'Legenda', dateTime: 'Data e hora', published: 'Publicado', scheduled: 'Agendado', pending: 'Pendente', paused: 'Em pausa', failed: 'Erro',
    statsTitle: 'Estatísticas', statsLead: 'Desempenho real dos vídeos publicados nas contas ligadas.', noStats: 'Ainda não há estatísticas.', views: 'Visualizações', likes: 'Gostos', comments: 'Comentários', shares: 'Partilhas',
    accountsTitle: 'Contas e publicações', accountsLead: 'Liga as tuas redes, gere o calendário e as séries.', connect: 'Ligar', disconnect: 'Desligar', connected: 'Ligado', notConfigured: 'Não configurado', calendar: 'Calendário', upcoming: 'Próximos', series: 'Séries e sagas', newSeries: 'Nova série', episodes: 'Episódios', frequency: 'Frequência', createSeries: 'Criar série', noSeries: 'Ainda não há séries.', episode: 'Episódio', status: 'Estado', date: 'Data', pause: 'Pausar', resumeAction: 'Retomar',
    settingsTitle: 'Definições', settingsLead: 'Idioma da interface e estado dos serviços.', language: 'Idioma', services: 'Serviços',
    trendsTitle: 'Tendências', trendsLead: 'Temas populares reais e ideias de vídeos curtos.', createFromTrend: 'Criar um vídeo a partir desta tendência', home: 'Início', ctaCreate: 'Criar o meu vídeo'
  },
  nl: {
    videos: 'Video’s', stats: 'Statistieken', create: 'Maken', accounts: 'Accounts', settings: 'Instellingen',
    watch: 'Bekijken', resume: 'Hervatten', download: 'Downloaden', save: 'Opslaan', cancel: 'Annuleren', close: 'Sluiten', loading: 'Laden…', error: 'Fout', refresh: 'Vernieuwen', open: 'Openen',
    videosTitle: 'Mijn video’s', videosLead: 'Vind, bekijk, plan en publiceer je 3D-video’s.', noVideos: 'Nog geen video’s.', publish: 'Publiceren', schedule: 'Plannen', platforms: 'Platforms', caption: 'Bijschrift', dateTime: 'Datum en tijd', published: 'Gepubliceerd', scheduled: 'Gepland', pending: 'In afwachting', paused: 'Gepauzeerd', failed: 'Fout',
    statsTitle: 'Statistieken', statsLead: 'Echte prestaties van video’s op je gekoppelde accounts.', noStats: 'Nog geen statistieken.', views: 'Weergaven', likes: 'Vind ik leuk', comments: 'Reacties', shares: 'Gedeeld',
    accountsTitle: 'Accounts en publicaties', accountsLead: 'Koppel je netwerken, beheer je kalender en series.', connect: 'Koppelen', disconnect: 'Ontkoppelen', connected: 'Gekoppeld', notConfigured: 'Niet ingesteld', calendar: 'Kalender', upcoming: 'Gepland', series: 'Series en saga’s', newSeries: 'Nieuwe serie', episodes: 'Afleveringen', frequency: 'Frequentie', createSeries: 'Serie maken', noSeries: 'Nog geen series.', episode: 'Aflevering', status: 'Status', date: 'Datum', pause: 'Pauzeren', resumeAction: 'Hervatten',
    settingsTitle: 'Instellingen', settingsLead: 'Taal van de interface en status van de diensten.', language: 'Taal', services: 'Diensten',
    trendsTitle: 'Trends', trendsLead: 'Echte populaire onderwerpen en ideeën voor korte video’s.', createFromTrend: 'Maak een video over deze trend', home: 'Start', ctaCreate: 'Mijn video maken'
  },
  pl: {
    videos: 'Filmy', stats: 'Statystyki', create: 'Utwórz', accounts: 'Konta', settings: 'Ustawienia',
    watch: 'Oglądaj', resume: 'Wznów', download: 'Pobierz', save: 'Zapisz', cancel: 'Anuluj', close: 'Zamknij', loading: 'Ładowanie…', error: 'Błąd', refresh: 'Odśwież', open: 'Otwórz',
    videosTitle: 'Moje filmy', videosLead: 'Znajdź, obejrzyj, zaplanuj i opublikuj swoje filmy 3D.', noVideos: 'Brak filmów.', publish: 'Opublikuj', schedule: 'Zaplanuj', platforms: 'Platformy', caption: 'Opis', dateTime: 'Data i godzina', published: 'Opublikowano', scheduled: 'Zaplanowano', pending: 'Oczekuje', paused: 'Wstrzymano', failed: 'Błąd',
    statsTitle: 'Statystyki', statsLead: 'Rzeczywiste wyniki filmów opublikowanych na połączonych kontach.', noStats: 'Brak statystyk.', views: 'Wyświetlenia', likes: 'Polubienia', comments: 'Komentarze', shares: 'Udostępnienia',
    accountsTitle: 'Konta i publikacje', accountsLead: 'Połącz sieci, zarządzaj kalendarzem i seriami.', connect: 'Połącz', disconnect: 'Odłącz', connected: 'Połączono', notConfigured: 'Nie skonfigurowano', calendar: 'Kalendarz', upcoming: 'Nadchodzące', series: 'Serie i sagi', newSeries: 'Nowa seria', episodes: 'Odcinki', frequency: 'Częstotliwość', createSeries: 'Utwórz serię', noSeries: 'Brak serii.', episode: 'Odcinek', status: 'Status', date: 'Data', pause: 'Wstrzymaj', resumeAction: 'Wznów',
    settingsTitle: 'Ustawienia', settingsLead: 'Język interfejsu i stan usług.', language: 'Język', services: 'Usługi',
    trendsTitle: 'Trendy', trendsLead: 'Prawdziwe popularne tematy i pomysły na krótkie filmy.', createFromTrend: 'Utwórz film na podstawie tego trendu', home: 'Start', ctaCreate: 'Utwórz mój film'
  }
});
