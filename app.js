const STORAGE_KEY = 'afk_journey_h5_state';

let state = {
    isLoggedIn: false,
    channel: 'null', 
    server: 'S123',
    character: '测试用户',
    isSeasonStarted: false,
    mainRewardClaimed: false,
    loginDays: 2,
    task1Claimed: false,
    task2Claimed: false
};

// Load state from storage on init
const saved = localStorage.getItem(STORAGE_KEY);
if (saved) {
    try {
        state = JSON.parse(saved);
    } catch(e) { console.error('Load state failed', e); }
}

/* Internal Logic Variables */
let isPreregTrigger = false;
let viewOverride = null; // Can be 'landing' or null

/* DOM Elements */
const App = {
    views: {
        landing: document.getElementById('view-landing'),
        success: document.getElementById('view-success'),
        rewards: document.getElementById('view-rewards'),
        tasks: document.getElementById('view-tasks')
    },
    modals: {
        overlay: document.getElementById('modal-overlay'),
        login: document.getElementById('modal-login'),
        channel: document.getElementById('modal-channel'),
        profile: document.getElementById('modal-user')
    },
    buttons: {
        startPrereg: document.getElementById('btn-start-prereg'),
        btnHeaderLogin: document.getElementById('btn-header-login'),
        inputPassword: document.getElementById('f-input-password'),
        closeLogin: document.getElementById('btn-close-login'),
        loginSubmit: document.getElementById('btn-login-submit'),
        closeChannel: document.getElementById('btn-close-channel'),
        channelBtns: document.querySelectorAll('.btn-channel'),
        confirmChannel: document.getElementById('btn-confirm-channel'),
        closeUser: document.getElementById('btn-close-user'),
        logout: document.getElementById('btn-logout'),
        selServer: document.getElementById('sel-server'),
        claimMain: document.getElementById('btn-claim-main'),
        toastLink: document.getElementById('btn-toast-link'),
        task1: document.getElementById('btn-task1'),
        task2: document.getElementById('btn-task2')
    },
    ui: {
        userStatus: document.getElementById('user-status'),
        lblChannelName: document.getElementById('lbl-channel-name'),
        lblPreregNote: document.getElementById('lbl-prereg-note'),
        toast: document.getElementById('toast-notification')
    },
    gm: {
        toggle: document.getElementById('gm-toggle'),
        overlay: document.getElementById('gm-overlay'),
        isLoggedIn: document.getElementById('gm-isLoggedIn'),
        channel: document.getElementById('gm-channel'),
        isSeasonStarted: document.getElementById('gm-isSeasonStarted'),
        mainRewardClaimed: document.getElementById('gm-mainRewardClaimed'),
        loginDays: document.getElementById('gm-loginDays'),
        lblLoginDays: document.getElementById('lbl-gm-login-days'),
        reset: document.getElementById('gm-reset')
    }
};

/* State Manager */
function updateState(newState) {
    state = { ...state, ...newState };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    render();
    updateGMPanel();
}

