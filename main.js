// State Management
const STATE = {
  currentUser: null,
  users: JSON.parse(localStorage.getItem('nFitUsers')) || {},
  data: {
    workouts: [],
    meals: [],
    routines: [],
    water: 0,
    profile: { weight: 70, height: 175, age: 25, goal: 'Fat Loss', name: '' },
    streak: 0,
    lastActive: null
  }
};

const quotes = [
  "The only bad workout is the one that didn't happen.",
  "Wake up with determination. Go to bed with satisfaction.",
  "Push yourself, because no one else is going to do it for you.",
  "Sometimes later becomes never. Do it now.",
  "Great things never come from comfort zones."
];

let foodDatabase = JSON.parse(localStorage.getItem('nFitFoodDB')) || [
  { name: "2 Eggs", cals: 140, protein: 12 },
  { name: "Chicken Breast (100g)", cals: 165, protein: 31 },
  { name: "Banana", cals: 105, protein: 1.3 },
  { name: "Protein Shake", cals: 120, protein: 24 },
  { name: "Greek Yogurt", cals: 100, protein: 10 },
  { name: "Oatmeal (1 cup)", cals: 158, protein: 6 },
  { name: "Salmon (100g)", cals: 206, protein: 22 },
  { name: "Almonds (1 oz)", cals: 164, protein: 6 },
  { name: "Rice (1 cup)", cals: 205, protein: 4 },
  { name: "Broccoli", cals: 55, protein: 3.7 },
  { name: "Milk (1 cup)", cals: 149, protein: 8 }
];

function saveFoodDB() {
   localStorage.setItem('nFitFoodDB', JSON.stringify(foodDatabase));
}

let charts = {};

// DOM Elements
const views = {
  auth: document.getElementById('auth-view'),
  main: document.getElementById('main-view')
};

const formElements = {
  authForm: document.getElementById('auth-form'),
  addWorkoutForm: document.getElementById('add-workout-form'),
  addMealForm: document.getElementById('add-meal-form'),
  routineForm: document.getElementById('routine-form'),
  profileForm: document.getElementById('profile-form')
};

// --- Initialization ---
document.addEventListener('DOMContentLoaded', () => {
  initApp();
  setupEventListeners();
});

function initApp() {
  const sessionUser = sessionStorage.getItem('nFitSession');
  if (sessionUser && STATE.users[sessionUser]) {
    STATE.currentUser = sessionUser;
    loadUserData();
    showView('main');
    updateDashboard();
  } else {
    showView('auth');
  }

  // Set random quote
  document.getElementById('motivational-quote').innerText = quotes[Math.floor(Math.random() * quotes.length)];
  
  // Date
  const dateOptions = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
  document.getElementById('current-date').innerText = new Date().toLocaleDateString(undefined, dateOptions);
}

// --- Utils ---
function showToast(message, type="success") {
  const container = document.getElementById('toast-container');
  const toast = document.createElement('div');
  toast.className = 'toast';
  
  const icon = type === 'success' ? '<i class="fa-solid fa-check-circle text-success" style="color:var(--success-color)"></i>' : '<i class="fa-solid fa-triangle-exclamation text-danger"></i>';
  toast.innerHTML = `${icon} <span>${message}</span>`;
  
  container.appendChild(toast);
  setTimeout(() => {
    if(toast.parentElement) toast.remove();
  }, 3000);
}

function showView(viewName) {
  Object.values(views).forEach(v => v.classList.remove('active-view'));
  views[viewName].classList.add('active-view');
}

function saveGlobalState() {
  localStorage.setItem('nFitUsers', JSON.stringify(STATE.users));
}

function saveUserData() {
  if(!STATE.currentUser) return;
  STATE.users[STATE.currentUser].data = STATE.data;
  saveGlobalState();
}

