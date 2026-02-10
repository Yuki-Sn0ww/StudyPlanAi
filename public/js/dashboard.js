const API_URL = 'http://localhost:3000/api';
let currentPlan = null;
let currentFilter = 'all';

// Motivational quotes
const quotes = [
  { text: "Success is the sum of small efforts repeated day in and day out.", author: "Robert Collier" },
  { text: "The secret of getting ahead is getting started.", author: "Mark Twain" },
  { text: "Don't watch the clock; do what it does. Keep going.", author: "Sam Levenson" },
  { text: "The expert in anything was once a beginner.", author: "Helen Hayes" },
  { text: "Study while others are sleeping; work while others are loafing.", author: "William A. Ward" }
];

// Load plan on page load
document.addEventListener('DOMContentLoaded', () => {
  const urlParams = new URLSearchParams(window.location.search);
  const planId = urlParams.get('id');
  
  if (!planId) {
    window.location.href = 'index.html';
    return;
  }
  
  // Set progress link
  document.getElementById('progressLink').href = `progress.html?id=${planId}`;
  
  loadPlan(planId);
  showRandomQuote();
});

// Show random motivational quote
function showRandomQuote() {
  const quote = quotes[Math.floor(Math.random() * quotes.length)];
  document.getElementById('motivationalQuote').textContent = quote.text;
}

// Load study plan
async function loadPlan(planId) {
  try {
    const response = await fetch(`${API_URL}/plan/${planId}`);
    
    if (!response.ok) {
      throw new Error('Plan not found');
    }
    
    currentPlan = await response.json();
    
    // Hide loading, show content
    document.getElementById('loadingState').classList.add('hidden');
    document.getElementById('mainContent').classList.remove('hidden');
    
    renderPlan();
  } catch (error) {
    console.error('Error loading plan:', error);
    alert('Failed to load study plan. Redirecting to home...');
    window.location.href = 'index.html';
  }
}

// Render the plan
function renderPlan() {
  const plan = currentPlan;
  
  // Student name
  document.getElementById('studentName').textContent = plan.name;
  
  // Student info
  document.getElementById('studentInfo').innerHTML = `
    <p><i class="fas fa-book mr-2"></i><strong>Subjects:</strong> ${plan.subjects.join(', ')}</p>
    <p><i class="fas fa-exclamation-triangle mr-2"></i><strong>Weak Topics:</strong> ${plan.weakTopics.join(', ')}</p>
    <p><i class="fas fa-clock mr-2"></i><strong>Daily Hours:</strong> ${plan.dailyHours}h | <strong>Exam:</strong> ${new Date(plan.examDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
  `;
  
  // Days until exam
  const daysUntil = Math.ceil((new Date(plan.examDate) - new Date()) / (1000 * 60 * 60 * 24));
  document.getElementById('daysUntilExam').textContent = daysUntil > 0 ? daysUntil : 'Exam Day!';
  
  // Stats
  const completed = plan.progress.filter(p => p.status === 'done').length;
  const inProgress = plan.progress.filter(p => p.status === 'in-progress').length;
  const pending = plan.progress.filter(p => p.status === 'pending').length;
  
  document.getElementById('totalDays').textContent = plan.progress.length;
  document.getElementById('completedDays').textContent = completed;
  document.getElementById('pendingDays').textContent = pending;
  document.getElementById('completionPercent').textContent = `${plan.completionPercentage}%`;
  
  // Progress bar
  document.getElementById('progressBar').style.width = `${plan.completionPercentage}%`;
  document.getElementById('progressText').textContent = `${plan.completionPercentage}%`;
  
  // AI Plan content
  document.getElementById('aiPlanContent').textContent = plan.aiPlan;
  
  // Progress tracker
  renderProgressTracker();
}

