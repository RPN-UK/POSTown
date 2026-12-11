// ===== UI polish round 2: compact top bar, readable pop-ups, disabled hints, press feedback =====
{ const st = document.createElement('style'); st.textContent = `
@media (max-width:1320px){body:not(.m) #top .grp .btn{font-size:0;padding:5px 9px;min-width:34px}body:not(.m) #top .grp .btn::first-letter{font-size:15px}body:not(.m) #mission{max-width:170px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}}
@media (max-width:1100px){body:not(.m) #pop{max-width:min(720px,calc(100vw - 300px))}}
button,input,select,textarea{font-family:inherit}
.btn{transition:transform .08s ease,filter .15s ease}.btn:not([disabled]):active{transform:translateY(1px) scale(.98);filter:brightness(1.15)}
.btn[disabled]{cursor:not-allowed}
.card .sm.mut,#pop .sm.mut{font-size:12px}
#pop .pflash{animation:pflash .45s ease-out}@keyframes pflash{0%{background:rgba(255,216,106,.28)}100%{background:transparent}}`; document.head.appendChild(st); }
// explain why a button is greyed out
setInterval(() => { try { document.querySelectorAll('#pop button[disabled]:not([title]),#right button[disabled]:not([title])').forEach(b => { const t = b.textContent || ''; b.title = /back in|cooling|Again in|d left|\dd\b/i.test(t) ? 'Cooling down: try again when the timer ends' : /Live|live|Focused|Already|Done/i.test(t) ? 'Already active' : 'Not available yet: you may need more cash, Focus or a prerequisite'; }); } catch (e) { } }, 1500);
// brief highlight on the pop-up when you act in it
document.addEventListener('click', e => { try { const b = e.target.closest('#pop [data-mk],#pop [data-eco],#pop [data-loan],#pop [data-rnd]'); if (!b || b.disabled) return; const p = document.getElementById('popBody') || document.getElementById('pop'); p.classList.remove('pflash'); void p.offsetWidth; p.classList.add('pflash'); } catch (x) { } }, true);
