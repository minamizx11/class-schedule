import type {
  AttendanceSummary,
  QuotaStatus,
  Subject,
} from "@/types/schedule";

/**
 * คำนวณโควตาขาดเรียนของรายวิชาตามเกณฑ์เปอร์เซ็นต์การเข้าเรียนขั้นต่ำ (ค่าเริ่มต้น 80%)
 */
export function calculateAttendance(subject: Subject): AttendanceSummary {
  let absentCount = 0;
  let lateCount = 0;
  let leaveCount = 0;

  for (const log of subject.logs) {
    if (log.status === "absent") {
      absentCount += 1;
    } else if (log.status === "late") {
      lateCount += 1;
    } else if (log.status === "leave") {
      leaveCount += 1;
    }
  }

  const latePerAbsent =
    Number.isFinite(subject.latePerAbsent) && subject.latePerAbsent > 0
      ? Math.floor(subject.latePerAbsent)
      : 0;

  const lateAsAbsent =
    latePerAbsent > 0 ? Math.floor(lateCount / latePerAbsent) : 0;
  const lateRemainder = latePerAbsent > 0 ? lateCount % latePerAbsent : 0;

  const leaveAsAbsent = subject.countLeaveAsAbsent ? leaveCount : 0;
  const effectiveAbsences = absentCount + lateAsAbsent + leaveAsAbsent;

  const totalSessions = Math.max(0, subject.totalSessions);
  const minAttendancePercent = Math.min(
    100,
    Math.max(0, subject.minAttendancePercent)
  );

  // ใช้ 100 - minAttendancePercent เพื่อเลี่ยงปัญหา floating-point เช่น 15 * (1 - 80/100) = 2.9999999999999996
  const maxAbsences = Math.max(
    0,
    Math.floor((totalSessions * (100 - minAttendancePercent) + 1e-9) / 100)
  );

  const remainingQuota = maxAbsences - effectiveAbsences;

  const attendancePercent =
    totalSessions > 0
      ? Math.max(
          0,
          Math.min(
            100,
            Math.round(((totalSessions - effectiveAbsences) / totalSessions) * 1000) /
              10
          )
        )
      : 100;

  let status: QuotaStatus = "safe";
  if (remainingQuota < 0) {
    status = "danger";
  } else if (remainingQuota <= 1) {
    status = "warning";
  }

  return {
    absentCount,
    lateCount,
    leaveCount,
    lateAsAbsent,
    lateRemainder,
    leaveAsAbsent,
    effectiveAbsences,
    maxAbsences,
    remainingQuota,
    attendancePercent,
    status,
  };
}
