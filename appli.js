// installation sur l'écran d'accueil et fonctionnement hors connexion
{
const $ = i => document.getElementById(i), KEY = 'cote-onestate-inst';
const inside = matchMedia('(display-mode: standalone)').matches || navigator.standalone, ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
let hide = false; try { hide = localStorage.getItem(KEY) } catch {}
const show = t => { if (inside || hide) return; $('inst-t').textContent = t; $('inst').hidden = false };
if (ios) show('Pour l’avoir en appli : touche Partager, puis « Sur l’écran d’accueil ».');
let ask; addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; show('Ajoute Cote auto à ton écran d’accueil.'); $('inst-ok').hidden = false });
$('inst-ok').addEventListener('click', async () => { if (!ask) return; ask.prompt(); await ask.userChoice; ask = null; $('inst').hidden = true });
$('inst-x').addEventListener('click', () => { $('inst').hidden = true; try { localStorage.setItem(KEY, '1') } catch {} });
addEventListener('appinstalled', () => { $('inst').hidden = true });
navigator.storage?.persist?.().catch(() => {});
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready).then(r => r.active.postMessage('images')).catch(() => {});
}