function loadUserData() {
  const userData = STATE.users[STATE.currentUser];
  if(userData && userData.data) {
    STATE.data = userData.data;
  }
  
  // Streak Logic
  const todayDate = new Date().toLocaleDateString();
  if (STATE.data.lastActive) {
      const lastDate = new Date(STATE.data.lastActive);
      const diffTime = Math.abs(new Date() - lastDate);
      const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
      
      if (diffDays === 1) {
          STATE.data.streak += 1;
      } else if (diffDays > 1) {
          STATE.data.streak = 1;
      }
  } else {
      STATE.data.streak = 1;
  }
  
  if (STATE.data.lastActive !== todayDate) {
     // Reset dialy stats
     STATE.data.water = 0;
     STATE.data.lastActive = todayDate;
     saveUserData();
  }

  updateAllUI();
}

// --- Event Listeners ---
function setupEventListeners() {
  // Auth
  const signupLink = document.getElementById('auth-switch-link');
  let isLogin = true;
  
  signupLink.addEventListener('click', (e) => {
    e.preventDefault();
    isLogin = !isLogin;
    document.getElementById('signup-fields').style.display = isLogin ? 'none' : 'flex';
    document.getElementById('auth-subtitle').innerText = isLogin ? 'Welcome back, Please login to your account.' : 'Create your account to start tracking.';
    document.getElementById('auth-submit-btn').innerText = isLogin ? 'Login' : 'Sign Up';
    document.getElementById('auth-switch-text').innerText = isLogin ? "Don't have an account?" : "Already have an account?";
    signupLink.innerText = isLogin ? "Sign up" : "Login";
  });

  formElements.authForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;
    const name = document.getElementById('name').value.trim();

    if (!isLogin) {
      if(STATE.users[email]) return showToast("Email already exists!", "error");
      STATE.users[email] = {
        password,
        data: {
          workouts: [], meals: [], routines: [], water: 0, streak: 1, lastActive: new Date().toLocaleDateString(),
          profile: { weight: 70, height: 175, age: 25, goal: 'Fat Loss', name: name || email.split('@')[0] }
        }
      };
      saveGlobalState();
      showToast("Account created successfully!");
      isLogin = true; signupLink.click(); // switch to login
    } else {
      const user = STATE.users[email];
      if (user && user.password === password) {
        STATE.currentUser = email;
        sessionStorage.setItem('nFitSession', email);
        loadUserData();
        showView('main');
        showToast("Logged in successfully!");
      } else {
        showToast("Invalid credentials", "error");
      }
    }
  });

  // Logout
  document.getElementById('logout-btn').addEventListener('click', () => {
    sessionStorage.removeItem('nFitSession');
    STATE.currentUser = null;
    showView('auth');
  });

  // Sidebar & Navigation
  document.getElementById('menu-toggle').addEventListener('click', () => document.getElementById('sidebar').classList.add('open'));
  document.getElementById('close-sidebar-btn').addEventListener('click', () => document.getElementById('sidebar').classList.remove('open'));
  
  document.querySelectorAll('.nav-item[data-target]').forEach(item => {
    item.addEventListener('click', (e) => {
      e.preventDefault();
      document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
      item.classList.add('active');
      const target = item.getAttribute('data-target');
      
      document.querySelectorAll('.page').forEach(p => p.classList.remove('active-page'));
      document.getElementById(target).classList.add('active-page');
      
      if(window.innerWidth < 1024) document.getElementById('sidebar').classList.remove('open');
      
      if(target === 'analytics-page') initCharts();
    });
  });

  // Theme Toggle
  const themeBtn = document.getElementById('theme-toggle');
  themeBtn.addEventListener('click', () => {
    document.body.classList.toggle('dark-mode');
    const isDark = document.body.classList.contains('dark-mode');
    themeBtn.querySelector('.theme-text').innerText = isDark ? 'Light Mode' : 'Dark Mode';
    if(charts.weight) {
        Chart.defaults.color = isDark ? '#94a3b8' : '#64748b';
        Chart.defaults.borderColor = isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)';
        charts.weight.update();
        charts.calories.update();
        if(charts.dashboard) charts.dashboard.update();
    }
  });

  // Workout Interactions
  const btnNewWorkout = document.getElementById('btn-new-workout');
  const workoutFormPanel = document.getElementById('workout-form-panel');
  const btnCancelWorkout = document.getElementById('btn-cancel-workout');

  btnNewWorkout.addEventListener('click', () => {
    formElements.addWorkoutForm.reset();
    document.getElementById('workout-id').value = "";
    workoutFormPanel.style.display = 'block';
  });
  btnCancelWorkout.addEventListener('click', () => {
    workoutFormPanel.style.display = 'none';
  });

  formElements.addWorkoutForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const id = document.getElementById('workout-id').value;
    const cat = document.getElementById('workout-category').value;
    const name = document.getElementById('workout-name').value;
    const sets = Number(document.getElementById('workout-sets').value);
    const reps = Number(document.getElementById('workout-reps').value);
    const duration = Number(document.getElementById('workout-duration').value);
    const calories = Number(document.getElementById('workout-calories').value);
    const date = new Date().toLocaleDateString();

    const wObj = { id: id || Date.now().toString(), cat, name, sets, reps, duration, calories, date };

    if (id) {
       const index = STATE.data.workouts.findIndex(w => w.id === id);
       if(index > -1) STATE.data.workouts[index] = wObj;
       showToast("Workout updated!");
    } else {
       STATE.data.workouts.unshift(wObj);
       showToast("Workout added!");
    }
    
    workoutFormPanel.style.display = 'none';
    saveUserData();
    updateDashboard();
    updateWorkoutUI();
  });

  // Diet & Water
  const mealInput = document.getElementById('meal-name');
  const mealCals = document.getElementById('meal-cals');
  const mealProtein = document.getElementById('meal-protein');
  const autoList = document.getElementById('food-autocomplete-list');
  const macroPreview = document.getElementById('macro-preview');

  mealInput.addEventListener('input', function() {
      const val = this.value.toLowerCase();
      autoList.innerHTML = '';
      if (!val) { autoList.style.display = 'none'; macroPreview.style.display = 'none'; return; }
      
      const matches = foodDatabase.filter(f => f.name.toLowerCase().includes(val));
      if(matches.length > 0) {
          autoList.style.display = 'block';
          matches.forEach(f => {
              const div = document.createElement('div');
              div.className = 'autocomplete-item';
              div.innerHTML = `<strong>${f.name}</strong> <span>${f.protein}g P | ${f.cals} kcal</span>`;
              div.onclick = () => {
                  mealInput.value = f.name;
                  mealCals.value = f.cals;
                  mealProtein.value = f.protein;
                  autoList.style.display = 'none';
                  macroPreview.innerText = `Detected: ${f.protein}g Protein`;
                  macroPreview.style.display = 'inline-block';
                  macroPreview.className = 'badge badge-success';
              };
              autoList.appendChild(div);
          });
      } else {
          autoList.style.display = 'none';
          macroPreview.style.display = 'none';
      }
  });

  document.addEventListener('click', (e) => {
      if(e.target !== mealInput && autoList) autoList.style.display = 'none';
  });

  formElements.addMealForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const type = document.getElementById('meal-type').value;
    const name = document.getElementById('meal-name').value;
    const calories = Number(document.getElementById('meal-cals').value);
    const protein = Number(document.getElementById('meal-protein').value);
    const date = new Date().toLocaleDateString();

    STATE.data.meals.unshift({ id: Date.now().toString(), type, name, calories, protein, date });
    
    // Check if food exists in DB, if not add it
    const exists = foodDatabase.find(f => f.name.toLowerCase() === name.toLowerCase());
    if(!exists) {
        foodDatabase.push({ name, cals: calories, protein });
        saveFoodDB();
    }

    saveUserData();
    showToast("Meal added!");
    formElements.addMealForm.reset();
    if(macroPreview) macroPreview.style.display = 'none';
    updateDashboard();
    updateDietUI();
  });

  document.getElementById('btn-add-water-250').addEventListener('click', () => addWater(250));
  document.getElementById('btn-add-water-500').addEventListener('click', () => addWater(500));

  // Routine
  const btnAddRoutine = document.getElementById('btn-add-routine');
  const routineForm = document.getElementById('routine-form');
  const btnCancelRoutine = document.getElementById('btn-cancel-routine');

  btnAddRoutine.addEventListener('click', () => routineForm.classList.add('show'));
  btnCancelRoutine.addEventListener('click', () => routineForm.classList.remove('show'));

  routineForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const time = document.getElementById('routine-time').value;
    const task = document.getElementById('routine-task').value;
    STATE.data.routines.push({ id: Date.now().toString(), time, task, completed: false });
    // sort routines by time
    STATE.data.routines.sort((a,b) => a.time.localeCompare(b.time));
    saveUserData();
    showToast("Routine task added!");
    routineForm.reset();
    routineForm.classList.remove('show');
    updateRoutineUI();
    updateDashboard();
  });

  // Profile Form
  formElements.profileForm.addEventListener('submit', (e) => {
    e.preventDefault();
    STATE.data.profile.age = Number(document.getElementById('p-age').value);
    STATE.data.profile.height = Number(document.getElementById('p-height').value);
    STATE.data.profile.weight = Number(document.getElementById('p-weight').value);
    STATE.data.profile.goal = document.getElementById('p-goal').value;
    STATE.data.profile.name = document.getElementById('p-name').value;
    saveUserData();
    showToast("Profile Updated!");
    updateProfileUI();
  });
}