// Render progress tracker
function renderProgressTracker() {
  const plan = currentPlan;
  const container = document.getElementById('progressTracker');
  
  let filteredProgress = plan.progress;
  if (currentFilter !== 'all') {
    filteredProgress = plan.progress.filter(p => p.status === currentFilter);
  }
  
  if (filteredProgress.length === 0) {
    container.innerHTML = `
      <div class="text-center py-8 text-gray-500">
        <i class="fas fa-inbox text-4xl mb-2"></i>
        <p>No tasks match this filter</p>
      </div>
    `;
    return;
  }
  
  container.innerHTML = filteredProgress.map((p, index) => {
    const statusClass = p.status === 'done' ? 'status-done' : 
                       p.status === 'in-progress' ? 'status-in-progress' : 'status-pending';
    const statusText = p.status === 'done' ? 'Completed' : 
                      p.status === 'in-progress' ? 'In Progress' : 'Pending';
    const iconClass = p.status === 'done' ? 'fa-check-circle text-green-600' : 
                     p.status === 'in-progress' ? 'fa-hourglass-half text-orange-600' : 'fa-circle text-gray-400';
    
    return `
      <div class="progress-item ${p.status === 'done' ? 'done' : ''} bg-gray-50 rounded-lg p-4 border-2 border-gray-200 hover:border-indigo-300 transition">
        <div class="flex items-start gap-4">
          <div class="flex-shrink-0 mt-1">
            <i class="fas ${iconClass} text-2xl"></i>
          </div>
          <div class="flex-grow">
            <div class="flex justify-between items-start mb-2">
              <h3 class="font-semibold text-lg text-gray-800 ${p.status === 'done' ? 'line-through' : ''}">${p.day}</h3>
              <span class="status-badge ${statusClass}">${statusText}</span>
            </div>
            <p class="text-gray-700 mb-2"><strong>Topic:</strong> ${p.topic}</p>
            <p class="text-gray-600 text-sm mb-3"><strong>Duration:</strong> ${p.duration}</p>
            
            ${p.notes ? `<p class="text-gray-600 text-sm italic mb-3"><i class="fas fa-sticky-note mr-1"></i>${p.notes}</p>` : ''}
            
            <div class="flex gap-2">
              <button 
                onclick="updateProgress('${p.day}', 'pending')" 
                class="px-3 py-1 text-sm rounded ${p.status === 'pending' ? 'bg-yellow-500 text-white' : 'bg-gray-200 text-gray-700'} hover:bg-yellow-400 transition">
                Pending
              </button>
              <button 
                onclick="updateProgress('${p.day}', 'in-progress')" 
                class="px-3 py-1 text-sm rounded ${p.status === 'in-progress' ? 'bg-blue-500 text-white' : 'bg-gray-200 text-gray-700'} hover:bg-blue-400 transition">
                In Progress
              </button>
              <button 
                onclick="updateProgress('${p.day}', 'done')" 
                class="px-3 py-1 text-sm rounded ${p.status === 'done' ? 'bg-green-500 text-white' : 'bg-gray-200 text-gray-700'} hover:bg-green-400 transition">
                <i class="fas fa-check mr-1"></i>Done
              </button>
            </div>
          </div>
        </div>
      </div>
    `;
  }).join('');
}

// Update progress status
async function updateProgress(day, status) {
  const urlParams = new URLSearchParams(window.location.search);
  const planId = urlParams.get('id');
  
  try {
    const response = await fetch(`${API_URL}/update-progress`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ planId, day, status })
    });
    
    const data = await response.json();
    
    if (data.success) {
      // Reload plan to show updated progress
      await loadPlan(planId);
      
      // Show celebration if completed
      if (status === 'done') {
        showCelebration();
      }
    }
  } catch (error) {
    console.error('Error updating progress:', error);
    alert('Failed to update progress. Please try again.');
  }
}

// Filter progress
function filterProgress(filter) {
  currentFilter = filter;
  
  // Update active button
  document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.classList.remove('active');
  });
  event.target.classList.add('active');
  
  renderProgressTracker();
}

// Show celebration animation
function showCelebration() {
  // Simple confetti effect using emoji
  const celebration = document.createElement('div');
  celebration.innerHTML = '🎉';
  celebration.style.cssText = 'position: fixed; top: 50%; left: 50%; font-size: 100px; z-index: 9999; animation: celebrate 1s ease-out;';
  document.body.appendChild(celebration);
  
  setTimeout(() => celebration.remove(), 1000);
}

// Print plan
function printPlan() {
  window.print();
}

// Add celebration animation
const style = document.createElement('style');
style.textContent = `
  @keyframes celebrate {
    0% { transform: translate(-50%, -50%) scale(0); opacity: 0; }
    50% { transform: translate(-50%, -50%) scale(1.5); opacity: 1; }
    100% { transform: translate(-50%, -50%) scale(1); opacity: 0; }
  }
`;
document.head.appendChild(style);