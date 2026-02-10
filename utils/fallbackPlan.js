function generateFallbackPlan({ subjects, weakTopics, dailyHours, examDate }) {
  let plan = `📘 SMARTSTUDY AI (Fallback Mode)\n\n`;
  plan += `Daily Available Hours: ${dailyHours}\n`;
  plan += `Exam Date: ${examDate}\n\n`;

  plan += `🔴 Focus on Weak Topics First:\n`;
  weakTopics.forEach((topic, i) => {
    plan += `Day ${i + 1}: Revise ${topic} (2 hrs)\n`;
  });

  plan += `\n📗 General Subject Rotation:\n`;
  subjects.forEach((subject, i) => {
    plan += `Day ${i + weakTopics.length + 1}: Study ${subject} (2 hrs)\n`;
  });

  plan += `\n🔁 Daily Revision: 30 minutes\n`;
  plan += `😌 Breaks included to avoid burnout\n`;

  return plan;
}

module.exports = generateFallbackPlan;
