/* State */
let state = {
    isLoggedIn: false,
    channel: 'null', // 'WhatsApp', 'Messenger', 'LINE', or 'null'
    isSeasonStarted: false,
    mainRewardClaimed: false,
    task1: 'incomplete', // incomplete, completable, claimed
    task2: 'incomplete'
};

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
        channel: document.getElementById('modal-channel')
    },
    buttons: {
        startPrereg: document.getElementById('btn-start-prereg'),
        closeLogin: document.getElementById('btn-close-login'),
        loginSubmit: document.getElementById('btn-login-submit'),
        closeChannel: document.getElementById('btn-close-channel'),
        channelBtns: document.querySelectorAll('.btn-channel'),
        confirmChannel: document.getElementById('btn-confirm-channel'),
        claimMain: document.getElementById('btn-claim-main'),
        toastLink: document.getElementById('btn-toast-link'),
        task1: document.getElementById('btn-task1'),
        task2: document.getElementById('btn-task2')
    },
    ui: {
        userStatus: document.getElementById('user-status'),
        lblChannelName: document.getElementById('lbl-channel-name'),
        toast: document.getElementById('toast-notification')
    },
    gm: {
        toggle: document.getElementById('gm-toggle'),
        overlay: document.getElementById('gm-overlay'),
        isLoggedIn: document.getElementById('gm-isLoggedIn'),
        channel: document.getElementById('gm-channel'),
        isSeasonStarted: document.getElementById('gm-isSeasonStarted'),
        mainRewardClaimed: document.getElementById('gm-mainRewardClaimed'),
        task1: document.getElementById('gm-task1'),
        task2: document.getElementById('gm-task2'),
        reset: document.getElementById('gm-reset')
    }
};

/* State Manager */
function updateState(newState) {
    state = { ...state, ...newState };
    render();
    updateGMPanel();
}

function render() {
    // 1. User Status Header
    if (state.isLoggedIn) {
        App.ui.userStatus.classList.remove('hidden');
    } else {
        App.ui.userStatus.classList.add('hidden');
    }

    // 2. Determine which View to show
    let activeView = 'landing';
    
    if (state.channel !== 'null') {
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
    renderTaskState(App.buttons.task1, state.task1);
    renderTaskState(App.buttons.task2, state.task2);
}

function renderTaskState(btn, taskState) {
    btn.className = 'btn-task'; // reset
    if (taskState === 'incomplete') {
        btn.textContent = 'Go';
    } else if (taskState === 'completable') {
        btn.classList.add('claim');
        btn.textContent = 'Claim';
    } else if (taskState === 'claimed') {
        btn.classList.add('claimed');
        btn.textContent = 'Claimed';
    }
}

/* --- Events --- */

// Landing -> Prereg
App.buttons.startPrereg.addEventListener('click', () => {
    if (!state.isLoggedIn) {
        openModal('login');
    } else {
        openModal('channel');
    }
});

// Modal Close logic
App.buttons.closeLogin.addEventListener('click', () => closeModal());
App.buttons.closeChannel.addEventListener('click', () => closeModal());

// Login
App.buttons.loginSubmit.addEventListener('click', () => {
    // Mock login
    updateState({ isLoggedIn: true });
    closeModal();
    // Proceed to channel select
    setTimeout(() => openModal('channel'), 300);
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
        updateState({ channel: tempChannel });
        closeModal();
    }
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
        updateState({ mainRewardClaimed: true, task1: 'completable' }); // Mock task complete on login
        App.buttons.claimMain.innerHTML = 'Claim Main Rewards';
    }, 800);
});

// Task interactions
App.buttons.task1.addEventListener('click', () => {
    if (state.task1 === 'completable') updateState({ task1: 'claimed' });
});
App.buttons.task2.addEventListener('click', () => {
    if (state.task2 === 'completable') updateState({ task2: 'claimed' });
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
    App.gm.task1.value = state.task1;
    App.gm.task2.value = state.task2;
}

App.gm.toggle.addEventListener('click', () => {
    App.gm.overlay.classList.toggle('minimized');
});

App.gm.isLoggedIn.addEventListener('change', (e) => updateState({isLoggedIn: e.target.checked}));
App.gm.channel.addEventListener('change', (e) => updateState({channel: e.target.value}));
App.gm.isSeasonStarted.addEventListener('change', (e) => updateState({isSeasonStarted: e.target.checked}));
App.gm.mainRewardClaimed.addEventListener('change', (e) => updateState({mainRewardClaimed: e.target.checked}));
App.gm.task1.addEventListener('change', (e) => updateState({task1: e.target.value}));
App.gm.task2.addEventListener('change', (e) => updateState({task2: e.target.value}));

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
        task1: 'incomplete',
        task2: 'incomplete'
    });
    closeModal();
});

// Initial Render
updateState(state);