// Global App Object accessible from HTML onclick
window.app = {
  showPage: (pageId) => {
     document.querySelector(`.nav-item[data-target="${pageId}"]`).click();
  },
  deleteWorkout: (id) => {
     if(confirm("Delete this workout?")) {
        STATE.data.workouts = STATE.data.workouts.filter(w => w.id !== id);
        saveUserData();
        updateWorkoutUI();
        updateDashboard();
     }
  },
  editWorkout: (id) => {
     const w = STATE.data.workouts.find(w => w.id === id);
     if(w) {
        document.getElementById('workout-id').value = w.id;
        document.getElementById('workout-category').value = w.cat;
        document.getElementById('workout-name').value = w.name;
        document.getElementById('workout-sets').value = w.sets;
        document.getElementById('workout-reps').value = w.reps;
        document.getElementById('workout-duration').value = w.duration;
        document.getElementById('workout-calories').value = w.calories;
        document.getElementById('workout-form-panel').style.display = 'block';
        document.getElementById('workout-form-panel').scrollIntoView();
     }
  },
  deleteMeal: (id) => {
    if(confirm("Delete this meal?")) {
        STATE.data.meals = STATE.data.meals.filter(m => m.id !== id);
        saveUserData();
        updateDietUI();
        updateDashboard();
     }
  },
  toggleRoutine: (id) => {
     const r = STATE.data.routines.find(x => x.id === id);
     if(r) {
        r.completed = !r.completed;
        saveUserData();
        updateRoutineUI();
        updateDashboard();
     }
  },
  deleteRoutine: (id) => {
     STATE.data.routines = STATE.data.routines.filter(x => x.id !== id);
     saveUserData();
     updateRoutineUI();
     updateDashboard();
  }
};


