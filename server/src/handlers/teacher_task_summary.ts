import { db } from '../db';
import { teachersTable, jtmAssignmentsTable, additionalTaskAssignmentsTable, subjectsTable, classesTable, additionalTasksTable } from '../db/schema';
import { type TeacherTaskSummary } from '../schema';
import { eq, and, sql, isNull } from 'drizzle-orm';

/**
 * Calculate teacher workload status based on total JP
 */
function calculateWorkloadStatus(totalJP: number): 'KURANG' | 'LAYAK' | 'LEBIH' {
  if (totalJP < 24) return 'KURANG';
  if (totalJP === 24) return 'LAYAK';
  return 'LEBIH';
}

/**
 * Get integrated teacher task summary (Rincian Tugas)
 * This handler combines JTM assignments and additional task assignments
 * to calculate total JP per teacher and validate workload status
 */
export async function getTeacherTaskSummary(academicYearId: number): Promise<TeacherTaskSummary[]> {
  try {
    // Get all teachers with their JTM assignments
    const jtmQuery = db
      .select({
        teacher_id: teachersTable.id,
        teacher_name: teachersTable.name,
        subject_name: subjectsTable.name,
        class_name: classesTable.name,
        time_allocation: jtmAssignmentsTable.time_allocation
      })
      .from(teachersTable)
      .leftJoin(jtmAssignmentsTable, eq(teachersTable.id, jtmAssignmentsTable.teacher_id))
      .leftJoin(subjectsTable, eq(jtmAssignmentsTable.subject_id, subjectsTable.id))
      .leftJoin(classesTable, eq(jtmAssignmentsTable.class_id, classesTable.id))
      .where(
        and(
          eq(jtmAssignmentsTable.academic_year_id, academicYearId)
        )
      );

    const jtmResults = await jtmQuery.execute();

    // Get all teachers with their additional task assignments
    const additionalTaskQuery = db
      .select({
        teacher_id: teachersTable.id,
        teacher_name: teachersTable.name,
        task_name: additionalTasksTable.name,
        equivalent: additionalTasksTable.equivalent
      })
      .from(teachersTable)
      .leftJoin(additionalTaskAssignmentsTable, eq(teachersTable.id, additionalTaskAssignmentsTable.teacher_id))
      .leftJoin(additionalTasksTable, eq(additionalTaskAssignmentsTable.additional_task_id, additionalTasksTable.id))
      .where(
        and(
          eq(additionalTaskAssignmentsTable.academic_year_id, academicYearId)
        )
      );

    const additionalTaskResults = await additionalTaskQuery.execute();

    // Get all teachers to ensure we include those with no assignments
    const allTeachers = await db.select({
      id: teachersTable.id,
      name: teachersTable.name
    }).from(teachersTable).execute();

    // Group data by teacher
    const teacherMap = new Map<number, TeacherTaskSummary>();

    // Initialize all teachers
    allTeachers.forEach(teacher => {
      teacherMap.set(teacher.id, {
        teacher_id: teacher.id,
        teacher_name: teacher.name,
        total_jp: 0,
        status: 'KURANG',
        jtm_assignments: [],
        additional_tasks: []
      });
    });

    // Add JTM assignments
    jtmResults.forEach(result => {
      if (result.teacher_id && result.subject_name && result.class_name && result.time_allocation !== null) {
        const summary = teacherMap.get(result.teacher_id);
        if (summary) {
          summary.jtm_assignments.push({
            subject_name: result.subject_name,
            class_name: result.class_name,
            time_allocation: result.time_allocation
          });
          summary.total_jp += result.time_allocation;
        }
      }
    });

    // Add additional task assignments
    additionalTaskResults.forEach(result => {
      if (result.teacher_id && result.task_name && result.equivalent !== null) {
        const summary = teacherMap.get(result.teacher_id);
        if (summary) {
          summary.additional_tasks.push({
            task_name: result.task_name,
            equivalent: result.equivalent
          });
          summary.total_jp += result.equivalent;
        }
      }
    });

    // Calculate status for each teacher
    const summaries = Array.from(teacherMap.values());
    summaries.forEach(summary => {
      summary.status = calculateWorkloadStatus(summary.total_jp);
    });

    return summaries;
  } catch (error) {
    console.error('Teacher task summary retrieval failed:', error);
    throw error;
  }
}

