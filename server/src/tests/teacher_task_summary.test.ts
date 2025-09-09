import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { teachersTable, academicYearsTable, subjectsTable, classesTable, additionalTasksTable, jtmAssignmentsTable, additionalTaskAssignmentsTable } from '../db/schema';
import { getTeacherTaskSummary, getTeacherTaskSummaryById, getTeacherWorkloadStats } from '../handlers/teacher_task_summary';

// Test data
const academicYear = {
  year: '2023/2024',
  semester: 1,
  curriculum: 'Kurikulum 2013',
  total_time_allocation: 38
};

const teacher1 = {
  name: 'John Doe',
  nip_nuptk: '123456789',
  start_date: '2020-01-01',
  education: 'S1 Matematika'
};

const teacher2 = {
  name: 'Jane Smith',
  nip_nuptk: '987654321',
  start_date: '2019-01-01',
  education: 'S1 Bahasa Indonesia'
};

const subject1 = {
  code: 'MAT',
  name: 'Matematika',
  time_allocation: 4
};

const subject2 = {
  code: 'BID',
  name: 'Bahasa Indonesia',
  time_allocation: 6
};

const class1 = {
  level: 7,
  group: 'A',
  name: '7A'
};

const class2 = {
  level: 8,
  group: 'B',
  name: '8B'
};

const additionalTask1 = {
  name: 'Wali Kelas',
  description: 'Mengatur dan membimbing siswa kelas',
  equivalent: 2
};

const additionalTask2 = {
  name: 'Koordinator Kurikulum',
  description: 'Mengkoordinasikan kegiatan kurikulum sekolah',
  equivalent: 6
};