// --- UI Updaters ---

function updateAllUI() {
  updateProfileUI();
  updateDashboard();
  updateWorkoutUI();
  updateDietUI();
  updateRoutineUI();
}

function updateProfileUI() {
  const p = STATE.data.profile;
  document.getElementById('user-display-name').innerText = p.name;
  document.getElementById('profile-name-display').innerText = p.name;
  const initial = p.name ? p.name.charAt(0).toUpperCase() : 'U';
  document.getElementById('header-avatar').innerText = initial;
  document.getElementById('profile-page-avatar').innerText = initial;
  document.getElementById('streak-count').innerText = STATE.data.streak;
  
  document.getElementById('profile-goal-display').innerText = p.goal;
  
  document.getElementById('p-age').value = p.age;
  document.getElementById('p-height').value = p.height;
  document.getElementById('p-weight').value = p.weight;
  document.getElementById('p-goal').value = p.goal;
  document.getElementById('p-name').value = p.name;

  // Calculate BMI
  const heightM = p.height / 100;
  let bmi = 0;
  if(heightM > 0) {
      bmi = (p.weight / (heightM * heightM)).toFixed(1);
      document.getElementById('bmi-score').innerText = bmi;
      
      const stEl = document.getElementById('bmi-status');
      if (bmi < 18.5) { stEl.innerText = "Underweight"; stEl.className = "badge text-orange"; }
      else if (bmi >= 18.5 && bmi < 25) { stEl.innerText = "Normal"; stEl.className = "badge badge-success"; }
      else if (bmi >= 25 && bmi < 30) { stEl.innerText = "Overweight"; stEl.className = "badge text-orange"; }
      else { stEl.innerText = "Obese"; stEl.className = "badge text-danger"; }
  }

  // Update achievements visually
  if(STATE.data.streak >= 7) document.getElementById('badge-streak').classList.add('active');
  if(STATE.data.workouts.length >= 10) document.getElementById('badge-workout').classList.add('active');
}

