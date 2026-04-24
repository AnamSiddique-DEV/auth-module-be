// API Configuration
const API_URL = ''; // using relative path since served from same domain

// State Management
let state = {
    token: localStorage.getItem('access_token'),
    isAdmin: localStorage.getItem('is_admin') === 'true',
    patients: [],
    currentPatient: null
};

// DOM Elements
const views = {
    login: document.getElementById('login-view'),
    register: document.getElementById('register-view'),
    dashboard: document.getElementById('dashboard-view')
};

const forms = {
    login: document.getElementById('login-form'),
    register: document.getElementById('register-form'),
    newPatient: document.getElementById('new-patient-form'),
    bmi: document.getElementById('bmi-form')
};

const elements = {
    loginBtnSpan: document.querySelector('#login-btn span'),
    loginLoader: document.querySelector('#login-btn .loader'),
    loginError: document.getElementById('login-error'),
    registerBtnSpan: document.querySelector('#register-btn span'),
    registerLoader: document.querySelector('#register-btn .loader'),
    registerError: document.getElementById('register-error'),
    registerSuccess: document.getElementById('register-success'),
    patientsSection: document.getElementById('patients-section'),
    patientsList: document.getElementById('patients-list'),
    newPatientModal: document.getElementById('new-patient-modal'),
    calculatorSection: document.getElementById('calculator-section'),
    currentPatientName: document.getElementById('current-patient-name'),
    bmiResult: document.getElementById('bmi-result'),
    bmiValueDisplay: document.getElementById('bmi-value-display'),
    bmiCategoryDisplay: document.getElementById('bmi-category-display'),
    historyList: document.getElementById('history-list')
};

// --- Initialization ---
function init() {
    window.addEventListener('hashchange', handleRoute);
    handleRoute();
}

function handleRoute() {
    const hash = window.location.hash || '#login';
    
    if (state.token) {
        if (hash === '#login' || hash === '#register') {
            window.location.hash = '#dashboard';
            return;
        }
        showView('dashboard');
        
        if (state.isAdmin) {
            elements.patientsSection.classList.remove('hidden');
            fetchPatients();
        } else {
            // For regular users, layout is full width calculator
            document.querySelector('.dashboard-content').style.gridTemplateColumns = '1fr';
            elements.patientsSection.classList.add('hidden');
            fetchPatients().then(() => {
                if(state.patients.length > 0) {
                    selectPatient(state.patients[0].id);
                }
            });
        }
    } else {
        if (hash === '#dashboard') {
            window.location.hash = '#login';
            return;
        }
        showView(hash.substring(1));
    }
    setupEventListeners();
}

function showView(viewName) {
    if (!views[viewName]) return;
    Object.values(views).forEach(v => {
        v.classList.remove('active');
        v.classList.add('hidden');
    });
    views[viewName].classList.remove('hidden');
    views[viewName].classList.add('active');
}

