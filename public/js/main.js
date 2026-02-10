const API_URL = 'http://localhost:3000/api';

// Load statistics on page load
document.addEventListener('DOMContentLoaded', () => {
  loadStats();
  setMinExamDate();
});

// Set minimum exam date to tomorrow
function setMinExamDate() {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const minDate = tomorrow.toISOString().split('T')[0];
  document.getElementById('examDate').setAttribute('min', minDate);
}

// Load statistics
async function loadStats() {
  try {
    const response = await fetch(`${API_URL}/stats`);
    const stats = await response.json();
    
    animateNumber('totalPlans', stats.totalPlans);
    animateNumber('activePlans', stats.activePlans);
    document.getElementById('avgCompletion').textContent = `${stats.averageCompletion}%`;
  } catch (error) {
    console.error('Error loading stats:', error);
  }
}

// Animate number counting
function animateNumber(elementId, targetNumber) {
  const element = document.getElementById(elementId);
  let current = 0;
  const increment = targetNumber / 50;
  const timer = setInterval(() => {
    current += increment;
    if (current >= targetNumber) {
      current = targetNumber;
      clearInterval(timer);
    }
    element.textContent = Math.floor(current);
  }, 20);
}

// Form submission
document.getElementById('studyForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  
  const submitBtn = document.getElementById('submitBtn');
  const loading = document.getElementById('loading');
  const errorDiv = document.getElementById('error');
  const form = document.getElementById('studyForm');
  
  // Hide error, show loading
  errorDiv.classList.add('hidden');
  submitBtn.disabled = true;
  submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin mr-2"></i>Generating...';
  loading.classList.remove('hidden');
  form.classList.add('hidden');

  const formData = {
    name: document.getElementById('name').value.trim(),
    email: document.getElementById('email').value.trim() || undefined,
    subjects: document.getElementById('subjects').value.split(',').map(s => s.trim()).filter(Boolean),
    weakTopics: document.getElementById('weakTopics').value.split(',').map(s => s.trim()).filter(Boolean),
    dailyHours: parseInt(document.getElementById('dailyHours').value),
    examDate: document.getElementById('examDate').value
  };

  try {
    const response = await fetch(`${API_URL}/create-plan`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(formData)
    });

    const data = await response.json();
    
    if (data.success) {
      // Redirect to dashboard
      window.location.href = `dashboard.html?id=${data.planId}`;
    } else {
      throw new Error(data.error || 'Failed to create plan');
    }
  } catch (error) {
    console.error('Error:', error);
    
    // Show error
    loading.classList.add('hidden');
    form.classList.remove('hidden');
    errorDiv.classList.remove('hidden');
    document.getElementById('errorMessage').textContent = error.message;
    
    // Reset button
    submitBtn.disabled = false;
    submitBtn.innerHTML = '<i class="fas fa-magic mr-2"></i>Generate My Study Plan';
  }
});

// Smooth scroll to sections
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
  anchor.addEventListener('click', function (e) {
    e.preventDefault();
    const target = document.querySelector(this.getAttribute('href'));
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  });
});