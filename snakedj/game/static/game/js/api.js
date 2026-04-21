

// === GLOBAL STATE ===
let currentUser = null;

// === CSRF TOKEN ===
function getCookie(name) {
    let cookieValue = null;
    if (document.cookie && document.cookie !== '') {
        const cookies = document.cookie.split(';');
        for (let i = 0; i < cookies.length; i++) {
            const cookie = cookies[i].trim();
            if (cookie.substring(0, name.length + 1) === (name + '=')) {
                cookieValue = decodeURIComponent(cookie.substring(name.length + 1));
                break;
            }
        }
    }
    return cookieValue;
}

// === AUTHENTICATION ===
async function checkAuth() {
    try {
        const response = await fetch('/api/current-user/');
        if (response.ok) {
            const data = await response.json();
            currentUser = data.user;
            updateUIForLoggedUser(data.profile);
        }
    } catch (error) {
        console.log('Not authenticated');
    }
}

function updateUIForLoggedUser(profile) {
    const loginBtn = document.getElementById('loginButton');
    const registerBtn = document.getElementById('registerButton');
    const logoutBtn = document.getElementById('logoutButton');
    
    if (currentUser) {
        loginBtn.textContent = currentUser.username;
        loginBtn.onclick = null;
        loginBtn.style.cursor = 'default';
        registerBtn.style.display = 'none';
        logoutBtn.style.display = 'inline-block';
        
        if (profile && profile.best_score) {
            const localBest = parseInt(localStorage.getItem('bestScore') || 0);
            if (profile.best_score > localBest) {
                localStorage.setItem('bestScore', profile.best_score);
                document.getElementById('bestScore').textContent = profile.best_score;
            }
        }
    }
}

function resetUIForLoggedOut() {
    const loginBtn = document.getElementById('loginButton');
    const registerBtn = document.getElementById('registerButton');
    const logoutBtn = document.getElementById('logoutButton');
    
    loginBtn.textContent = 'LOGIN';
    loginBtn.onclick = openLoginModal;
    loginBtn.style.cursor = 'pointer';
    registerBtn.style.display = 'inline-block';
    logoutBtn.style.display = 'none';
    currentUser = null;
}

// === REGISTRATION ===
async function handleRegister(e) {
    e.preventDefault();
    
    const username = document.getElementById('regUsername').value.trim();
    const email = document.getElementById('regEmail').value.trim();
    const password = document.getElementById('regPassword').value;
    const password2 = document.getElementById('regPassword2').value;
    
    clearMessages('reg');
    
    if (!username) {
        showError('reg', 'Podaj nazwę użytkownika!');
        return;
    }
    
    if (password !== password2) {
        showError('reg', 'Hasła nie są identyczne!');
        return;
    }
    
    if (password.length < 4) {
        showError('reg', 'Hasło musi mieć minimum 4 znaki!');
        return;
    }
    
    try {
        const response = await fetch('/api/register/', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-CSRFToken': getCookie('csrftoken')
            },
            body: JSON.stringify({ username, email, password, password2 })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            showSuccess('reg', 'Konto utworzone! Teraz się zaloguj.');
            setTimeout(() => {
                closeRegisterModal();
                openLoginModal();
            }, 1500);
        } else {
            const errorMsg = data.username ? data.username[0] : 
                           data.password ? data.password[0] : 
                           data.error || 'Błąd rejestracji';
            showError('reg', errorMsg);
        }
    } catch (error) {
        showError('reg', 'Błąd połączenia z serwerem');
    }
}

// === LOGIN ===
async function handleLogin(e) {
    e.preventDefault();
    
    const username = document.getElementById('username').value.trim();
    const password = document.getElementById('password').value;
    
    clearMessages('login');
    
    if (!username || !password) {
        showError('login', 'Podaj nazwę użytkownika i hasło!');
        return;
    }
    
    try {
        const response = await fetch('/api/login/', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-CSRFToken': getCookie('csrftoken')
            },
            body: JSON.stringify({ username, password })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            currentUser = data.user;
            closeLoginModal();
            updateUIForLoggedUser(data.profile);
            showSuccess('login', 'Zalogowano pomyślnie!');
        } else {
            showError('login', data.error || 'Błąd logowania');
        }
    } catch (error) {
        showError('login', 'Błąd połączenia z serwerem');
    }
}

// === LOGOUT ===
async function handleLogout() {
    playSound('click');
    
    try {
        await fetch('/api/logout/', {
            method: 'POST',
            headers: {
                'X-CSRFToken': getCookie('csrftoken')
            }
        });
        resetUIForLoggedOut();
    } catch (error) {
        console.error('Logout error:', error);
    }
}

