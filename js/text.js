'use strict';
// ---------- Languages / Langues / Nyelvek ----------
const LANGS = ['en', 'fr', 'hu'];
const TXT = {
  en: {
    got: 'THROW IT!', duo: '2-3 PLAYERS', online: 'ONLINE', mkroom: 'OPEN A ROOM', joinroom: 'ENTER A CODE', entercode: 'ROOM CODE', code: 'ROOM CODE', share: 'SEND LINK', copied: 'COPIED!', wait: 'WAITING...', you: 'YOU', neterr: 'NO CONNECTION, TRY AGAIN', noroom: 'NO ROOM WITH THIS CODE', roomfull: 'THE ROOM IS FULL', netlost: 'THE CONNECTION WAS LOST', out: 'OUT!', lobby: 'NEXT ROUND',
    name: 'ENGLISH', solo: '1 PLAYER', robot: 'VS ROBOT', prank: 'PRANKS', lang: 'LANGUAGE', col: 'SCREEN',
    pals: ['COLOUR', 'BLACK+WHITE', 'GREEN'], music: 'MUSIC', sfx: 'SOUNDS', help: 'HOW TO PLAY', on: 'ON', off: 'OFF',
    lv: ['TINY', 'EASY', 'NORMAL', 'HARD'], lvd: ['BIG BLOCKS, NEVER LOSES', 'NICE AND SLOW', 'GETS FASTER', 'STARTS FAST'],
    lvd2: ['BIG BLOCKS, 3 RESCUES', 'NICE AND SLOW', 'GETS FASTER', 'STARTS FAST'],
    join: 'PRESS A BUTTON', ready: 'READY!', ok: 'OK', level: 'LEVEL', player: 'PLAYER', robotn: 'ROBOT', back: 'BACK',
    score: 'SCORE', lines: 'ROWS', lvl: 'LEVEL', best: 'BEST', pause: 'PAUSE', resume: 'RESUME', again: 'PLAY AGAIN', menu: 'MENU',
    win: 'WINS!', winme: 'YOU WIN!', over: 'CRUMBLED!', record: 'NEW RECORD!', go: 'GO!', rescue: 'PHEW!', reflect: 'BOUNCED BACK!', sound: 'TAP OR PRESS A KEY FOR SOUND', lost: 'CONTROLLER LOST',
    fx: { flip: 'UPSIDE DOWN', mirror: 'MIXED UP', fart: 'STINKY CLOUD', turbo: 'TURBO', junk: 'BURNT ROWS', hen: 'HEN ATTACK', big: 'MONSTER', dark: 'LIGHTS OUT', quake: 'EARTHQUAKE', glue: 'GLUE', bomb: 'CRUMB BOMB' },
    h1: ['FILL A ROW: IT CRUMBLES.', 'CRUMBS FILL THE COOKIE JAR.', 'JAR FULL: YOU GET A PRANK', '(OR A CRUMB BOMB).', 'A PRANK FLIES AT YOU?', 'FIRE YOURS: IT BOUNCES BACK!'],
    h2: ['CONTROLLER', 'D-PAD MOVE, UP DROP', 'A TURN, X PRANK, Y TARGET', 'SELECT SCREEN, START PAUSE', '', 'KEYS P1: WASD (ZQSD)', 'SPACE DROP, E PRANK', 'KEYS P2: ARROWS', 'R-SHIFT DROP, ENTER PRANK', '', 'TABLET: TAP TURNS, DRAG', 'MOVES, FLICK DOWN DROPS'],
  },
  fr: {
    got: 'LANCE-LA !', duo: '2-3 JOUEURS', online: 'EN LIGNE', mkroom: 'OUVRIR UN SALON', joinroom: 'ENTRER UN CODE', entercode: 'CODE DU SALON', code: 'CODE DU SALON', share: 'ENVOYER LIEN', copied: 'COPIÉ !', wait: 'EN ATTENTE...', you: 'TOI', neterr: 'PAS DE CONNEXION, RÉESSAIE', noroom: 'AUCUN SALON AVEC CE CODE', roomfull: 'LE SALON EST PLEIN', netlost: 'CONNEXION PERDUE', out: 'ÉLIMINÉ !', lobby: 'MANCHE SUIVANTE',
    name: 'FRANÇAIS', solo: '1 JOUEUR', robot: 'CONTRE ROBOT', prank: 'FARCES', lang: 'LANGUE', col: 'ÉCRAN',
    pals: ['COULEUR', 'NOIR+BLANC', 'VERT'], music: 'MUSIQUE', sfx: 'SONS', help: 'COMMENT JOUER', on: 'OUI', off: 'NON',
    lv: ['TOUT PETIT', 'FACILE', 'NORMAL', 'DIFFICILE'], lvd: ['GROS BLOCS, JAMAIS PERDU', 'TOUT DOUX', 'DE PLUS EN PLUS VITE', 'VITE DÈS LE DÉBUT'],
    lvd2: ['GROS BLOCS, 3 SECOURS', 'TOUT DOUX', 'DE PLUS EN PLUS VITE', 'VITE DÈS LE DÉBUT'],
    join: 'APPUIE SUR UN BOUTON', ready: 'PRÊT !', ok: 'OK', level: 'NIVEAU', player: 'JOUEUR', robotn: 'ROBOT', back: 'RETOUR',
    score: 'POINTS', lines: 'LIGNES', lvl: 'NIVEAU', best: 'RECORD', pause: 'PAUSE', resume: 'CONTINUER', again: 'REJOUER', menu: 'MENU',
    win: 'GAGNE !', winme: 'GAGNÉ !', over: 'EN MIETTES !', record: 'NOUVEAU RECORD !', go: 'PARTEZ !', rescue: 'OUF !', reflect: 'RETOUR À L\'ENVOYEUR !', sound: 'TOUCHE L\'ÉCRAN OU UNE TOUCHE : SON', lost: 'MANETTE PERDUE',
    fx: { flip: 'TÊTE EN BAS', mirror: 'TOUT INVERSÉ', fart: 'NUAGE DE PROUT', turbo: 'TURBO', junk: 'LIGNES BRÛLÉES', hen: 'ATTAQUE POULE', big: 'MONSTRE', dark: 'DANS LE NOIR', quake: 'TREMBLEMENT', glue: 'COLLE', bomb: 'BOMBE MIETTES' },
    h1: ['LIGNE PLEINE : ELLE S\'ÉMIETTE.', 'LES MIETTES VONT DANS LE BOCAL.', 'BOCAL PLEIN : UNE FARCE', '(OU UNE BOMBE À MIETTES).', 'UNE FARCE ARRIVE ? LANCE', 'LA TIENNE : ELLE REPART !'],
    h2: ['MANETTE', 'CROIX : BOUGER, HAUT : TOMBER', 'A TOURNER, X FARCE, Y CIBLE', 'SELECT ÉCRAN, START PAUSE', '', 'CLAVIER J1 : ZQSD (WASD)', 'ESPACE TOMBER, E FARCE', 'CLAVIER J2 : FLÈCHES', 'MAJ DROITE TOMBER, ENTRÉE FARCE', '', 'TABLETTE : TOUCHER TOURNE,', 'GLISSER BOUGE, VERS LE BAS TOMBE'],
  },
  hu: {
    got: 'SZIVASD MEG!', duo: '2-3 JÁTÉKOS', online: 'ONLINE', mkroom: 'SZOBA NYITÁSA', joinroom: 'KÓD BEÍRÁSA', entercode: 'SZOBAKÓD', code: 'SZOBAKÓD', share: 'LINK KÜLDÉSE', copied: 'MÁSOLVA!', wait: 'VÁRAKOZÁS...', you: 'TE', neterr: 'NINCS KAPCSOLAT, PRÓBÁLD ÚJRA', noroom: 'NINCS ILYEN KÓDÚ SZOBA', roomfull: 'A SZOBA MEGTELT', netlost: 'MEGSZAKADT A KAPCSOLAT', out: 'KIESTÉL!', lobby: 'KÖVETKEZŐ KÖR',
    name: 'MAGYAR', solo: '1 JÁTÉKOS', robot: 'ROBOT ELLEN', prank: 'SZIVATÁS', lang: 'NYELV', col: 'KÉP',
    pals: ['SZÍNES', 'FEKETE-FEHÉR', 'ZÖLD'], music: 'ZENE', sfx: 'HANGOK', help: 'HOGYAN KELL JÁTSZANI?', on: 'BE', off: 'KI',
    lv: ['PICI', 'KÖNNYŰ', 'NORMÁL', 'NEHÉZ'], lvd: ['NAGY KOCKÁK, NEM VESZÍT', 'SZÉP LASSAN', 'EGYRE GYORSABB', 'GYORSAN INDUL'],
    lvd2: ['NAGY KOCKÁK, 3 MENTÉS', 'SZÉP LASSAN', 'EGYRE GYORSABB', 'GYORSAN INDUL'],
    join: 'NYOMJ EGY GOMBOT', ready: 'KÉSZ!', ok: 'OK', level: 'SZINT', player: 'JÁTÉKOS', robotn: 'ROBOT', back: 'VISSZA',
    score: 'PONT', lines: 'SOROK', lvl: 'SZINT', best: 'REKORD', pause: 'SZÜNET', resume: 'FOLYTATÁS', again: 'ÚJRA', menu: 'MENÜ',
    win: 'NYERT!', winme: 'NYERTÉL!', over: 'SZÉTMORZSOLÓDOTT!', record: 'ÚJ REKORD!', go: 'RAJT!', rescue: 'HÚ, MEGÚSZTAD!', reflect: 'VISSZAPATTANT!', sound: 'KOPPINTS VAGY NYOMJ EGY BILLENTYŰT A HANGHOZ', lost: 'NINCS KONTROLLER',
    fx: { flip: 'FEJJEL LEFELÉ', mirror: 'ÖSSZEVISSZA', fart: 'PUKIFELHŐ', turbo: 'TURBÓ', junk: 'ODAÉGETT SOROK', hen: 'TYÚKTÁMADÁS', big: 'SZÖRNY', dark: 'LÁMPAOLTÁS', quake: 'FÖLDRENGÉS', glue: 'RAGACS', bomb: 'MORZSABOMBA' },
    h1: ['TELE A SOR: SZÉTMORZSOLÓDIK.', 'A MORZSA A SÜTISÜVEGBE HULL.', 'TELE AZ ÜVEG: KAPSZ EGY', 'SZIVATÁST (VAGY BOMBÁT).', 'FELÉD REPÜL EGY? LŐDD KI', 'A TIÉDET: VISSZAPATTAN!'],
    h2: ['KONTROLLER', 'IRÁNYOK: MOZGÁS, FEL: LEDOBÁS', 'A FORGAT, X SZIVAT, Y CÉLPONT', 'SELECT KÉP, START SZÜNET', '', 'BILLENTYŰ 1: WASD (ZQSD)', 'SZÓKÖZ LEDOBÁS, E SZIVATÁS', 'BILLENTYŰ 2: NYILAK', 'JOBB SHIFT LEDOB, ENTER SZIVAT', '', 'TABLET: KOPPINTÁS FORGAT, HÚZÁS', 'MOZGAT, LEFELÉ PÖCCINTÉS LEDOB'],
  },
};

// ---------- Saved settings (stay in this browser only) ----------
const SAVE_KEY = 'blockcrumble.v1';
const S = { lang: '', pal: 0, music: 1, sfx: 1, prank: 1, lv: [2, 2, 2], best: [0, 0, 0, 0] };
try { Object.assign(S, JSON.parse(localStorage.getItem(SAVE_KEY) || '{}')); } catch (e) { /* no storage: fine */ }
if (!LANGS.includes(S.lang)) S.lang = LANGS.find(l => (navigator.language || '').toLowerCase().startsWith(l)) || 'en';
function save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) { /* fine */ } }
const T = k => TXT[S.lang][k];