function render() {
    // 1. User Status Header
    if (state.isLoggedIn) {
        App.ui.userStatus.classList.remove('hidden');
        if (App.buttons.btnHeaderLogin) App.buttons.btnHeaderLogin.style.display = 'none';
    } else {
        App.ui.userStatus.classList.add('hidden');
        if (App.buttons.btnHeaderLogin) App.buttons.btnHeaderLogin.style.display = 'block';
    }

    // 2. Determine which View to show
    let activeView = 'landing';
    
    // If we have an override (from logo click), use it
    if (viewOverride) {
        activeView = viewOverride;
    } else if (state.channel !== 'null') {
        if (!state.isSeasonStarted) {
            activeView = 'success';
            App.ui.lblChannelName.textContent = state.channel;
        } else {
            if (!state.mainRewardClaimed) {
                activeView = 'rewards';
            } else {
                activeView = 'tasks';
            }
        }
    }

    // Hide all views, show active
    Object.values(App.views).forEach(v => {
        v.classList.add('hidden');
        v.classList.remove('active');
    });
    App.views[activeView].classList.remove('hidden');
    setTimeout(() => {
        App.views[activeView].classList.add('active');
    }, 50);

    // 3. Toast Notification (Simulation of season start msg)
    if (state.channel !== 'null' && state.isSeasonStarted && activeView === 'success') {
        App.ui.toast.classList.remove('hidden');
    } else {
        App.ui.toast.classList.add('hidden');
    }

    // 4. Tasks View rendering
    const t1Status = state.task1Claimed ? 'claimed' : (state.loginDays >= 3 ? 'completable' : 'incomplete');
    const t2Status = state.task2Claimed ? 'claimed' : (state.loginDays >= 7 ? 'completable' : 'incomplete');
    renderTaskState(App.buttons.task1, t1Status);
    renderTaskState(App.buttons.task2, t2Status);
    
    // Progress UI
    const d1 = Math.min(state.loginDays, 3);
    const d2 = Math.min(state.loginDays, 7);
    const t1c = document.getElementById('task1-count');
    const t1f = document.getElementById('task1-fill');
    const t2c = document.getElementById('task2-count');
    const t2f = document.getElementById('task2-fill');
    if (t1c) t1c.innerText = `${d1}/3`;
    if (t1f) t1f.style.width = `${(d1/3)*100}%`;
    if (t2c) t2c.innerText = `${d2}/7`;
    if (t2f) t2f.style.width = `${(d2/7)*100}%`;
    // 5. Single Button Logic (Landing Page)
    const btnMain = App.buttons.startPrereg;
    btnMain.className = 'btn-primary'; // reset
    
    if (state.channel !== 'null') {
        if (!state.isSeasonStarted) {
            btnMain.innerHTML = '已预约 (等待开启)';
            btnMain.classList.add('waiting');
        } else {
            btnMain.innerHTML = '领取奖励';
            btnMain.classList.add('glow');
        }
    } else {
        btnMain.innerHTML = '立即预约';
        btnMain.classList.add('glow');
    }

    // 6. Sync Profile Modal UI
    const lblProfileName = document.getElementById('lbl-profile-name');
    if (lblProfileName) lblProfileName.textContent = state.character;
    if (App.buttons.selServer) App.buttons.selServer.value = state.server;
}

function renderTaskState(btn, taskState) {
    btn.className = 'btn-task'; // reset
    if (taskState === 'incomplete') {
        btn.textContent = '【未达成】';
    } else if (taskState === 'completable') {
        btn.classList.add('claim');
        btn.textContent = '【 领 取 】';
    } else if (taskState === 'claimed') {
        btn.classList.add('claimed');
        btn.textContent = '【已领取】';
    }
}

/* --- Events --- */

// Landing -> Prereg / Claim
App.buttons.startPrereg.addEventListener('click', () => {
    if (App.buttons.startPrereg.classList.contains('waiting')) return;
    
    if (state.channel !== 'null' && state.isSeasonStarted) {
        // "领取奖励" state -> Home View Bypass
        viewOverride = null;
        render();
        return;
    }

    viewOverride = null; // Clear override when entering flow
    if (!state.isLoggedIn) {
        isPreregTrigger = true;
        openModal('login');
    } else {
        openModal('channel');
    }
});

// Modal Close logic
App.buttons.closeLogin.addEventListener('click', () => closeModal());
App.buttons.closeChannel.addEventListener('click', () => closeModal());

// Header Login
App.buttons.btnHeaderLogin?.addEventListener('click', () => {
    viewOverride = null; // Clear override
    isPreregTrigger = false;
    openModal('login');
});

// Logo Click -> Force Return to Home (Landing View)
const logoLink = document.querySelector('.logo a');
if (logoLink) {
    logoLink.addEventListener('click', (e) => {
        e.preventDefault();
        viewOverride = 'landing';
        render(); 
    });
}

// Password Input Logic
App.buttons.inputPassword?.addEventListener('input', (e) => {
    if (e.target.value.length > 0) {
        App.buttons.loginSubmit.classList.remove('disabled');
    } else {
        App.buttons.loginSubmit.classList.add('disabled');
    }
});

// Login
// Login Input Validation
const loginSubmit = document.getElementById('btn-login-submit');
const loginEmail = document.getElementById('f-input-email');
const loginPass = document.getElementById('f-input-password');
const loginAgree = document.getElementById('f-agree-check');

function validateLogin() {
    const isEmailValid = loginEmail.value.trim() !== '';
    const isPassValid = loginPass.value.trim() !== '';
    const isAgreeValid = loginAgree.checked;

    if (isEmailValid && isPassValid && isAgreeValid) {
        loginSubmit.disabled = false;
        loginSubmit.classList.remove('disabled');
        loginSubmit.style.background = '#f2b322';
        loginSubmit.style.cursor = 'pointer';
        loginSubmit.style.opacity = '1';
    } else {
        loginSubmit.disabled = true;
        loginSubmit.classList.add('disabled');
        loginSubmit.style.background = '#c7c7c7';
        loginSubmit.style.cursor = 'not-allowed';
        loginSubmit.style.opacity = '0.8';
    }
}