// === SCORE SUBMISSION ===
async function saveScore(score) {
    const saveMessage = document.getElementById('saveMessage');
    
    if (!currentUser) {
        saveMessage.textContent = 'Zaloguj się aby zapisać wynik!';
        saveMessage.style.color = '#ff6b00';
        return;
    }
    
    saveMessage.textContent = 'Zapisywanie...';
    saveMessage.style.color = '#00f6ff';
    
    try {
        const response = await fetch('/api/submit-score/', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-CSRFToken': getCookie('csrftoken')
            },
            body: JSON.stringify({ score })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            if (data.new_best) {
                saveMessage.textContent = '🏆 NOWY REKORD!';
                saveMessage.style.color = '#ffd700';
            } else {
                saveMessage.textContent = '✓ Wynik zapisany!';
                saveMessage.style.color = '#7cff00';
            }
            // Reload leaderboard after 500ms
            setTimeout(() => loadLeaderboard('alltime'), 500);
        } else {
            saveMessage.textContent = 'Błąd zapisu';
            saveMessage.style.color = '#ff2c4c';
        }
    } catch (error) {
        saveMessage.textContent = 'Błąd połączenia';
        saveMessage.style.color = '#ff2c4c';
    }
}

// === LEADERBOARD ===
async function loadLeaderboard(period) {
    try {
        const response = await fetch(`/api/leaderboard/${period}/`);
        const data = await response.json();
        
        const leaderboard = document.getElementById('leaderboard');
        leaderboard.innerHTML = '';
        
        if (data.leaderboard && data.leaderboard.length > 0) {
            data.leaderboard.forEach(player => {
                const item = document.createElement('div');
                item.className = `leaderboard-item ${player.rank <= 3 ? 'top' + player.rank : ''}`;
                
                // Check if this is current user
                const isCurrentUser = currentUser && player.username === currentUser.username;
                if (isCurrentUser) {
                    item.classList.add('current-user');
                }
                
                item.innerHTML = `
                    <div class="rank">#${player.rank}</div>
                    <div class="player-name">${escapeHtml(player.username)}${isCurrentUser ? ' (You)' : ''}</div>
                    <div class="score">${player.score}</div>
                `;
                leaderboard.appendChild(item);
            });
        } else {
            leaderboard.innerHTML = '<p class="leaderboard-empty">Brak wyników w tym okresie</p>';
        }
    } catch (error) {
        console.error('Error loading leaderboard:', error);
        const leaderboard = document.getElementById('leaderboard');
        leaderboard.innerHTML = '<p class="leaderboard-empty">Błąd ładowania rankingu</p>';
    }
}

function changeTab(period) {
    playSound('click');
    document.querySelectorAll('.tab').forEach(tab => tab.classList.remove('active'));
    event.target.classList.add('active');
    loadLeaderboard(period);
}

// === MODAL FUNCTIONS ===
function openRegisterModal() {
    playSound('click');
    document.getElementById('registerModal').classList.add('active');
    setTimeout(() => {
        document.getElementById('regUsername').focus();
    }, 100);
}

function closeRegisterModal() {
    document.getElementById('registerModal').classList.remove('active');
    document.getElementById('registerForm').reset();
    clearMessages('reg');
}

function openLoginModal() {
    playSound('click');
    document.getElementById('loginModal').classList.add('active');
    setTimeout(() => {
        document.getElementById('username').focus();
    }, 100);
}

function closeLoginModal() {
    document.getElementById('loginModal').classList.remove('active');
    document.getElementById('loginForm').reset();
    clearMessages('login');
}

// === UI HELPERS ===
function showError(prefix, message) {
    const errorEl = document.getElementById(prefix + 'Error');
    if (errorEl) {
        errorEl.textContent = message;
        errorEl.style.display = 'block';
    }
}

function showSuccess(prefix, message) {
    const successEl = document.getElementById(prefix + 'Success');
    if (successEl) {
        successEl.textContent = message;
        successEl.style.display = 'block';
    }
}

function clearMessages(prefix) {
    const errorEl = document.getElementById(prefix + 'Error');
    const successEl = document.getElementById(prefix + 'Success');
    if (errorEl) {
        errorEl.textContent = '';
        errorEl.style.display = 'none';
    }
    if (successEl) {
        successEl.textContent = '';
        successEl.style.display = 'none';
    }
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// === EVENT LISTENERS FOR FORMS ===
document.addEventListener('DOMContentLoaded', () => {
    const registerForm = document.getElementById('registerForm');
    const loginForm = document.getElementById('loginForm');
    
    if (registerForm) {
        registerForm.addEventListener('submit', handleRegister);
    }
    
    if (loginForm) {
        loginForm.addEventListener('submit', handleLogin);
    }
    
    // Close modals on outside click
    document.querySelectorAll('.modal').forEach(modal => {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.classList.remove('active');
            }
        });
    });
    
    // Close modals on Escape key (except game over modal)
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            document.querySelectorAll('.modal.active').forEach(modal => {
                if (!modal.classList.contains('game-over-modal')) {
                    modal.classList.remove('active');
                }
            });
        }
    });
});