describe('teacher task summary handlers', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should get comprehensive teacher task summary for academic year', async () => {
    // Create prerequisite data
    const [academicYearResult] = await db.insert(academicYearsTable).values(academicYear).returning().execute();
    const [teacher1Result] = await db.insert(teachersTable).values(teacher1).returning().execute();
    const [teacher2Result] = await db.insert(teachersTable).values(teacher2).returning().execute();
    const [subject1Result] = await db.insert(subjectsTable).values(subject1).returning().execute();
    const [subject2Result] = await db.insert(subjectsTable).values(subject2).returning().execute();
    const [class1Result] = await db.insert(classesTable).values(class1).returning().execute();
    const [class2Result] = await db.insert(classesTable).values(class2).returning().execute();
    const [additionalTask1Result] = await db.insert(additionalTasksTable).values(additionalTask1).returning().execute();
    const [additionalTask2Result] = await db.insert(additionalTasksTable).values(additionalTask2).returning().execute();

    // Create JTM assignments
    await db.insert(jtmAssignmentsTable).values([
      {
        academic_year_id: academicYearResult.id,
        class_id: class1Result.id,
        subject_id: subject1Result.id,
        teacher_id: teacher1Result.id,
        time_allocation: 20 // Less than 24 - KURANG status
      },
      {
        academic_year_id: academicYearResult.id,
        class_id: class2Result.id,
        subject_id: subject2Result.id,
        teacher_id: teacher2Result.id,
        time_allocation: 18
      }
    ]).execute();

    // Create additional task assignments
    await db.insert(additionalTaskAssignmentsTable).values([
      {
        additional_task_id: additionalTask1Result.id,
        teacher_id: teacher1Result.id,
        academic_year_id: academicYearResult.id
      },
      {
        additional_task_id: additionalTask2Result.id,
        teacher_id: teacher2Result.id,
        academic_year_id: academicYearResult.id
      }
    ]).execute();

    const summaries = await getTeacherTaskSummary(academicYearResult.id);

    expect(summaries).toHaveLength(2);

    // Find teacher summaries by name
    const teacher1Summary = summaries.find(s => s.teacher_name === 'John Doe');
    const teacher2Summary = summaries.find(s => s.teacher_name === 'Jane Smith');

    expect(teacher1Summary).toBeDefined();
    expect(teacher1Summary?.teacher_id).toEqual(teacher1Result.id);
    expect(teacher1Summary?.total_jp).toEqual(22); // 20 (JTM) + 2 (additional task)
    expect(teacher1Summary?.status).toEqual('KURANG'); // Less than 24
    expect(teacher1Summary?.jtm_assignments).toHaveLength(1);
    expect(teacher1Summary?.jtm_assignments[0].subject_name).toEqual('Matematika');
    expect(teacher1Summary?.jtm_assignments[0].class_name).toEqual('7A');
    expect(teacher1Summary?.jtm_assignments[0].time_allocation).toEqual(20);
    expect(teacher1Summary?.additional_tasks).toHaveLength(1);
    expect(teacher1Summary?.additional_tasks[0].task_name).toEqual('Wali Kelas');
    expect(teacher1Summary?.additional_tasks[0].equivalent).toEqual(2);

    expect(teacher2Summary).toBeDefined();
    expect(teacher2Summary?.teacher_id).toEqual(teacher2Result.id);
    expect(teacher2Summary?.total_jp).toEqual(24); // 18 (JTM) + 6 (additional task)
    expect(teacher2Summary?.status).toEqual('LAYAK'); // Exactly 24
    expect(teacher2Summary?.jtm_assignments).toHaveLength(1);
    expect(teacher2Summary?.jtm_assignments[0].subject_name).toEqual('Bahasa Indonesia');
    expect(teacher2Summary?.jtm_assignments[0].class_name).toEqual('8B');
    expect(teacher2Summary?.jtm_assignments[0].time_allocation).toEqual(18);
    expect(teacher2Summary?.additional_tasks).toHaveLength(1);
    expect(teacher2Summary?.additional_tasks[0].task_name).toEqual('Koordinator Kurikulum');
    expect(teacher2Summary?.additional_tasks[0].equivalent).toEqual(6);
  });

  it('should get teacher task summary by specific teacher ID', async () => {
    // Create prerequisite data
    const [academicYearResult] = await db.insert(academicYearsTable).values(academicYear).returning().execute();
    const [teacherResult] = await db.insert(teachersTable).values(teacher1).returning().execute();
    const [subjectResult] = await db.insert(subjectsTable).values(subject1).returning().execute();
    const [classResult] = await db.insert(classesTable).values(class1).returning().execute();
    const [additionalTaskResult] = await db.insert(additionalTasksTable).values(additionalTask1).returning().execute();

    // Create assignments
    await db.insert(jtmAssignmentsTable).values({
      academic_year_id: academicYearResult.id,
      class_id: classResult.id,
      subject_id: subjectResult.id,
      teacher_id: teacherResult.id,
      time_allocation: 25 // More than 24 - LEBIH status
    }).execute();

    await db.insert(additionalTaskAssignmentsTable).values({
      additional_task_id: additionalTaskResult.id,
      teacher_id: teacherResult.id,
      academic_year_id: academicYearResult.id
    }).execute();

    const summary = await getTeacherTaskSummaryById(teacherResult.id, academicYearResult.id);

    expect(summary).toBeDefined();
    expect(summary?.teacher_id).toEqual(teacherResult.id);
    expect(summary?.teacher_name).toEqual('John Doe');
    expect(summary?.total_jp).toEqual(27); // 25 (JTM) + 2 (additional task)
    expect(summary?.status).toEqual('LEBIH'); // More than 24
    expect(summary?.jtm_assignments).toHaveLength(1);
    expect(summary?.jtm_assignments[0].subject_name).toEqual('Matematika');
    expect(summary?.jtm_assignments[0].class_name).toEqual('7A');
    expect(summary?.jtm_assignments[0].time_allocation).toEqual(25);
    expect(summary?.additional_tasks).toHaveLength(1);
    expect(summary?.additional_tasks[0].task_name).toEqual('Wali Kelas');
    expect(summary?.additional_tasks[0].equivalent).toEqual(2);
  });

  it('should return null for non-existent teacher', async () => {
    const [academicYearResult] = await db.insert(academicYearsTable).values(academicYear).returning().execute();

    const summary = await getTeacherTaskSummaryById(999, academicYearResult.id);

    expect(summary).toBeNull();
  });

  it('should handle teachers with no assignments', async () => {
    // Create teacher with no assignments
    const [academicYearResult] = await db.insert(academicYearsTable).values(academicYear).returning().execute();
    const [teacherResult] = await db.insert(teachersTable).values(teacher1).returning().execute();

    const summaries = await getTeacherTaskSummary(academicYearResult.id);

    expect(summaries).toHaveLength(1);
    
    const summary = summaries[0];
    expect(summary.teacher_id).toEqual(teacherResult.id);
    expect(summary.teacher_name).toEqual('John Doe');
    expect(summary.total_jp).toEqual(0);
    expect(summary.status).toEqual('KURANG');
    expect(summary.jtm_assignments).toHaveLength(0);
    expect(summary.additional_tasks).toHaveLength(0);
  });

  it('should calculate teacher workload statistics correctly', async () => {
    // Create prerequisite data
    const [academicYearResult] = await db.insert(academicYearsTable).values(academicYear).returning().execute();
    const [teacher1Result] = await db.insert(teachersTable).values(teacher1).returning().execute();
    const [teacher2Result] = await db.insert(teachersTable).values(teacher2).returning().execute();
    const teacher3 = { ...teacher1, name: 'Teacher 3', nip_nuptk: '111222333' };
    const [teacher3Result] = await db.insert(teachersTable).values(teacher3).returning().execute();
    
    const [subjectResult] = await db.insert(subjectsTable).values(subject1).returning().execute();
    const [classResult] = await db.insert(classesTable).values(class1).returning().execute();
    const [additionalTaskResult] = await db.insert(additionalTasksTable).values(additionalTask1).returning().execute();

    // Create assignments with different workload scenarios
    await db.insert(jtmAssignmentsTable).values([
      {
        academic_year_id: academicYearResult.id,
        class_id: classResult.id,
        subject_id: subjectResult.id,
        teacher_id: teacher1Result.id,
        time_allocation: 20 // KURANG (20)
      },
      {
        academic_year_id: academicYearResult.id,
        class_id: classResult.id,
        subject_id: subjectResult.id,
        teacher_id: teacher2Result.id,
        time_allocation: 24 // LAYAK (24)
      },
      {
        academic_year_id: academicYearResult.id,
        class_id: classResult.id,
        subject_id: subjectResult.id,
        teacher_id: teacher3Result.id,
        time_allocation: 28 // LEBIH (28)
      }
    ]).execute();

    const stats = await getTeacherWorkloadStats(academicYearResult.id);

    expect(stats.totalTeachers).toEqual(3);
    expect(stats.kurangCount).toEqual(1); // Teacher 1 with 20 JP
    expect(stats.layakCount).toEqual(1); // Teacher 2 with 24 JP
    expect(stats.lebihCount).toEqual(1); // Teacher 3 with 28 JP
    expect(stats.averageJP).toEqual(24); // (20 + 24 + 28) / 3 = 24
  });

  it('should handle multiple assignments for same teacher', async () => {
    // Create prerequisite data
    const [academicYearResult] = await db.insert(academicYearsTable).values(academicYear).returning().execute();
    const [teacherResult] = await db.insert(teachersTable).values(teacher1).returning().execute();
    const [subject1Result] = await db.insert(subjectsTable).values(subject1).returning().execute();
    const [subject2Result] = await db.insert(subjectsTable).values(subject2).returning().execute();
    const [class1Result] = await db.insert(classesTable).values(class1).returning().execute();
    const [class2Result] = await db.insert(classesTable).values(class2).returning().execute();
    const [additionalTask1Result] = await db.insert(additionalTasksTable).values(additionalTask1).returning().execute();
    const [additionalTask2Result] = await db.insert(additionalTasksTable).values(additionalTask2).returning().execute();

    // Create multiple JTM assignments for same teacher
    await db.insert(jtmAssignmentsTable).values([
      {
        academic_year_id: academicYearResult.id,
        class_id: class1Result.id,
        subject_id: subject1Result.id,
        teacher_id: teacherResult.id,
        time_allocation: 10
      },
      {
        academic_year_id: academicYearResult.id,
        class_id: class2Result.id,
        subject_id: subject2Result.id,
        teacher_id: teacherResult.id,
        time_allocation: 8
      }
    ]).execute();

    // Create multiple additional task assignments for same teacher
    await db.insert(additionalTaskAssignmentsTable).values([
      {
        additional_task_id: additionalTask1Result.id,
        teacher_id: teacherResult.id,
        academic_year_id: academicYearResult.id
      },
      {
        additional_task_id: additionalTask2Result.id,
        teacher_id: teacherResult.id,
        academic_year_id: academicYearResult.id
      }
    ]).execute();

    const summary = await getTeacherTaskSummaryById(teacherResult.id, academicYearResult.id);

    expect(summary).toBeDefined();
    expect(summary?.teacher_id).toEqual(teacherResult.id);
    expect(summary?.total_jp).toEqual(26); // 10 + 8 (JTM) + 2 + 6 (additional tasks)
    expect(summary?.status).toEqual('LEBIH'); // More than 24
    expect(summary?.jtm_assignments).toHaveLength(2);
    expect(summary?.additional_tasks).toHaveLength(2);

    // Verify individual assignments
    const mathAssignment = summary?.jtm_assignments.find(a => a.subject_name === 'Matematika');
    expect(mathAssignment?.class_name).toEqual('7A');
    expect(mathAssignment?.time_allocation).toEqual(10);

    const indonesiaAssignment = summary?.jtm_assignments.find(a => a.subject_name === 'Bahasa Indonesia');
    expect(indonesiaAssignment?.class_name).toEqual('8B');
    expect(indonesiaAssignment?.time_allocation).toEqual(8);

    const waliKelasTask = summary?.additional_tasks.find(t => t.task_name === 'Wali Kelas');
    expect(waliKelasTask?.equivalent).toEqual(2);

    const koordinatorTask = summary?.additional_tasks.find(t => t.task_name === 'Koordinator Kurikulum');
    expect(koordinatorTask?.equivalent).toEqual(6);
  });

  it('should handle empty academic year with no data', async () => {
    const [academicYearResult] = await db.insert(academicYearsTable).values(academicYear).returning().execute();

    const summaries = await getTeacherTaskSummary(academicYearResult.id);
    const stats = await getTeacherWorkloadStats(academicYearResult.id);

    expect(summaries).toHaveLength(0);
    expect(stats.totalTeachers).toEqual(0);
    expect(stats.kurangCount).toEqual(0);
    expect(stats.layakCount).toEqual(0);
    expect(stats.lebihCount).toEqual(0);
    expect(stats.averageJP).toEqual(0);
  });
});