function updateDashboard() {
  const today = new Date().toLocaleDateString();
  
  // Workouts
  const todayWorkouts = STATE.data.workouts.filter(w => w.date === today);
  const totalWCalories = todayWorkouts.reduce((sum, w) => sum + w.calories, 0);
  document.getElementById('dash-workout-count').innerText = todayWorkouts.length;
  document.getElementById('dash-cals-burned').innerHTML = `${totalWCalories} <span class="unit">kcal</span>`;
  
  // Meals
  const todayMeals = STATE.data.meals.filter(m => m.date === today);
  const totalMCalories = todayMeals.reduce((sum, m) => sum + m.calories, 0);
  const totalProtein = todayMeals.reduce((sum, m) => sum + (m.protein || 0), 0);
  document.getElementById('dash-cals-eaten').innerHTML = `${totalMCalories} <span class="unit">kcal</span>`;
  
  const hMealLabel = document.getElementById('total-meal-cals');
  if(hMealLabel) hMealLabel.innerText = `${totalMCalories} kcal • ${totalProtein}g Protein total`;
  
  // Water
  document.getElementById('dash-water-intake').innerHTML = `${STATE.data.water} <span class="unit">ml</span>`;
  const waterPercent = Math.min((STATE.data.water / 2000) * 100, 100);
  document.getElementById('water-level-fill').style.height = `${waterPercent}%`;
  document.getElementById('water-amount-text').innerText = `${STATE.data.water}/2000 ml`;

  // Dash Routine List
  const dashRList = document.getElementById('dash-routine-list');
  dashRList.innerHTML = '';
  if (STATE.data.routines.length === 0) {
      dashRList.innerHTML = '<p class="text-muted text-center py-2">No routine set for today.</p>';
  } else {
      STATE.data.routines.slice(0, 4).forEach(r => {
        dashRList.innerHTML += `
        <div class="routine-item ${r.completed ? 'completed' : ''}">
            <div class="routine-item-info">
              <span class="routine-time">${r.time}</span>
              <span class="routine-task-text">${r.task}</span>
            </div>
            <div class="routine-check" onclick="app.toggleRoutine('${r.id}')"><i class="fa-solid fa-check"></i></div>
        </div>
        `;
      });
  }

  // Draw dashboard miniature chart if visible
  if (document.getElementById('dashboard-page').classList.contains('active-page')) {
      setTimeout(drawDashboardChart, 100);
  }
}

