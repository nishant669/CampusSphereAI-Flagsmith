/**
 * Builds a compact, privacy-safe context block about the LOGGED-IN student only.
 * Never includes name, email, phone or any other student's data.
 */
const Student = require('../models/Student');
const Attendance = require('../models/Attendance');
const Marks = require('../models/Marks');
const Subject = require('../models/Subject');
const Assignment = require('../models/Assignment');
const { buildRecovery } = require('./attendanceMath');

async function getAttendanceRecovery(studentId) {
  const summary = await Attendance.getSummaryForStudent(studentId);
  const subjects = await Subject.find({ _id: { $in: summary.map((s) => s.subject) } }).select('subjectName');
  const nameOf = new Map(subjects.map((s) => [String(s._id), s.subjectName]));
  return buildRecovery(
    summary.map((s) => ({
      subjectName: nameOf.get(String(s.subject)) || 'Unknown subject',
      present: s.present,
      total: s.total,
    }))
  );
}

async function buildStudentContext(studentId) {
  if (!studentId) return '';
  const student = await Student.findById(studentId).select('semester course branch');
  if (!student) return '';

  const recovery = await getAttendanceRecovery(studentId);
  const marks = await Marks.find({ student: studentId })
    .sort({ createdAt: -1 })
    .limit(8)
    .populate('subject', 'subjectName');
  const soon = new Date(Date.now() + 7 * 24 * 3600 * 1000);
  const assignments = await Assignment.find({ semester: student.semester, dueDate: { $gte: new Date(), $lte: soon } })
    .sort({ dueDate: 1 })
    .limit(5)
    .populate('subject', 'subjectName');

  const lines = [
    `Student context (private, use only to personalise help):`,
    `- Semester ${student.semester}${student.course ? `, ${student.course}` : ''}${student.branch ? `, ${student.branch}` : ''}`,
    `- Overall attendance: ${recovery.overall.percentage}% (${recovery.overall.present}/${recovery.overall.total})`,
    ...recovery.subjects.map((s) => `- Attendance ${s.subject}: ${s.percentage}% (${s.present}/${s.total})`),
    ...marks.map(
      (m) => `- Marks ${m.subject?.subjectName || 'Subject'} ${m.examType}: ${m.obtainedMarks}/${m.maximumMarks}`
    ),
    ...assignments.map(
      (a) => `- Assignment due ${new Date(a.dueDate).toDateString()}: ${a.title} (${a.subject?.subjectName || 'Subject'})`
    ),
  ];
  return lines.join('\n').slice(0, 2500);
}

module.exports = { buildStudentContext, getAttendanceRecovery };
