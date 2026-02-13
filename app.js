// Muslim Libya - Apple Premium v5.0 (Final Architecture)
// Comprehensive Logic for Prayer, Quran (Offline/Online), Tafsir, and advanced tools.

const CONFIG = {
    ADHAN_API: 'https://api.aladhan.com/v1/timings',
    CALENDAR_API: 'https://api.aladhan.com/v1/calendar',
    QURAN_API: 'https://api.alquran.cloud/v1',
    ATHKAR_API: 'https://raw.githubusercontent.com/m6rck/hisn-elmuslim-json/main/hisn_elmuslim.json',
    DEFAULT_LAT: 32.8872,
    DEFAULT_LON: 13.1913
};

// Global State
const state = {
    settings: JSON.parse(localStorage.getItem('settings') || '{"adhan":true,"lang":"ar","theme":"dark","quranFontSize":24}'),
    location: { lat: CONFIG.DEFAULT_LAT, lon: CONFIG.DEFAULT_LON },
    prayerData: null,
    hijri: null,
    tasbeeh: JSON.parse(localStorage.getItem('v5_tasbeeh') || '{"today":0,"total":0,"goal":100}'),
    khatma: JSON.parse(localStorage.getItem('v5_khatma') || '{"read":[], "bookmark": null}'),
    athkarCache: null,
    zakatMode: 'cash',
    nisab: 25000 // Approximate fallback for Libya
};

const i18n = {
    ar: {
        brand: 'مسلم ليبيا',
        cityLoading: 'جاري جلب الموقع...',
        sync: 'مزامنة',
        imsakLocked: 'السحور والإفطار مقفلان',
        imsakOpen: 'مواعيد اليوم',
        imsak: 'إمساك',
        iftar: 'إفطار',
        nextPrayer: 'الصلاة القادمة',
        addhkarTitle: 'الأذكار والأدعية',
        audioTitle: 'المكتبة الصوتية',
        imsakiaTitle: 'إمساكية رمضان',
        settingsTitle: 'الإعدادات'
    },
    en: {
        brand: 'Muslim Libya',
        cityLoading: 'Detecting...',
        sync: 'Sync',
        imsakLocked: 'Ramadan Tools Locked',
        imsakOpen: 'Today\'s Times',
        imsak: 'Imsak',
        iftar: 'Iftar',
        nextPrayer: 'Next Prayer',
        addhkarTitle: 'Adhkar & Duas',
        audioTitle: 'Audio Library',
        imsakiaTitle: 'Ramadan Calendar',
        settingsTitle: 'Settings'
    }
};

const SURAH_NAMES = ["الفاتحة", "البقرة", "آل عمران", "النساء", "المائدة", "الأنعام", "الأعراف", "الأنفال", "التوبة", "يونس", "هود", "يوسف", "الرعد", "إبراهيم", "الحجر", "النحل", "الإسراء", "الكهف", "مريم", "طه", "الأنبياء", "الحج", "المؤمنون", "النور", "الفرقان", "الشعراء", "النمل", "القصص", "العنكبوت", "الروم", "لقمان", "السجدة", "الأحزاب", "سبأ", "فاطر", "يس", "الصافات", "ص", "الزمر", "غافر", "فصلت", "الشورى", "الزخرف", "الدخان", "الجاثية", "الأحقاف", "محمد", "الفتح", "الحجرات", "ق", "الذاريات", "الطور", "النجم", "القمر", "الرحمن", "الواقعة", "الحديد", "المجادلة", "الحشر", "الممتحنة", "الصف", "الجمعة", "المنافقون", "التغابن", "الطلاق", "التحريم", "الملك", "القلم", "الحاقة", "المعارج", "نوح", "الجن", "المزمل", "المدثر", "القيامة", "الإنسان", "المرسلات", "النبأ", "النازعات", "عبس", "التكوير", "الانفطار", "المطففين", "الانشقاق", "البروج", "الطارق", "الأعلى", "الغاشية", "الفجر", "البلد", "الشمس", "الليل", "الضحى", "الشرح", "التين", "العلق", "القدر", "البينة", "الزلزلة", "العاديات", "القارعة", "التكاثر", "العصر", "الهمزة", "الفيل", "قريش", "الماعون", "الكوثر", "الكافرون", "النصر", "المسد", "الإخلاص", "الفلق", "الناس"];

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    initApp();
    registerSW();
});