function updateWorkoutUI() {
   const wList = document.getElementById('workout-history-list');
   const today = new Date().toLocaleDateString();
   const todayWorkouts = STATE.data.workouts.filter(w => w.date === today);
   
   if(todayWorkouts.length === 0) {
       wList.innerHTML = `
        <div class="empty-state">
           <i class="fa-solid fa-person-running mb-2" style="font-size: 2rem;"></i>
           <p>No workouts recorded today.</p>
        </div>`;
       return;
   }

   wList.innerHTML = '';
   todayWorkouts.forEach(w => {
       const icon = w.cat === 'Cardio' ? 'fa-heart-pulse' : (w.cat === 'Gym' ? 'fa-dumbbell' : 'fa-house');
       wList.innerHTML += `
       <div class="list-item">
          <div>
            <div class="item-title"><i class="fa-solid ${icon} text-primary"></i> ${w.name}</div>
            <div class="item-meta">${w.sets} sets • ${w.reps} reps • ${w.duration} min • ${w.calories} kcal burned</div>
          </div>
          <div class="item-actions">
            <button class="icon-btn text-primary" onclick="app.editWorkout('${w.id}')"><i class="fa-solid fa-pen"></i></button>
            <button class="icon-btn text-danger" onclick="app.deleteWorkout('${w.id}')"><i class="fa-solid fa-trash"></i></button>
          </div>
       </div>`;
   });
}

function updateDietUI() {
   const mList = document.getElementById('meal-list');
   const today = new Date().toLocaleDateString();
   const todayMeals = STATE.data.meals.filter(m => m.date === today);

   if(todayMeals.length === 0) {
       mList.innerHTML = '<div class="empty-state"><p>No meals recorded yet.</p></div>';
       return;
   }

   mList.innerHTML = '';
   todayMeals.forEach(m => {
       let color = 'text-primary';
       if(m.type === 'Breakfast') color = 'text-warning';
       if(m.type === 'Dinner') color = 'text-accent';

       const proteinText = m.protein ? ` • ${m.protein}g protein` : '';

       mList.innerHTML += `
       <div class="list-item">
          <div>
            <div class="item-title">${m.name}</div>
            <div class="item-meta"><b class="${color}">${m.type}</b> • ${m.calories} kcal${proteinText}</div>
          </div>
          <div class="item-actions">
            <button class="icon-btn text-danger" onclick="app.deleteMeal('${m.id}')"><i class="fa-solid fa-trash"></i></button>
          </div>
       </div>`;
   });
}

function addWater(amount) {
   STATE.data.water += amount;
   if(STATE.data.water > 10000) STATE.data.water = 10000;
   saveUserData();
   updateDashboard();
}

function updateRoutineUI() {
   const rList = document.getElementById('routine-full-list');
   if(STATE.data.routines.length === 0) {
       rList.innerHTML = '<div class="empty-state"><p>No routines added. Build your daily habits!</p></div>';
       return;
   }

   rList.innerHTML = '';
   STATE.data.routines.forEach(r => {
       rList.innerHTML += `
       <div class="list-item ${r.completed ? 'completed opacity-60' : ''}">
          <div class="flex gap-3 align-start" style="align-items: center;">
             <div class="routine-check" onclick="app.toggleRoutine('${r.id}')" style="flex-shrink:0;">
                <i class="fa-solid fa-check"></i>
             </div>
             <div>
               <div class="item-title ${r.completed ? 'text-decoration-line-through' : ''}">${r.task}</div>
               <div class="item-meta"><i class="fa-regular fa-clock"></i> ${r.time}</div>
             </div>
          </div>
          <div class="item-actions">
            <button class="icon-btn text-danger" onclick="app.deleteRoutine('${r.id}')"><i class="fa-solid fa-trash"></i></button>
          </div>
       </div>`;
   });
}

