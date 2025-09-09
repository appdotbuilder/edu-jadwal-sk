import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { academicYearsTable } from '../db/schema';
import { type CreateAcademicYearInput, type UpdateAcademicYearInput } from '../schema';
import { getAcademicYears, createAcademicYear, updateAcademicYear, deleteAcademicYear } from '../handlers/academic_years';
import { eq } from 'drizzle-orm';

// Test input data
const testAcademicYearInput: CreateAcademicYearInput = {
  year: '2024/2025',
  semester: 1,
  curriculum: 'Kurikulum Merdeka',
  total_time_allocation: 40
};

const secondAcademicYearInput: CreateAcademicYearInput = {
  year: '2024/2025',
  semester: 2,
  curriculum: 'Kurikulum Merdeka', 
  total_time_allocation: 38
};

describe('Academic Years Handler', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  describe('createAcademicYear', () => {
    it('should create an academic year', async () => {
      const result = await createAcademicYear(testAcademicYearInput);

      // Basic field validation
      expect(result.year).toEqual('2024/2025');
      expect(result.semester).toEqual(1);
      expect(result.curriculum).toEqual('Kurikulum Merdeka');
      expect(result.total_time_allocation).toEqual(40);
      expect(result.id).toBeDefined();
      expect(result.created_at).toBeInstanceOf(Date);
      expect(result.updated_at).toBeInstanceOf(Date);
    });

    it('should save academic year to database', async () => {
      const result = await createAcademicYear(testAcademicYearInput);

      // Query database to verify saved data
      const academicYears = await db.select()
        .from(academicYearsTable)
        .where(eq(academicYearsTable.id, result.id))
        .execute();

      expect(academicYears).toHaveLength(1);
      expect(academicYears[0].year).toEqual('2024/2025');
      expect(academicYears[0].semester).toEqual(1);
      expect(academicYears[0].curriculum).toEqual('Kurikulum Merdeka');
      expect(academicYears[0].total_time_allocation).toEqual(40);
      expect(academicYears[0].created_at).toBeInstanceOf(Date);
      expect(academicYears[0].updated_at).toBeInstanceOf(Date);
    });

    it('should handle different semester values', async () => {
      const result = await createAcademicYear(secondAcademicYearInput);

      expect(result.semester).toEqual(2);
      expect(result.total_time_allocation).toEqual(38);
    });

    it('should create multiple academic years with different curricula', async () => {
      const k13Input: CreateAcademicYearInput = {
        year: '2023/2024',
        semester: 1,
        curriculum: 'Kurikulum 2013',
        total_time_allocation: 42
      };

      const result1 = await createAcademicYear(testAcademicYearInput);
      const result2 = await createAcademicYear(k13Input);

      expect(result1.curriculum).toEqual('Kurikulum Merdeka');
      expect(result2.curriculum).toEqual('Kurikulum 2013');
      expect(result1.id).not.toEqual(result2.id);
    });
  });

  describe('getAcademicYears', () => {
    it('should return empty array when no academic years exist', async () => {
      const result = await getAcademicYears();
      expect(result).toEqual([]);
    });

    it('should return all academic years', async () => {
      // Create test data
      await createAcademicYear(testAcademicYearInput);
      await createAcademicYear(secondAcademicYearInput);

      const result = await getAcademicYears();

      expect(result).toHaveLength(2);
      expect(result[0].year).toEqual('2024/2025');
      expect(result[1].year).toEqual('2024/2025');
      expect(result[0].semester).toEqual(1);
      expect(result[1].semester).toEqual(2);
    });

    it('should return academic years with all fields', async () => {
      await createAcademicYear(testAcademicYearInput);

      const result = await getAcademicYears();

      expect(result).toHaveLength(1);
      const academicYear = result[0];
      expect(academicYear.id).toBeDefined();
      expect(academicYear.year).toEqual('2024/2025');
      expect(academicYear.semester).toEqual(1);
      expect(academicYear.curriculum).toEqual('Kurikulum Merdeka');
      expect(academicYear.total_time_allocation).toEqual(40);
      expect(academicYear.created_at).toBeInstanceOf(Date);
      expect(academicYear.updated_at).toBeInstanceOf(Date);
    });
  });

  describe('updateAcademicYear', () => {
    it('should update all fields of academic year', async () => {
      const created = await createAcademicYear(testAcademicYearInput);

      const updateInput: UpdateAcademicYearInput = {
        id: created.id,
        year: '2025/2026',
        semester: 2,
        curriculum: 'Kurikulum 2013',
        total_time_allocation: 42
      };

      const result = await updateAcademicYear(updateInput);

      expect(result.id).toEqual(created.id);
      expect(result.year).toEqual('2025/2026');
      expect(result.semester).toEqual(2);
      expect(result.curriculum).toEqual('Kurikulum 2013');
      expect(result.total_time_allocation).toEqual(42);
      expect(result.updated_at.getTime()).toBeGreaterThan(created.updated_at.getTime());
    });

    it('should update only specific fields', async () => {
      const created = await createAcademicYear(testAcademicYearInput);

      const updateInput: UpdateAcademicYearInput = {
        id: created.id,
        curriculum: 'Kurikulum 2013'
      };

      const result = await updateAcademicYear(updateInput);

      // Updated field
      expect(result.curriculum).toEqual('Kurikulum 2013');
      
      // Unchanged fields
      expect(result.year).toEqual('2024/2025');
      expect(result.semester).toEqual(1);
      expect(result.total_time_allocation).toEqual(40);
      
      // Timestamp should be updated
      expect(result.updated_at.getTime()).toBeGreaterThan(created.updated_at.getTime());
    });

    it('should update database record', async () => {
      const created = await createAcademicYear(testAcademicYearInput);

      const updateInput: UpdateAcademicYearInput = {
        id: created.id,
        year: '2025/2026',
        total_time_allocation: 45
      };

      await updateAcademicYear(updateInput);

      // Verify database was updated
      const academicYears = await db.select()
        .from(academicYearsTable)
        .where(eq(academicYearsTable.id, created.id))
        .execute();

      expect(academicYears).toHaveLength(1);
      expect(academicYears[0].year).toEqual('2025/2026');
      expect(academicYears[0].total_time_allocation).toEqual(45);
      expect(academicYears[0].semester).toEqual(1); // Unchanged
    });

    it('should throw error for non-existent academic year', async () => {
      const updateInput: UpdateAcademicYearInput = {
        id: 999,
        year: '2025/2026'
      };

      await expect(updateAcademicYear(updateInput)).rejects.toThrow(/not found/i);
    });
  });

  describe('deleteAcademicYear', () => {
    it('should delete academic year successfully', async () => {
      const created = await createAcademicYear(testAcademicYearInput);

      const result = await deleteAcademicYear(created.id);

      expect(result.success).toBe(true);
      expect(result.message).toMatch(/deleted successfully/i);
    });

    it('should remove academic year from database', async () => {
      const created = await createAcademicYear(testAcademicYearInput);

      await deleteAcademicYear(created.id);

      // Verify record was deleted
      const academicYears = await db.select()
        .from(academicYearsTable)
        .where(eq(academicYearsTable.id, created.id))
        .execute();

      expect(academicYears).toHaveLength(0);
    });

    it('should throw error for non-existent academic year', async () => {
      await expect(deleteAcademicYear(999)).rejects.toThrow(/not found/i);
    });

    it('should not affect other academic years when deleting', async () => {
      const created1 = await createAcademicYear(testAcademicYearInput);
      const created2 = await createAcademicYear(secondAcademicYearInput);

      await deleteAcademicYear(created1.id);

      // Verify other record still exists
      const academicYears = await db.select()
        .from(academicYearsTable)
        .where(eq(academicYearsTable.id, created2.id))
        .execute();

      expect(academicYears).toHaveLength(1);
      expect(academicYears[0].semester).toEqual(2);
    });
  });

  describe('edge cases and validation', () => {
    it('should handle minimum and maximum semester values', async () => {
      const minSemesterInput: CreateAcademicYearInput = {
        year: '2024/2025',
        semester: 1,
        curriculum: 'Test',
        total_time_allocation: 30
      };

      const maxSemesterInput: CreateAcademicYearInput = {
        year: '2024/2025', 
        semester: 2,
        curriculum: 'Test',
        total_time_allocation: 50
      };

      const result1 = await createAcademicYear(minSemesterInput);
      const result2 = await createAcademicYear(maxSemesterInput);

      expect(result1.semester).toEqual(1);
      expect(result2.semester).toEqual(2);
    });

    it('should handle large time allocation values', async () => {
      const largeAllocationInput: CreateAcademicYearInput = {
        year: '2024/2025',
        semester: 1,
        curriculum: 'Test Curriculum',
        total_time_allocation: 100
      };

      const result = await createAcademicYear(largeAllocationInput);
      expect(result.total_time_allocation).toEqual(100);
    });

    it('should handle long curriculum names', async () => {
      const longCurriculumInput: CreateAcademicYearInput = {
        year: '2024/2025',
        semester: 1,
        curriculum: 'Kurikulum Merdeka Belajar dengan Pendekatan Student-Centered Learning dan Project-Based Learning',
        total_time_allocation: 40
      };

      const result = await createAcademicYear(longCurriculumInput);
      expect(result.curriculum).toEqual('Kurikulum Merdeka Belajar dengan Pendekatan Student-Centered Learning dan Project-Based Learning');
    });
  });
});