async function initApp() {
    setupSplasScreen();
    applySettings();
    initLocation();
    initNavigation();
    initClock();
    initQuranFeature();
    initTafsirFeature();
    initFatwaDB();
    initTasbeehLogic();
    setupZakatCalculator();
    initAdhkar();
    initAudioSystem();
    initImsakiaPage();
}

function setupSplasScreen() {
    setTimeout(() => {
        document.getElementById('splashScreen')?.classList.add('hidden');
    }, 2000);
}

function applySettings() {
    document.body.className = state.settings.theme === 'light' ? 'theme-light' : 'theme-dark';
    document.documentElement.lang = state.settings.lang;
    document.documentElement.dir = state.settings.lang === 'ar' ? 'rtl' : 'ltr';
    updateTranslations();
}

function updateTranslations() {
    const dict = i18n[state.settings.lang];
    document.querySelectorAll('[data-i18n]').forEach(el => {
        const key = el.dataset.i18n;
        if (dict[key]) el.textContent = dict[key];
    });
}

// Navigation
function initNavigation() {
    const btns = document.querySelectorAll('.nav-btn, .tool-card');
    btns.forEach(btn => {
        btn.addEventListener('click', () => {
            const sectionId = btn.dataset.section;
            if (sectionId) navigateTo(sectionId);
            if (btn.classList.contains('tool-card')) {
                document.getElementById('toolsMenu').classList.add('hidden');
            }
        });
    });

    document.getElementById('menuFab')?.addEventListener('click', () => {
        document.getElementById('toolsMenu').classList.toggle('hidden');
    });

    document.getElementById('closeMenuBtn')?.addEventListener('click', () => {
        document.getElementById('toolsMenu').classList.add('hidden');
    });
}

