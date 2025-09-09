import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { 
  jtmAssignmentsTable, 
  academicYearsTable, 
  classesTable, 
  subjectsTable, 
  teachersTable 
} from '../db/schema';
import { type CreateJtmAssignmentInput, type UpdateJtmAssignmentInput } from '../schema';
import {
  getJtmAssignments,
  getJtmAssignmentsByClass,
  createJtmAssignment,
  updateJtmAssignment,
  deleteJtmAssignment
} from '../handlers/jtm_assignments';
import { eq, and } from 'drizzle-orm';

describe('JTM Assignments', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  // Helper function to create prerequisite data
  const createPrerequisiteData = async () => {
    // Create academic year
    const academicYear = await db.insert(academicYearsTable)
      .values({
        year: '2023/2024',
        semester: 1,
        curriculum: 'Kurikulum Merdeka',
        total_time_allocation: 40
      })
      .returning()
      .execute();

    // Create class
    const classEntity = await db.insert(classesTable)
      .values({
        level: 7,
        group: 'A',
        name: '7A'
      })
      .returning()
      .execute();

    // Create subject
    const subject = await db.insert(subjectsTable)
      .values({
        code: 'MTK',
        name: 'Matematika',
        time_allocation: 4
      })
      .returning()
      .execute();

    // Create teacher
    const teacher = await db.insert(teachersTable)
      .values({
        name: 'Budi Santoso',
        nip_nuptk: '123456789',
        start_date: '2020-01-01',
        education: 'S1 Matematika'
      })
      .returning()
      .execute();

    return {
      academicYear: academicYear[0],
      class: classEntity[0],
      subject: subject[0],
      teacher: teacher[0]
    };
  };

  describe('getJtmAssignments', () => {
    it('should return empty array when no assignments exist', async () => {
      const result = await getJtmAssignments();
      expect(result).toEqual([]);
    });

    it('should return all JTM assignments', async () => {
      const { academicYear, class: classEntity, subject, teacher } = await createPrerequisiteData();

      // Create multiple JTM assignments
      await db.insert(jtmAssignmentsTable)
        .values([
          {
            academic_year_id: academicYear.id,
            class_id: classEntity.id,
            subject_id: subject.id,
            teacher_id: teacher.id,
            time_allocation: 4
          },
          {
            academic_year_id: academicYear.id,
            class_id: classEntity.id,
            subject_id: subject.id,
            teacher_id: teacher.id,
            time_allocation: 2
          }
        ])
        .execute();

      const result = await getJtmAssignments();
      expect(result).toHaveLength(2);
      expect(result[0].time_allocation).toBe(4);
      expect(result[1].time_allocation).toBe(2);
    });
  });

  describe('getJtmAssignmentsByClass', () => {
    it('should return empty assignments for class with no assignments', async () => {
      const { academicYear, class: classEntity } = await createPrerequisiteData();

      const result = await getJtmAssignmentsByClass(classEntity.id, academicYear.id);

      expect(result.assignments).toHaveLength(0);
      expect(result.totalAllocated).toBe(0);
      expect(result.maxAllocation).toBe(40);
      expect(result.progress).toBe(0);
    });

    it('should return assignments and calculate progress correctly', async () => {
      const { academicYear, class: classEntity, subject, teacher } = await createPrerequisiteData();

      // Create assignments totaling 12 hours out of 40 (30% progress)
      await db.insert(jtmAssignmentsTable)
        .values([
          {
            academic_year_id: academicYear.id,
            class_id: classEntity.id,
            subject_id: subject.id,
            teacher_id: teacher.id,
            time_allocation: 8
          },
          {
            academic_year_id: academicYear.id,
            class_id: classEntity.id,
            subject_id: subject.id,
            teacher_id: teacher.id,
            time_allocation: 4
          }
        ])
        .execute();

      const result = await getJtmAssignmentsByClass(classEntity.id, academicYear.id);

      expect(result.assignments).toHaveLength(2);
      expect(result.totalAllocated).toBe(12);
      expect(result.maxAllocation).toBe(40);
      expect(result.progress).toBe(30); // 12/40 * 100 = 30%
    });

    it('should only return assignments for specific class and academic year', async () => {
      const { academicYear, class: classEntity, subject, teacher } = await createPrerequisiteData();

      // Create another class
      const anotherClass = await db.insert(classesTable)
        .values({
          level: 8,
          group: 'B',
          name: '8B'
        })
        .returning()
        .execute();

      // Create assignments for both classes
      await db.insert(jtmAssignmentsTable)
        .values([
          {
            academic_year_id: academicYear.id,
            class_id: classEntity.id,
            subject_id: subject.id,
            teacher_id: teacher.id,
            time_allocation: 4
          },
          {
            academic_year_id: academicYear.id,
            class_id: anotherClass[0].id,
            subject_id: subject.id,
            teacher_id: teacher.id,
            time_allocation: 6
          }
        ])
        .execute();

      const result = await getJtmAssignmentsByClass(classEntity.id, academicYear.id);

      expect(result.assignments).toHaveLength(1);
      expect(result.assignments[0].class_id).toBe(classEntity.id);
      expect(result.totalAllocated).toBe(4);
    });
  });

  describe('createJtmAssignment', () => {
    it('should create a JTM assignment successfully', async () => {
      const { academicYear, class: classEntity, subject, teacher } = await createPrerequisiteData();

      const input: CreateJtmAssignmentInput = {
        academic_year_id: academicYear.id,
        class_id: classEntity.id,
        subject_id: subject.id,
        teacher_id: teacher.id,
        time_allocation: 4
      };

      const result = await createJtmAssignment(input);

      expect(result.id).toBeDefined();
      expect(result.academic_year_id).toBe(academicYear.id);
      expect(result.class_id).toBe(classEntity.id);
      expect(result.subject_id).toBe(subject.id);
      expect(result.teacher_id).toBe(teacher.id);
      expect(result.time_allocation).toBe(4);
      expect(result.created_at).toBeInstanceOf(Date);
      expect(result.updated_at).toBeInstanceOf(Date);
    });

    it('should save JTM assignment to database', async () => {
      const { academicYear, class: classEntity, subject, teacher } = await createPrerequisiteData();

      const input: CreateJtmAssignmentInput = {
        academic_year_id: academicYear.id,
        class_id: classEntity.id,
        subject_id: subject.id,
        teacher_id: teacher.id,
        time_allocation: 4
      };

      const result = await createJtmAssignment(input);

      const saved = await db.select()
        .from(jtmAssignmentsTable)
        .where(eq(jtmAssignmentsTable.id, result.id))
        .execute();

      expect(saved).toHaveLength(1);
      expect(saved[0].academic_year_id).toBe(academicYear.id);
      expect(saved[0].time_allocation).toBe(4);
    });

    it('should throw error for non-existent academic year', async () => {
      const { class: classEntity, subject, teacher } = await createPrerequisiteData();

      const input: CreateJtmAssignmentInput = {
        academic_year_id: 99999,
        class_id: classEntity.id,
        subject_id: subject.id,
        teacher_id: teacher.id,
        time_allocation: 4
      };

      await expect(createJtmAssignment(input)).rejects.toThrow(/Academic year with id 99999 not found/i);
    });

    it('should throw error for non-existent class', async () => {
      const { academicYear, subject, teacher } = await createPrerequisiteData();

      const input: CreateJtmAssignmentInput = {
        academic_year_id: academicYear.id,
        class_id: 99999,
        subject_id: subject.id,
        teacher_id: teacher.id,
        time_allocation: 4
      };

      await expect(createJtmAssignment(input)).rejects.toThrow(/Class with id 99999 not found/i);
    });

    it('should throw error for non-existent subject', async () => {
      const { academicYear, class: classEntity, teacher } = await createPrerequisiteData();

      const input: CreateJtmAssignmentInput = {
        academic_year_id: academicYear.id,
        class_id: classEntity.id,
        subject_id: 99999,
        teacher_id: teacher.id,
        time_allocation: 4
      };

      await expect(createJtmAssignment(input)).rejects.toThrow(/Subject with id 99999 not found/i);
    });

    it('should throw error for non-existent teacher', async () => {
      const { academicYear, class: classEntity, subject } = await createPrerequisiteData();

      const input: CreateJtmAssignmentInput = {
        academic_year_id: academicYear.id,
        class_id: classEntity.id,
        subject_id: subject.id,
        teacher_id: 99999,
        time_allocation: 4
      };

      await expect(createJtmAssignment(input)).rejects.toThrow(/Teacher with id 99999 not found/i);
    });
  });

  describe('updateJtmAssignment', () => {
    it('should update JTM assignment successfully', async () => {
      const { academicYear, class: classEntity, subject, teacher } = await createPrerequisiteData();

      // Create initial assignment
      const created = await db.insert(jtmAssignmentsTable)
        .values({
          academic_year_id: academicYear.id,
          class_id: classEntity.id,
          subject_id: subject.id,
          teacher_id: teacher.id,
          time_allocation: 4
        })
        .returning()
        .execute();

      const input: UpdateJtmAssignmentInput = {
        id: created[0].id,
        time_allocation: 6
      };

      const result = await updateJtmAssignment(input);

      expect(result.id).toBe(created[0].id);
      expect(result.time_allocation).toBe(6);
      expect(result.updated_at).toBeInstanceOf(Date);
    });

    it('should update multiple fields', async () => {
      const { academicYear, class: classEntity, subject, teacher } = await createPrerequisiteData();

      // Create another teacher
      const anotherTeacher = await db.insert(teachersTable)
        .values({
          name: 'Siti Aminah',
          nip_nuptk: '987654321',
          start_date: '2021-01-01',
          education: 'S1 Fisika'
        })
        .returning()
        .execute();

      // Create initial assignment
      const created = await db.insert(jtmAssignmentsTable)
        .values({
          academic_year_id: academicYear.id,
          class_id: classEntity.id,
          subject_id: subject.id,
          teacher_id: teacher.id,
          time_allocation: 4
        })
        .returning()
        .execute();

      const input: UpdateJtmAssignmentInput = {
        id: created[0].id,
        teacher_id: anotherTeacher[0].id,
        time_allocation: 8
      };

      const result = await updateJtmAssignment(input);

      expect(result.teacher_id).toBe(anotherTeacher[0].id);
      expect(result.time_allocation).toBe(8);
    });

    it('should throw error for non-existent JTM assignment', async () => {
      const input: UpdateJtmAssignmentInput = {
        id: 99999,
        time_allocation: 6
      };

      await expect(updateJtmAssignment(input)).rejects.toThrow(/JTM assignment with id 99999 not found/i);
    });

    it('should throw error when updating to non-existent foreign key', async () => {
      const { academicYear, class: classEntity, subject, teacher } = await createPrerequisiteData();

      // Create initial assignment
      const created = await db.insert(jtmAssignmentsTable)
        .values({
          academic_year_id: academicYear.id,
          class_id: classEntity.id,
          subject_id: subject.id,
          teacher_id: teacher.id,
          time_allocation: 4
        })
        .returning()
        .execute();

      const input: UpdateJtmAssignmentInput = {
        id: created[0].id,
        teacher_id: 99999
      };

      await expect(updateJtmAssignment(input)).rejects.toThrow(/teacher with id 99999 not found/i);
    });
  });

  describe('deleteJtmAssignment', () => {
    it('should delete JTM assignment successfully', async () => {
      const { academicYear, class: classEntity, subject, teacher } = await createPrerequisiteData();

      // Create assignment to delete
      const created = await db.insert(jtmAssignmentsTable)
        .values({
          academic_year_id: academicYear.id,
          class_id: classEntity.id,
          subject_id: subject.id,
          teacher_id: teacher.id,
          time_allocation: 4
        })
        .returning()
        .execute();

      const result = await deleteJtmAssignment(created[0].id);

      expect(result.success).toBe(true);
      expect(result.message).toContain(`JTM assignment with id ${created[0].id} deleted successfully`);
    });

    it('should remove JTM assignment from database', async () => {
      const { academicYear, class: classEntity, subject, teacher } = await createPrerequisiteData();

      // Create assignment to delete
      const created = await db.insert(jtmAssignmentsTable)
        .values({
          academic_year_id: academicYear.id,
          class_id: classEntity.id,
          subject_id: subject.id,
          teacher_id: teacher.id,
          time_allocation: 4
        })
        .returning()
        .execute();

      await deleteJtmAssignment(created[0].id);

      // Verify deletion
      const remaining = await db.select()
        .from(jtmAssignmentsTable)
        .where(eq(jtmAssignmentsTable.id, created[0].id))
        .execute();

      expect(remaining).toHaveLength(0);
    });

    it('should throw error for non-existent JTM assignment', async () => {
      await expect(deleteJtmAssignment(99999)).rejects.toThrow(/JTM assignment with id 99999 not found/i);
    });
  });

  describe('edge cases', () => {
    it('should handle zero time allocation', async () => {
      const { academicYear, class: classEntity, subject, teacher } = await createPrerequisiteData();

      const input: CreateJtmAssignmentInput = {
        academic_year_id: academicYear.id,
        class_id: classEntity.id,
        subject_id: subject.id,
        teacher_id: teacher.id,
        time_allocation: 0
      };

      const result = await createJtmAssignment(input);
      expect(result.time_allocation).toBe(0);
    });

    it('should handle progress calculation when max allocation is 0', async () => {
      const { class: classEntity, subject, teacher } = await createPrerequisiteData();

      // Create academic year with 0 total time allocation
      const academicYear = await db.insert(academicYearsTable)
        .values({
          year: '2024/2025',
          semester: 2,
          curriculum: 'Kurikulum 2013',
          total_time_allocation: 0
        })
        .returning()
        .execute();

      await db.insert(jtmAssignmentsTable)
        .values({
          academic_year_id: academicYear[0].id,
          class_id: classEntity.id,
          subject_id: subject.id,
          teacher_id: teacher.id,
          time_allocation: 4
        })
        .execute();

      const result = await getJtmAssignmentsByClass(classEntity.id, academicYear[0].id);

      expect(result.totalAllocated).toBe(4);
      expect(result.maxAllocation).toBe(0);
      expect(result.progress).toBe(0); // Should handle division by zero
    });
  });
});