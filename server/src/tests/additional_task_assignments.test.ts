import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { 
  additionalTaskAssignmentsTable, 
  additionalTasksTable, 
  teachersTable, 
  academicYearsTable 
} from '../db/schema';
import { 
  type CreateAdditionalTaskAssignmentInput,
  type UpdateAdditionalTaskAssignmentInput
} from '../schema';
import {
  getAdditionalTaskAssignments,
  getAdditionalTaskAssignmentsByTeacher,
  createAdditionalTaskAssignment,
  updateAdditionalTaskAssignment,
  deleteAdditionalTaskAssignment
} from '../handlers/additional_task_assignments';
import { eq, and } from 'drizzle-orm';

describe('additional task assignments handlers', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  // Test helper to create prerequisite data
  const createTestData = async () => {
    // Create teacher
    const teacherResult = await db.insert(teachersTable)
      .values({
        name: 'Test Teacher',
        nip_nuptk: '123456789',
        start_date: '2023-01-01',
        education: 'S1'
      })
      .returning()
      .execute();

    // Create academic year
    const academicYearResult = await db.insert(academicYearsTable)
      .values({
        year: '2023/2024',
        semester: 1,
        curriculum: 'Merdeka',
        total_time_allocation: 24
      })
      .returning()
      .execute();

    // Create additional tasks
    const additionalTask1Result = await db.insert(additionalTasksTable)
      .values({
        name: 'Wali Kelas',
        description: 'Tugas sebagai wali kelas',
        equivalent: 2
      })
      .returning()
      .execute();

    const additionalTask2Result = await db.insert(additionalTasksTable)
      .values({
        name: 'Koordinator Kurikulum',
        description: 'Tugas sebagai koordinator kurikulum',
        equivalent: 4
      })
      .returning()
      .execute();

    return {
      teacher: teacherResult[0],
      academicYear: academicYearResult[0],
      additionalTask1: additionalTask1Result[0],
      additionalTask2: additionalTask2Result[0]
    };
  };

  describe('getAdditionalTaskAssignments', () => {
    it('should get all additional task assignments', async () => {
      const testData = await createTestData();

      // Create test assignment
      await db.insert(additionalTaskAssignmentsTable)
        .values({
          additional_task_id: testData.additionalTask1.id,
          teacher_id: testData.teacher.id,
          academic_year_id: testData.academicYear.id
        })
        .execute();

      const result = await getAdditionalTaskAssignments();

      expect(result).toHaveLength(1);
      expect(result[0].additional_task_id).toEqual(testData.additionalTask1.id);
      expect(result[0].teacher_id).toEqual(testData.teacher.id);
      expect(result[0].academic_year_id).toEqual(testData.academicYear.id);
      expect(result[0].id).toBeDefined();
      expect(result[0].created_at).toBeInstanceOf(Date);
      expect(result[0].updated_at).toBeInstanceOf(Date);
    });

    it('should return empty array when no assignments exist', async () => {
      const result = await getAdditionalTaskAssignments();
      expect(result).toHaveLength(0);
    });
  });

  describe('getAdditionalTaskAssignmentsByTeacher', () => {
    it('should get assignments by teacher with total equivalent', async () => {
      const testData = await createTestData();

      // Create multiple assignments for the teacher
      await db.insert(additionalTaskAssignmentsTable)
        .values([
          {
            additional_task_id: testData.additionalTask1.id, // equivalent: 2
            teacher_id: testData.teacher.id,
            academic_year_id: testData.academicYear.id
          },
          {
            additional_task_id: testData.additionalTask2.id, // equivalent: 4
            teacher_id: testData.teacher.id,
            academic_year_id: testData.academicYear.id
          }
        ])
        .execute();

      const result = await getAdditionalTaskAssignmentsByTeacher(
        testData.teacher.id, 
        testData.academicYear.id
      );

      expect(result.assignments).toHaveLength(2);
      expect(result.totalEquivalent).toEqual(6); // 2 + 4
      expect(result.assignments[0].teacher_id).toEqual(testData.teacher.id);
      expect(result.assignments[1].teacher_id).toEqual(testData.teacher.id);
    });

    it('should return empty result when teacher has no assignments', async () => {
      const testData = await createTestData();

      const result = await getAdditionalTaskAssignmentsByTeacher(
        testData.teacher.id, 
        testData.academicYear.id
      );

      expect(result.assignments).toHaveLength(0);
      expect(result.totalEquivalent).toEqual(0);
    });

    it('should filter assignments by academic year', async () => {
      const testData = await createTestData();

      // Create another academic year
      const anotherAcademicYearResult = await db.insert(academicYearsTable)
        .values({
          year: '2024/2025',
          semester: 1,
          curriculum: 'Merdeka',
          total_time_allocation: 24
        })
        .returning()
        .execute();

      // Create assignments in both academic years
      await db.insert(additionalTaskAssignmentsTable)
        .values([
          {
            additional_task_id: testData.additionalTask1.id,
            teacher_id: testData.teacher.id,
            academic_year_id: testData.academicYear.id
          },
          {
            additional_task_id: testData.additionalTask2.id,
            teacher_id: testData.teacher.id,
            academic_year_id: anotherAcademicYearResult[0].id
          }
        ])
        .execute();

      // Should only return assignments for the specified academic year
      const result = await getAdditionalTaskAssignmentsByTeacher(
        testData.teacher.id, 
        testData.academicYear.id
      );

      expect(result.assignments).toHaveLength(1);
      expect(result.assignments[0].academic_year_id).toEqual(testData.academicYear.id);
      expect(result.totalEquivalent).toEqual(2);
    });
  });

  describe('createAdditionalTaskAssignment', () => {
    it('should create a new additional task assignment', async () => {
      const testData = await createTestData();

      const input: CreateAdditionalTaskAssignmentInput = {
        additional_task_id: testData.additionalTask1.id,
        teacher_id: testData.teacher.id,
        academic_year_id: testData.academicYear.id
      };

      const result = await createAdditionalTaskAssignment(input);

      expect(result.additional_task_id).toEqual(testData.additionalTask1.id);
      expect(result.teacher_id).toEqual(testData.teacher.id);
      expect(result.academic_year_id).toEqual(testData.academicYear.id);
      expect(result.id).toBeDefined();
      expect(result.created_at).toBeInstanceOf(Date);
      expect(result.updated_at).toBeInstanceOf(Date);

      // Verify it was saved to database
      const assignments = await db.select()
        .from(additionalTaskAssignmentsTable)
        .where(eq(additionalTaskAssignmentsTable.id, result.id))
        .execute();

      expect(assignments).toHaveLength(1);
      expect(assignments[0].additional_task_id).toEqual(testData.additionalTask1.id);
    });

    it('should throw error when referenced entities do not exist', async () => {
      const input: CreateAdditionalTaskAssignmentInput = {
        additional_task_id: 999, // Non-existent
        teacher_id: 999, // Non-existent
        academic_year_id: 999 // Non-existent
      };

      await expect(createAdditionalTaskAssignment(input))
        .rejects.toThrow(/violates foreign key constraint/i);
    });
  });

  describe('updateAdditionalTaskAssignment', () => {
    it('should update an existing additional task assignment', async () => {
      const testData = await createTestData();

      // Create initial assignment
      const assignmentResult = await db.insert(additionalTaskAssignmentsTable)
        .values({
          additional_task_id: testData.additionalTask1.id,
          teacher_id: testData.teacher.id,
          academic_year_id: testData.academicYear.id
        })
        .returning()
        .execute();

      const input: UpdateAdditionalTaskAssignmentInput = {
        id: assignmentResult[0].id,
        additional_task_id: testData.additionalTask2.id
      };

      const result = await updateAdditionalTaskAssignment(input);

      expect(result.id).toEqual(assignmentResult[0].id);
      expect(result.additional_task_id).toEqual(testData.additionalTask2.id);
      expect(result.teacher_id).toEqual(testData.teacher.id); // Unchanged
      expect(result.academic_year_id).toEqual(testData.academicYear.id); // Unchanged
      expect(result.updated_at.getTime()).toBeGreaterThan(result.created_at.getTime());
    });

    it('should update multiple fields at once', async () => {
      const testData = await createTestData();

      // Create another teacher
      const anotherTeacherResult = await db.insert(teachersTable)
        .values({
          name: 'Another Teacher',
          nip_nuptk: '987654321',
          start_date: '2023-01-01',
          education: 'S2'
        })
        .returning()
        .execute();

      // Create initial assignment
      const assignmentResult = await db.insert(additionalTaskAssignmentsTable)
        .values({
          additional_task_id: testData.additionalTask1.id,
          teacher_id: testData.teacher.id,
          academic_year_id: testData.academicYear.id
        })
        .returning()
        .execute();

      const input: UpdateAdditionalTaskAssignmentInput = {
        id: assignmentResult[0].id,
        additional_task_id: testData.additionalTask2.id,
        teacher_id: anotherTeacherResult[0].id
      };

      const result = await updateAdditionalTaskAssignment(input);

      expect(result.additional_task_id).toEqual(testData.additionalTask2.id);
      expect(result.teacher_id).toEqual(anotherTeacherResult[0].id);
      expect(result.academic_year_id).toEqual(testData.academicYear.id); // Unchanged
    });

    it('should throw error when assignment does not exist', async () => {
      const input: UpdateAdditionalTaskAssignmentInput = {
        id: 999,
        additional_task_id: 1
      };

      await expect(updateAdditionalTaskAssignment(input))
        .rejects.toThrow(/not found/i);
    });
  });

  describe('deleteAdditionalTaskAssignment', () => {
    it('should delete an existing additional task assignment', async () => {
      const testData = await createTestData();

      // Create assignment to delete
      const assignmentResult = await db.insert(additionalTaskAssignmentsTable)
        .values({
          additional_task_id: testData.additionalTask1.id,
          teacher_id: testData.teacher.id,
          academic_year_id: testData.academicYear.id
        })
        .returning()
        .execute();

      const result = await deleteAdditionalTaskAssignment(assignmentResult[0].id);

      expect(result.success).toBe(true);
      expect(result.message).toContain(`id ${assignmentResult[0].id} deleted successfully`);

      // Verify it was deleted from database
      const assignments = await db.select()
        .from(additionalTaskAssignmentsTable)
        .where(eq(additionalTaskAssignmentsTable.id, assignmentResult[0].id))
        .execute();

      expect(assignments).toHaveLength(0);
    });

    it('should throw error when assignment does not exist', async () => {
      await expect(deleteAdditionalTaskAssignment(999))
        .rejects.toThrow(/not found/i);
    });
  });
});