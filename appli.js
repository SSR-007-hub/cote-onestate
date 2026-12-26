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
// mise à jour toute seule : à l'ouverture, au retour sur l'appli, et toutes les 10 minutes
const VER = 'fcdf92baf1'; $('maj').hidden = false; $('maj-t').textContent = 'Version du 26 déc., 09:12. Elle se met à jour toute seule.';
const neuve = async () => { try { const r = await fetch('version.json?' + Date.now(), {cache:'no-store'}), {v} = await r.json(); return v && v !== VER ? v : '' } catch { return '' } };
const libre = () => !document.querySelector('dialog[open]') && !/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || '');
const recharge = async () => { try { for (const k of await caches.keys()) if (k.startsWith('core-')) await caches.delete(k); for (const r of await navigator.serviceWorker.getRegistrations()) await r.unregister() } catch {} location.reload() };
const verifie = async () => { const v = await neuve(); if (!v || !libre()) return; let deja; try { deja = sessionStorage.getItem('maj'); sessionStorage.setItem('maj', v) } catch {} if (deja !== v) recharge() };
setTimeout(verifie, 1500); setInterval(verifie, 6e5); document.addEventListener('visibilitychange', () => { if (!document.hidden) verifie() }); addEventListener('pageshow', e => { if (e.persisted) verifie() });
$('maj-ok').addEventListener('click', () => { $('maj-ok').disabled = true; $('maj-ok').textContent = 'Mise à jour…'; recharge() });
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js', {updateViaCache:'none'}).then(() => navigator.serviceWorker.ready).then(r => r.active.postMessage('images')).catch(() => {});
}