loginEmail?.addEventListener('input', validateLogin);
loginPass?.addEventListener('input', validateLogin);
loginAgree?.addEventListener('change', validateLogin);

App.buttons.loginSubmit.addEventListener('click', () => {
    if (App.buttons.loginSubmit.classList.contains('disabled')) return;
    
    // Mock login
    updateState({ isLoggedIn: true });
    closeModal();
    
    // Proceed to channel select ONLY if triggered by the "Pre-register" button
    if (isPreregTrigger) {
        isPreregTrigger = false; // reset
        setTimeout(() => openModal('channel'), 300);
    }
});

// Channel Select
let tempChannel = null;
App.buttons.channelBtns.forEach(btn => {
    btn.addEventListener('click', (e) => {
        App.buttons.channelBtns.forEach(b => b.classList.remove('selected'));
        btn.classList.add('selected');
        tempChannel = btn.dataset.channel;
        App.buttons.confirmChannel.classList.remove('disabled');
        App.buttons.confirmChannel.disabled = false;
    });
});

App.buttons.confirmChannel.addEventListener('click', () => {
    if (tempChannel) {
        updateState({ isLoggedIn: true, channel: tempChannel });
        
        // WhatsApp Redirection logic
        if (tempChannel === 'WhatsApp') {
            const waLink = "https://wa.me/8613391115325?text=%E6%88%91%E6%83%B3%E9%A2%84%E7%BA%A6%E6%9C%AC%E6%AC%A1%E6%96%B0%E8%B5%9B%E5%AD%A3%E6%B4%BB%E5%8A%A8%EF%BC%8C%E5%B9%B6%E5%90%8C%E6%84%8F%E6%8E%A5%E6%94%B6%E5%90%8E%E7%BB%AD%E8%B5%9B%E5%AD%A3%E6%9B%B4%E6%96%B0%E9%80%9A%E7%9F%A5%E3%80%82%E5%8F%91%E9%80%81%E6%9C%AC%E6%9D%A1%E6%B6%88%E6%81%AF%E5%8D%B3%E5%8F%AF%E5%AE%8C%E6%88%90%E8%AE%A2%E9%98%85%E3%80%82%5BBD%3A%7Bhash_id%7D%5D";
            // Replace {hash_id} with a placeholder or real ID if available
            const finalLink = waLink.replace('{hash_id}', state.character + "_" + Date.now());
            window.open(finalLink, '_blank');
        }
    }
    closeModal();
});

// User Status Click -> Open Profile Modal
App.ui.userStatus.addEventListener('click', () => {
    openModal('profile');
});

// Profile Modal Actions
App.buttons.closeUser.addEventListener('click', () => closeModal());

App.buttons.logout.addEventListener('click', () => {
    // Reset login state but keep some non-auth state if desired
    updateState({ 
        isLoggedIn: false, 
        channel: 'null',
        mainRewardClaimed: false,
        loginDays: 0,
        task1Claimed: false,
        task2Claimed: false
    });
    closeModal();
});

// Server change updates state
App.buttons.selServer?.addEventListener('change', (e) => {
    updateState({ server: e.target.value });
});

document.getElementById('btn-profile-save')?.addEventListener('click', () => {
    closeModal();
});

// Toast click (Simulate returning to game via link)
App.buttons.toastLink.addEventListener('click', () => {
    // Trigger re-render which naturally shows rewards view
    // A trick to make it look like a return flow
    App.ui.toast.classList.add('hidden');
    // Active view will compute as 'rewards'
    render();
});

// Claim Main Reward
App.buttons.claimMain.addEventListener('click', () => {
    App.buttons.claimMain.innerHTML = 'Claiming...';
    setTimeout(() => {
        updateState({ mainRewardClaimed: true, loginDays: 3 }); // Mock task complete on login
        App.buttons.claimMain.innerHTML = '领取主奖励';
    }, 800);
});

// Task interactions
App.buttons.task1.addEventListener('click', () => {
    if (state.loginDays >= 3 && !state.task1Claimed) updateState({ task1Claimed: true });
});
App.buttons.task2.addEventListener('click', () => {
    if (state.loginDays >= 7 && !state.task2Claimed) updateState({ task2Claimed: true });
});


/* --- UI Utility --- */
function openModal(modalName) {
    App.modals.overlay.classList.remove('hidden');
    Object.values(App.modals).forEach(m => {
        if(m !== App.modals.overlay) m.classList.add('hidden');
    });
    App.modals[modalName].classList.remove('hidden');
}

