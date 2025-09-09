import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { additionalTasksTable } from '../db/schema';
import { type CreateAdditionalTaskInput, type UpdateAdditionalTaskInput } from '../schema';
import { getAdditionalTasks, createAdditionalTask, updateAdditionalTask, deleteAdditionalTask } from '../handlers/additional_tasks';
import { eq } from 'drizzle-orm';

// Test data
const testTaskInput: CreateAdditionalTaskInput = {
  name: 'Kepala Perpustakaan',
  description: 'Mengelola perpustakaan sekolah',
  equivalent: 2
};

const testTaskInputWithoutDescription: CreateAdditionalTaskInput = {
  name: 'Koordinator Olahraga',
  equivalent: 1
};

describe('additional_tasks handlers', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  describe('createAdditionalTask', () => {
    it('should create an additional task with all fields', async () => {
      const result = await createAdditionalTask(testTaskInput);

      expect(result.name).toEqual('Kepala Perpustakaan');
      expect(result.description).toEqual('Mengelola perpustakaan sekolah');
      expect(result.equivalent).toEqual(2);
      expect(result.id).toBeDefined();
      expect(result.created_at).toBeInstanceOf(Date);
      expect(result.updated_at).toBeInstanceOf(Date);
    });

    it('should create an additional task without description', async () => {
      const result = await createAdditionalTask(testTaskInputWithoutDescription);

      expect(result.name).toEqual('Koordinator Olahraga');
      expect(result.description).toBeNull();
      expect(result.equivalent).toEqual(1);
      expect(result.id).toBeDefined();
      expect(result.created_at).toBeInstanceOf(Date);
      expect(result.updated_at).toBeInstanceOf(Date);
    });

    it('should save additional task to database', async () => {
      const result = await createAdditionalTask(testTaskInput);

      const tasks = await db.select()
        .from(additionalTasksTable)
        .where(eq(additionalTasksTable.id, result.id))
        .execute();

      expect(tasks).toHaveLength(1);
      expect(tasks[0].name).toEqual('Kepala Perpustakaan');
      expect(tasks[0].description).toEqual('Mengelola perpustakaan sekolah');
      expect(tasks[0].equivalent).toEqual(2);
      expect(tasks[0].created_at).toBeInstanceOf(Date);
      expect(tasks[0].updated_at).toBeInstanceOf(Date);
    });
  });

  describe('getAdditionalTasks', () => {
    it('should return empty array when no tasks exist', async () => {
      const result = await getAdditionalTasks();
      expect(result).toEqual([]);
    });

    it('should return all additional tasks', async () => {
      // Create test tasks
      await createAdditionalTask(testTaskInput);
      await createAdditionalTask(testTaskInputWithoutDescription);

      const result = await getAdditionalTasks();

      expect(result).toHaveLength(2);
      expect(result[0].name).toEqual('Kepala Perpustakaan');
      expect(result[0].description).toEqual('Mengelola perpustakaan sekolah');
      expect(result[0].equivalent).toEqual(2);
      expect(result[0].created_at).toBeInstanceOf(Date);
      expect(result[0].updated_at).toBeInstanceOf(Date);

      expect(result[1].name).toEqual('Koordinator Olahraga');
      expect(result[1].description).toBeNull();
      expect(result[1].equivalent).toEqual(1);
    });
  });

  describe('updateAdditionalTask', () => {
    it('should update all fields of an additional task', async () => {
      const created = await createAdditionalTask(testTaskInput);

      const updateInput: UpdateAdditionalTaskInput = {
        id: created.id,
        name: 'Kepala Lab Komputer',
        description: 'Mengelola laboratorium komputer',
        equivalent: 3
      };

      const result = await updateAdditionalTask(updateInput);

      expect(result.id).toEqual(created.id);
      expect(result.name).toEqual('Kepala Lab Komputer');
      expect(result.description).toEqual('Mengelola laboratorium komputer');
      expect(result.equivalent).toEqual(3);
      expect(result.updated_at.getTime()).toBeGreaterThan(result.created_at.getTime());
    });

    it('should update partial fields of an additional task', async () => {
      const created = await createAdditionalTask(testTaskInput);

      const updateInput: UpdateAdditionalTaskInput = {
        id: created.id,
        name: 'Koordinator IT'
      };

      const result = await updateAdditionalTask(updateInput);

      expect(result.id).toEqual(created.id);
      expect(result.name).toEqual('Koordinator IT');
      expect(result.description).toEqual('Mengelola perpustakaan sekolah'); // unchanged
      expect(result.equivalent).toEqual(2); // unchanged
    });

    it('should update task in database', async () => {
      const created = await createAdditionalTask(testTaskInput);

      const updateInput: UpdateAdditionalTaskInput = {
        id: created.id,
        equivalent: 4
      };

      await updateAdditionalTask(updateInput);

      const tasks = await db.select()
        .from(additionalTasksTable)
        .where(eq(additionalTasksTable.id, created.id))
        .execute();

      expect(tasks).toHaveLength(1);
      expect(tasks[0].equivalent).toEqual(4);
      expect(tasks[0].name).toEqual('Kepala Perpustakaan'); // unchanged
    });

    it('should throw error when updating non-existent task', async () => {
      const updateInput: UpdateAdditionalTaskInput = {
        id: 999,
        name: 'Non-existent Task'
      };

      expect(updateAdditionalTask(updateInput)).rejects.toThrow(/not found/i);
    });
  });

  describe('deleteAdditionalTask', () => {
    it('should delete an additional task', async () => {
      const created = await createAdditionalTask(testTaskInput);

      const result = await deleteAdditionalTask(created.id);

      expect(result.success).toBe(true);
      expect(result.message).toContain(created.id.toString());
    });

    it('should remove task from database', async () => {
      const created = await createAdditionalTask(testTaskInput);

      await deleteAdditionalTask(created.id);

      const tasks = await db.select()
        .from(additionalTasksTable)
        .where(eq(additionalTasksTable.id, created.id))
        .execute();

      expect(tasks).toHaveLength(0);
    });

    it('should throw error when deleting non-existent task', async () => {
      expect(deleteAdditionalTask(999)).rejects.toThrow(/not found/i);
    });
  });

  describe('edge cases', () => {
    it('should handle zero equivalent value', async () => {
      const input: CreateAdditionalTaskInput = {
        name: 'Zero Equivalent Task',
        equivalent: 0
      };

      const result = await createAdditionalTask(input);
      expect(result.equivalent).toEqual(0);
    });

    it('should handle large equivalent values', async () => {
      const input: CreateAdditionalTaskInput = {
        name: 'High Equivalent Task',
        equivalent: 24
      };

      const result = await createAdditionalTask(input);
      expect(result.equivalent).toEqual(24);
    });

    it('should handle empty string description', async () => {
      const input: CreateAdditionalTaskInput = {
        name: 'Task with Empty Description',
        description: '',
        equivalent: 1
      };

      const result = await createAdditionalTask(input);
      expect(result.description).toEqual('');
    });

    it('should handle updating description to null', async () => {
      const created = await createAdditionalTask(testTaskInput);

      const updateInput: UpdateAdditionalTaskInput = {
        id: created.id,
        description: null
      };

      const result = await updateAdditionalTask(updateInput);
      expect(result.description).toBeNull();
    });
  });
});