function navigateTo(id) {
    document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
    document.getElementById(id)?.classList.add('active');

    document.querySelectorAll('.nav-btn').forEach(b => {
        b.classList.toggle('active', b.dataset.section === id);
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

// Location & Prayer Times
async function initLocation() {
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
            pos => refreshPrayerTimes(pos.coords.latitude, pos.coords.longitude),
            () => refreshPrayerTimes(CONFIG.DEFAULT_LAT, CONFIG.DEFAULT_LON),
            { timeout: 10000 }
        );
    } else {
        refreshPrayerTimes(CONFIG.DEFAULT_LAT, CONFIG.DEFAULT_LON);
    }
}

async function refreshPrayerTimes(lat, lon) {
    state.location = { lat, lon };
    try {
        const url = `${CONFIG.ADHAN_API}?latitude=${lat}&longitude=${lon}&method=5`;
        const res = await fetch(url);
        const data = await res.json();
        if (data.code === 200) {
            state.prayerData = data.data.timings;
            state.hijri = data.data.date.hijri;
            updatePrayerUI();
            updateCityName(lat, lon);
            checkRamadanStatus();
            startCountdown();
            scheduleNotifications();
        }
    } catch (e) {
        console.error('Prayer fetch failed', e);
    }
}

function updatePrayerUI() {
    const pMap = {
        'fajr': 'Fajr',
        'sunrise': 'Sunrise',
        'dhuhr': 'Dhuhr',
        'asr': 'Asr',
        'maghrib': 'Maghrib',
        'isha': 'Isha'
    };
    Object.keys(pMap).forEach(key => {
        const el = document.getElementById(`${key}Time`);
        if (el) el.textContent = state.prayerData[pMap[key]];
    });

    // Imsak/Iftar
    const imsak = document.getElementById('imsakTime');
    const iftar = document.getElementById('iftarTime');
    const fajr = state.prayerData.Fajr;
    if (imsak) imsak.textContent = shiftTime(fajr, -10);
    if (iftar) iftar.textContent = state.prayerData.Maghrib;
}

function shiftTime(timeStr, mins) {
    const [h, m] = timeStr.split(':').map(Number);
    const d = new Date();
    d.setHours(h, m + mins);
    return d.toTimeString().slice(0, 5);
}

function checkRamadanStatus() {
    const card = document.getElementById('imsakCard');
    const isRamadan = state.hijri && parseInt(state.hijri.month.number) === 9;
    if (card) {
        card.classList.toggle('locked', !isRamadan);
        const lockText = document.getElementById('imsakLockText');
        if (lockText) lockText.textContent = isRamadan ? i18n[state.settings.lang].imsakOpen : i18n[state.settings.lang].imsakLocked;
    }
}

async function updateCityName(lat, lon) {
    try {
        const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}&accept-language=ar`);
        const data = await res.json();
        document.getElementById('cityName').textContent = data.address.city || data.address.town || 'ليبيا';
    } catch (e) { }
}

// Clock
function initClock() {
    const tick = () => {
        const now = new Date();
        const opts = { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false };
        const timeEl = document.getElementById('currentTime');
        if (timeEl) timeEl.textContent = now.toLocaleTimeString(state.settings.lang === 'ar' ? 'ar-LY' : 'en-GB', opts);

        const dateEl = document.getElementById('gregorianDate');
        if (dateEl) dateEl.textContent = now.toLocaleDateString(state.settings.lang === 'ar' ? 'ar-LY' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long' });

        if (state.hijri) {
            const hijriEl = document.getElementById('hijriDate');
            if (hijriEl) hijriEl.textContent = `${state.hijri.day} ${state.hijri.month.ar} ${state.hijri.year}`;
        }
    };
    tick();
    setInterval(tick, 1000);
}

function startCountdown() {
    setInterval(() => {
        if (!state.prayerData) return;
        const now = new Date();
        const prayers = ['Fajr', 'Sunrise', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];
        let next = null;
        for (let p of prayers) {
            const [h, m] = state.prayerData[p].split(':');
            const target = new Date(); target.setHours(h, m, 0);
            if (target > now) { next = { name: p, time: target }; break; }
        }
        if (!next) {
            const [h, m] = state.prayerData.Fajr.split(':');
            const target = new Date(); target.setDate(target.getDate() + 1); target.setHours(h, m, 0);
            next = { name: 'Fajr', time: target };
        }

        document.getElementById('nextPrayerName').textContent = next.name;
        const diff = next.time - now;
        const hh = Math.floor(diff / 3600000);
        const mm = Math.floor((diff % 3600000) / 60000);
        const ss = Math.floor((diff % 60000) / 1000);
        document.getElementById('countdown').textContent = `${hh.toString().padStart(2, '0')}:${mm.toString().padStart(2, '0')}:${ss.toString().padStart(2, '0')}`;
    }, 1000);
}

// Quran Features
function initQuranFeature() {
    const sel = document.getElementById('surahSelect');
    if (!sel) return;
    SURAH_NAMES.forEach((name, i) => {
        const opt = document.createElement('option');
        opt.value = i + 1; opt.textContent = `${i + 1}. ${name}`;
        sel.appendChild(opt);
    });

    sel.addEventListener('change', e => {
        if (e.target.value) loadSurah(e.target.value);
    });

    document.getElementById('increaseFont')?.addEventListener('click', () => updateFontSize(2));
    document.getElementById('decreaseFont')?.addEventListener('click', () => updateFontSize(-2));

    document.getElementById('markSurahBtn')?.addEventListener('click', () => {
        const num = parseInt(sel.value);
        if (num) {
            if (!state.khatma.read.includes(num)) state.khatma.read.push(num);
            state.khatma.bookmark = num;
            localStorage.setItem('v5_khatma', JSON.stringify(state.khatma));
            updateKhatmaProgress();
            notify('تم حفظ التقدم');
        }
    });

    document.getElementById('bookmarkJump')?.addEventListener('click', () => {
        if (state.khatma.bookmark) {
            sel.value = state.khatma.bookmark;
            loadSurah(state.khatma.bookmark);
        }
    });

    updateKhatmaProgress();
}

async function loadSurah(num) {
    const area = document.getElementById('quranText');
    area.innerHTML = '<div class="loader-dot"></div>';
    try {
        const res = await fetch(`${CONFIG.QURAN_API}/surah/${num}`);
        const data = await res.json();
        let html = '<div class="surah-content">';
        if (num != 1 && num != 9) html += '<p class="basmala">بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</p>';
        data.data.ayahs.forEach(a => {
            html += `<span class="ayah">${a.text} <span class="ayah-num">﴿${a.numberInSurah}﴾</span></span> `;
        });
        html += '</div>';
        area.innerHTML = html;
        area.style.fontSize = `${state.settings.quranFontSize}px`;
        area.scrollTo(0, 0);
    } catch (e) {
        area.innerHTML = '<p>حدث خطأ في جلب السورة. تحقق من الإنترنت.</p>';
    }
}

function updateFontSize(delta) {
    state.settings.quranFontSize = Math.min(48, Math.max(16, state.settings.quranFontSize + delta));
    document.getElementById('quranText').style.fontSize = `${state.settings.quranFontSize}px`;
    document.getElementById('fontDisplay').textContent = `${state.settings.quranFontSize}px`;
    localStorage.setItem('settings', JSON.stringify(state.settings));
}

function updateKhatmaProgress() {
    const el = document.getElementById('khatmaProgress');
    if (el) el.textContent = `ختمة: ${state.khatma.read.length}/114`;
}

// Tafsir
function initTafsirFeature() {
    const sel = document.getElementById('tafsirSurahSelect');
    if (!sel) return;
    SURAH_NAMES.forEach((name, i) => {
        const opt = document.createElement('option');
        opt.value = i + 1; opt.textContent = `${i + 1}. ${name}`;
        sel.appendChild(opt);
    });

    document.getElementById('getTafsirBtn')?.addEventListener('click', async () => {
        const num = sel.value;
        if (!num) return;
        const area = document.getElementById('tafsirContent');
        area.innerHTML = '<div class="loader-dot"></div>';
        try {
            const [qRes, tRes] = await Promise.all([
                fetch(`${CONFIG.QURAN_API}/surah/${num}/quran-qaloon`),
                fetch(`${CONFIG.QURAN_API}/surah/${num}/ar.jalalayn`)
            ]);
            const qData = await qRes.json();
            const tData = await tRes.json();

            let html = '';
            qData.data.ayahs.forEach((a, i) => {
                html += `<div class="tafsir-item glass">
                    <p class="ayah-text">${a.text} (${a.numberInSurah})</p>
                    <p class="tafsir-text"><strong>الجلالين:</strong> ${tData.data.ayahs[i].text}</p>
                </div>`;
            });
            area.innerHTML = html;
        } catch (e) { area.innerHTML = '<p>حدث خطأ في جلب البيانات.</p>'; }
    });
}

// Tasbeeh
function initTasbeehLogic() {
    const btn = document.getElementById('tasbeehBtn');
    const display = document.getElementById('counterDisplay');
    const reset = document.getElementById('tasbeehReset');

    const updateUI = () => {
        if (display) display.textContent = state.tasbeeh.today;
        document.getElementById('tasbeehToday').textContent = state.tasbeeh.today;
        document.getElementById('tasbeehTotal').textContent = state.tasbeeh.total;
        document.getElementById('tasbeehGoal').textContent = state.tasbeeh.goal;
    };

    btn?.addEventListener('click', () => {
        state.tasbeeh.today++;
        state.tasbeeh.total++;
        if (navigator.vibrate) navigator.vibrate(50);
        if (state.tasbeeh.today >= state.tasbeeh.goal) {
            if (navigator.vibrate) navigator.vibrate([100, 50, 100]);
        }
        localStorage.setItem('v5_tasbeeh', JSON.stringify(state.tasbeeh));
        updateUI();
    });

    reset?.addEventListener('click', () => {
        if (confirm('هل تريد تصوير العداد؟')) {
            state.tasbeeh.today = 0;
            localStorage.setItem('v5_tasbeeh', JSON.stringify(state.tasbeeh));
            updateUI();
        }
    });

    updateUI();
}

// Zakat
function setupZakatCalculator() {
    const btn = document.getElementById('calcZakatBtn');
    const tabs = document.querySelectorAll('.z-tab');

    tabs.forEach(t => {
        t.addEventListener('click', () => {
            tabs.forEach(x => x.classList.remove('active'));
            t.classList.add('active');
            state.zakatMode = t.dataset.type;
            document.getElementById('zakatCash').classList.toggle('hidden', state.zakatMode !== 'cash');
            document.getElementById('zakatGold').classList.toggle('hidden', state.zakatMode !== 'gold');
        });
    });

    btn?.addEventListener('click', () => {
        let amount = 0;
        if (state.zakatMode === 'cash') {
            amount = parseFloat(document.getElementById('cashAmount').value) || 0;
        } else if (state.zakatMode === 'gold') {
            const gold = parseFloat(document.getElementById('goldWeight').value) || 0;
            const silver = parseFloat(document.getElementById('silverWeight').value) || 0;
            amount = (gold * 300) + (silver * 5); // Dummy values for example
        }

        const resultArea = document.getElementById('zakatResult');
        const dueEl = document.getElementById('zakatDue');
        resultArea.classList.remove('hidden');
        dueEl.textContent = (amount * 0.025).toFixed(2) + ' د.ل';
    });
}

// Qibla (Simplified but accurate)
function initQibla() {
    const btn = document.getElementById('startCompassBtn');
    if (!btn) return;

    btn.addEventListener('click', async () => {
        if (typeof DeviceOrientationEvent.requestPermission === 'function') {
            const perm = await DeviceOrientationEvent.requestPermission();
            if (perm === 'granted') startListening();
        } else {
            startListening();
        }
        btn.classList.add('hidden');
    });

    function startListening() {
        const dial = document.getElementById('compassDial');
        const marker = document.getElementById('qiblaMarker');
        const angleEl = document.getElementById('qiblaAngle');

        navigator.geolocation.getCurrentPosition(pos => {
            const q = calculateQibla(pos.coords.latitude, pos.coords.longitude);
            angleEl.textContent = Math.round(q) + '°';
            marker.style.transform = `translate(-50%, 0) rotate(${q}deg)`;

            window.addEventListener('deviceorientationabsolute', e => {
                const head = e.alpha || e.webkitCompassHeading;
                if (head !== undefined) {
                    dial.style.transform = `rotate(${-head}deg)`;
                    document.getElementById('phoneHeading').textContent = Math.round(head) + '°';
                }
            });
        });
    }

    function calculateQibla(lat, lon) {
        const kLat = 21.4225, kLon = 39.8262;
        const φ1 = lat * Math.PI / 180, φ2 = kLat * Math.PI / 180;
        const Δλ = (kLon - lon) * Math.PI / 180;
        const y = Math.sin(Δλ) * Math.cos(φ2);
        const x = Math.cos(φ1) * Math.sin(φ2) - Math.sin(φ1) * Math.cos(φ2) * Math.cos(Δλ);
        return (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
    }
}
initQibla();

// Fatwa Search
function initFatwaDB() {
    const input = document.getElementById('fatwaSearchInput');
    const btn = document.getElementById('searchFatwaBtn');
    const results = document.getElementById('fatwaResults');

    const search = () => {
        const q = input.value.trim().toLowerCase();
        if (!q) return;
        results.innerHTML = '<div class="loader-dot"></div>';

        setTimeout(() => {
            const db = window.FATWA_db || [];
            const filtered = db.filter(item => item.question.toLowerCase().includes(q) || item.answer.toLowerCase().includes(q));
            results.innerHTML = '';
            if (filtered.length === 0) results.innerHTML = '<p class="glass">لا توجد نتائج مطابقة لبحثك.</p>';
            filtered.forEach(item => {
                const div = document.createElement('div');
                div.className = 'fatwa-card glass';
                div.innerHTML = `<strong>❓ ${item.question}</strong><p>📝 ${item.answer}</p><small>المصدر: ${item.source}</small>`;
                results.appendChild(div);
            });
        }, 300);
    };

    btn?.addEventListener('click', search);
    input?.addEventListener('keypress', e => { if (e.key === 'Enter') search(); });
}

// Service Worker
function registerSW() {
    if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register('sw.js').then(() => console.log('SW Active'));
    }
}

// Helpers
function notify(text) {
    const n = document.createElement('div');
    n.className = 'toast glass';
    n.textContent = text;
    document.body.appendChild(n);
    setTimeout(() => n.remove(), 3000);
}

// Adhkar & Duas
async function initAdhkar() {
    const listEl = document.getElementById('adhkarList');
    const loadAll = document.getElementById('loadAllDuas');

    async function loadAthkar() {
        if (state.athkarCache) return state.athkarCache;
        try {
            const res = await fetch(CONFIG.ATHKAR_API);
            const data = await res.json();
            state.athkarCache = data;
            return data;
        } catch (e) { return []; }
    }

    const render = (items) => {
        if (!listEl) return;
        listEl.innerHTML = '';
        items.forEach(it => {
            const el = document.createElement('div');
            el.className = 'adhkar-item glass';
            el.innerHTML = `<strong>${it.title || 'أذكار'}</strong><p>${it.ar || it.content || it.text}</p>`;
            listEl.appendChild(el);
        });
    };

    document.querySelectorAll('[data-adhkar]').forEach(btn => {
        btn.addEventListener('click', async () => {
            const key = btn.dataset.adhkar;
            const data = await loadAthkar();
            const filtered = data.filter(d => (d.category || '').includes(key) || (d.title || '').includes(key));
            render(filtered.slice(0, 50));
        });
    });

    loadAll?.addEventListener('click', async () => {
        const data = await loadAthkar();
        render(data.slice(0, 100));
    });
}

// Audio System
function initAudioSystem() {
    const reciters = [
        { name: 'إسلام صبحي', folder: 'islam_sobhi' },
        { name: 'مشاري العفاسي', folder: 'mishary_alfasy' }
    ];

    const container = document.getElementById('audioLibrary');
    if (!container) return;

    reciters.forEach(r => {
        const card = document.createElement('div');
        card.className = 'audio-card glass';
        card.innerHTML = `
            <div class="audio-meta">
                <strong>${r.name}</strong>
                <span>تلاوات خاشعة</span>
            </div>
            <audio controls preload="none" src="https://server12.mp3quran.net/islam/001.mp3"></audio>
        `;
        container.appendChild(card);
    });
}

// Imsakia
async function initImsakiaPage() {
    const btn = document.getElementById('loadImsakiaBtn');
    const table = document.getElementById('imsakiaTable');
    if (!btn || !table) return;

    btn.addEventListener('click', async () => {
        table.innerHTML = '<div class="loader-dot"></div>';
        try {
            const lat = state.location.lat;
            const lon = state.location.lon;
            const now = new Date();
            const res = await fetch(`${CONFIG.CALENDAR_API}?latitude=${lat}&longitude=${lon}&method=5&month=${now.getMonth() + 1}&year=${now.getFullYear()}`);
            const data = await res.json();

            let html = '<div class="imsakia-grid">';
            data.data.forEach(d => {
                html += `
                    <div class="imsakia-row">
                        <span>${d.date.hijri.day} ${d.date.hijri.month.ar}</span>
                        <span>${d.date.gregorian.day}/${d.date.gregorian.month.number}</span>
                        <span class="gold">${shiftTime(d.timings.Fajr, -10)}</span>
                        <span class="gold">${d.timings.Maghrib}</span>
                    </div>
                `;
            });
            html += '</div>';
            table.innerHTML = html;
        } catch (e) {
            table.innerHTML = '<p>تعذر تحميل الإمساكية.</p>';
        }
    });
}

// Notifications
function scheduleNotifications() {
    if (!state.settings.adhan || !('Notification' in window)) return;
    Notification.requestPermission();
}