// --- Event Listeners ---
function setupEventListeners() {
    // Login Form
    forms.login.addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = document.getElementById('email').value;
        const password = document.getElementById('password').value;
        
        setLoading(true);
        try {
            const res = await fetch(`${API_URL}/login/`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password })
            });
            const data = await res.json();
            
            if (res.ok) {
                state.token = data.access;
                state.isAdmin = data.is_admin;
                localStorage.setItem('access_token', data.access);
                localStorage.setItem('refresh_token', data.refresh);
                localStorage.setItem('is_admin', data.is_admin);
                
                window.location.hash = '#dashboard';
            } else {
                elements.loginError.textContent = data.detail || 'Invalid credentials.';
            }
        } catch (err) {
            elements.loginError.textContent = 'Server error. Please try again later.';
        } finally {
            setLoading(false);
        }
    });

    // Toggle Login/Register
    document.getElementById('go-to-register').addEventListener('click', (e) => {
        e.preventDefault();
        window.location.hash = '#register';
    });
    
    document.getElementById('go-to-login').addEventListener('click', (e) => {
        e.preventDefault();
        window.location.hash = '#login';
    });

    // Register Form
    forms.register.addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = document.getElementById('reg-email').value;
        const password = document.getElementById('reg-password').value;
        
        setLoading(true, 'register');
        elements.registerError.textContent = '';
        elements.registerSuccess.classList.add('hidden');
        
        try {
            const res = await fetch(`${API_URL}/register/`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password })
            });
            const data = await res.json();
            
            if (res.ok) {
                elements.registerSuccess.textContent = data.message || 'Registration successful! Check your email to verify your account.';
                elements.registerSuccess.classList.remove('hidden');
                forms.register.reset();
            } else {
                elements.registerError.textContent = data.email ? data.email[0] : (data.detail || 'Registration failed.');
            }
        } catch (err) {
            elements.registerError.textContent = 'Server error. Please try again later.';
        } finally {
            setLoading(false, 'register');
        }
    });

    // Logout
    document.getElementById('logout-btn').addEventListener('click', () => {
        localStorage.removeItem('access_token');
        localStorage.removeItem('refresh_token');
        localStorage.removeItem('is_admin');
        state.token = null;
        state.isAdmin = false;
        state.currentPatient = null;
        state.patients = [];
        
        // Reset UI
        elements.calculatorSection.classList.add('hidden');
        elements.bmiResult.classList.add('hidden');
        elements.historyList.innerHTML = '';
        forms.login.reset();
        elements.loginError.textContent = '';
        
        window.location.hash = '#login';
    });

    // Modals
    document.getElementById('new-patient-btn').addEventListener('click', () => {
        elements.newPatientModal.classList.remove('hidden');
    });
    
    document.querySelector('.close-modal-btn').addEventListener('click', () => {
        elements.newPatientModal.classList.add('hidden');
    });

    document.getElementById('close-calc-btn').addEventListener('click', () => {
        elements.calculatorSection.classList.add('hidden');
        document.querySelectorAll('.patient-card').forEach(c => c.classList.remove('active'));
    });

    // New Patient Form
    forms.newPatient.addEventListener('submit', async (e) => {
        e.preventDefault();
        const patientData = {
            first_name: document.getElementById('p-first-name').value,
            last_name: document.getElementById('p-last-name').value,
            date_of_birth: document.getElementById('p-dob').value,
            gender: document.getElementById('p-gender').value
        };

        try {
            const res = await fetchWithAuth(`${API_URL}/patients/`, {
                method: 'POST',
                body: JSON.stringify(patientData)
            });
            if (res.ok) {
                elements.newPatientModal.classList.add('hidden');
                forms.newPatient.reset();
                fetchPatients();
            }
        } catch (err) {
            console.error(err);
            alert("Error adding patient");
        }
    });

    // BMI Calculator Form
    forms.bmi.addEventListener('submit', async (e) => {
        e.preventDefault();
        const feet = parseFloat(document.getElementById('height-ft').value);
        const inches = parseFloat(document.getElementById('height-in').value);
        const weight = parseFloat(document.getElementById('weight').value);
        
        // Calculate BMI
        const totalInches = (feet * 12) + inches;
        const heightMeters = totalInches * 0.0254;
        const bmiValue = (weight / (heightMeters * heightMeters)).toFixed(1);
        
        // Save to DB
        if (state.currentPatient) {
            try {
                const res = await fetchWithAuth(`${API_URL}/patients/${state.currentPatient.id}/bmi/`, {
                    method: 'POST',
                    body: JSON.stringify({ height: parseFloat(heightMeters.toFixed(2)), weight, bmi_value: parseFloat(bmiValue) })
                });
                
                if (res.ok) {
                    const newRecord = await res.json();
                    // Update UI immediately
                    showBMIResult(bmiValue);
                    fetchPatientDetails(state.currentPatient.id); // Refresh history
                    forms.bmi.reset();
                }
            } catch (err) {
                console.error(err);
                alert("Error saving BMI record");
            }
        }
    });
}

