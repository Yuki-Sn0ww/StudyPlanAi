const API_URL = 'http://localhost:3000/api';
let currentPlan = null;

document.addEventListener('DOMContentLoaded', () => {
  const urlParams = new URLSearchParams(window.location.search);
  const planId = urlParams.get('id');
  
  if (!planId) {
    window.location.href = 'index.html';
    return;
  }
  
  loadProgressData(planId);
});

async function loadProgressData(planId) {
  try {
    const response = await fetch(`${API_URL}/plan/${planId}`);
    currentPlan = await response.json();
    
    renderAnalytics();
  } catch (error) {
    console.error('Error loading progress:', error);
    alert('Failed to load progress data');
  }
}

function renderAnalytics() {
  const plan = currentPlan;
  
  // Count statuses
  const completed = plan.progress.filter(p => p.status === 'done').length;
  const inProgress = plan.progress.filter(p => p.status === 'in-progress').length;
  const pending = plan.progress.filter(p => p.status === 'pending').length;
  
  // Update stats
  document.getElementById('totalStudyDays').textContent = plan.progress.length;
  document.getElementById('completedCount').textContent = completed;
  document.getElementById('inProgressCount').textContent = inProgress;
  document.getElementById('pendingCount').textContent = pending;
  
  // Render charts
  renderCompletionChart(completed, inProgress, pending);
  renderStreakChart(plan.progress);
  renderTimeline(plan.progress);
  renderHeatmap(plan.progress);
}

function renderCompletionChart(completed, inProgress, pending) {
  const ctx = document.getElementById('completionChart').getContext('2d');
  new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: ['Completed', 'In Progress', 'Pending'],
      datasets: [{
        data: [completed, inProgress, pending],
        backgroundColor: ['#10b981', '#f59e0b', '#ef4444'],
        borderWidth: 0
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: true,
      plugins: {
        legend: {
          position: 'bottom'
        },
        title: {
          display: true,
          text: 'Task Completion'
        }
      }
    }
  });
}

function renderStreakChart(progress) {
  const completed = progress.filter(p => p.status === 'done').length;
  const total = progress.length;
  
  const ctx = document.getElementById('streakChart').getContext('2d');
  new Chart(ctx, {
    type: 'bar',
    data: {
      labels: ['Progress'],
      datasets: [{
        label: 'Completed',
        data: [completed],
        backgroundColor: '#4f46e5'
      }, {
        label: 'Remaining',
        data: [total - completed],
        backgroundColor: '#e5e7eb'
      }]
    },
    options: {
      indexAxis: 'y',
      responsive: true,
      plugins: {
        legend: {
          display: false
        },
        title: {
          display: true,
          text: 'Overall Progress'
        }
      },
      scales: {
        x: {
          stacked: true,
          max: total
        },
        y: {
          stacked: true
        }
      }
    }
  });
}

function renderTimeline(progress) {
  const timeline = document.getElementById('timeline');
  
  timeline.innerHTML = progress.map((p, index) => {
    const statusColor = p.status === 'done' ? 'bg-green-500' : 
                       p.status === 'in-progress' ? 'bg-blue-500' : 'bg-gray-300';
    
    return `
      <div class="flex items-start gap-4">
        <div class="flex-shrink-0 mt-1">
          <div class="${statusColor} w-4 h-4 rounded-full"></div>
        </div>
        <div class="flex-grow">
          <h3 class="font-semibold text-gray-800">${p.day}</h3>
          <p class="text-gray-600 text-sm">${p.topic} - ${p.duration}</p>
          ${p.completedAt ? `<p class="text-xs text-gray-500">Completed: ${new Date(p.completedAt).toLocaleDateString()}</p>` : ''}
        </div>
      </div>
    `;
  }).join('');
}

function renderHeatmap(progress) {
  const heatmap = document.getElementById('heatmap');
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  
  // Create 7 day grid
  heatmap.innerHTML = days.map(day => {
    const dayProgress = progress.filter(p => p.status === 'done').length;
    const intensity = dayProgress > 0 ? Math.min(dayProgress / progress.length * 100, 100) : 0;
    const bgColor = intensity > 75 ? 'bg-green-600' : 
                   intensity > 50 ? 'bg-green-500' : 
                   intensity > 25 ? 'bg-green-300' : 'bg-gray-200';
    
    return `
      <div class="${bgColor} p-4 rounded-lg text-center">
        <div class="text-sm font-semibold">${day}</div>
      </div>
    `;
  }).join('');
}