/**
 * Get teacher task summary for a specific teacher
 */
export async function getTeacherTaskSummaryById(teacherId: number, academicYearId: number): Promise<TeacherTaskSummary | null> {
  try {
    // Get teacher basic info
    const teacher = await db
      .select({
        id: teachersTable.id,
        name: teachersTable.name
      })
      .from(teachersTable)
      .where(eq(teachersTable.id, teacherId))
      .execute();

    if (teacher.length === 0) {
      return null;
    }

    const teacherInfo = teacher[0];

    // Get JTM assignments for the teacher
    const jtmQuery = db
      .select({
        subject_name: subjectsTable.name,
        class_name: classesTable.name,
        time_allocation: jtmAssignmentsTable.time_allocation
      })
      .from(jtmAssignmentsTable)
      .innerJoin(subjectsTable, eq(jtmAssignmentsTable.subject_id, subjectsTable.id))
      .innerJoin(classesTable, eq(jtmAssignmentsTable.class_id, classesTable.id))
      .where(
        and(
          eq(jtmAssignmentsTable.teacher_id, teacherId),
          eq(jtmAssignmentsTable.academic_year_id, academicYearId)
        )
      );

    const jtmAssignments = await jtmQuery.execute();

    // Get additional task assignments for the teacher
    const additionalTaskQuery = db
      .select({
        task_name: additionalTasksTable.name,
        equivalent: additionalTasksTable.equivalent
      })
      .from(additionalTaskAssignmentsTable)
      .innerJoin(additionalTasksTable, eq(additionalTaskAssignmentsTable.additional_task_id, additionalTasksTable.id))
      .where(
        and(
          eq(additionalTaskAssignmentsTable.teacher_id, teacherId),
          eq(additionalTaskAssignmentsTable.academic_year_id, academicYearId)
        )
      );

    const additionalTasks = await additionalTaskQuery.execute();

    // Calculate total JP
    const jtmTotal = jtmAssignments.reduce((sum, assignment) => sum + assignment.time_allocation, 0);
    const additionalTotal = additionalTasks.reduce((sum, task) => sum + task.equivalent, 0);
    const totalJP = jtmTotal + additionalTotal;

    return {
      teacher_id: teacherInfo.id,
      teacher_name: teacherInfo.name,
      total_jp: totalJP,
      status: calculateWorkloadStatus(totalJP),
      jtm_assignments: jtmAssignments,
      additional_tasks: additionalTasks
    };
  } catch (error) {
    console.error('Teacher task summary retrieval by ID failed:', error);
    throw error;
  }
}

/**
 * Validate teacher workload and get statistics
 */
export async function getTeacherWorkloadStats(academicYearId: number): Promise<{
  totalTeachers: number;
  layakCount: number;
  kurangCount: number;
  lebihCount: number;
  averageJP: number;
}> {
  try {
    // Get all teacher summaries to calculate statistics
    const summaries = await getTeacherTaskSummary(academicYearId);

    const totalTeachers = summaries.length;
    let layakCount = 0;
    let kurangCount = 0;
    let lebihCount = 0;
    let totalJP = 0;

    summaries.forEach(summary => {
      totalJP += summary.total_jp;
      
      switch (summary.status) {
        case 'LAYAK':
          layakCount++;
          break;
        case 'KURANG':
          kurangCount++;
          break;
        case 'LEBIH':
          lebihCount++;
          break;
      }
    });

    const averageJP = totalTeachers > 0 ? Math.round((totalJP / totalTeachers) * 100) / 100 : 0;

    return {
      totalTeachers,
      layakCount,
      kurangCount,
      lebihCount,
      averageJP
    };
  } catch (error) {
    console.error('Teacher workload stats calculation failed:', error);
    throw error;
  }
}