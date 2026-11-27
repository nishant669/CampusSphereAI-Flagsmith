/**
 * Deterministic attendance maths (the LLM never calculates numbers).
 * To reach `target`% with p present out of t held, attending x more classes in a row needs:
 *   (p + x) / (t + x) >= target/100  =>  x >= (target*t - 100*p) / (100 - target)
 * For the 75% rule this equals 3t - 4p.
 */
const TARGET = 75;

function classesNeeded(present, total, target = TARGET) {
  if (!total) return 0;
  const x = Math.ceil((target * total - 100 * present) / (100 - target));
  return Math.max(0, x);
}

/** @param {{subjectName:string, present:number, total:number}[]} subjects */
function buildRecovery(subjects, target = TARGET) {
  const rows = subjects.map((s) => {
    const pct = s.total ? (s.present / s.total) * 100 : 0;
    return {
      subject: s.subjectName,
      present: s.present,
      total: s.total,
      percentage: Math.round(pct * 10) / 10,
      belowTarget: s.total > 0 && pct < target,
      classesNeeded: classesNeeded(s.present, s.total, target),
    };
  });
  const present = rows.reduce((a, r) => a + r.present, 0);
  const total = rows.reduce((a, r) => a + r.total, 0);
  return {
    target,
    overall: {
      present,
      total,
      percentage: total ? Math.round((present / total) * 1000) / 10 : 0,
      classesNeeded: classesNeeded(present, total, target),
    },
    subjects: rows,
    belowTarget: rows.filter((r) => r.belowTarget).sort((a, b) => b.classesNeeded - a.classesNeeded),
  };
}

/** Plain-text plan used if every AI provider is unavailable. */
function fallbackPlan(recovery) {
  if (!recovery.belowTarget.length && recovery.overall.classesNeeded === 0) {
    return `Great news: you are at ${recovery.overall.percentage}% overall, above the ${recovery.target}% requirement. Keep attending regularly.`;
  }
  const lines = recovery.belowTarget.map(
    (r) => `- ${r.subject}: ${r.percentage}% now. Attend the next ${r.classesNeeded} classes in a row to reach ${recovery.target}%.`
  );
  return [
    `Overall attendance is ${recovery.overall.percentage}%. To reach ${recovery.target}% overall you need ${recovery.overall.classesNeeded} more classes in a row.`,
    'Focus on these subjects first:',
    ...lines,
  ].join('\n');
}

module.exports = { classesNeeded, buildRecovery, fallbackPlan, TARGET };