// --- API Interactions ---
async function fetchWithAuth(url, options = {}) {
    const headers = {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${state.token}`,
        ...options.headers
    };
    
    const response = await fetch(url, { ...options, headers });
    
    if (response.status === 401) {
        // Token expired, handle logout (simplified)
        document.getElementById('logout-btn').click();
        throw new Error('Unauthorized');
    }
    
    return response;
}

async function fetchPatients() {
    try {
        const res = await fetchWithAuth(`${API_URL}/patients/`);
        if (res.ok) {
            state.patients = await res.json();
            renderPatientsList();
        }
    } catch (err) {
        console.error("Failed to fetch patients", err);
    }
}

async function fetchPatientDetails(id) {
    try {
        const res = await fetchWithAuth(`${API_URL}/patients/${id}/`);
        if (res.ok) {
            const patient = await res.json();
            state.currentPatient = patient;
            renderPatientHistory(patient.bmi_records);
        }
    } catch (err) {
        console.error("Failed to fetch patient details", err);
    }
}

// --- UI Rendering ---
function renderPatientsList() {
    if (state.patients.length === 0) {
        elements.patientsList.innerHTML = '<div class="text-muted">No patients found. Add one to start tracking.</div>';
        return;
    }

    elements.patientsList.innerHTML = state.patients.map(p => `
        <div class="patient-card" onclick="selectPatient(${p.id}, this)">
            <div style="display: flex; justify-content: space-between; align-items: start;">
                <div>
                    <h4>${p.first_name} ${p.last_name}</h4>
                    <p>${p.gender} | Born: ${p.date_of_birth}</p>
                </div>
                ${state.isAdmin ? `<button class="delete-btn" onclick="event.stopPropagation(); deletePatient(${p.id})">✖</button>` : ''}
            </div>
        </div>
    `).join('');
}

window.selectPatient = function(id, cardElement) {
    // Highlight selected card
    document.querySelectorAll('.patient-card').forEach(c => c.classList.remove('active'));
    if (cardElement) cardElement.classList.add('active');

    const patient = state.patients.find(p => p.id === id);
    if (!patient) return;
    
    state.currentPatient = patient;
    elements.currentPatientName.textContent = `${patient.first_name} ${patient.last_name}`;
    elements.calculatorSection.classList.remove('hidden');
    elements.bmiResult.classList.add('hidden'); // hide previous result
    forms.bmi.reset();
    
    // Fetch detailed history
    fetchPatientDetails(id);
};

function renderPatientHistory(records) {
    if (!records || records.length === 0) {
        elements.historyList.innerHTML = '<div class="text-muted">No history yet.</div>';
        return;
    }
    
    elements.historyList.innerHTML = records.map(r => {
        const date = new Date(r.recorded_at).toLocaleDateString();
        return `
            <div class="history-item">
                <div class="date">${date}</div>
                <div class="metrics">
                    <span>${r.weight}kg | ${r.height}m</span>
                    <span class="bmi-val" style="margin-right: 10px;">${r.bmi_value}</span>
                    <button class="delete-btn" onclick="deleteBMIRecord(${r.id})" title="Delete Record">✖</button>
                </div>
            </div>
        `;
    }).join('');
}

function showBMIResult(bmi) {
    elements.bmiValueDisplay.textContent = bmi;
    let category = "Normal";
    let statusClass = "status-normal";
    
    if (bmi < 18.5) {
        category = "Underweight";
        statusClass = "status-underweight";
    } else if (bmi >= 25 && bmi < 29.9) {
        category = "Overweight";
        statusClass = "status-overweight";
    } else if (bmi >= 30) {
        category = "Obese";
        statusClass = "status-obese";
    }
    
    elements.bmiCategoryDisplay.textContent = category;
    
    // Update classes for color coding
    elements.bmiResult.className = `bmi-result ${statusClass}`;
}

function setLoading(isLoading, type = 'login') {
    if (type === 'login') {
        if (isLoading) {
            elements.loginBtnSpan.classList.add('hidden');
            elements.loginLoader.classList.remove('hidden');
        } else {
            elements.loginBtnSpan.classList.remove('hidden');
            elements.loginLoader.classList.add('hidden');
        }
    } else if (type === 'register') {
        if (isLoading) {
            elements.registerBtnSpan.classList.add('hidden');
            elements.registerLoader.classList.remove('hidden');
        } else {
            elements.registerBtnSpan.classList.remove('hidden');
            elements.registerLoader.classList.add('hidden');
        }
    }
}

// --- Deletion Handlers ---
window.deletePatient = async function(id) {
    if (!confirm('Are you sure you want to delete this patient and all their BMI records?')) return;
    
    try {
        const res = await fetchWithAuth(`${API_URL}/patients/${id}/`, {
            method: 'DELETE'
        });
        if (res.ok) {
            if (state.currentPatient && state.currentPatient.id === id) {
                state.currentPatient = null;
                elements.calculatorSection.classList.add('hidden');
            }
            fetchPatients();
        }
    } catch (err) {
        console.error("Failed to delete patient", err);
    }
};

window.deleteBMIRecord = async function(recordId) {
    if (!confirm('Are you sure you want to delete this BMI record?')) return;
    
    if (!state.currentPatient) return;
    try {
        const res = await fetchWithAuth(`${API_URL}/patients/${state.currentPatient.id}/bmi/${recordId}/`, {
            method: 'DELETE'
        });
        if (res.ok) {
            fetchPatientDetails(state.currentPatient.id);
        }
    } catch (err) {
        console.error("Failed to delete BMI record", err);
    }
};

// Start App
init();
