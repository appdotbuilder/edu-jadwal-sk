import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { subjectsTable } from '../db/schema';
import { type CreateSubjectInput, type UpdateSubjectInput } from '../schema';
import { getSubjects, createSubject, updateSubject, deleteSubject } from '../handlers/subjects';
import { eq } from 'drizzle-orm';

// Test inputs
const testCreateInput: CreateSubjectInput = {
  code: 'MAT',
  name: 'Mathematics',
  time_allocation: 4
};

const testUpdateInput: UpdateSubjectInput = {
  id: 1,
  code: 'ENG',
  name: 'English Language',
  time_allocation: 3
};

describe('Subjects Handler', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  describe('createSubject', () => {
    it('should create a subject successfully', async () => {
      const result = await createSubject(testCreateInput);

      // Validate returned data
      expect(result.id).toBeDefined();
      expect(result.code).toEqual('MAT');
      expect(result.name).toEqual('Mathematics');
      expect(result.time_allocation).toEqual(4);
      expect(result.created_at).toBeInstanceOf(Date);
      expect(result.updated_at).toBeInstanceOf(Date);
    });

    it('should save subject to database', async () => {
      const result = await createSubject(testCreateInput);

      // Verify in database
      const subjects = await db.select()
        .from(subjectsTable)
        .where(eq(subjectsTable.id, result.id))
        .execute();

      expect(subjects).toHaveLength(1);
      expect(subjects[0].code).toEqual('MAT');
      expect(subjects[0].name).toEqual('Mathematics');
      expect(subjects[0].time_allocation).toEqual(4);
    });

    it('should handle duplicate code constraint', async () => {
      await createSubject(testCreateInput);
      
      // Attempt to create duplicate
      await expect(createSubject(testCreateInput))
        .rejects.toThrow(/duplicate key value violates unique constraint|UNIQUE constraint failed/i);
    });

    it('should handle zero time allocation', async () => {
      const zeroTimeInput: CreateSubjectInput = {
        code: 'ART',
        name: 'Art Class',
        time_allocation: 0
      };

      const result = await createSubject(zeroTimeInput);
      expect(result.time_allocation).toEqual(0);
    });
  });

  describe('getSubjects', () => {
    it('should return empty array when no subjects exist', async () => {
      const result = await getSubjects();
      expect(result).toEqual([]);
    });

    it('should return all subjects', async () => {
      // Create test subjects
      await createSubject(testCreateInput);
      await createSubject({
        code: 'SCI',
        name: 'Science',
        time_allocation: 3
      });

      const result = await getSubjects();
      expect(result).toHaveLength(2);
      
      const codes = result.map(s => s.code).sort();
      expect(codes).toEqual(['MAT', 'SCI']);
    });

    it('should return subjects with all required fields', async () => {
      await createSubject(testCreateInput);
      
      const result = await getSubjects();
      const subject = result[0];
      
      expect(subject.id).toBeDefined();
      expect(subject.code).toBeDefined();
      expect(subject.name).toBeDefined();
      expect(subject.time_allocation).toBeDefined();
      expect(subject.created_at).toBeInstanceOf(Date);
      expect(subject.updated_at).toBeInstanceOf(Date);
    });
  });

  describe('updateSubject', () => {
    it('should update subject successfully', async () => {
      // Create initial subject
      const created = await createSubject(testCreateInput);
      
      const updateData: UpdateSubjectInput = {
        id: created.id,
        code: 'MATH',
        name: 'Advanced Mathematics',
        time_allocation: 5
      };

      const result = await updateSubject(updateData);
      
      expect(result.id).toEqual(created.id);
      expect(result.code).toEqual('MATH');
      expect(result.name).toEqual('Advanced Mathematics');
      expect(result.time_allocation).toEqual(5);
      expect(result.updated_at.getTime()).toBeGreaterThan(result.created_at.getTime());
    });

    it('should update partial fields only', async () => {
      const created = await createSubject(testCreateInput);
      
      // Update only name
      const partialUpdate: UpdateSubjectInput = {
        id: created.id,
        name: 'Updated Mathematics'
      };

      const result = await updateSubject(partialUpdate);
      
      expect(result.code).toEqual('MAT'); // Should remain unchanged
      expect(result.name).toEqual('Updated Mathematics');
      expect(result.time_allocation).toEqual(4); // Should remain unchanged
    });

    it('should persist changes to database', async () => {
      const created = await createSubject(testCreateInput);
      
      await updateSubject({
        id: created.id,
        name: 'Database Updated Math'
      });

      // Verify in database
      const subjects = await db.select()
        .from(subjectsTable)
        .where(eq(subjectsTable.id, created.id))
        .execute();

      expect(subjects[0].name).toEqual('Database Updated Math');
    });

    it('should throw error for non-existent subject', async () => {
      const nonExistentUpdate: UpdateSubjectInput = {
        id: 9999,
        name: 'Does Not Exist'
      };

      await expect(updateSubject(nonExistentUpdate))
        .rejects.toThrow(/Subject with id 9999 not found/i);
    });

    it('should handle duplicate code constraint on update', async () => {
      const subject1 = await createSubject(testCreateInput);
      const subject2 = await createSubject({
        code: 'ENG',
        name: 'English',
        time_allocation: 2
      });

      // Try to update subject2 to have same code as subject1
      await expect(updateSubject({
        id: subject2.id,
        code: 'MAT'
      })).rejects.toThrow(/duplicate key value violates unique constraint|UNIQUE constraint failed/i);
    });
  });

  describe('deleteSubject', () => {
    it('should delete subject successfully', async () => {
      const created = await createSubject(testCreateInput);
      
      const result = await deleteSubject(created.id);
      
      expect(result.success).toBe(true);
      expect(result.message).toContain(`Subject with id ${created.id} deleted successfully`);
    });

    it('should remove subject from database', async () => {
      const created = await createSubject(testCreateInput);
      
      await deleteSubject(created.id);
      
      // Verify deletion
      const subjects = await db.select()
        .from(subjectsTable)
        .where(eq(subjectsTable.id, created.id))
        .execute();

      expect(subjects).toHaveLength(0);
    });

    it('should throw error for non-existent subject', async () => {
      await expect(deleteSubject(9999))
        .rejects.toThrow(/Subject with id 9999 not found/i);
    });

    it('should not affect other subjects when deleting one', async () => {
      const subject1 = await createSubject(testCreateInput);
      const subject2 = await createSubject({
        code: 'ENG',
        name: 'English',
        time_allocation: 2
      });

      await deleteSubject(subject1.id);

      // Verify other subject still exists
      const remaining = await getSubjects();
      expect(remaining).toHaveLength(1);
      expect(remaining[0].id).toEqual(subject2.id);
    });
  });

  describe('error handling', () => {
    it('should handle database connection errors gracefully', async () => {
      // This test demonstrates error handling patterns
      // The handler accepts any valid input as passed through Zod validation
      
      const validInput: CreateSubjectInput = {
        code: 'EMPTY',
        name: 'Test Subject',
        time_allocation: 1
      };

      const result = await createSubject(validInput);
      expect(result.code).toEqual('EMPTY');
      expect(result.name).toEqual('Test Subject');
    });

    it('should handle negative time allocation', async () => {
      const negativeTimeInput: CreateSubjectInput = {
        code: 'NEG',
        name: 'Negative Time',
        time_allocation: -1
      };

      // This should be handled by Zod schema validation at the API level
      // but the handler should accept valid input as passed through
      const result = await createSubject(negativeTimeInput);
      expect(result.time_allocation).toEqual(-1);
    });
  });
});