function closeModal() {
    App.modals.overlay.classList.add('hidden');
}

/* --- GM Panel Setup --- */
function updateGMPanel() {
    App.gm.isLoggedIn.checked = state.isLoggedIn;
    App.gm.channel.value = state.channel;
    App.gm.isSeasonStarted.checked = state.isSeasonStarted;
    App.gm.mainRewardClaimed.checked = state.mainRewardClaimed;
    if (App.gm.loginDays) App.gm.loginDays.value = state.loginDays;
    if (App.gm.lblLoginDays) App.gm.lblLoginDays.innerText = state.loginDays;
}

App.gm.toggle.addEventListener('click', () => {
    App.gm.overlay.classList.toggle('minimized');
});

App.gm.isLoggedIn.addEventListener('change', (e) => updateState({isLoggedIn: e.target.checked}));
App.gm.channel.addEventListener('change', (e) => updateState({channel: e.target.value}));
App.gm.isSeasonStarted.addEventListener('change', (e) => updateState({isSeasonStarted: e.target.checked}));
App.gm.mainRewardClaimed.addEventListener('change', (e) => updateState({mainRewardClaimed: e.target.checked}));

App.gm.loginDays?.addEventListener('input', (e) => {
    if (App.gm.lblLoginDays) App.gm.lblLoginDays.innerText = e.target.value;
    updateState({ loginDays: parseInt(e.target.value) });
});

App.gm.reset.addEventListener('click', () => {
    tempChannel = null;
    App.buttons.channelBtns.forEach(b => b.classList.remove('selected'));
    App.buttons.confirmChannel.classList.add('disabled');
    App.buttons.confirmChannel.disabled = true;

    updateState({
        isLoggedIn: false,
        channel: 'null',
        isSeasonStarted: false,
        mainRewardClaimed: false,
        loginDays: 0,
        task1Claimed: false,
        task2Claimed: false
    });
    localStorage.removeItem(STORAGE_KEY);
    closeModal();
});

// Initial Render
updateState(state);

/* --- Carousel Logic --- */
const Carousel = {
    track: document.querySelector('.carousel-track'),
    dots: document.querySelectorAll('.dot'),
    nextBtn: document.getElementById('carousel-next'),
    prevBtn: document.getElementById('carousel-prev'),
    currentIndex: 0,
    totalSlides: 2,
    autoPlayInterval: null,
    intervalTime: 5000,

    init() {
        if (!this.track) return;
        
        this.nextBtn?.addEventListener('click', () => {
            this.stopAutoPlay();
            this.nextSlide();
            this.startAutoPlay();
        });
        
        this.prevBtn?.addEventListener('click', () => {
            this.stopAutoPlay();
            this.prevSlide();
            this.startAutoPlay();
        });
        
        this.dots.forEach((dot, index) => {
            dot.addEventListener('click', () => {
                this.stopAutoPlay();
                this.goToSlide(index);
                this.startAutoPlay();
            });
        });

        const container = document.getElementById('season-carousel');
        container?.addEventListener('mouseenter', () => this.stopAutoPlay());
        container?.addEventListener('mouseleave', () => this.startAutoPlay());

        this.startAutoPlay();
        // Set initial state
        this.goToSlide(0);
    },

    goToSlide(index) {
        this.currentIndex = index;
        const offset = -index * 50; 
        if (this.track) {
            this.track.style.transform = `translateX(${offset}%)`;
        }
        
        this.dots.forEach((dot, i) => {
            if (i === index) {
                dot.style.background = '#e4c679';
                dot.style.width = '24px';
                dot.style.borderRadius = '4px';
            } else {
                dot.style.background = 'rgba(255,255,255,0.4)';
                dot.style.width = '8px';
                dot.style.borderRadius = '50%';
            }
        });
    },

    nextSlide() {
        this.currentIndex = (this.currentIndex + 1) % this.totalSlides;
        this.goToSlide(this.currentIndex);
    },

    prevSlide() {
        this.currentIndex = (this.currentIndex - 1 + this.totalSlides) % this.totalSlides;
        this.goToSlide(this.currentIndex);
    },

    startAutoPlay() {
        this.stopAutoPlay();
        this.autoPlayInterval = setInterval(() => this.nextSlide(), this.intervalTime);
    },

    stopAutoPlay() {
        if (this.autoPlayInterval) {
            clearInterval(this.autoPlayInterval);
            this.autoPlayInterval = null;
        }
    }
};

Carousel.init();
