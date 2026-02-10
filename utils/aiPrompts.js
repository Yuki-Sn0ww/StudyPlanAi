function generateStudyPlanPrompt(data) {
  const { subjects, weakTopics, dailyHours, examDate, name } = data;
  
  const daysUntilExam = Math.ceil((new Date(examDate) - new Date()) / (1000 * 60 * 60 * 24));
  
  return `You are an expert academic mentor and study planner for college students. Your task is to create a highly personalized, realistic, and effective study plan.

**STUDENT PROFILE:**
- Name: ${name}
- Subjects to study: ${subjects.join(', ')}
- Weak topics requiring extra focus: ${weakTopics.join(', ')}
- Available study time per day: ${dailyHours} hours
- Exam date: ${examDate}
- Days until exam: ${daysUntilExam} days

**IMPORTANT INSTRUCTIONS:**
1. Create a day-by-day study schedule
2. Prioritize weak topics but ensure all subjects are covered
3. Include time for revision and practice
4. Add buffer days for unexpected situations
5. Avoid burnout - include breaks and lighter days
6. Each day should be realistic and achievable
7. Format each day clearly as "Day X: [Topic] - [Duration]"

**OUTPUT FORMAT:**
Please provide the study plan in this exact format:

Day 1: [Subject/Topic] - [Time allocation]
- Specific topics to cover
- Study method (reading/practice/revision)

Day 2: [Subject/Topic] - [Time allocation]
- Specific topics to cover
- Study method

Continue this pattern for all ${daysUntilExam} days until the exam.

**ADDITIONAL TIPS:**
Include 2-3 practical study tips at the end that are specific to these subjects.

Create a balanced, motivating plan that ${name} can actually follow!`;
}

function parseAIPlanToProgress(aiPlan) {
  const progress = [];
  const dayRegex = /Day (\d+):\s*([^\n-]+)(?:\s*-\s*([^\n]+))?/gi;
  
  let match;
  while ((match = dayRegex.exec(aiPlan)) !== null) {
    progress.push({
      day: `Day ${match[1]}`,
      topic: match[2].trim(),
      duration: match[3] ? match[3].trim() : 'N/A',
      status: 'pending'
    });
  }
  
  return progress;
}

module.exports = {
  generateStudyPlanPrompt,
  parseAIPlanToProgress
};