// --- Charts Logic ---
function initCharts() {
  const isDark = document.body.classList.contains('dark-mode');
  Chart.defaults.color = isDark ? '#94a3b8' : '#64748b';
  Chart.defaults.borderColor = isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)';
  Chart.defaults.font.family = "'Outfit', sans-serif";

  // Data prep - Last 7 Days
  const last7Days = [];
  const weightData = [];
  const calsBurned = [];
  const calsEaten = [];
  
  for(let i=6; i>=0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dStr = d.toLocaleDateString();
      last7Days.push(d.toLocaleDateString(undefined, { weekday: 'short' }));
      
      // Calculate
      let dailyBurn = STATE.data.workouts.filter(w => w.date === dStr).reduce((s,w) => s+w.calories, 0);
      let dailyEat = STATE.data.meals.filter(m => m.date === dStr).reduce((s,m) => s+m.calories, 0);
      calsBurned.push(dailyBurn);
      calsEaten.push(dailyEat);
      weightData.push(STATE.data.profile.weight); // Mocking flat weight line since we don't store historical weight in this simple demo
  }
  
  // Sprinkle some fake variations for the demo graph to look interesting if empty
  if(calsBurned.every(v => v===0)) {
     calsBurned.splice(0, 7, 300, 450, 0, 500, 200, 600, 400);
     calsEaten.splice(0, 7, 2000, 1800, 2200, 1900, 2100, 1700, 2000);
     for(let i=0; i<7; i++) { weightData[i] += (Math.random() - 0.5) * 2; }
  }


  if(charts.weight) charts.weight.destroy();
  const ctxw = document.getElementById('weightTrendChart').getContext('2d');
  charts.weight = new Chart(ctxw, {
      type: 'line',
      data: {
          labels: last7Days,
          datasets: [{
              label: 'Weight (kg)',
              data: weightData,
              borderColor: '#3b82f6',
              backgroundColor: 'rgba(59, 130, 246, 0.1)',
              tension: 0.4, fill: true
          }]
      },
      options: { responsive: true, maintainAspectRatio: false }
  });

  if(charts.calories) charts.calories.destroy();
  const ctxc = document.getElementById('calorieBalanceChart').getContext('2d');
  charts.calories = new Chart(ctxc, {
      type: 'bar',
      data: {
          labels: last7Days,
          datasets: [
              { label: 'Eaten', data: calsEaten, backgroundColor: '#10b981' },
              { label: 'Burned', data: calsBurned, backgroundColor: '#ef4444' }
          ]
      },
      options: { responsive: true, maintainAspectRatio: false }
  });
}

function drawDashboardChart() {
  if (!document.getElementById('dashboardActivityChart')) return;
  
  const last7Days = [];
  const wCounts = [];
  for(let i=6; i>=0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      last7Days.push(d.toLocaleDateString(undefined, { weekday: 'short' }));
      wCounts.push(STATE.data.workouts.filter(w => w.date === d.toLocaleDateString()).length);
  }
  
  if(wCounts.every(v => v===0)) wCounts.splice(0, 7, 1, 0, 2, 1, 0, 1, 1); // Mock data

  if(charts.dashboard) charts.dashboard.destroy();
  const ctxd = document.getElementById('dashboardActivityChart').getContext('2d');
  charts.dashboard = new Chart(ctxd, {
      type: 'line',
      data: {
          labels: last7Days,
          datasets: [{
              label: 'Workouts',
              data: wCounts,
              borderColor: '#8b5cf6',
              backgroundColor: 'rgba(139, 92, 246, 0.2)',
              borderWidth: 2,
              tension: 0.3, fill: true
          }]
      },
      options: { 
          responsive: true, maintainAspectRatio: false,
          plugins: { legend: { display: false } },
          scales: { y: { beginAtZero: true, ticks: { stepSize: 1 } } }
      }
  });
}
