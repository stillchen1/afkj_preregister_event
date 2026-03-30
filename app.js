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
    task2Claimed: false,
    isReturnee: false // True for returning lost players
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
        landing: document.getElementById('view-landing')
    },
    modals: {
        overlay: document.getElementById('modal-overlay'),
        login: document.getElementById('modal-login'),
        channel: document.getElementById('modal-channel'),
        character: document.getElementById('modal-character'),
        rules: document.getElementById('modal-rules'),
        success: document.getElementById('modal-success'),
        rewards: document.getElementById('modal-rewards')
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
        closeCharacter: document.getElementById('btn-close-character'),
        btnCharCancel: document.getElementById('btn-char-cancel'),
        btnCharConfirm: document.getElementById('btn-char-confirm'),
        logout: document.getElementById('menu-logout'),
        claimMain: document.getElementById('btn-claim-main'),
        toastLink: document.getElementById('btn-toast-link'),
        task1: document.getElementById('btn-task1'),
        task2: document.getElementById('btn-task2'),
        openRules: document.getElementById('btn-open-rules'),
        closeRules: document.getElementById('btn-close-rules'),
        closeSuccess: document.getElementById('btn-close-success'),
        closeRewards: document.getElementById('btn-close-rewards')
    },
    ui: {
        userSelector: document.getElementById('user-status-dropdown'),
        userDropdown: document.getElementById('user-dropdown'),
        btnUserToggle: document.getElementById('btn-user-toggle'),
        menuChangeChar: document.getElementById('menu-change-char'),
        charCards: document.querySelectorAll('.char-card'),
        lblProfileName: document.getElementById('dd-profile-name'),
        lblChannelName: document.getElementById('lbl-channel-name'),
        lblSuccessChannel: document.getElementById('lbl-success-channel'),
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
        isReturnee: document.getElementById('gm-isReturnee'),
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
        if (App.ui.userSelector) App.ui.userSelector.classList.remove('hidden');
        if (App.buttons.btnHeaderLogin) App.buttons.btnHeaderLogin.style.display = 'none';
        
        // Update Name
        if (App.ui.lblProfileName) {
            App.ui.lblProfileName.textContent = state.character || 'Test User';
        }
    } else {
        if (App.ui.userSelector) App.ui.userSelector.classList.add('hidden');
        if (App.buttons.btnHeaderLogin) App.buttons.btnHeaderLogin.style.display = 'flex';
        // Hide dropdown if open
        if (App.ui.userDropdown) App.ui.userDropdown.classList.remove('show');
    }

    // 2. Determine which View to show
    let activeView = 'landing';
    
    // If we have an override (from logo click), use it
    if (viewOverride) {
        activeView = viewOverride;
    } else if (state.channel !== 'null') {
        if (!state.isSeasonStarted) {
            if (App.ui.lblSuccessChannel) App.ui.lblSuccessChannel.textContent = state.channel;
        } else {
            activeView = 'landing'; // All views are now on landing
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

    // 4. Returnee Tasks rendering
    const returneeSection = document.getElementById('returnee-section');
    if (returneeSection) {
        if (state.isReturnee) {
            returneeSection.classList.remove('hidden');
        } else {
            returneeSection.classList.add('hidden');
        }
    }

    // Determine task status based on whether season is started
    let t1Status = 'incomplete';
    let t2Status = 'incomplete';
    
    if (!state.isSeasonStarted) {
        t1Status = 'locked'; // Custom state for locked tasks
        t2Status = 'locked';
    } else {
        t1Status = state.task1Claimed ? 'claimed' : (state.loginDays >= 3 ? 'completable' : 'incomplete');
        t2Status = state.task2Claimed ? 'claimed' : (state.loginDays >= 7 ? 'completable' : 'incomplete');
    }
    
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
            btnMain.innerHTML = '已预约 (查看状态)';
            btnMain.classList.add('waiting');
            btnMain.classList.remove('glow');
        } else {
            if (!state.mainRewardClaimed) {
                btnMain.innerHTML = '领取预约奖励';
                btnMain.classList.add('glow');
                btnMain.classList.remove('waiting', 'disabled');
                btnMain.disabled = false;
            } else {
                if (state.isReturnee) {
                    btnMain.innerHTML = '打卡任务进行中...'; 
                    btnMain.classList.add('glow');
                    btnMain.classList.remove('waiting', 'disabled');
                    btnMain.disabled = false;
                } else {
                    btnMain.innerHTML = '预约奖励已领取'; 
                    btnMain.classList.remove('glow', 'waiting');
                    btnMain.classList.add('disabled');
                    btnMain.disabled = true;
                }
            }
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
        btn.classList.add('disabled');
        btn.textContent = '【未达成】';
    } else if (taskState === 'locked') {
        btn.classList.add('disabled');
        btn.style.cursor = 'not-allowed';
        btn.textContent = '【敬请期待】';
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
    // If already preregistered and waiting for season, show status modal
    if (App.buttons.startPrereg.classList.contains('waiting')) {
        openModal('success');
        return;
    }
    
    // If season started and rewards pending
    if (state.channel !== 'null' && state.isSeasonStarted && !state.mainRewardClaimed) {
        openModal('rewards');
        return;
    }

    if (state.channel !== 'null' && state.isSeasonStarted && state.mainRewardClaimed) {
        // Just scroll down to returnee section if it exists and user is returnee, else do nothing
        const returneeSection = document.getElementById('returnee-section');
        if (state.isReturnee && returneeSection) {
            returneeSection.scrollIntoView({ behavior: 'smooth' });
        }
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
if (App.buttons.closeRules) App.buttons.closeRules.addEventListener('click', () => closeModal());
if (App.buttons.closeSuccess) App.buttons.closeSuccess.addEventListener('click', () => closeModal());
if (App.buttons.closeRewards) App.buttons.closeRewards.addEventListener('click', () => closeModal());

// Open Rules
if (App.buttons.openRules) {
    App.buttons.openRules.addEventListener('click', () => {
        openModal('rules');
    });
}

// Header Login
App.buttons.btnHeaderLogin?.addEventListener('click', () => {
    viewOverride = null; // Clear override
    isPreregTrigger = false;
    openModal('login');
});

// Language Selector Toggle
const btnLangToggle = document.getElementById('btn-lang-toggle');
const langDropdown = document.getElementById('lang-dropdown');
if (btnLangToggle && langDropdown) {
    btnLangToggle.addEventListener('click', (e) => {
        e.stopPropagation();
        langDropdown.classList.toggle('show');
        btnLangToggle.classList.toggle('open');
    });
    // Close dropdown when clicking outside
    document.addEventListener('click', (e) => {
        if (!btnLangToggle.contains(e.target) && !langDropdown.contains(e.target)) {
            langDropdown.classList.remove('show');
            btnLangToggle.classList.remove('open');
        }
    });
}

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
    if (!tempChannel) return;

    // Visual feedback
    App.buttons.confirmChannel.innerHTML = '<span class="loading-spinner"></span> 正在提交...';
    App.buttons.confirmChannel.disabled = true;

    // Update state
    updateState({ isLoggedIn: true, channel: tempChannel });
    
    // Redirection logic with safety
    let rawLink = "";
    if (tempChannel === 'WhatsApp') {
        rawLink = "https://wa.me/8613391115325?text=%E6%88%91%E6%83%B3%E9%A2%84%E7%BA%A6%E6%9C%AC%E6%AC%A1%E6%96%B0%E8%B5%9B%E5%AD%A3%E6%B4%BB%E5%8A%A8%EF%BC%8C%E5%B9%B6%E5%90%8C%E6%84%8F%E6%8E%A5%E6%94%B6%E5%90%8E%E7%BB%AD%E8%B5%9B%E5%AD%A3%E6%9B%B4%E6%96%B0%E9%80%9A%E7%9F%A5%E3%80%82%E5%8F%91%E9%80%81%E6%9C%AC%E6%9D%A1%E6%B6%88%E6%81%AF%E5%8D%B3%E5%8F%AF%E5%AE%8C%E6%88%90%E8%AE%A2%E9%98%85%E3%80%82%5BBD%3A%7Bhash_id%7D%5D";
    } else if (tempChannel === 'Messenger') {
        rawLink = "https://m.me/109796105102626?text=%E6%88%91%E6%83%B3%E9%A2%84%E7%BA%A6%E6%9C%AC%E6%AC%A1%E6%96%B0%E8%B5%9B%E5%AD%A3%E6%B4%BB%E5%8A%A8%EF%BC%8C%E5%B9%B6%E5%90%8C%E6%84%8F%E6%8E%A5%E6%94%B6%E5%90%8E%E7%BB%AD%E8%B5%9B%E5%AD%A3%E6%9B%B4%E6%96%B0%E9%80%9A%E7%9F%A5%E3%80%82%E5%8F%91%E9%80%81%E6%9C%AC%E6%9D%A1%E6%B6%88%E6%81%AF%E5%8D%B3%E5%8F%AF%E5%AE%8C%E6%88%90%E8%AE%A2%E9%98%85%E3%80%82%5BBD%3A%7Bhash_id%7D%5D";
    } else if (tempChannel === 'LINE') {
        rawLink = "https://line.me/R/oaMessage/%40715yaury/?%E6%88%91%E6%83%B3%E9%A2%84%E7%BA%A6%E6%9C%AC%E6%AC%A1%E6%96%B0%E8%B5%9B%E5%AD%A3%E6%B4%BB%E5%8A%A8%EF%BC%8C%E5%B9%B6%E5%90%8C%E6%84%8F%E6%8E%A5%E6%94%B6%E5%90%8E%E7%BB%AD%E8%B5%9B%E5%AD%A3%E6%9B%B4%E6%96%B0%E9%80%9A%E7%9F%A5%E3%80%82%E5%8F%91%E9%80%81%E6%9C%AC%E6%9D%A1%E6%B6%88%E6%81%AF%E5%8D%B3%E5%8F%AF%E5%AE%8C%E6%88%90%E8%AE%A2%E9%98%85%E3%80%82%5BBD%3A%7Bhash_id%7D%5D";
    }

    if (rawLink) {
        try {
            const finalLink = rawLink.replace('%7Bhash_id%7D', (state.character || "User") + "_" + Date.now()).replace('{hash_id}', (state.character || "User") + "_" + Date.now());
            window.open(finalLink, '_blank');
        } catch (e) {
            console.warn("Redirection blocked, proceeding to success modal.");
        }
    }

    // Modal transition
    setTimeout(() => {
        closeModal();
        setTimeout(() => {
            if (state.isSeasonStarted) {
                openModal('rewards');
            } else {
                openModal('success');
            }
            // Reset button text
            App.buttons.confirmChannel.innerHTML = '确认并订阅';
            App.buttons.confirmChannel.disabled = false;
        }, 300);
    }, 500);
});

// User Dropdown Logic
if (App.ui.btnUserToggle && App.ui.userDropdown) {
    App.ui.btnUserToggle.addEventListener('click', (e) => {
        e.stopPropagation();
        App.ui.userDropdown.classList.toggle('show');
    });
    // Close dropdown when clicking outside
    document.addEventListener('click', (e) => {
        if (!App.ui.btnUserToggle.contains(e.target) && !App.ui.userDropdown.contains(e.target)) {
            App.ui.userDropdown.classList.remove('show');
        }
    });
}

// Menu Action: Change Character
App.ui.menuChangeChar?.addEventListener('click', () => {
    App.ui.userDropdown.classList.remove('show');
    openModal('character');
});

// Menu Action: Logout
App.buttons.logout?.addEventListener('click', () => {
    App.ui.userDropdown.classList.remove('show');
    // Reset login state
    updateState({ 
        isLoggedIn: false, 
        channel: 'null',
        mainRewardClaimed: false,
        loginDays: 0,
        task1Claimed: false,
        task2Claimed: false
    });
});

// Character Modal Actions
App.buttons.closeCharacter?.addEventListener('click', () => closeModal());
App.buttons.btnCharCancel?.addEventListener('click', () => closeModal());

// Character Modal Selection Logic
if (App.ui.charCards && App.ui.charCards.length > 0) {
    App.ui.charCards.forEach(card => {
        card.addEventListener('click', function() {
            // Remove selected state from all
            App.ui.charCards.forEach(c => {
                c.classList.remove('selected');
                c.style.borderColor = 'transparent';
                c.style.background = '#f5f5f5';
                const check = c.querySelector('.char-check');
                if (check) check.remove();
            });
            
            // Add selected state to clicked
            this.classList.add('selected');
            this.style.borderColor = '#e1251b';
            this.style.background = '#fff';
            
            // Add checkmark badge
            const checkBadge = document.createElement('div');
            checkBadge.className = 'char-check';
            checkBadge.style.cssText = 'position: absolute; bottom: 0; right: 0; background: #e1251b; color: #fff; padding: 4px 6px 2px 8px; border-radius: 12px 0 0 0;';
            checkBadge.innerHTML = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>';
            this.appendChild(checkBadge);
        });
    });
}

App.buttons.btnCharConfirm?.addEventListener('click', () => {
    const selected = document.querySelector('.char-card.selected');
    if (selected) {
        const charName = selected.querySelector('.char-info span:first-child').textContent;
        // Optionally update server if mapped
        const charServer = selected.querySelector('.char-info span:last-child').textContent.replace('区服: ', '');
        updateState({ character: charName, server: charServer });
    }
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
// Rewards Claim
App.buttons.claimMain?.addEventListener('click', () => {
    App.buttons.claimMain.innerHTML = '领取中...';
    App.buttons.claimMain.disabled = true;
    
    setTimeout(() => {
        updateState({ mainRewardClaimed: true, loginDays: 3 }); 
        closeModal();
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
    if (App.gm.isReturnee) App.gm.isReturnee.checked = state.isReturnee;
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
if (App.gm.isReturnee) App.gm.isReturnee.addEventListener('change', (e) => updateState({isReturnee: e.target.checked}));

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
        task2Claimed: false,
        isReturnee: false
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
    totalSlides: 3,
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
        
        this.dots = document.querySelectorAll('.dot'); // Re-query dots after dynamic update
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
        const offset = -index * (100 / this.totalSlides); 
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
